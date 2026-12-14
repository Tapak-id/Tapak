import json
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace

from app import dana, pricing, rules
from app.confidence import route_by_confidence, split_findings
from app.engines import build_findings
from app.geo import GeoPoint, check_location


def test_confidence_tiers_and_structural():
    assert route_by_confidence(0.9) == "confirm"
    assert route_by_confidence(0.75) == "confirm"
    assert route_by_confidence(0.6) == "helper_review"
    assert route_by_confidence(0.3) == "engineer_review"
    assert route_by_confidence(0.3, structural=True) == "engineer_review"
    parts = split_findings([{"keyakinan": 0.9}, {"keyakinan": 0.6}, {"keyakinan": 0.2}])
    assert [len(parts[k]) for k in ("yakin", "tanya", "tersembunyi")] == [1, 1, 1]


def test_location_budget_includes_gps_accuracy():
    a = GeoPoint(-6.2615, 106.8431, 10)
    near = GeoPoint(-6.2615 + 0.0001, 106.8431, 10)
    assert check_location(a, near)["passed"]
    worse = GeoPoint(-6.2615 + 0.0001, 106.8431, 40)
    r = check_location(a, worse)
    assert not r["passed"] and r["budget_m"] > 50


def test_rab_is_a_range_from_price_table():
    stage = next(s for s in __import__("app.config", fromlist=["x"]).template_rab() if s["nama"] == "Atap")
    r = pricing.compute_stage({**stage, "kelompok": "keselamatan"})
    assert r["bawah"] < r["atas"] and r["versi_harga"]
    over = pricing.compute_stage({**stage, "kelompok": "keselamatan"}, {"M01": {"vol_bawah": 10, "vol_atas": 5}})
    line = next(l for l in over["baris"] if l["kode"] == "M01")
    assert line["vol_atas"] == 10


def test_criteria_and_stage_selection():
    profile = {"penghuni": 5, "panjang_m": 6, "lebar_m": 5, "lantai": 1, "air_minum": "air kemasan", "jamban": "numpang tetangga"}
    crit = rules.evaluate_criteria(profile, ["atap bocor"], ["seng"])
    by = {c["kode"]: c for c in crit}
    assert by["K1"]["hasil"] == "belum" and by["K4"]["hasil"] == "belum"
    assert by["K2"]["hasil"] == "belum" and by["K3"]["hasil"] == "memenuhi"
    names = [s["nama"] for s in rules.select_stages(crit, [])]
    assert names == ["Atap", "Jamban"]
    ok = rules.evaluate_criteria({**profile, "jamban": "leher angsa + septik"}, [], ["seng"])
    assert rules.select_stages(ok, []) == []


def test_roof_sheets_from_dimensions():
    area = rules.roof_area_m2(6, 5)
    low, high = rules.zinc_sheets(area)
    assert 30 <= low <= 40 and high >= low


def test_funding_helpers():
    assert dana.shortfall(12_000_000, 10_000_000) == 2_000_000
    assert dana.shortfall(5, 10) == 0
    assert dana.months_to_save(1_000_000, 250_000) == 4
    assert dana.covered_by_program("Jamban", ["sanitasi"])
    assert not dana.covered_by_program("Lantai dan dinding belakang", ["atap", "sanitasi"])
    assert dana.can_disburse(False, 2, [1]) and not dana.can_disburse(False, 2, [])


def test_build_findings_uses_scorer():
    photos = [SimpleNamespace(id=1, kind="atap", path="x"), SimpleNamespace(id=2, kind="lantai", path="y")]
    f = build_findings(photos, lambda path, area: 0.9 if area == "atap" else 0.1)
    by = {x["bagian"]: x for x in f}
    assert by["atap"]["keyakinan"] == 0.9 and by["atap"]["struktur"] is True
    assert by["lantai"]["struktur"] is False


def test_benchmark_script(tmp_path):
    for area in ("atap", "lantai"):
        for label in ("rusak", "baik"):
            d = tmp_path / "ds" / area / label
            d.mkdir(parents=True)
            for i in range(3):
                (d / f"{i}.jpg").write_bytes(f"{area}{label}{i}".encode())
    root = Path(__file__).resolve().parents[1]
    out = subprocess.run(
        [sys.executable, str(root / "benchmark" / "run.py"), str(tmp_path / "ds"), "--engine", "simulasi"],
        capture_output=True, text=True, check=True,
    )
    rep = json.loads(out.stdout)
    assert rep["overall"]["n"] == 12 and set(rep["per_area"]) == {"atap", "lantai"}
    assert "klaim_rusak" in rep


def test_engine_ai_memakai_layanan_dan_fallback(monkeypatch, tmp_path):
    from app import engines

    foto = tmp_path / "a.jpg"
    foto.write_bytes(b"x" * 100)
    engines._ai_cache.clear()
    monkeypatch.setattr(engines, "_ai_call", lambda p, a: {"keyakinan": 0.82, "kotak": {"x": 0.1, "y": 0.1, "w": 0.4, "h": 0.3}})
    assert engines.ai_scorer(str(foto), "atap") == 0.82
    assert engines.ai_box(str(foto), "atap")["w"] == 0.4

    def mati(p, a):
        raise RuntimeError("layanan mati")

    monkeypatch.setattr(engines, "_ai_call", mati)
    assert engines.ai_scorer(str(foto), "atap") == engines.simulated_scorer(str(foto), "atap")
    assert engines.ai_box(str(foto), "atap") is None
    monkeypatch.setenv("TAPAK_AI_URL", "http://127.0.0.1:9")
    assert engines.get_scorer("ai")[0] == "simulasi-fallback"


def test_ai_client_tidak_aktif_tanpa_url(monkeypatch):
    from app import ai_client

    monkeypatch.delenv("TAPAK_AI_URL", raising=False)
    assert not ai_client.aktif() and ai_client.kualitas(b"x") is None


def test_ai_client_kualitas_gagal_terbuka(monkeypatch):
    from app import ai_client

    monkeypatch.setenv("TAPAK_AI_URL", "http://127.0.0.1:9")
    assert ai_client.kualitas(b"x") is None
