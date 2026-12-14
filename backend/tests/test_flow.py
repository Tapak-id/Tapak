from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import LAT, LNG, post_photo

P = "/api/v1"
PROFILE = {
    "penghuni": 5, "panjang_m": 6, "lebar_m": 5, "lantai": 1, "status_tanah": "warisan",
    "air_minum": "air kemasan", "air_mandi": "sumur", "jamban": "tidak punya",
    "material": ["seng", "bata"], "tanda_rusak": ["atap bocor", "lantai tanah"],
}


def auth(c, email):
    r = c.post(f"{P}/auth/login", json={"email": email, "password": "tapak123"})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_full_flow():
    with TestClient(app) as c:
        owner, funder = auth(c, "pemilik@tapak.id"), auth(c, "pendana@tapak.id")
        h = c.post(f"{P}/homes", headers=owner, json={"label": "Rumah Bu Sari", "address": "Jl. Contoh 1", "rt_rw": "RT05/RW02", "lat": LAT, "lng": LNG, "accuracy_m": 5}).json()
        hid = h["id"]

        assert c.post(f"{P}/homes/{hid}/analyze", headers=owner).status_code == 400

        far = post_photo(c, f"{P}/homes/{hid}/photos", owner, "atap", lat=LAT + 0.01)
        assert far.json()["location_ok"] is False
        old = post_photo(c, f"{P}/homes/{hid}/photos", owner, "dinding", taken="2020-01-01T00:00:00Z")
        assert old.json()["time_ok"] is False
        assert post_photo(c, f"{P}/homes/{hid}/photos", owner, "lantai", dark=True).status_code == 422

        assert c.put(f"{P}/homes/{hid}/profile", headers=owner, json=PROFILE).status_code == 200
        assert c.post(f"{P}/homes/{hid}/analyze", headers=owner).status_code == 400

        assert post_photo(c, f"{P}/homes/{hid}/photos", owner, "atap", seed=1).json()["valid"]
        assert post_photo(c, f"{P}/homes/{hid}/photos", owner, "lantai", seed=2).json()["valid"]

        r = c.post(f"{P}/homes/{hid}/analyze", headers=owner)
        assert r.status_code == 200, r.text
        d = r.json()
        names = [s["name"] for s in d["plan"]["stages"]]
        assert names == ["Atap", "Jamban", "Lantai dan dinding belakang"]
        assert d["plan"]["total_low"] < d["plan"]["total_high"]
        assert all(s["cost_low"] <= s["cost_high"] for s in d["plan"]["stages"])
        assert d["plan"]["stages"][0]["wajib_cek_tukang"] is True
        assert {k["kode"] for k in d["assessment"]["kriteria"]} == {"K1", "K2", "K3", "K4"}
        for f in d["assessment"]["temuan"]["yakin"] + d["assessment"]["temuan"]["tanya"]:
            assert "keyakinan" not in f

        assert c.get(f"{P}/homes/{hid}", headers=funder).status_code == 403
        assert c.post(f"{P}/homes/{hid}/consents", headers=owner, json={"funder_email": "pendana@tapak.id"}).status_code == 201

        fd = c.get(f"{P}/homes/{hid}", headers=funder).json()
        assert "address" not in fd and "lat" not in fd and "label" not in fd
        assert fd["rt_rw"] == "RT05/RW02"
        assert all("keyakinan" in f for b in fd["assessment"]["temuan"].values() for f in b)
        assert hid in [x["id"] for x in c.get(f"{P}/funder/homes", headers=funder).json()]

        s1, s2 = d["plan"]["stages"][0]["id"], d["plan"]["stages"][1]["id"]
        assert post_photo(c, f"{P}/stages/{s2}/photos", owner, "sebelum", seed=3).status_code == 409
        assert post_photo(c, f"{P}/stages/{s1}/photos", owner, "sesudah", seed=4).status_code == 409
        assert c.post(f"{P}/stages/{s1}/submit", headers=owner).status_code == 409
        assert post_photo(c, f"{P}/stages/{s1}/photos", owner, "sebelum", seed=5).json()["valid"]
        assert c.post(f"{P}/stages/{s1}/submit", headers=owner).status_code == 400
        too_far = post_photo(c, f"{P}/stages/{s1}/photos", owner, "sesudah", seed=6, lat=LAT + 0.0006, acc=20)
        assert too_far.json()["location_ok"] is False
        assert post_photo(c, f"{P}/stages/{s1}/photos", owner, "sesudah", seed=7, lat=LAT + 0.0001).json()["valid"]
        assert c.post(f"{P}/stages/{s1}/submit", headers=owner).json()["status"] == "diajukan"

        assert c.post(f"{P}/stages/{s1}/review", headers=owner, json={"approve": True}).status_code == 403
        assert c.post(f"{P}/stages/{s1}/review", headers=funder, json={"approve": False}).status_code == 422
        r = c.post(f"{P}/stages/{s1}/review", headers=funder, json={"approve": False, "note": "Foto buram"})
        assert r.json()["status"] == "ditolak"
        assert post_photo(c, f"{P}/stages/{s1}/photos", owner, "sesudah", seed=8).status_code == 201
        assert c.post(f"{P}/stages/{s1}/submit", headers=owner).json()["status"] == "diajukan"
        ok = c.post(f"{P}/stages/{s1}/review", headers=funder, json={"approve": True, "actual_cost": 5603000}).json()
        assert ok["status"] == "terverifikasi" and ok["actual_cost"] == 5603000

        assert c.put(f"{P}/funder/program", headers=funder, json={"name": "Rumah Layak", "ceiling": 10000000, "covered_work": ["atap", "sanitasi"]}).status_code == 200
        cov = c.get(f"{P}/funder/homes/{hid}/coverage", headers=funder).json()
        assert [t["ditanggung"] for t in cov["tahap"]] == [True, True, False]

        assert "terverifikasi" in c.get(f"{P}/funder/report.csv", headers=funder).text
        log = c.get(f"{P}/homes/{hid}/access-log", headers=owner).json()
        assert any("menyetujui" in l["action"] for l in log)

        cid = c.get(f"{P}/homes/{hid}", headers=owner).json()["consents"][0]["id"]
        assert c.delete(f"{P}/consents/{cid}", headers=owner).status_code == 200
        assert c.get(f"{P}/homes/{hid}", headers=funder).status_code == 403
        assert hid not in [x["id"] for x in c.get(f"{P}/funder/homes", headers=funder).json()]


def test_auth_required():
    with TestClient(app) as c:
        assert c.get(f"{P}/homes").status_code == 401
        assert c.post(f"{P}/auth/login", json={"email": "x@y.z", "password": "salah1"}).status_code == 401


def test_owner_isolation_and_clock_check():
    from datetime import datetime, timedelta, timezone

    with TestClient(app) as c:
        a = auth(c, "pemilik@tapak.id")
        r = c.post(f"{P}/auth/register", json={"email": "b@tapak.id", "name": "B", "password": "rahasia1", "role": "pemilik"})
        b = {"Authorization": f"Bearer {r.json()['token']}"}
        hid = c.post(f"{P}/homes", headers=a, json={"label": "A", "address": "x", "lat": LAT, "lng": LNG, "accuracy_m": 5}).json()["id"]

        assert c.get(f"{P}/homes/{hid}", headers=b).status_code == 403
        assert c.put(f"{P}/homes/{hid}/profile", headers=b, json=PROFILE).status_code == 404
        assert c.post(f"{P}/homes/{hid}/analyze", headers=b).status_code == 404
        assert post_photo(c, f"{P}/homes/{hid}/photos", b, "atap").status_code == 404
        assert c.get(f"{P}/homes", headers=b).json() == []

        future = (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat()
        assert post_photo(c, f"{P}/homes/{hid}/photos", a, "atap", taken=future).json()["time_ok"] is False


def _ready_home(c, owner):
    hid = c.post(f"{P}/homes", headers=owner, json={"label": "R", "address": "Jl. X", "rt_rw": "RT01/RW01", "lat": LAT, "lng": LNG, "accuracy_m": 5}).json()["id"]
    c.put(f"{P}/homes/{hid}/profile", headers=owner, json=PROFILE)
    post_photo(c, f"{P}/homes/{hid}/photos", owner, "atap", seed=1)
    post_photo(c, f"{P}/homes/{hid}/photos", owner, "lantai", seed=2)
    return hid


def test_pdf_and_privacy():
    try:
        import weasyprint  # noqa: F401
    except (ImportError, OSError):
        import pytest

        pytest.skip("WeasyPrint belum bisa dimuat (di Windows butuh GTK)")
    with TestClient(app) as c:
        owner, funder = auth(c, "pemilik@tapak.id"), auth(c, "pendana@tapak.id")
        hid = _ready_home(c, owner)
        assert c.get(f"{P}/homes/{hid}/berkas.pdf", headers=owner).status_code == 404
        assert c.post(f"{P}/homes/{hid}/analyze", headers=owner).status_code == 200
        r = c.get(f"{P}/homes/{hid}/berkas.pdf", headers=owner)
        assert r.status_code == 200 and r.content[:4] == b"%PDF"
        assert c.get(f"{P}/homes/{hid}/berkas.pdf", headers=funder).status_code == 403
        c.post(f"{P}/homes/{hid}/consents", headers=owner, json={"funder_email": "pendana@tapak.id"})
        assert c.get(f"{P}/homes/{hid}/berkas.pdf", headers=funder).content[:4] == b"%PDF"


def test_offline_sync_is_idempotent():
    from datetime import datetime, timedelta, timezone

    with TestClient(app) as c:
        owner = auth(c, "pemilik@tapak.id")
        hid = c.post(f"{P}/homes", headers=owner, json={"label": "R", "address": "x", "lat": LAT, "lng": LNG, "accuracy_m": 5}).json()["id"]
        url = f"{P}/homes/{hid}/photos"
        old = (datetime.now(timezone.utc) - timedelta(hours=5)).isoformat()

        late = post_photo(c, url, owner, "atap", taken=old)
        assert late.json()["time_ok"] is False

        def send(**extra):
            import io
            from tests.helpers import image_bytes

            return c.post(url, headers=owner, data={"kind": "atap", "lat": LAT, "lng": LNG, "accuracy_m": 5, "taken_at": old, **extra}, files={"file": ("a.jpg", io.BytesIO(image_bytes(9)), "image/jpeg")})

        first = send(offline="true", client_id="draf-1").json()
        assert first["offline"] is True and first["time_ok"] is True
        again = send(offline="true", client_id="draf-1").json()
        assert again["id"] == first["id"]
        assert len(c.get(f"{P}/homes/{hid}", headers=owner).json()["photos"]) == 1


def test_async_worker_mode(monkeypatch):
    import app.main as m
    from app.tasks import celery_app

    celery_app.conf.task_always_eager = True
    monkeypatch.setattr(m, "ASYNC_WORKER", True)
    with TestClient(app) as c:
        owner = auth(c, "pemilik@tapak.id")
        hid = _ready_home(c, owner)
        r = c.post(f"{P}/homes/{hid}/analyze", headers=owner)
        assert r.status_code == 202
        d = c.get(f"{P}/homes/{hid}", headers=owner).json()
        assert d["analysis_status"] == "selesai" and d["plan"]["stages"]
