import asyncio
import csv
import io
import os
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from PIL import Image, ImageStat, UnidentifiedImageError
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import ai_client, dana, fingerprint
from .confidence import split_findings
from .config import konfig, tabel_harga
from .db import Base, SessionLocal, engine, get_db
from .geo import GeoPoint, check_location
from .models import AccessLog, AiCheck, Assessment, Consent, Disbursement, Home, Organization, Photo, PhotoPrint, Program, Region, Stage, User
from .pdf import render_berkas
from .services import AnalysisError, run_analysis, validate_ready
from .notify import add_version, notify, notify_funders_of_home
from .security import current_user, fid, hash_password, make_token, read_token, require_admin, require_role, verify_password

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
MAX_UPLOAD = 8 * 1024 * 1024
CONSENT_DAYS = 180
KLOK_TOLERANSI_DETIK = 60
OFFLINE_MAKS_DETIK = 7 * 24 * 3600
ASYNC_WORKER = os.getenv("TAPAK_WORKER") == "celery"
OWNER_ROLES = ("pemilik", "pendamping")
PHOTO_KINDS = {"depan", "atap", "dinding", "lantai", "kamar_mandi", "dapur"}


@asynccontextmanager
async def lifespan(_):
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    if engine.dialect.name == "postgresql":
        with engine.begin() as conn:
            try:
                conn.exec_driver_sql("CREATE EXTENSION IF NOT EXISTS postgis")
            except Exception:
                pass
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if not db.scalar(select(Region).limit(1)):
            db.add(Region(code="BR-01-RT05", name="RT 05 (wilayah contoh)"))
            db.commit()
        if not db.scalar(select(User).limit(1)):
            org = Organization(name="Lembaga Contoh", settings={"notifikasi": {"pemilik_menjawab": True, "versi_baru": True, "ringkasan_mingguan": False}})
            db.add(org)
            db.flush()
            db.add_all(
                [
                    User(email="pemilik@tapak.id", name="Bu Sari (contoh)", role="pemilik", password_hash=hash_password("tapak123")),
                    User(email="pendana@tapak.id", name="Petugas Contoh", role="pendana", org="Lembaga Contoh", org_id=org.id, staff_role="admin", password_hash=hash_password("tapak123")),
                    User(email="pendamping@tapak.id", name="Bu R (contoh)", role="pendamping", password_hash=hash_password("tapak123")),
                    User(email="tukang@tapak.id", name="Pak T (contoh)", role="pemeriksa", password_hash=hash_password("tapak123")),
                ]
            )
            db.flush()
            for u in db.scalars(select(User).where(User.role == "pendana")):
                u.acting_id = u.id
                db.add(Program(funder_id=u.id, name="Program Perbaikan Rumah (contoh)", ceiling=10_000_000, covered_work=["atap", "sanitasi"], jenis="hibah"))
            db.commit()
    yield


app = FastAPI(title="Tapak API", version="0.2.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
api = APIRouter(prefix="/api/v1")


def utcnow():
    return datetime.now(timezone.utc)


def aware(dt: datetime | None):
    return dt.replace(tzinfo=timezone.utc) if dt and dt.tzinfo is None else dt


class RegisterIn(BaseModel):
    email: str
    name: str
    password: str = Field(min_length=6)
    role: str = Field(pattern="^(pemilik|pendana|pendamping|pemeriksa)$")
    org: str | None = None


class LoginIn(BaseModel):
    email: str
    password: str


class HomeIn(BaseModel):
    label: str
    address: str
    rt_rw: str | None = None
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    accuracy_m: float = Field(default=0, ge=0)


class ProfileIn(BaseModel):
    penghuni: int = Field(ge=1, le=30)
    panjang_m: float = Field(gt=0, le=100)
    lebar_m: float = Field(gt=0, le=100)
    lantai: int = Field(default=1, ge=1, le=5)
    status_tanah: str = ""
    air_minum: str = ""
    air_mandi: str = ""
    jamban: str = ""
    material: list[str] = []
    tanda_rusak: list[str] = []


class ConsentIn(BaseModel):
    funder_email: str


class ReviewIn(BaseModel):
    approve: bool
    note: str | None = None
    actual_cost: int | None = Field(default=None, ge=0)


class ProgramIn(BaseModel):
    name: str
    ceiling: int = Field(ge=0)
    covered_work: list[str]
    jenis: str = "umum"
    butuh_sertifikat: bool = False


def user_out(u: User):
    return {"id": u.id, "name": u.name, "email": u.email, "role": u.role, "org": u.org}


def photo_out(p: Photo):
    return {
        "id": p.id,
        "kind": p.kind,
        "stage_id": p.stage_id,
        "taken_at": p.taken_at,
        "distance_m": p.distance_m,
        "budget_m": p.budget_m,
        "location_ok": p.location_ok,
        "time_ok": p.time_ok,
        "quality_ok": p.quality_ok,
        "offline": p.offline,
        "client_id": p.client_id,
        "valid": p.location_ok and p.time_ok and p.quality_ok,
    }


def stage_out(s: Stage):
    return {
        "id": s.id,
        "order": s.order,
        "name": s.name,
        "group": s.group,
        "lines": s.lines,
        "cost_low": s.cost_low,
        "cost_high": s.cost_high,
        "actual_cost": s.actual_cost,
        "status": s.status,
        "verified_at": s.verified_at,
        "note": s.note,
        "wajib_cek_tukang": s.group in konfig()["wajibCekTukangKelompok"],
    }


def active_consent(db: Session, home_id: int, funder_id: int):
    for c in db.scalars(select(Consent).where(Consent.home_id == home_id, Consent.funder_id == funder_id)):
        if c.revoked_at is None and aware(c.expires_at) > utcnow():
            return c
    return None


def home_access(db: Session, home_id: int, user: User, log: bool = False) -> Home:
    home = db.get(Home, home_id)
    if not home:
        raise HTTPException(404, "Rumah tidak ditemukan")
    if user.role == "pemilik" and home.owner_id == user.id:
        return home
    if user.role == "pendamping" and home.helper_id == user.id:
        return home
    if user.role in ("pendana", "pemeriksa") and active_consent(db, home_id, fid(user)):
        if log:
            db.add(AccessLog(home_id=home_id, user_id=user.id, action="lihat berkas"))
            db.commit()
        return home
    raise HTTPException(403, "Tidak ada izin akses ke berkas ini")


def own_home(db: Session, home_id: int, user: User) -> Home:
    home = db.get(Home, home_id)
    is_owner = home and home.owner_id == user.id and user.role == "pemilik"
    is_helper = home and user.role == "pendamping" and home.helper_id == user.id
    if not (is_owner or is_helper):
        raise HTTPException(404, "Rumah tidak ditemukan")
    return home


def home_summary(h: Home):
    stages = h.plan.stages if h.plan else []
    return {
        "id": h.id,
        "code": h.code,
        "label": h.label,
        "address": h.address,
        "rt_rw": h.rt_rw,
        "photo_count": len([p for p in h.photos if p.stage_id is None]),
        "total_low": h.plan.total_low if h.plan else 0,
        "total_high": h.plan.total_high if h.plan else 0,
        "stages_total": len(stages),
        "stages_verified": sum(1 for s in stages if s.status == "terverifikasi"),
    }


def findings_view(a: Assessment, viewer: User):
    buckets = split_findings(a.findings)
    if viewer.role in OWNER_ROLES:
        strip = lambda f: {"bagian": f["bagian"], "label": f["label"], "struktur": f["struktur"], "foto_id": f.get("foto_id"), "kotak": f.get("kotak")}
        return {
            "yakin": [strip(f) for f in buckets["yakin"]],
            "tanya": [strip(f) for f in buckets["tanya"]],
        }
    return buckets


def home_detail(db: Session, h: Home, viewer: User):
    latest = db.scalars(select(Assessment).where(Assessment.home_id == h.id).order_by(Assessment.id.desc())).first()
    owner = viewer.role in OWNER_ROLES
    data = {
        **home_summary(h),
        "profile": h.profile,
        "material": h.material,
        "tanda_rusak": h.tanda_rusak,
        "analysis_status": h.analysis_status,
        "analysis_error": h.analysis_error,
        "photos": [photo_out(p) for p in h.photos],
        "assessment": None
        if not latest
        else {
            "temuan": findings_view(latest, viewer),
            "kriteria": latest.criteria,
            "perlu_cek_tukang": latest.needs_site_check,
            "engine": latest.engine,
            "versi_aturan": latest.rules_version,
            "created_at": latest.created_at,
        },
        "plan": None
        if not h.plan
        else {
            "total_low": h.plan.total_low,
            "total_high": h.plan.total_high,
            "versi_harga": h.plan.price_version,
            "stages": [stage_out(s) for s in h.plan.stages],
        },
    }
    if owner:
        data["lat"], data["lng"], data["accuracy_m"] = h.lat, h.lng, h.accuracy_m
        data["helper_id"] = h.helper_id
        consents = db.scalars(select(Consent).where(Consent.home_id == h.id)).all()
        users = {u.id: u for u in db.scalars(select(User).where(User.id.in_([c.funder_id for c in consents]))).all()} if consents else {}
        data["consents"] = [
            {
                "id": c.id,
                "funder": users[c.funder_id].org or users[c.funder_id].name,
                "email": users[c.funder_id].email,
                "granted_at": c.granted_at,
                "expires_at": c.expires_at,
                "revoked_at": c.revoked_at,
                "active": c.revoked_at is None and aware(c.expires_at) > utcnow(),
            }
            for c in consents
        ]
    else:
        for k in ("address", "label"):
            data.pop(k)
    return data


@api.get("/health")
def health():
    return {"ok": True}


@api.post("/auth/register")
def register(body: RegisterIn, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == body.email.lower())):
        raise HTTPException(409, "Email sudah terdaftar")
    user = User(email=body.email.lower(), name=body.name, role=body.role, org=body.org, password_hash=hash_password(body.password))
    db.add(user)
    db.flush()
    if body.role == "pendana":
        name = body.org or body.name
        if db.scalar(select(Organization).where(Organization.name == name)):
            raise HTTPException(409, "Nama lembaga sudah terdaftar. Minta admin lembaga mengundang kamu.")
        org = Organization(name=name, settings={"notifikasi": {"pemilik_menjawab": True, "versi_baru": True, "ringkasan_mingguan": False}})
        db.add(org)
        db.flush()
        user.org, user.org_id, user.staff_role, user.acting_id = name, org.id, "admin", user.id
    db.commit()
    return {"token": make_token(user.id), "user": user_out(user)}


@api.post("/auth/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    if not user or not user.password_hash or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Email atau kata sandi salah")
    if not user.active:
        raise HTTPException(401, "Akun dinonaktifkan")
    return {"token": make_token(user.id), "user": user_out(user)}


@api.get("/me")
def me(user: User = Depends(current_user)):
    return user_out(user)


@api.get("/config/aturan")
def public_rules():
    k = konfig()
    return {"versi": k["versi"], "ambang": k["ambang"], "urutan": k["urutan"], "versi_harga": tabel_harga()["versi"]}


@api.post("/homes", status_code=201)
def create_home(body: HomeIn, user: User = Depends(require_role("pemilik")), db: Session = Depends(get_db)):
    home = Home(owner_id=user.id, code=f"TPK-{uuid.uuid4().hex[:6].upper()}", **body.model_dump())
    db.add(home)
    db.commit()
    return home_summary(home)


@api.get("/homes")
def list_homes(user: User = Depends(require_role("pemilik")), db: Session = Depends(get_db)):
    homes = db.scalars(select(Home).where(Home.owner_id == user.id).order_by(Home.id.desc())).all()
    return [home_summary(h) for h in homes]


@api.get("/homes/{home_id}")
def get_home(home_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return home_detail(db, home_access(db, home_id, user, log=True), user)


@api.put("/homes/{home_id}/profile")
def put_profile(home_id: int, body: ProfileIn, user: User = Depends(require_role(*OWNER_ROLES)), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    if home.plan and any(s.status != "belum" for s in home.plan.stages):
        raise HTTPException(409, "Profil tidak dapat diubah setelah ada tahap yang dikerjakan")
    data = body.model_dump()
    home.material = data.pop("material")
    home.tanda_rusak = data.pop("tanda_rusak")
    home.profile = data
    db.commit()
    return {"ok": True}


def existing_by_client_id(db: Session, home_id: int, client_id: str | None):
    if not client_id:
        return None
    return db.scalar(select(Photo).where(Photo.home_id == home_id, Photo.client_id == client_id))


def read_image(data: bytes):
    try:
        img = Image.open(io.BytesIO(data))
        img.load()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(415, "Berkas bukan gambar yang valid")
    return ImageStat.Stat(img.convert("L").resize((64, 64))).mean[0]


async def save_upload(file: UploadFile, check_brightness: bool = True):
    data = await file.read()
    if not data:
        raise HTTPException(400, "Berkas kosong")
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, "Ukuran gambar maksimal 8 MB")
    brightness = read_image(data)
    if check_brightness and brightness < konfig()["ambang"]["terang"]:
        raise HTTPException(422, "Foto terlalu gelap. Nyalakan lampu atau senter, lalu foto ulang.")
    if check_brightness:
        q = await asyncio.to_thread(ai_client.kualitas, data)  # ketajaman dan resolusi; bila layanan AI mati, dilewati
        if q and not q["lolos"] and "buram" in q["alasan"]:
            raise HTTPException(422, q["pesan"] or "Foto buram. Tahan HP dengan stabil, lalu foto ulang.")
    ext = Path(file.filename or "").suffix.lower()
    path = UPLOAD_DIR / f"{uuid.uuid4().hex}{ext if ext in ('.jpg', '.jpeg', '.png', '.webp') else '.jpg'}"
    path.write_bytes(data)
    return str(path), round(brightness, 1)


def cek_ganda(db: Session, data: bytes, home_id: int, stage_id: int | None, kind: str) -> dict:
    """Tolak foto yang sama dengan foto lain. Aturan: foto sesudah tidak boleh sama dengan foto mana pun; foto lain tidak boleh sama dengan
    foto rumah lain atau foto bukti tahap lain. Foto sebelum boleh memakai ulang foto kondisi rumah yang sama (itu alurnya)."""
    fp = fingerprint.hitung(data)
    for pr in db.scalars(select(PhotoPrint).order_by(PhotoPrint.photo_id.desc()).limit(5000)):
        if not fingerprint.sama(fp, {"sha": pr.sha, "dhash": pr.dhash, "informatif": pr.informatif}):
            continue
        ph = db.get(Photo, pr.photo_id)
        beda_rumah = pr.home_id != home_id
        stage_lain = ph is not None and ph.stage_id is not None and ph.stage_id != stage_id
        if kind == "sesudah" or beda_rumah or stage_lain:
            raise HTTPException(422, "Foto ini sama dengan foto yang sudah pernah diunggah. Ambil foto baru di tempat yang sama.")
    return fp


def simpan_sidik(db: Session, photo: Photo, fp: dict):
    db.add(PhotoPrint(photo_id=photo.id, home_id=photo.home_id, sha=fp["sha"], dhash=fp["dhash"], informatif=fp["informatif"]))


def parse_taken(value: str | None):
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        raise HTTPException(422, "Format waktu foto tidak valid")


def verify_photo(baseline: GeoPoint, lat, lng, accuracy, taken, offline=False, db=None):
    loc = {"distance_m": None, "budget_m": None, "passed": False}
    if lat is not None and lng is not None:
        loc = check_location(baseline, GeoPoint(lat, lng, accuracy or 0), db)
    time_ok = False
    if taken:
        age = (utcnow() - aware(taken)).total_seconds()
        limit = OFFLINE_MAKS_DETIK if offline else konfig()["ambang"]["umurFotoDetik"]
        time_ok = -KLOK_TOLERANSI_DETIK <= age <= limit
    return loc, time_ok


@api.post("/homes/{home_id}/photos", status_code=201)
async def upload_photo(
    home_id: int,
    kind: str = Form(...),
    lat: float | None = Form(None),
    lng: float | None = Form(None),
    accuracy_m: float | None = Form(None),
    taken_at: str | None = Form(None),
    offline: bool = Form(False),
    client_id: str | None = Form(None),
    file: UploadFile = File(...),
    user: User = Depends(require_role(*OWNER_ROLES)),
    db: Session = Depends(get_db),
):
    home = own_home(db, home_id, user)
    if kind not in PHOTO_KINDS:
        raise HTTPException(422, "Jenis foto tidak dikenal")
    if home.helper_id and not (home.data_consent or {}).get("persetujuan", {}).get("menyusun_berkas_dan_rencana"):
        raise HTTPException(409, "Persetujuan data pemilik belum dicatat")
    dup = existing_by_client_id(db, home_id, client_id)
    if dup:
        return photo_out(dup)
    taken = parse_taken(taken_at)
    loc, time_ok = verify_photo(GeoPoint(home.lat, home.lng, home.accuracy_m), lat, lng, accuracy_m, taken, offline, db)
    path, brightness = await save_upload(file)
    try:
        fp = cek_ganda(db, Path(path).read_bytes(), home_id, None, kind)
    except HTTPException:
        Path(path).unlink(missing_ok=True)
        raise
    for old in db.scalars(select(Photo).where(Photo.home_id == home_id, Photo.kind == kind, Photo.stage_id.is_(None))).all():
        for pr in db.scalars(select(PhotoPrint).where(PhotoPrint.photo_id == old.id)).all():
            db.delete(pr)
        db.delete(old)
    photo = Photo(
        home_id=home_id, kind=kind, path=path, lat=lat, lng=lng, accuracy_m=accuracy_m,
        taken_at=taken or utcnow(), distance_m=loc["distance_m"], budget_m=loc["budget_m"],
        brightness=brightness, location_ok=loc["passed"], time_ok=time_ok, quality_ok=True,
        offline=offline, client_id=client_id,
    )
    db.add(photo)
    db.flush()
    simpan_sidik(db, photo, fp)
    db.commit()
    return photo_out(photo)


@api.get("/photos/{photo_id}/file")
def photo_file(photo_id: int, token: str = "", db: Session = Depends(get_db)):
    uid = read_token(token) if token else None
    viewer = db.get(User, uid) if uid else None
    photo = db.get(Photo, photo_id)
    if not viewer or not photo:
        raise HTTPException(404, "Foto tidak ditemukan")
    home_access(db, photo.home_id, viewer)
    return FileResponse(photo.path)


@api.post("/homes/{home_id}/analyze")
def analyze(home_id: int, user: User = Depends(require_role(*OWNER_ROLES)), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    try:
        validate_ready(home)
        if ASYNC_WORKER:
            from .tasks import analisis

            home.analysis_status, home.analysis_error = "diproses", None
            db.commit()
            analisis.delay(home_id)
            return JSONResponse({"analysis_status": "diproses"}, status_code=202)
        run_analysis(db, home)
    except AnalysisError as e:
        raise HTTPException(e.status, e.message)
    db.refresh(home)
    return home_detail(db, home, user)


@api.get("/homes/{home_id}/berkas.pdf")
def berkas_pdf(home_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    home = home_access(db, home_id, user, log=True)
    data = home_detail(db, home, user)
    if not data["plan"]:
        raise HTTPException(404, "Berkas belum punya rencana")
    pdf = render_berkas(data, for_funder=user.role == "pendana")
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f"inline; filename={home.code}.pdf"})


@api.post("/homes/{home_id}/consents", status_code=201)
def grant_consent(home_id: int, body: ConsentIn, user: User = Depends(require_role("pemilik")), db: Session = Depends(get_db)):
    home = own_home(db, home_id, user)
    funder = db.scalar(select(User).where(User.email == body.funder_email.lower(), User.role.in_(("pendana", "pemeriksa"))))
    if not funder:
        raise HTTPException(404, "Lembaga pendana dengan email itu tidak ditemukan")
    if active_consent(db, home_id, fid(funder)):
        raise HTTPException(409, "Izin untuk lembaga ini masih aktif")
    consent = Consent(home_id=home_id, funder_id=fid(funder), expires_at=utcnow() + timedelta(days=CONSENT_DAYS))
    db.add(consent)
    db.add(AccessLog(home_id=home_id, user_id=user.id, action=f"memberi izin ke {funder.org or funder.name}"))
    notify(db, fid(funder), f"Berkas {home.code} diizinkan untuk dilihat lembaga kamu.", "versi_baru")
    db.commit()
    return {"id": consent.id, "expires_at": consent.expires_at}


@api.delete("/consents/{consent_id}")
def revoke_consent(consent_id: int, user: User = Depends(require_role("pemilik")), db: Session = Depends(get_db)):
    consent = db.get(Consent, consent_id)
    if not consent:
        raise HTTPException(404, "Izin tidak ditemukan")
    own_home(db, consent.home_id, user)
    consent.revoked_at = utcnow()
    db.add(AccessLog(home_id=consent.home_id, user_id=user.id, action="mencabut izin"))
    db.commit()
    return {"ok": True}


@api.get("/homes/{home_id}/access-log")
def access_log(home_id: int, user: User = Depends(require_role("pemilik")), db: Session = Depends(get_db)):
    own_home(db, home_id, user)
    logs = db.scalars(select(AccessLog).where(AccessLog.home_id == home_id).order_by(AccessLog.id.desc()).limit(100)).all()
    users = {u.id: u for u in db.scalars(select(User).where(User.id.in_({l.user_id for l in logs}))).all()} if logs else {}
    return [{"at": l.at, "action": l.action, "by": users[l.user_id].org or users[l.user_id].name} for l in logs]


def bagian_tahap(stage: Stage) -> str:
    n = stage.name.lower()
    for kata, area in (("atap", "atap"), ("dinding", "dinding"), ("lantai", "lantai"), ("jamban", "kamar_mandi"), ("kamar mandi", "kamar_mandi"), ("septik", "kamar_mandi")):
        if kata in n:
            return area
    return "bangunan"


def get_stage(db: Session, stage_id: int) -> Stage:
    stage = db.get(Stage, stage_id)
    if not stage:
        raise HTTPException(404, "Tahap tidak ditemukan")
    return stage


@api.post("/stages/{stage_id}/photos", status_code=201)
async def stage_photo(
    stage_id: int,
    kind: str = Form(...),
    lat: float | None = Form(None),
    lng: float | None = Form(None),
    accuracy_m: float | None = Form(None),
    taken_at: str | None = Form(None),
    offline: bool = Form(False),
    client_id: str | None = Form(None),
    file: UploadFile = File(...),
    user: User = Depends(require_role(*OWNER_ROLES)),
    db: Session = Depends(get_db),
):
    stage = get_stage(db, stage_id)
    home = own_home(db, stage.plan.home_id, user)
    if kind not in ("sebelum", "sesudah"):
        raise HTTPException(422, "Jenis foto bukti harus sebelum atau sesudah")
    if stage.status == "terverifikasi":
        raise HTTPException(409, "Tahap sudah terverifikasi")
    if any(s.status != "terverifikasi" for s in stage.plan.stages if s.order < stage.order):
        raise HTTPException(409, "Tahap sebelumnya harus terverifikasi lebih dulu")

    baseline = GeoPoint(home.lat, home.lng, home.accuracy_m)
    if kind == "sesudah":
        before = db.scalars(select(Photo).where(Photo.stage_id == stage.id, Photo.kind == "sebelum").order_by(Photo.id.desc())).first()
        if not before or before.lat is None:
            raise HTTPException(409, "Foto sebelum harus ada lebih dulu")
        baseline = GeoPoint(before.lat, before.lng, before.accuracy_m or 0)
    dup = existing_by_client_id(db, home.id, client_id)
    if dup:
        return photo_out(dup)
    loc, time_ok = verify_photo(baseline, lat, lng, accuracy_m, parse_taken(taken_at), offline, db)
    path, brightness = await save_upload(file)
    try:
        fp = cek_ganda(db, Path(path).read_bytes(), home.id, stage.id, kind)
    except HTTPException:
        Path(path).unlink(missing_ok=True)
        raise
    photo = Photo(
        home_id=home.id, stage_id=stage.id, kind=kind, path=path, lat=lat, lng=lng, accuracy_m=accuracy_m,
        distance_m=loc["distance_m"], budget_m=loc["budget_m"], brightness=brightness,
        location_ok=loc["passed"], time_ok=time_ok, quality_ok=True,
        offline=offline, client_id=client_id,
    )
    if stage.status in ("belum", "ditolak"):
        stage.status = "dikerjakan"
    db.add(photo)
    db.flush()
    simpan_sidik(db, photo, fp)
    db.commit()
    return photo_out(photo)


@api.post("/stages/{stage_id}/submit")
def submit_stage(stage_id: int, user: User = Depends(require_role(*OWNER_ROLES)), db: Session = Depends(get_db)):
    stage = get_stage(db, stage_id)
    home = own_home(db, stage.plan.home_id, user)
    if stage.status != "dikerjakan":
        raise HTTPException(409, "Tahap belum bisa diajukan")
    photos = db.scalars(select(Photo).where(Photo.stage_id == stage.id)).all()
    ok = {p.kind for p in photos if p.location_ok and p.time_ok and p.quality_ok}
    if not {"sebelum", "sesudah"} <= ok:
        raise HTTPException(400, "Butuh foto sebelum dan sesudah yang lolos verifikasi lokasi, waktu, dan kualitas")
    stage.status = "diajukan"
    stage.note = None
    sebelum = max((p for p in photos if p.kind == "sebelum" and p.location_ok and p.time_ok), key=lambda p: p.id)
    sesudah = max((p for p in photos if p.kind == "sesudah" and p.location_ok and p.time_ok), key=lambda p: p.id)
    try:
        banding = ai_client.banding(Path(sebelum.path).read_bytes(), Path(sesudah.path).read_bytes(), bagian_tahap(stage))
    except OSError:
        banding = None
    db.add(AiCheck(stage_id=stage.id, kind="banding", result=banding or {"tersedia": False}))
    notify_funders_of_home(db, home.id, f"Berkas {home.code} mengajukan verifikasi: {stage.name}.")
    db.add(AccessLog(home_id=home.id, user_id=user.id, action=f"mengajukan verifikasi: {stage.name}"))
    db.commit()
    return stage_out(stage)


@api.post("/stages/{stage_id}/review")
def review_stage(stage_id: int, body: ReviewIn, user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    stage = get_stage(db, stage_id)
    home_access(db, stage.plan.home_id, user)
    if stage.status != "diajukan":
        raise HTTPException(409, "Tahap tidak sedang menunggu verifikasi")
    if body.approve:
        stage.status = "terverifikasi"
        stage.verified_by = user.id
        stage.verified_at = utcnow()
        stage.actual_cost = body.actual_cost
        stage.note = body.note
    else:
        if not body.note:
            raise HTTPException(422, "Alasan penolakan wajib diisi")
        stage.status = "ditolak"
        stage.note = body.note
    verb = "menyetujui" if body.approve else "menolak"
    db.add(AccessLog(home_id=stage.plan.home_id, user_id=user.id, action=f"{verb}: {stage.name}"))
    home = db.get(Home, stage.plan.home_id)
    notify(db, home.owner_id, f"{stage.name} {'disetujui' if body.approve else 'ditolak: ' + (body.note or '')}.")
    if body.approve:
        db.flush()
        add_version(db, home, f"{stage.name} disetujui", user.id)
    db.commit()
    return stage_out(stage)


@api.put("/funder/program")
def put_program(body: ProgramIn, user: User = Depends(require_admin), db: Session = Depends(get_db)):
    prog = db.scalar(select(Program).where(Program.funder_id == fid(user)))
    if prog:
        prog.name, prog.ceiling, prog.covered_work = body.name, body.ceiling, body.covered_work
        prog.jenis, prog.butuh_sertifikat = body.jenis, body.butuh_sertifikat
    else:
        db.add(Program(funder_id=fid(user), **body.model_dump()))
    db.commit()
    return {"ok": True}


@api.get("/funder/homes")
def funder_homes(user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    out = []
    for c in db.scalars(select(Consent).where(Consent.funder_id == fid(user))):
        if c.revoked_at is not None or aware(c.expires_at) <= utcnow():
            continue
        home = db.get(Home, c.home_id)
        s = home_summary(home)
        s.pop("address"), s.pop("label")
        pending = sum(1 for st in (home.plan.stages if home.plan else []) if st.status == "diajukan")
        out.append({**s, "pending_review": pending, "consent_expires_at": c.expires_at})
    return out


@api.get("/funder/homes/{home_id}/coverage")
def coverage(home_id: int, user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    home = home_access(db, home_id, user)
    prog = db.scalar(select(Program).where(Program.funder_id == fid(user)))
    if not prog:
        raise HTTPException(404, "Program belum diatur")
    if not home.plan:
        raise HTTPException(404, "Rumah belum punya rencana")
    stages = [
        {"order": s.order, "name": s.name, "ditanggung": dana.covered_by_program(s.name, prog.covered_work), "cost_low": s.cost_low, "cost_high": s.cost_high}
        for s in home.plan.stages
    ]
    covered_high = sum(s["cost_high"] for s in stages if s["ditanggung"])
    return {
        "program": prog.name,
        "plafon": prog.ceiling,
        "tahap": stages,
        "total_ditanggung_atas": covered_high,
        "kekurangan_atas": dana.shortfall(covered_high, prog.ceiling),
        "catatan": "Aplikasi hanya mencatat keputusan. Pencairan lewat sistem keuangan lembaga.",
    }


@api.get("/funder/report.csv")
def funder_report(user: User = Depends(require_role("pendana")), db: Session = Depends(get_db)):
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["kode", "rt_rw", "tahap", "uraian", "biaya_bawah_rp", "biaya_atas_rp", "realisasi_rp", "status", "diverifikasi_pada"])
    for c in db.scalars(select(Consent).where(Consent.funder_id == fid(user))).all():
        if c.revoked_at is not None or aware(c.expires_at) <= utcnow():
            continue
        home = db.get(Home, c.home_id)
        for s in home.plan.stages if home.plan else []:
            w.writerow([home.code, home.rt_rw or "", s.order, s.name, s.cost_low, s.cost_high, s.actual_cost or "", s.status, s.verified_at or ""])
        db.add(AccessLog(home_id=home.id, user_id=user.id, action="ekspor laporan"))
    db.commit()
    return Response(buf.getvalue(), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=laporan-tapak.csv"})


app.include_router(api)

from .routes_extra import router as extra_router  # noqa: E402

app.include_router(extra_router)

from .routes_more import router as more_router  # noqa: E402

app.include_router(more_router)
