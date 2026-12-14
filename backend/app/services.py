from sqlalchemy.orm import Session

from . import pricing, rules
from .confidence import split_findings
from .config import konfig, tabel_harga
from .engines import build_findings, get_locator, get_scorer
from .models import Assessment, Home, Plan, Stage
from .notify import add_version


AREA_SIGN = {"atap": "atap rusak", "dinding": "dinding rusak", "lantai": "lantai rusak", "kamar_mandi": "jamban rusak"}


class AnalysisError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status, self.message = status, message


def validate_ready(home: Home):
    if not home.profile:
        raise AnalysisError(400, "Isi profil rumah lebih dulu")
    if home.plan and any(s.status != "belum" for s in home.plan.stages):
        raise AnalysisError(409, "Rencana tidak dapat diubah setelah ada tahap yang dikerjakan")
    valid = [p for p in home.photos if p.stage_id is None and p.location_ok and p.time_ok and p.quality_ok]
    if len(valid) < 2:
        raise AnalysisError(400, "Butuh minimal 2 foto yang lolos verifikasi lokasi, waktu, dan kualitas")
    return valid


def run_analysis(db: Session, home: Home):
    valid = validate_ready(home)
    engine_name, scorer = get_scorer()
    findings = build_findings(valid, scorer, get_locator(engine_name))
    signs = list(home.tanda_rusak or []) + [
        AREA_SIGN[f["bagian"]] for f in findings if f["keyakinan"] >= konfig()["ambang"]["yakin"] and f["bagian"] in AREA_SIGN
    ]
    criteria = rules.evaluate_criteria(home.profile, signs, home.material or [])
    chosen = rules.select_stages(criteria, signs)

    p = home.profile
    stages = [pricing.compute_stage(s, pricing.roof_override(p["panjang_m"], p["lebar_m"], s["nama"])) for s in chosen]
    totals = pricing.total(stages)

    hidden = {f["bagian"] for f in split_findings(findings)["tersembunyi"]}
    reported = " ".join(home.tanda_rusak or []).lower()
    disagree = any(f["struktur"] and f["bagian"] in hidden and f["bagian"] in reported for f in findings)

    db.add(Assessment(
        home_id=home.id, findings=findings, criteria=criteria, needs_site_check=disagree or not findings,
        engine=engine_name, rules_version=konfig()["versi"],
    ))
    if home.plan:
        db.delete(home.plan)
        db.flush()
    if not chosen:
        home.analysis_status, home.analysis_error = "selesai", None
        db.flush()
        db.refresh(home)
        add_version(db, home, "rencana dicek")
        db.commit()
        return
    plan = Plan(home_id=home.id, total_low=totals["bawah"], total_high=totals["atas"], price_version=tabel_harga()["versi"])
    plan.stages = [
        Stage(order=s["tahap"], name=s["nama"], group=s["kelompok"], lines=s["baris"], cost_low=s["bawah"], cost_high=s["atas"])
        for s in stages
    ]
    db.add(plan)
    home.analysis_status = "selesai"
    db.flush()
    db.refresh(home)
    add_version(db, home, "rencana dicek")
    home.analysis_error = None
    db.commit()
