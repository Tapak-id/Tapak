from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Assessment, Home, HomeVersion, Notification, Organization, User

PREF_KEYS = {"pemilik_menjawab", "versi_baru", "ringkasan_mingguan"}


def notify(db: Session, user_id: int | None, text: str, pref: str | None = None, channel: str | None = None):
    if not user_id:
        return
    user = db.get(User, user_id)
    if not user or not user.active:
        return
    if pref and user.org_id:
        org = db.get(Organization, user.org_id)
        if org and not (org.settings or {}).get("notifikasi", {}).get(pref, pref != "ringkasan_mingguan"):
            return
    if channel is None:
        channel = "dasbor" if user.role == "pendana" else ("SMS" if user.phone and not user.email else "aplikasi")
    db.add(Notification(user_id=user_id, channel=channel, text=text[:300]))


def notify_funders_of_home(db: Session, home_id: int, text: str, pref: str | None = None):
    from .models import Consent

    for c in db.scalars(select(Consent).where(Consent.home_id == home_id, Consent.revoked_at.is_(None))):
        notify(db, c.funder_id, text, pref)


def add_version(db: Session, home: Home, trigger: str, user_id: int | None = None) -> HomeVersion:
    last = db.scalar(select(func.max(HomeVersion.v)).where(HomeVersion.home_id == home.id)) or 0
    crit = db.scalars(select(Assessment).where(Assessment.home_id == home.id).order_by(Assessment.id.desc())).first()
    stages = home.plan.stages if home.plan else []
    done = [s.name for s in stages if s.status == "terverifikasi"]
    if done:
        status = "; ".join(f"{n}: terverifikasi" for n in done[-2:])
    elif crit:
        status = "; ".join(f"{k['nama']}: {k['hasil']}" for k in crit.criteria)
    else:
        status = "belum dianalisis"
    snap = {
        "foto": len([p for p in home.photos if p.stage_id is None]),
        "kriteria": crit.criteria if crit else [],
        "tahap": [{"order": s.order, "nama": s.name, "status": s.status, "bawah": s.cost_low, "atas": s.cost_high} for s in stages],
        "profil": home.profile,
    }
    ver = HomeVersion(home_id=home.id, v=last + 1, trigger=trigger, status=status, snapshot=snap, created_by=user_id)
    db.add(ver)
    return ver
