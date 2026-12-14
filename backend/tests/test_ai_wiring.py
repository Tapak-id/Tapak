import io

from fastapi.testclient import TestClient

from app import ai_client
from app.main import app
from tests.helpers import LAT, LNG, image_bytes, post_photo
from tests.test_flow import PROFILE, auth

P = "/api/v1"


def _rumah(c, owner):
    h = c.post(f"{P}/homes", headers=owner, json={"label": "Rumah uji", "address": "Jl. Uji 1", "rt_rw": "RT05/RW02", "lat": LAT, "lng": LNG, "accuracy_m": 5}).json()
    hid = h["id"]
    c.put(f"{P}/homes/{hid}/profile", headers=owner, json=PROFILE)
    post_photo(c, f"{P}/homes/{hid}/photos", owner, "atap", seed=1)
    post_photo(c, f"{P}/homes/{hid}/photos", owner, "lantai", seed=2)
    d = c.post(f"{P}/homes/{hid}/analyze", headers=owner).json()
    return hid, d["plan"]["stages"][0]["id"]


def test_duplicate_photo_rejected_and_ai_check_stored(monkeypatch):
    monkeypatch.setattr(ai_client, "banding", lambda a, b, bagian: {"tersedia": True, "bagian": bagian, "putusan": "tampak_berubah"})
    with TestClient(app) as c:
        owner, funder = auth(c, "pemilik@tapak.id"), auth(c, "pendana@tapak.id")
        hid, sid = _rumah(c, owner)
        url = f"{P}/stages/{sid}/photos"
        data = image_bytes(900)

        def kirim(kind, raw, lat=LAT):
            from datetime import datetime, timezone
            return c.post(url, headers=owner, data={"kind": kind, "lat": lat, "lng": LNG, "accuracy_m": 5, "taken_at": datetime.now(timezone.utc).isoformat()},
                          files={"file": ("a.jpg", io.BytesIO(raw), "image/jpeg")})

        assert kirim("sebelum", data).status_code == 201
        assert kirim("sesudah", data).status_code == 422  # foto sesudah sama dengan foto sebelum
        assert kirim("sesudah", image_bytes(901), lat=LAT + 0.0001).status_code == 201

        c.post(f"{P}/homes/{hid}/consents", headers=owner, json={"funder_email": "pendana@tapak.id"})
        assert c.post(f"{P}/stages/{sid}/submit", headers=owner).json()["status"] == "diajukan"

        q = c.get(f"{P}/funder/stages", headers=funder).json()
        item = next(x for x in q if x["stage"]["id"] == sid)
        assert item["ai"]["putusan"] == "tampak_berubah" and {p["kind"] for p in item["photos"]} == {"sebelum", "sesudah"}
        assert "address" not in str(item)
        assert c.get(f"{P}/stages/{sid}/ai-check", headers=funder).json()["tersedia"] is True
        assert c.get(f"{P}/stages/{sid}/ai-check", headers=owner).status_code == 403


def test_documents(monkeypatch):
    with TestClient(app) as c:
        owner, funder = auth(c, "pemilik@tapak.id"), auth(c, "pendana@tapak.id")
        hid = c.post(f"{P}/homes", headers=owner, json={"label": "R", "address": "A", "rt_rw": "RT01/RW01", "lat": LAT, "lng": LNG, "accuracy_m": 5}).json()["id"]
        f = lambda: {"file": ("d.jpg", io.BytesIO(image_bytes(5)), "image/jpeg")}
        assert c.post(f"{P}/homes/{hid}/documents", headers=owner, data={"jenis": "ktp"}, files=f()).status_code == 422
        assert c.post(f"{P}/homes/{hid}/documents", headers=owner, data={"jenis": "aneh"}, files=f()).status_code == 422
        r = c.post(f"{P}/homes/{hid}/documents", headers=owner, data={"jenis": "surat_keterangan"}, files=f())
        assert r.status_code == 201 and r.json()["perlu_tinjau"] is True and r.json()["hasil"]["tersedia"] is False
        assert len(c.get(f"{P}/homes/{hid}/documents", headers=owner).json()) == 1
        assert c.get(f"{P}/homes/{hid}/documents", headers=funder).status_code == 403
