from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def now():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str | None] = mapped_column(String(120), unique=True, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), unique=True, nullable=True)
    name: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(20))
    org: Mapped[str | None] = mapped_column(String(120), nullable=True)
    region_code: Mapped[str | None] = mapped_column(String(20), nullable=True)
    org_id: Mapped[int | None] = mapped_column(ForeignKey("organizations.id"), nullable=True)
    staff_role: Mapped[str | None] = mapped_column(String(20), nullable=True)
    acting_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    invite_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    invite_expires: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    password_hash: Mapped[str | None] = mapped_column(String(200), nullable=True)


class Home(Base):
    __tablename__ = "homes"
    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    code: Mapped[str] = mapped_column(String(20), unique=True)
    label: Mapped[str] = mapped_column(String(120))
    address: Mapped[str] = mapped_column(String(255))
    rt_rw: Mapped[str | None] = mapped_column(String(20), nullable=True)
    lat: Mapped[float] = mapped_column(Float)
    lng: Mapped[float] = mapped_column(Float)
    accuracy_m: Mapped[float] = mapped_column(Float, default=0.0)
    profile: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    material: Mapped[list | None] = mapped_column(JSON, nullable=True)
    tanda_rusak: Mapped[list | None] = mapped_column(JSON, nullable=True)
    region_code: Mapped[str | None] = mapped_column(String(20), nullable=True)
    helper_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    handed_over_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    data_consent: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    savings: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    analysis_status: Mapped[str] = mapped_column(String(20), default="belum")
    analysis_error: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    photos: Mapped[list["Photo"]] = relationship(back_populates="home", cascade="all, delete-orphan")
    plan: Mapped["Plan | None"] = relationship(back_populates="home", uselist=False, cascade="all, delete-orphan")
    consents: Mapped[list["Consent"]] = relationship(back_populates="home", cascade="all, delete-orphan")


class Photo(Base):
    __tablename__ = "photos"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"))
    stage_id: Mapped[int | None] = mapped_column(ForeignKey("stages.id"), nullable=True)
    kind: Mapped[str] = mapped_column(String(30))
    path: Mapped[str] = mapped_column(String(255))
    lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    accuracy_m: Mapped[float | None] = mapped_column(Float, nullable=True)
    taken_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    distance_m: Mapped[float | None] = mapped_column(Float, nullable=True)
    budget_m: Mapped[float | None] = mapped_column(Float, nullable=True)
    brightness: Mapped[float | None] = mapped_column(Float, nullable=True)
    location_ok: Mapped[bool] = mapped_column(Boolean, default=False)
    time_ok: Mapped[bool] = mapped_column(Boolean, default=False)
    quality_ok: Mapped[bool] = mapped_column(Boolean, default=False)
    offline: Mapped[bool] = mapped_column(Boolean, default=False)
    client_id: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)

    home: Mapped[Home] = relationship(back_populates="photos")


class Assessment(Base):
    __tablename__ = "assessments"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"))
    findings: Mapped[list] = mapped_column(JSON)
    criteria: Mapped[list] = mapped_column(JSON)
    needs_site_check: Mapped[bool] = mapped_column(Boolean, default=False)
    engine: Mapped[str] = mapped_column(String(40), default="simulasi-aturan")
    rules_version: Mapped[str] = mapped_column(String(40), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Plan(Base):
    __tablename__ = "plans"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"), unique=True)
    total_low: Mapped[int] = mapped_column(Integer)
    total_high: Mapped[int] = mapped_column(Integer)
    price_version: Mapped[str] = mapped_column(String(40), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    home: Mapped[Home] = relationship(back_populates="plan")
    stages: Mapped[list["Stage"]] = relationship(
        back_populates="plan", cascade="all, delete-orphan", order_by="Stage.order"
    )


class Stage(Base):
    __tablename__ = "stages"
    id: Mapped[int] = mapped_column(primary_key=True)
    plan_id: Mapped[int] = mapped_column(ForeignKey("plans.id"))
    order: Mapped[int] = mapped_column(Integer)
    name: Mapped[str] = mapped_column(String(80))
    group: Mapped[str] = mapped_column(String(20))
    lines: Mapped[list] = mapped_column(JSON)
    cost_low: Mapped[int] = mapped_column(Integer)
    cost_high: Mapped[int] = mapped_column(Integer)
    actual_cost: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="belum")
    verified_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)

    plan: Mapped[Plan] = relationship(back_populates="stages")


class Program(Base):
    __tablename__ = "programs"
    id: Mapped[int] = mapped_column(primary_key=True)
    funder_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    name: Mapped[str] = mapped_column(String(120))
    ceiling: Mapped[int] = mapped_column(Integer)
    covered_work: Mapped[list] = mapped_column(JSON)
    jenis: Mapped[str] = mapped_column(String(30), default="umum")
    butuh_sertifikat: Mapped[bool] = mapped_column(Boolean, default=False)


class Consent(Base):
    __tablename__ = "consents"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"))
    funder_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    granted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    home: Mapped[Home] = relationship(back_populates="consents")


class AccessLog(Base):
    __tablename__ = "access_logs"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"))
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(80))
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Organization(Base):
    __tablename__ = "organizations"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)
    settings: Mapped[dict] = mapped_column(JSON, default=dict)


class Region(Base):
    __tablename__ = "regions"
    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(20), unique=True)
    name: Mapped[str] = mapped_column(String(120))
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Notification(Base):
    __tablename__ = "notifications"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    channel: Mapped[str] = mapped_column(String(20), default="aplikasi")
    text: Mapped[str] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class HomeVersion(Base):
    __tablename__ = "home_versions"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"), index=True)
    v: Mapped[int] = mapped_column(Integer)
    trigger: Mapped[str] = mapped_column(String(120))
    status: Mapped[str] = mapped_column(String(300))
    snapshot: Mapped[dict] = mapped_column(JSON)
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Otp(Base):
    __tablename__ = "otps"
    id: Mapped[int] = mapped_column(primary_key=True)
    phone: Mapped[str] = mapped_column(String(20), index=True)
    code_hash: Mapped[str] = mapped_column(String(64))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    used: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class UpdateRequest(Base):
    __tablename__ = "update_requests"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"))
    funder_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    minta: Mapped[str] = mapped_column(String(200))
    status: Mapped[str] = mapped_column(String(20), default="menunggu")
    helper_check: Mapped[str | None] = mapped_column(String(20), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    answered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Inspection(Base):
    __tablename__ = "inspections"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"))
    stage_id: Mapped[int | None] = mapped_column(ForeignKey("stages.id"), nullable=True)
    entered_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    inspector_name: Mapped[str] = mapped_column(String(120))
    inspector_role: Mapped[str] = mapped_column(String(40))
    questions: Mapped[list] = mapped_column(JSON)
    needs_expert: Mapped[bool] = mapped_column(Boolean, default=False)
    impact_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    rab_override: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Application(Base):
    __tablename__ = "applications"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"))
    funder_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    stage_orders: Mapped[list] = mapped_column(JSON)
    shared: Mapped[dict] = mapped_column(JSON)
    requested_low: Mapped[int] = mapped_column(Integer)
    requested_high: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(24), default="diajukan")
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    decided_total: Mapped[int | None] = mapped_column(Integer, nullable=True)
    decision_basis: Mapped[str | None] = mapped_column(String(200), nullable=True)
    surveyed: Mapped[bool] = mapped_column(Boolean, default=False)
    not_funded: Mapped[list | None] = mapped_column(JSON, nullable=True)
    decided_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    disbursements: Mapped[list["Disbursement"]] = relationship(
        back_populates="application", cascade="all, delete-orphan", order_by="Disbursement.ke"
    )


class Disbursement(Base):
    __tablename__ = "disbursements"
    id: Mapped[int] = mapped_column(primary_key=True)
    application_id: Mapped[int] = mapped_column(ForeignKey("applications.id"))
    ke: Mapped[int] = mapped_column(Integer)
    stage_order: Mapped[int] = mapped_column(Integer)
    amount: Mapped[int] = mapped_column(Integer)
    condition: Mapped[str] = mapped_column(String(30))
    status: Mapped[str] = mapped_column(String(20), default="menunggu")
    received_amount: Mapped[int | None] = mapped_column(Integer, nullable=True)
    received_on: Mapped[str | None] = mapped_column(String(20), nullable=True)
    proof_path: Mapped[str | None] = mapped_column(String(255), nullable=True)
    received_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    application: Mapped[Application] = relationship(back_populates="disbursements")


class Receipt(Base):
    __tablename__ = "receipts"
    id: Mapped[int] = mapped_column(primary_key=True)
    stage_id: Mapped[int] = mapped_column(ForeignKey("stages.id"))
    shop: Mapped[int] = mapped_column(Integer)
    total_receipt: Mapped[int] = mapped_column(Integer)
    offer_total: Mapped[int] = mapped_column(Integer)
    path: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class PhotoPrint(Base):
    """Sidik jari foto untuk mendeteksi unggahan ganda, juga antar rumah (mencegah klaim ganda)."""
    __tablename__ = "photo_prints"
    photo_id: Mapped[int] = mapped_column(ForeignKey("photos.id"), primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"), index=True)
    sha: Mapped[str] = mapped_column(String(64), index=True)
    dhash: Mapped[str] = mapped_column(String(16))
    informatif: Mapped[bool] = mapped_column(Boolean, default=True)


class AiCheck(Base):
    """Pertimbangan AI atas tahap (banding sebelum/sesudah). Hanya saran untuk verifikator, bukan keputusan."""
    __tablename__ = "ai_checks"
    id: Mapped[int] = mapped_column(primary_key=True)
    stage_id: Mapped[int] = mapped_column(ForeignKey("stages.id"), index=True)
    kind: Mapped[str] = mapped_column(String(30))
    result: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class HomeDocument(Base):
    """Dokumen pendukung (surat keterangan, status tanah). Hanya jenis dan hasil baca minimal yang disimpan, bukan nomor atau nama."""
    __tablename__ = "home_documents"
    id: Mapped[int] = mapped_column(primary_key=True)
    home_id: Mapped[int] = mapped_column(ForeignKey("homes.id"), index=True)
    jenis: Mapped[str] = mapped_column(String(30))
    path: Mapped[str] = mapped_column(String(255))
    hasil: Mapped[dict] = mapped_column(JSON)
    perlu_tinjau: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
