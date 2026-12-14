import csv
import hashlib
import io
import secrets
from datetime import timedelta
from html import escape

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import dana
from .db import get_db
from .main import OWNER_ROLES, active_consent, aware, home_access, home_summary, own_home, user_out, utcnow
from .models import (
    AccessLog,
    Application,
    Consent,
    Home,
    HomeVersion,
    Notification,
    Organization,
    Photo,
    Region,
    Stage,
    User,
)
from .notify import PREF_KEYS, add_version, notify
from .security import current_user, fid, hash_password, make_token, require_admin, require_role

router = APIRouter(prefix="/api/v1")


@router.get("/notifications")
def my_notifications(unread: bool = False, user: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(Notification).where(Notification.user_id == user.id)
    if unread:
        q = q.where(Notification.read_at.is_(None))
    rows = db.scalars(q.order_by(Notification.id.desc()).limit(100)).all()
    return [{"id": n.id, "waktu": n.created_at, "kanal": n.channel, "isi": n.text, "dibaca": n.read_at is not None} for n in rows]


@router.post("/notifications/{nid}/read")
def read_notification(nid: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    n = db.get(Notification, nid)
    if not n or n.user_id != user.id:
        raise HTTPException(404, "Notifikasi tidak ditemukan")
    n.read_at = n.read_at or utcnow()
    db.commit()
    return {"ok": True}


@router.post("/notifications/read-all")
def read_all(user: User = Depends(current_user), db: Session = Depends(get_db)):
    for n in db.scalars(select(Notification).where(Notification.user_id == user.id, Notification.read_at.is_(None))):
        n.read_at = utcnow()
    db.commit()
    return {"ok": True}


class VersionIn(BaseModel):
    pemicu: str = Field(min_length=3, max_length=120)


def version_out(v: HomeVersion, full: bool = False):
    out = {"v": v.v, "tanggal": v.created_at, "pemicu": v.trigger, "status": v.status}
    if full:
        out["snapshot"] = v.snapshot
    return out


@router.get("/homes/{home_id}/versions")
def list_versions(home_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    home = home_access(db, home_id, user)
    rows = db.scalars(select(HomeVersion).where(HomeVersion.home_id == home_id).order_by(HomeVersion.v)).all()
    if user.role not in OWNER_ROLES:
        rows = rows[-1:]
    return [version_out(v) for v in rows]


@router.get("/homes/{home_id}/versions/{v}")
def get_version(home_id: int, v: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    home_access(db, home_id, user)
    rows = db.scalars(select(HomeVersion).where(HomeVersion.home_id == home_id).order_by(HomeVersion.v)).all()
    ver = next((x for x in rows if x.v == v), None)
    if not ver or (user.role not in OWNER_ROLES and ver is not rows[-1]):
        raise HTTPException(404, "Versi tidak ditemukan")
    return version_out(ver, full=True)


@router.post("/homes/{home_id}/versions", status_code=201)
def new_version(home_id: int, body: VersionIn, user: User = Depends(require_role(*OWNER_ROLES)), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    ver = add_version(db, home, body.pemicu, user.id)
    db.flush()
    from .notify import notify_funders_of_home

    notify_funders_of_home(db, home_id, f"Berkas {home.code} punya versi baru yang dibagikan.", "versi_baru")
    db.add(AccessLog(home_id=home_id, user_id=user.id, action=f"menambah versi {ver.v}"))
    db.commit()
    return version_out(ver)


class SavingsIn(BaseModel):
    jenis: str = ""
    per_bulan: int = Field(default=0, ge=0)
    saldo: int = Field(default=0, ge=0)
    asumsi: bool = True
    funder_id: int | None = None
    pilihan: dict[str, str] = {}


@router.put("/homes/{home_id}/dana")
def put_savings(home_id: int, body: SavingsIn, user: User = Depends(require_role(*OWNER_ROLES)), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    home.savings = body.model_dump()
    db.add(AccessLog(home_id=home_id, user_id=user.id, action="mengisi rencana dana"))
    db.commit()
    return get_savings(home_id, user, db)


@router.get("/homes/{home_id}/dana")
def get_savings(home_id: int, user: User = Depends(require_role(*OWNER_ROLES)), db: Session = Depends(get_db)):
    from .models import Program

    home = own_home(db, home_id, user)
    if not home.plan:
        raise HTTPException(404, "Rumah belum punya rencana")
    sv = home.savings or {"jenis": "", "per_bulan": 0, "saldo": 0, "asumsi": True, "funder_id": None, "pilihan": {}}
    prog = db.scalar(select(Program).where(Program.funder_id == sv["funder_id"])) if sv.get("funder_id") else None
    rows, covered_high, rest = [], 0, 0
    for s in home.plan.stages:
        by_funder = bool(prog and dana.covered_by_program(s.name, prog.covered_work))
        rows.append({"order": s.order, "nama": s.name, "bawah": s.cost_low, "atas": s.cost_high, "sumber": "lembaga" if by_funder else "tabungan"})
        if by_funder:
            covered_high += s.cost_high
        else:
            rest += s.cost_high
    gap = dana.shortfall(covered_high, prog.ceiling) if prog else 0
    need = max(0, rest + gap - sv.get("saldo", 0))
    months = dana.months_to_save(need, sv.get("per_bulan", 0)) if need else 0
    share = min(100, round(prog.ceiling / home.plan.total_high * 100)) if prog and home.plan.total_high else 0
    return {
        "tabungan": sv, "tahap": rows, "total_bawah": home.plan.total_low, "total_atas": home.plan.total_high,
        "kekurangan_program": gap, "butuh_tabungan": need, "bulan_menabung": None if months == float("inf") else months,
        "persen_ditanggung_program": share, "plafon": prog.ceiling if prog else 0,
    }


def _home_report(db: Session, home: Home, app_: Application | None) -> dict:
    stages = home.plan.stages if home.plan else []
    done = [s for s in stages if s.status == "terverifikasi"]
    funded = app_ is not None and app_.status == "didanai"
    selected = [s for s in stages if app_ and s.order in app_.stage_orders]
    days = None
    if funded and done and app_.decided_at:
        days = max(0, (aware(max(s.verified_at for s in done)) - aware(app_.decided_at)).days)
    photos_ok = len([p for p in home.photos if p.stage_id is None and p.location_ok and p.time_ok and p.quality_ok])
    return {
        "id_berkas": home.code, "rt": home.rt_rw or "", "dokumentasi": "lengkap" if photos_ok >= 2 and home.plan else "belum",
        "pengajuan_diterima": "ya" if app_ and app_.status in ("ditinjau", "didanai", "perlu_kelengkapan") else "tidak",
        "didanai": "ya" if funded else "tidak", "nominal_didanai_rp": (app_.decided_total or 0) if funded else 0,
        "realisasi_rp": sum(s.actual_cost or 0 for s in done),
        "rentang_bawah_rp": sum(s.cost_low for s in selected) if selected else (home.plan.total_low if home.plan else 0),
        "rentang_atas_rp": sum(s.cost_high for s in selected) if selected else (home.plan.total_high if home.plan else 0),
        "tahap_selesai": len(done), "lama_pengerjaan_hari": days, "disurvei_sampel": "ya" if app_ and app_.surveyed else "tidak",
    }


def program_report(db: Session, user: User) -> dict:
    apps = {a.home_id: a for a in db.scalars(select(Application).where(Application.funder_id == fid(user)).order_by(Application.id))}
    ids = [c.home_id for c in db.scalars(select(Consent).where(Consent.funder_id == fid(user))) if active_consent(db, c.home_id, fid(user))]
    rows = [_home_report(db, db.get(Home, i), apps.get(i)) for i in sorted(set(ids))]
    funded = [r for r in rows if r["didanai"] == "ya"]
    within = [r for r in funded if r["rentang_bawah_rp"] <= r["realisasi_rp"] <= r["rentang_atas_rp"]]
    days = [r["lama_pengerjaan_hari"] for r in funded if r["lama_pengerjaan_hari"]]
    summary = {
        "rumah": len(rows), "berkas_lengkap": sum(r["dokumentasi"] == "lengkap" for r in rows),
        "diterima": sum(r["pengajuan_diterima"] == "ya" for r in rows), "didanai": len(funded),
        "dana_didanai": sum(r["nominal_didanai_rp"] for r in rows), "dana_realisasi": sum(r["realisasi_rp"] for r in rows),
        "realisasi_dalam_rentang": len(within), "rata_rata_pengerjaan_hari": round(sum(days) / len(days)) if days else 0,
        "disurvei": sum(r["disurvei_sampel"] == "ya" for r in rows),
    }
    return {"ringkasan": summary, "baris": rows}


@router.get("/funder/reports/program")
def report_program(user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    return program_report(db, user)


@router.get("/funder/reports/program.csv")
def report_program_csv(user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    rep = program_report(db, user)
    buf = io.StringIO()
    cols = ["id_berkas", "rt", "dokumentasi", "pengajuan_diterima", "didanai", "nominal_didanai_rp", "realisasi_rp", "rentang_bawah_rp", "rentang_atas_rp", "tahap_selesai", "lama_pengerjaan_hari", "disurvei_sampel"]
    w = csv.DictWriter(buf, fieldnames=cols)
    w.writeheader()
    for r in rep["baris"]:
        w.writerow({k: ("" if r[k] is None else r[k]) for k in cols})
    return Response(buf.getvalue(), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=laporan-program.csv"})


@router.get("/funder/reports/program.pdf")
def report_program_pdf(user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    from .pdf import CSS, rp

    rep = program_report(db, user)
    s = rep["ringkasan"]
    stats = "".join(f"<tr><td>{escape(k.replace('_', ' '))}</td><td>{escape(str(rp(v) if k.startswith('dana') else v))}</td></tr>" for k, v in s.items())
    rows = "".join(
        f"<tr><td>{escape(r['id_berkas'])}</td><td>{escape(r['rt'])}</td><td>{r['didanai']}</td><td>{rp(r['nominal_didanai_rp'])}</td><td>{rp(r['realisasi_rp'])}</td><td>{r['tahap_selesai']}</td></tr>"
        for r in rep["baris"]
    )
    html = f"""<html><head><meta charset="utf-8"><style>{CSS}</style></head><body><h1>Laporan program</h1>
<table>{stats}</table><h2>Per berkas</h2>
<table><tr><th>Berkas</th><th>RT</th><th>Didanai</th><th>Nominal</th><th>Realisasi</th><th>Tahap selesai</th></tr>{rows}</table>
<p class="muted">Laporan ini menunjukkan apa yang dikerjakan pemilik dengan dananya, bukan keputusan layak atau tidak.</p></body></html>"""
    try:
        from weasyprint import HTML

        pdf = HTML(string=html).write_pdf()
    except (ImportError, OSError):
        raise HTTPException(501, "Pembuat PDF belum tersedia di server ini")
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": "inline; filename=laporan-program.pdf"})


@router.get("/funder/reports/homes/{home_id}")
def report_home(home_id: int, user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    home = home_access(db, home_id, user)
    app_ = db.scalars(select(Application).where(Application.home_id == home_id, Application.funder_id == fid(user)).order_by(Application.id.desc())).first()
    rep = _home_report(db, home, app_)
    stages = []
    for s in home.plan.stages if home.plan else []:
        ph = db.scalars(select(Photo).where(Photo.stage_id == s.id).order_by(Photo.id)).all()
        stages.append({
            "order": s.order, "nama": s.name, "status": s.status, "bawah": s.cost_low, "atas": s.cost_high, "realisasi": s.actual_cost,
            "foto_sebelum": next((p.id for p in ph if p.kind == "sebelum"), None), "foto_sesudah": next((p.id for p in ph if p.kind == "sesudah"), None),
        })
    vers = db.scalars(select(HomeVersion).where(HomeVersion.home_id == home_id).order_by(HomeVersion.v.desc()).limit(1)).all()
    return {**rep, "tahap": stages, "versi_terbaru": [version_out(v) for v in vers]}


class SurveyIn(BaseModel):
    done: bool = True


@router.post("/funder/applications/{app_id}/survey")
def mark_survey(app_id: int, body: SurveyIn, user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    a = db.get(Application, app_id)
    if not a or a.funder_id != fid(user):
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    a.surveyed = body.done
    db.commit()
    return {"ok": True, "disurvei": a.surveyed}


def org_of(db: Session, user: User) -> Organization:
    org = db.get(Organization, user.org_id) if user.org_id else None
    if not org:
        raise HTTPException(404, "Lembaga tidak ditemukan")
    return org


def member_out(u: User):
    return {"id": u.id, "nama": u.name, "email": u.email, "peran_staf": u.staff_role or "admin", "status": "Diundang" if u.password_hash is None else ("Aktif" if u.active else "Nonaktif")}


@router.get("/funder/org")
def get_org(user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    org = org_of(db, user)
    members = db.scalars(select(User).where(User.org_id == org.id).order_by(User.id)).all()
    return {"nama": org.name, "anggota": [member_out(u) for u in members], "pengaturan": org.settings, "saya": member_out(user)}


class OrgSettingsIn(BaseModel):
    pemilik_menjawab: bool
    versi_baru: bool
    ringkasan_mingguan: bool


@router.put("/funder/org/settings")
def put_org_settings(body: OrgSettingsIn, user: User = Depends(require_admin), db: Session = Depends(get_db)):
    org = org_of(db, user)
    org.settings = {**(org.settings or {}), "notifikasi": body.model_dump()}
    db.commit()
    return org.settings


class InviteIn(BaseModel):
    email: str
    name: str
    peran: str = Field(pattern="^(admin|peninjau)$")


class AcceptIn(BaseModel):
    token: str
    password: str = Field(min_length=6)


def _hash_token(t: str) -> str:
    return hashlib.sha256(t.encode()).hexdigest()


@router.post("/funder/org/invite", status_code=201)
def invite(body: InviteIn, user: User = Depends(require_admin), db: Session = Depends(get_db)):
    org = org_of(db, user)
    if db.scalar(select(User).where(User.email == body.email.lower())):
        raise HTTPException(409, "Email sudah terdaftar")
    token = secrets.token_urlsafe(24)
    u = User(
        email=body.email.lower(), name=body.name, role="pendana", org=org.name, org_id=org.id, staff_role=body.peran,
        acting_id=fid(user), invite_hash=_hash_token(token), invite_expires=utcnow() + timedelta(days=7),
    )
    db.add(u)
    db.commit()
    import os

    out = member_out(u)
    if os.getenv("TAPAK_ENV") != "production":
        out["invite_token"] = token
    return out


@router.post("/auth/invite/accept")
def accept_invite(body: AcceptIn, db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.invite_hash == _hash_token(body.token)))
    if not u or not u.invite_expires or aware(u.invite_expires) < utcnow():
        raise HTTPException(400, "Undangan tidak valid atau kedaluwarsa")
    u.password_hash, u.invite_hash, u.invite_expires = hash_password(body.password), None, None
    db.commit()
    return {"token": make_token(u.id), "user": user_out(u)}


@router.delete("/funder/org/members/{uid}")
def remove_member(uid: int, user: User = Depends(require_admin), db: Session = Depends(get_db)):
    u = db.get(User, uid)
    if not u or u.org_id != user.org_id:
        raise HTTPException(404, "Anggota tidak ditemukan")
    if u.id == user.id or u.id == fid(user):
        raise HTTPException(409, "Admin utama tidak bisa dinonaktifkan")
    u.active = False
    db.commit()
    return {"ok": True}


class RegionIn(BaseModel):
    kelurahan: str = Field(pattern="^[A-Z]{2}$")
    rw: int = Field(ge=1, le=99)
    rt: int = Field(ge=1, le=99)
    nama: str


@router.post("/regions", status_code=201)
def create_region(body: RegionIn, user: User = Depends(require_role("pendamping", "pendana")), db: Session = Depends(get_db)):
    if user.role == "pendana" and (user.staff_role or "admin") != "admin":
        raise HTTPException(403, "Hanya admin lembaga yang boleh membuat wilayah")
    code = f"{body.kelurahan}-{body.rw:02d}-RT{body.rt:02d}"
    if db.scalar(select(Region).where(Region.code == code)):
        raise HTTPException(409, "Kode wilayah sudah ada")
    r = Region(code=code, name=body.nama, created_by=user.id)
    db.add(r)
    db.commit()
    return {"kode": r.code, "nama": r.name}


@router.get("/regions")
def list_regions(_: User = Depends(require_role("pendamping", "pendana")), db: Session = Depends(get_db)):
    rows = db.scalars(select(Region).order_by(Region.code)).all()
    counts = {}
    for h in db.scalars(select(Home)).all():
        if h.region_code:
            counts[h.region_code] = counts.get(h.region_code, 0) + 1
    return [{"kode": r.code, "nama": r.name, "jumlah_rumah": counts.get(r.code, 0)} for r in rows]


@router.get("/regions/{kode}/qr.svg")
def region_qr(kode: str, _: User = Depends(require_role("pendamping", "pendana")), db: Session = Depends(get_db)):
    import qrcode
    import qrcode.image.svg

    r = db.scalar(select(Region).where(Region.code == kode.upper()))
    if not r:
        raise HTTPException(404, "Kode wilayah tidak dikenal")
    buf = io.BytesIO()
    qrcode.make(r.code, image_factory=qrcode.image.svg.SvgPathImage).save(buf)
    return Response(buf.getvalue(), media_type="image/svg+xml")
