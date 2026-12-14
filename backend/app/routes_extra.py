import asyncio
import hashlib
import hmac
import os
import re
import secrets
import uuid
from datetime import timedelta
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import ai_client, dana, pricing
from .config import template_rab
from .db import get_db
from .main import (
    CONSENT_DAYS,
    OWNER_ROLES,
    UPLOAD_DIR,
    active_consent,
    aware,
    home_access,
    home_summary,
    own_home,
    save_upload,
    stage_out,
    user_out,
    utcnow,
)
from .models import (
    AccessLog,
    Application,
    Consent,
    AiCheck,
    Disbursement,
    Home,
    HomeDocument,
    Photo,
    Inspection,
    Otp,
    Program,
    Receipt,
    Region,
    Stage,
    UpdateRequest,
    User,
)
from .notify import add_version, notify, notify_funders_of_home
from .security import SECRET, current_user, fid, make_token, require_admin, require_role

router = APIRouter(prefix="/api/v1")

REGION_RE = re.compile(r"^[A-Z]{2}-\d{2}-[A-Z]{2}\d{2}$")
OTP_TTL = timedelta(minutes=5)
OTP_MAX_ATTEMPTS = 5
FINAL = ("didanai", "ditolak")


def log(db: Session, home_id: int, user: User, action: str):
    db.add(AccessLog(home_id=home_id, user_id=user.id, action=action))


def norm_phone(raw: str) -> str:
    digits = re.sub(r"\D", "", raw)
    if digits.startswith("0"):
        digits = "62" + digits[1:]
    if not digits.startswith("62") or not 10 <= len(digits) <= 15:
        raise HTTPException(422, "Nomor telepon tidak valid")
    return "+" + digits


def hash_code(phone: str, code: str) -> str:
    return hmac.new(SECRET, f"{phone}:{code}".encode(), hashlib.sha256).hexdigest()


def issue_otp(db: Session, phone: str) -> dict:
    last = db.scalars(select(Otp).where(Otp.phone == phone).order_by(Otp.id.desc())).first()
    if last and (utcnow() - aware(last.created_at)).total_seconds() < 60:
        raise HTTPException(429, "Tunggu 1 menit sebelum meminta kode lagi")
    code = f"{secrets.randbelow(10**6):06d}"
    db.add(Otp(phone=phone, code_hash=hash_code(phone, code), expires_at=utcnow() + OTP_TTL))
    db.commit()
    out = {"sent": True, "berlaku_menit": 5}
    if os.getenv("TAPAK_ENV") != "production":
        out["dev_code"] = code
    return out


class RegionIn(BaseModel):
    kode: str


class OtpRequestIn(BaseModel):
    phone: str
    kode: str | None = None


class OtpVerifyIn(BaseModel):
    phone: str
    code: str = Field(min_length=6, max_length=6)
    name: str | None = None


@router.post("/auth/region")
def check_region(body: RegionIn, db: Session = Depends(get_db)):
    code = body.kode.strip().upper()
    region = db.scalar(select(Region).where(Region.code == code)) if REGION_RE.match(code) else None
    if not region:
        raise HTTPException(404, "Kode wilayah tidak dikenal")
    return {"kode": region.code, "nama": region.name}


@router.post("/auth/otp/request")
def otp_request(body: OtpRequestIn, db: Session = Depends(get_db)):
    if body.kode:
        check_region(RegionIn(kode=body.kode), db)
    return issue_otp(db, norm_phone(body.phone))


@router.post("/auth/otp/verify")
def otp_verify(body: OtpVerifyIn, db: Session = Depends(get_db)):
    phone = norm_phone(body.phone)
    otp = db.scalars(select(Otp).where(Otp.phone == phone, Otp.used.is_(False)).order_by(Otp.id.desc())).first()
    if not otp or aware(otp.expires_at) < utcnow():
        raise HTTPException(400, "Kode kedaluwarsa, minta kode baru")
    if otp.attempts >= OTP_MAX_ATTEMPTS:
        raise HTTPException(429, "Terlalu banyak percobaan, minta kode baru")
    otp.attempts += 1
    if not hmac.compare_digest(otp.code_hash, hash_code(phone, body.code)):
        db.commit()
        raise HTTPException(400, "Kode salah")
    otp.used = True
    user = db.scalar(select(User).where(User.phone == phone))
    if not user:
        user = User(phone=phone, name=body.name or "Pemilik", role="pemilik")
        db.add(user)
    elif user.role != "pemilik":
        db.commit()
        raise HTTPException(403, "Nomor ini terdaftar sebagai peran lain, masuk dengan email")
    db.commit()
    return {"token": make_token(user.id), "user": user_out(user)}


class HelperHomeIn(BaseModel):
    owner_phone: str
    owner_name: str
    label: str
    address: str
    rt_rw: str | None = None
    region_code: str | None = None
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    accuracy_m: float = Field(default=0, ge=0)


class DataConsentIn(BaseModel):
    menyusun_berkas_dan_rencana: bool
    lokasi_foto: bool = False
    dibantu_pendamping: bool = False
    dipakai_untuk_penelitian_anonim: bool = False
    dibacakan_oleh: str | None = None
    versi_teks: str = "consent-v1.0"


@router.post("/helper/homes", status_code=201)
def helper_create_home(body: HelperHomeIn, user: User = Depends(require_role("pendamping")), db: Session = Depends(get_db)):
    phone = norm_phone(body.owner_phone)
    if body.region_code:
        check_region(RegionIn(kode=body.region_code), db)
    owner = db.scalar(select(User).where(User.phone == phone))
    if owner and owner.role != "pemilik":
        raise HTTPException(409, "Nomor ini terdaftar sebagai peran lain")
    if not owner:
        owner = User(phone=phone, name=body.owner_name, role="pemilik", region_code=body.region_code)
        db.add(owner)
        db.flush()
    home = Home(
        owner_id=owner.id, helper_id=user.id, code=f"TPK-{uuid.uuid4().hex[:6].upper()}",
        label=body.label, address=body.address, rt_rw=body.rt_rw, region_code=body.region_code,
        lat=body.lat, lng=body.lng, accuracy_m=body.accuracy_m,
    )
    db.add(home)
    db.flush()
    log(db, home.id, user, "mode pendamping aktif")
    db.commit()
    return home_summary(home)


@router.get("/helper/homes")
def helper_homes(user: User = Depends(require_role("pendamping")), db: Session = Depends(get_db)):
    homes = db.scalars(select(Home).where(Home.helper_id == user.id).order_by(Home.id.desc())).all()
    return [
        {**home_summary(h), "status": "Sudah dicek" if h.plan else "Terdata", "diserahkan": h.handed_over_at is not None}
        for h in homes
    ]


@router.put("/homes/{home_id}/data-consent")
def put_data_consent(home_id: int, body: DataConsentIn, user: User = Depends(require_role(*OWNER_ROLES)), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    data = body.model_dump()
    home.data_consent = {
        "persetujuan": {k: data[k] for k in ("menyusun_berkas_dan_rencana", "lokasi_foto", "dibantu_pendamping", "dipakai_untuk_penelitian_anonim")},
        "dibacakan_oleh": data["dibacakan_oleh"],
        "versi_teks": data["versi_teks"],
        "waktu": utcnow().isoformat(),
    }
    log(db, home.id, user, f"persetujuan data {data['versi_teks']}")
    db.commit()
    return home.data_consent


@router.post("/helper/homes/{home_id}/handover")
def handover(home_id: int, user: User = Depends(require_role("pendamping")), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    owner = db.get(User, home.owner_id)
    out = issue_otp(db, owner.phone)
    home.handed_over_at = utcnow()
    notify(db, owner.id, "Berkas kamu sudah disiapkan pendamping. Masuk dengan kode SMS untuk mengambilnya.", channel="SMS")
    log(db, home.id, user, "menyerahkan ke pemilik")
    db.commit()
    return {**out, "telepon_pemilik": owner.phone, "masuk_dengan": "Kode SMS"}


@router.delete("/homes/{home_id}/helper")
def revoke_helper(home_id: int, user: User = Depends(require_role("pemilik")), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    home.helper_id = None
    log(db, home.id, user, "mencabut akses pendamping")
    db.commit()
    return {"ok": True}


@router.get("/funders")
def list_funders(_: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.execute(select(User, Program).join(Program, Program.funder_id == User.id)).all()
    return [{"id": u.id, "lembaga": u.org or u.name, "program": p.name, "jenis": p.jenis, "plafon": p.ceiling, "pekerjaan": p.covered_work} for u, p in rows]


class RequestIn(BaseModel):
    home_id: int
    minta: str = Field(min_length=3, max_length=200)


class AnswerIn(BaseModel):
    approve: bool
    ask_helper: bool = False


def request_out(r: UpdateRequest, db: Session):
    funder = db.get(User, r.funder_id)
    home = db.get(Home, r.home_id)
    return {
        "id": r.id, "home_id": r.home_id, "kode": home.code, "lembaga": funder.org or funder.name,
        "minta": r.minta, "status": r.status, "helper_check": r.helper_check,
        "dikirim": r.created_at, "dijawab": r.answered_at,
    }


@router.post("/funder/requests", status_code=201)
def create_request(body: RequestIn, user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    home_access(db, body.home_id, user)
    req = UpdateRequest(home_id=body.home_id, funder_id=fid(user), minta=body.minta)
    db.add(req)
    log(db, body.home_id, user, f"meminta pembaruan: {body.minta}")
    home = db.get(Home, body.home_id)
    notify(db, home.owner_id, f"{user.org or user.name} meminta pembaruan: {body.minta}.")
    db.commit()
    return request_out(req, db)


@router.get("/funder/requests")
def funder_requests(user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    rows = db.scalars(select(UpdateRequest).where(UpdateRequest.funder_id == fid(user)).order_by(UpdateRequest.id.desc())).all()
    return [request_out(r, db) for r in rows]


@router.get("/requests")
def owner_requests(user: User = Depends(require_role("pemilik")), db: Session = Depends(get_db)):
    ids = [h.id for h in db.scalars(select(Home).where(Home.owner_id == user.id)).all()]
    if not ids:
        return []
    rows = db.scalars(select(UpdateRequest).where(UpdateRequest.home_id.in_(ids)).order_by(UpdateRequest.id.desc())).all()
    return [request_out(r, db) for r in rows]


@router.post("/requests/{request_id}/answer")
def answer_request(request_id: int, body: AnswerIn, user: User = Depends(require_role("pemilik")), db: Session = Depends(get_db)):
    req = db.get(UpdateRequest, request_id)
    if not req:
        raise HTTPException(404, "Permintaan tidak ditemukan")
    home = own_home(db, req.home_id, user)
    if req.status != "menunggu":
        raise HTTPException(409, "Permintaan sudah dijawab")
    req.status = "disetujui" if body.approve else "ditolak"
    req.answered_at = utcnow()
    if body.approve and body.ask_helper:
        if not home.helper_id:
            raise HTTPException(409, "Rumah ini belum punya pendamping")
        req.helper_check = "diminta"
        notify(db, home.helper_id, f"Berkas {home.code} butuh pembaruan: {req.minta}.")
    notify(db, req.funder_id, f"Pemilik {req.status} permintaan pembaruan untuk {home.code}.", "pemilik_menjawab")
    log(db, home.id, user, f"{req.status} permintaan pembaruan")
    db.commit()
    return request_out(req, db)


@router.get("/helper/checks")
def helper_checks(user: User = Depends(require_role("pendamping")), db: Session = Depends(get_db)):
    ids = [h.id for h in db.scalars(select(Home).where(Home.helper_id == user.id)).all()]
    if not ids:
        return []
    rows = db.scalars(select(UpdateRequest).where(UpdateRequest.home_id.in_(ids), UpdateRequest.helper_check == "diminta")).all()
    return [request_out(r, db) for r in rows]


@router.post("/helper/checks/{request_id}/done")
def helper_check_done(request_id: int, user: User = Depends(require_role("pendamping")), db: Session = Depends(get_db)):
    req = db.get(UpdateRequest, request_id)
    if not req or req.helper_check != "diminta":
        raise HTTPException(404, "Pengecekan tidak ditemukan")
    own_home(db, req.home_id, user)
    req.helper_check = "selesai"
    db.commit()
    return request_out(req, db)


class QA(BaseModel):
    cek: str
    jawaban: str


class InspectionIn(BaseModel):
    stage_id: int | None = None
    inspector_name: str
    inspector_role: str = "tukang lokal"
    pertanyaan: list[QA]
    perlu_ahli: bool = False
    catatan_dampak: str | None = None
    rab_override: dict[str, dict[str, float]] | None = None


def inspection_out(i: Inspection):
    return {
        "id": i.id, "stage_id": i.stage_id, "pemeriksa": {"nama": i.inspector_name, "peran": i.inspector_role},
        "pertanyaan": i.questions, "perlu_ahli": i.needs_expert, "dampak_ke_rab": i.impact_note,
        "rab_override": i.rab_override, "waktu": i.created_at,
    }


def reprice_stage(db: Session, stage: Stage, home: Home):
    tpl = next((t for t in template_rab() if t["nama"] == stage.name), None)
    if not tpl:
        return
    merged = pricing.roof_override(home.profile["panjang_m"], home.profile["lebar_m"], stage.name) if home.profile else {}
    for ins in db.scalars(select(Inspection).where(Inspection.stage_id == stage.id).order_by(Inspection.id)):
        merged.update(ins.rab_override or {})
    res = pricing.compute_stage({**tpl, "kelompok": stage.group}, merged)
    stage.lines, stage.cost_low, stage.cost_high = res["baris"], res["bawah"], res["atas"]
    plan = stage.plan
    plan.total_low = sum(s.cost_low for s in plan.stages)
    plan.total_high = sum(s.cost_high for s in plan.stages)


@router.post("/homes/{home_id}/inspections", status_code=201)
def add_inspection(home_id: int, body: InspectionIn, user: User = Depends(require_role("pemeriksa", "pendamping")), db: Session = Depends(get_db)):
    home = home_access(db, home_id, user, log=True)
    stage = None
    if body.stage_id:
        stage = db.get(Stage, body.stage_id)
        if not stage or not home.plan or stage.plan_id != home.plan.id:
            raise HTTPException(404, "Tahap tidak ditemukan di rumah ini")
    if body.rab_override:
        if not stage:
            raise HTTPException(422, "rab_override butuh stage_id")
        known = {l["kode"] for l in stage.lines}
        for code, v in body.rab_override.items():
            if code not in known:
                raise HTTPException(422, f"Kode {code} tidak ada di tahap ini")
            if v.get("vol_bawah", 0) < 0 or v.get("vol_atas", 0) < v.get("vol_bawah", 0):
                raise HTTPException(422, "Volume tidak valid")
    ins = Inspection(
        home_id=home_id, stage_id=body.stage_id, entered_by=user.id, inspector_name=body.inspector_name,
        inspector_role=body.inspector_role, questions=[q.model_dump() for q in body.pertanyaan],
        needs_expert=body.perlu_ahli, impact_note=body.catatan_dampak, rab_override=body.rab_override,
    )
    db.add(ins)
    db.flush()
    if stage and body.rab_override and stage.status == "belum":
        reprice_stage(db, stage, home)
    log(db, home_id, user, f"mengisi pemeriksaan: {body.inspector_name}")
    db.commit()
    return inspection_out(ins)


@router.get("/homes/{home_id}/inspections")
def list_inspections(home_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    home_access(db, home_id, user)
    rows = db.scalars(select(Inspection).where(Inspection.home_id == home_id).order_by(Inspection.id)).all()
    return [inspection_out(i) for i in rows]


@router.get("/inspector/homes")
def inspector_homes(user: User = Depends(require_role("pemeriksa")), db: Session = Depends(get_db)):
    from .models import Assessment

    out = []
    for c in db.scalars(select(Consent).where(Consent.funder_id == fid(user))):
        if c.revoked_at is not None or aware(c.expires_at) <= utcnow():
            continue
        home = db.get(Home, c.home_id)
        a = db.scalars(select(Assessment).where(Assessment.home_id == home.id).order_by(Assessment.id.desc())).first()
        s = home_summary(home)
        s.pop("address"), s.pop("label")
        out.append({**s, "perlu_cek_tukang": bool(a and a.needs_site_check)})
    return out


class MatchQuery(BaseModel):
    tabungan_bulanan: int = 250_000


@router.get("/homes/{home_id}/matches")
def matches(home_id: int, tabungan_bulanan: int = 250_000, user: User = Depends(require_role(*OWNER_ROLES)), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    if not home.plan:
        raise HTTPException(404, "Rumah belum punya rencana")
    status_tanah = ((home.profile or {}).get("status_tanah") or "").lower()
    out = []
    for prog, funder in db.execute(select(Program, User).join(User, User.id == Program.funder_id)).all():
        needs_cert = prog.butuh_sertifikat and "sertifikat" not in status_tanah
        if needs_cert and prog.jenis == "kredit":
            continue
        covered = [s for s in home.plan.stages if dana.covered_by_program(s.name, prog.covered_work)]
        rest = sum(s.cost_high for s in home.plan.stages if s not in covered)
        months = dana.months_to_save(rest, tabungan_bulanan)
        out.append({
            "funder_id": funder.id, "lembaga": funder.org or funder.name, "program": prog.name, "jenis": prog.jenis,
            "plafon": prog.ceiling, "tahap_ditanggung": [s.order for s in covered],
            "tahap_tidak_ditanggung": [s.order for s in home.plan.stages if s not in covered],
            "sisa_atas": rest, "bulan_menabung": None if months == float("inf") else months,
            "perlu_cek": ["status tanah"] if needs_cert else [], "cocok": bool(covered) and not needs_cert,
        })
    return out


class BagikanIn(BaseModel):
    kondisiFoto: bool
    rencana: bool
    tanahTabungan: bool = False


class ApplyIn(BaseModel):
    funder_id: int
    stage_orders: list[int] = Field(min_length=1)
    bagikan: BagikanIn


def disb_out(d: Disbursement, verified: list[int]):
    return {
        "id": d.id, "ke": d.ke, "tahap": d.stage_order, "nominal": d.amount, "syarat": d.condition,
        "status": d.status, "siap": d.status == "menunggu" and dana.can_disburse(d.condition == "langsung", d.stage_order, verified),
        "diterima": d.received_amount, "tanggal": d.received_on,
    }


def app_out(a: Application, db: Session, funder_view: bool = False):
    home = db.get(Home, a.home_id)
    verified = [s.order for s in home.plan.stages if s.status == "terverifikasi"] if home.plan else []
    photos_ok = len([p for p in home.photos if p.stage_id is None and p.location_ok and p.time_ok and p.quality_ok])
    funder = db.get(User, a.funder_id)
    out = {
        "id": a.id, "home_id": a.home_id, "kode": home.code, "rt_rw": home.rt_rw, "lembaga": funder.org or funder.name,
        "stage_orders": a.stage_orders, "diminta_bawah": a.requested_low, "diminta_atas": a.requested_high,
        "bagikan": a.shared, "status": a.status, "catatan": a.note, "diajukan": a.created_at, "diputuskan": a.decided_at,
        "kelengkapan": {"foto": photos_ok >= 2, "rencana": home.plan is not None},
        "total_didanai": a.decided_total, "dasar": a.decision_basis, "tahap_tidak_didanai": a.not_funded or [],
        "termin": [disb_out(d, verified) for d in a.disbursements],
    }
    if not funder_view:
        out.pop("kelengkapan")
    return out


@router.post("/homes/{home_id}/applications", status_code=201)
def apply(home_id: int, body: ApplyIn, user: User = Depends(require_role("pemilik")), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    if not (body.bagikan.kondisiFoto and body.bagikan.rencana):
        raise HTTPException(422, "Berkas kondisi dan rencana wajib dibagikan untuk mengajukan")
    if not home.plan:
        raise HTTPException(404, "Rumah belum punya rencana")
    funder = db.get(User, body.funder_id)
    if not funder or funder.role != "pendana" or not db.scalar(select(Program).where(Program.funder_id == funder.id)):
        raise HTTPException(404, "Lembaga tidak ditemukan")
    stages = [s for s in home.plan.stages if s.order in set(body.stage_orders)]
    if len(stages) != len(set(body.stage_orders)):
        raise HTTPException(422, "Ada tahap yang tidak ada di rencana")
    open_app = db.scalar(select(Application).where(Application.home_id == home_id, Application.funder_id == funder.id, Application.status.notin_(FINAL)))
    if open_app:
        raise HTTPException(409, "Sudah ada pengajuan yang berjalan ke lembaga ini")
    if not active_consent(db, home_id, funder.id):
        db.add(Consent(home_id=home_id, funder_id=funder.id, expires_at=utcnow() + timedelta(days=CONSENT_DAYS)))
    app_ = Application(
        home_id=home_id, funder_id=funder.id, stage_orders=sorted(body.stage_orders), shared=body.bagikan.model_dump(),
        requested_low=sum(s.cost_low for s in stages), requested_high=sum(s.cost_high for s in stages),
    )
    db.add(app_)
    log(db, home_id, user, f"mengajukan ke {funder.org or funder.name}")
    notify(db, fid(funder), f"Berkas baru {home.code} masuk ke antrean pengajuan.", "versi_baru")
    db.commit()
    return app_out(app_, db)


@router.get("/homes/{home_id}/applications")
def home_applications(home_id: int, user: User = Depends(require_role(*OWNER_ROLES)), db: Session = Depends(get_db)):
    own_home(db, home_id, user)
    rows = db.scalars(select(Application).where(Application.home_id == home_id).order_by(Application.id.desc())).all()
    return [app_out(a, db) for a in rows]


def funder_app(db: Session, app_id: int, user: User) -> Application:
    a = db.get(Application, app_id)
    if not a or a.funder_id != fid(user):
        raise HTTPException(404, "Pengajuan tidak ditemukan")
    home_access(db, a.home_id, user)
    return a


@router.get("/funder/applications")
def funder_applications(user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    rows = db.scalars(select(Application).where(Application.funder_id == fid(user)).order_by(Application.id.desc())).all()
    return [app_out(a, db, funder_view=True) for a in rows if active_consent(db, a.home_id, fid(user))]


class StatusIn(BaseModel):
    status: str = Field(pattern="^(ditinjau|perlu_kelengkapan)$")
    note: str | None = None


class TerminIn(BaseModel):
    tahap: int
    nominal: int = Field(gt=0)
    syarat: str = Field(pattern="^(langsung|setelah_tahap_sebelumnya)$")


class NotFundedIn(BaseModel):
    tahap: int
    alasan: str


class DecisionIn(BaseModel):
    termin: list[TerminIn] = []
    tidak_didanai: list[NotFundedIn] = []
    dasar: str | None = None
    alasan_tolak: str | None = None


@router.post("/funder/applications/{app_id}/status")
def set_app_status(app_id: int, body: StatusIn, user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    a = funder_app(db, app_id, user)
    if a.status in FINAL:
        raise HTTPException(409, "Pengajuan sudah diputuskan")
    if body.status == "perlu_kelengkapan" and not body.note:
        raise HTTPException(422, "Catatan kelengkapan wajib diisi")
    a.status, a.note = body.status, body.note
    log(db, a.home_id, user, f"status pengajuan: {body.status}")
    db.commit()
    return app_out(a, db, funder_view=True)


@router.post("/funder/applications/{app_id}/decision")
def decide(app_id: int, body: DecisionIn, user: User = Depends(require_admin), db: Session = Depends(get_db)):
    a = funder_app(db, app_id, user)
    if a.status in FINAL:
        raise HTTPException(409, "Pengajuan sudah diputuskan")
    prog = db.scalar(select(Program).where(Program.funder_id == fid(user)))
    if not body.termin:
        if not body.alasan_tolak:
            raise HTTPException(422, "Alasan penolakan wajib diisi")
        a.status, a.note = "ditolak", body.alasan_tolak
    else:
        if not prog:
            raise HTTPException(404, "Program belum diatur")
        orders = [t.tahap for t in body.termin]
        if len(set(orders)) != len(orders) or not set(orders) <= set(a.stage_orders):
            raise HTTPException(422, "Tahap pada termin harus unik dan termasuk dalam pengajuan")
        nf = [n.tahap for n in body.tidak_didanai]
        if set(nf) & set(orders) or not set(nf) <= set(a.stage_orders):
            raise HTTPException(422, "Tahap tidak didanai tidak valid")
        total = sum(t.nominal for t in body.termin)
        if total > prog.ceiling:
            raise HTTPException(422, f"Total melebihi plafon program ({prog.ceiling})")
        a.disbursements = [
            Disbursement(ke=i + 1, stage_order=t.tahap, amount=t.nominal, condition=t.syarat)
            for i, t in enumerate(sorted(body.termin, key=lambda x: x.tahap))
        ]
        a.status, a.decided_total, a.decision_basis = "didanai", total, body.dasar
        a.not_funded = [n.model_dump() for n in body.tidak_didanai]
    a.decided_by, a.decided_at = user.id, utcnow()
    owner_id = db.get(Home, a.home_id).owner_id
    if a.status == "didanai":
        notify(db, owner_id, f"Selamat, berkas kamu didanai {user.org or 'lembaga'} Rp{a.decided_total:,}.".replace(",", "."))
    else:
        notify(db, owner_id, f"Pengajuan kamu ditolak: {a.note}.")
    log(db, a.home_id, user, f"keputusan pendanaan: {a.status}")
    db.commit()
    return app_out(a, db, funder_view=True)


@router.post("/disbursements/{disb_id}/received")
async def received(
    disb_id: int,
    nominal: int = Form(..., gt=0),
    tanggal: str = Form(...),
    file: UploadFile = File(...),
    user: User = Depends(require_role(*OWNER_ROLES)),
    db: Session = Depends(get_db),
):
    d = db.get(Disbursement, disb_id)
    if not d:
        raise HTTPException(404, "Pencairan tidak ditemukan")
    a = d.application
    home = own_home(db, a.home_id, user)
    verified = [s.order for s in home.plan.stages if s.status == "terverifikasi"] if home.plan else []
    if d.status != "menunggu":
        raise HTTPException(409, "Pencairan sudah dicatat")
    if not dana.can_disburse(d.condition == "langsung", d.stage_order, verified):
        raise HTTPException(409, "Syarat pencairan belum terpenuhi: tahap sebelumnya belum disetujui")
    path, _ = await save_upload(file, check_brightness=False)
    d.status, d.received_amount, d.received_on, d.proof_path, d.received_at = "diterima", nominal, tanggal, path, utcnow()
    notify(db, a.funder_id, f"Pemilik {home.code} mencatat dana diterima, pencairan {d.ke}.")
    log(db, home.id, user, f"mencatat dana diterima, pencairan {d.ke}")
    db.commit()
    return disb_out(d, verified)


def shop_offers(stage: Stage) -> list[dict]:
    n = min(len(pricing.find_price(l["kode"])["toko"]) for l in stage.lines)
    return [
        {"toko": i + 1, "total": sum(round(l["vol_atas"] * pricing.find_price(l["kode"])["toko"][i]) for l in stage.lines)}
        for i in range(n)
    ]


def stage_for(db: Session, stage_id: int) -> Stage:
    stage = db.get(Stage, stage_id)
    if not stage:
        raise HTTPException(404, "Tahap tidak ditemukan")
    return stage


@router.get("/stages/{stage_id}/belanja")
def shopping(stage_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    stage = stage_for(db, stage_id)
    home_access(db, stage.plan.home_id, user)
    return {"tahap": stage_out(stage), "toko": shop_offers(stage), "dasar": "volume atas × harga tiap toko"}


@router.post("/stages/{stage_id}/receipt/scan")
async def scan_receipt(
    stage_id: int,
    file: UploadFile = File(...),
    user: User = Depends(require_role(*OWNER_ROLES)),
    db: Session = Depends(get_db),
):
    """Baca nota dengan AI untuk mengisi formulir. Hasil hanya usulan: pemilik memeriksa dan mengirimkan nota lewat /receipt."""
    stage = stage_for(db, stage_id)
    own_home(db, stage.plan.home_id, user)
    if not ai_client.aktif():
        raise HTTPException(503, "Pembacaan nota otomatis belum aktif. Isi total nota secara manual.")
    data = await file.read()
    if not data or len(data) > 8 * 1024 * 1024:
        raise HTTPException(413, "Ukuran gambar maksimal 8 MB")
    try:
        out = await asyncio.to_thread(ai_client.baca_dokumen, data, "nota")
    except Exception:
        raise HTTPException(503, "Pembacaan nota gagal. Isi total nota secara manual.") from None
    d = out["data"]
    return {"terbaca": out["terbaca"], "toko_nama": d.get("toko"), "tanggal": d.get("tanggal"), "total_nota": d.get("total"),
            "peringatan": out["peringatan"], "perlu_tinjau": out["perlu_tinjau"]}


@router.post("/stages/{stage_id}/receipt", status_code=201)
async def add_receipt(
    stage_id: int,
    toko: int = Form(..., ge=1),
    total_nota: int = Form(..., gt=0),
    file: UploadFile = File(...),
    user: User = Depends(require_role(*OWNER_ROLES)),
    db: Session = Depends(get_db),
):
    stage = stage_for(db, stage_id)
    home = own_home(db, stage.plan.home_id, user)
    offers = shop_offers(stage)
    offer = next((o["total"] for o in offers if o["toko"] == toko), None)
    if offer is None:
        raise HTTPException(422, "Toko tidak ada di tabel harga")
    path, _ = await save_upload(file, check_brightness=False)
    r = Receipt(stage_id=stage_id, shop=toko, total_receipt=total_nota, offer_total=offer, path=path)
    db.add(r)
    log(db, home.id, user, f"mengunggah nota tahap {stage.order}")
    db.commit()
    return receipt_out(r)


def receipt_out(r: Receipt):
    diff = abs(r.total_receipt - r.offer_total)
    return {"id": r.id, "toko": r.shop, "total_nota": r.total_receipt, "penawaran": r.offer_total, "selisih": diff, "cocok": diff == 0, "waktu": r.created_at}


@router.get("/stages/{stage_id}/receipts")
def list_receipts(stage_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    stage = stage_for(db, stage_id)
    home_access(db, stage.plan.home_id, user)
    return [receipt_out(r) for r in db.scalars(select(Receipt).where(Receipt.stage_id == stage_id).order_by(Receipt.id))]


@router.get("/funder/access-log")
def funder_access_log(user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    ids = [c.home_id for c in db.scalars(select(Consent).where(Consent.funder_id == fid(user))) if active_consent(db, c.home_id, fid(user))]
    if not ids:
        return []
    logs = db.scalars(select(AccessLog).where(AccessLog.home_id.in_(ids)).order_by(AccessLog.id.desc()).limit(200)).all()
    users = {u.id: u for u in db.scalars(select(User).where(User.id.in_({l.user_id for l in logs}))).all()}
    codes = {h.id: h.code for h in db.scalars(select(Home).where(Home.id.in_(ids))).all()}
    return [
        {"waktu": l.at, "pelaku": users[l.user_id].org or users[l.user_id].name, "peran": users[l.user_id].role, "aksi": l.action, "objek": codes[l.home_id]}
        for l in logs
    ]


DOKUMEN_JENIS = ("surat_keterangan", "status_tanah", "bukti_transfer")


@router.get("/stages/{stage_id}/ai-check")
def stage_ai_check(stage_id: int, user: User = Depends(require_role("pendana", "pemeriksa")), db: Session = Depends(get_db)):
    """Saran AI atas banding sebelum-sesudah. Hanya masukan untuk peninjau; keputusan tetap di manusia."""
    stage = stage_for(db, stage_id)
    home_access(db, stage.plan.home_id, user)
    c = db.scalar(select(AiCheck).where(AiCheck.stage_id == stage.id, AiCheck.kind == "banding").order_by(AiCheck.id.desc()))
    return c.result if c else {"tersedia": False}


@router.get("/funder/stages")
def funder_stage_queue(user: User = Depends(require_role("pendana", "pemeriksa")), db: Session = Depends(get_db)):
    """Antrean tahap yang menunggu verifikasi, hanya dari berkas yang izinnya masih berlaku."""
    out = []
    rows = db.scalars(select(Stage).where(Stage.status == "diajukan").order_by(Stage.id)).all()
    for st in rows:
        hid = st.plan.home_id
        if not active_consent(db, hid, fid(user)):
            continue
        home = db.get(Home, hid)
        photos = db.scalars(select(Photo).where(Photo.stage_id == st.id).order_by(Photo.id)).all()
        ai = db.scalar(select(AiCheck).where(AiCheck.stage_id == st.id, AiCheck.kind == "banding").order_by(AiCheck.id.desc()))
        out.append({
            "stage": stage_out(st),
            "home_id": hid,
            "code": home.code,
            "photos": [{"id": p.id, "kind": p.kind, "distance_m": p.distance_m, "location_ok": p.location_ok, "time_ok": p.time_ok} for p in photos],
            "ai": ai.result if ai else {"tersedia": False},
        })
    return out


@router.post("/homes/{home_id}/documents", status_code=201)
async def upload_document(
    home_id: int,
    jenis: str = Form(...),
    file: UploadFile = File(...),
    user: User = Depends(require_role(*OWNER_ROLES)),
    db: Session = Depends(get_db),
):
    own_home(db, home_id, user)
    if jenis == "ktp":
        raise HTTPException(422, "KTP tidak diproses di sini. Serahkan langsung kepada lembaga.")
    if jenis not in DOKUMEN_JENIS:
        raise HTTPException(422, "Jenis dokumen tidak dikenal")
    path, _ = await save_upload(file, check_brightness=False)
    hasil: dict = {"tersedia": False}
    tinjau = True
    if ai_client.aktif():
        try:
            out = await asyncio.to_thread(ai_client.baca_dokumen, Path(path).read_bytes(), jenis)
            d = out.get("data") or {}
            hasil = {"tersedia": True, "terbaca": out.get("terbaca"), "peringatan": out.get("peringatan", []),
                     "jenis_terdeteksi": d.get("jenis") or d.get("jenis_dokumen")}
            tinjau = bool(out.get("perlu_tinjau", True))
        except Exception:
            hasil = {"tersedia": False}
    doc = HomeDocument(home_id=home_id, jenis=jenis, path=path, hasil=hasil, perlu_tinjau=tinjau)
    db.add(doc)
    db.commit()
    return {"id": doc.id, "jenis": jenis, "hasil": hasil, "perlu_tinjau": tinjau}


@router.get("/homes/{home_id}/documents")
def list_documents(home_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    home_access(db, home_id, user)
    docs = db.scalars(select(HomeDocument).where(HomeDocument.home_id == home_id).order_by(HomeDocument.id)).all()
    return [{"id": d.id, "jenis": d.jenis, "hasil": d.hasil, "perlu_tinjau": d.perlu_tinjau, "created_at": d.created_at} for d in docs]
