import io

from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import LAT, LNG, image_bytes, post_photo
from tests.test_flow import PROFILE, auth

P = "/api/v1"


def setup_home(c):
    owner, funder = auth(c, "pemilik@tapak.id"), auth(c, "pendana@tapak.id")
    hid = c.post(f"{P}/homes", headers=owner, json={"label": "R", "address": "x", "rt_rw": "RT05/RW02", "lat": LAT, "lng": LNG, "accuracy_m": 5}).json()["id"]
    c.put(f"{P}/homes/{hid}/profile", headers=owner, json=PROFILE)
    post_photo(c, f"{P}/homes/{hid}/photos", owner, "atap", seed=1)
    post_photo(c, f"{P}/homes/{hid}/photos", owner, "lantai", seed=2)
    c.post(f"{P}/homes/{hid}/analyze", headers=owner)
    c.post(f"{P}/homes/{hid}/consents", headers=owner, json={"funder_email": "pendana@tapak.id"})
    return owner, funder, hid


def test_versions_notifications_and_savings():
    with TestClient(app) as c:
        owner, funder, hid = setup_home(c)
        v = c.get(f"{P}/homes/{hid}/versions", headers=owner).json()
        assert v[0]["pemicu"] == "rencana dicek" and v[0]["v"] == 1
        new = c.post(f"{P}/homes/{hid}/versions", headers=owner, json={"pemicu": "foto atap baru"}).json()
        assert new["v"] == 2
        assert [x["v"] for x in c.get(f"{P}/homes/{hid}/versions", headers=funder).json()] == [2]
        assert c.get(f"{P}/homes/{hid}/versions/1", headers=funder).status_code == 404
        assert "snapshot" in c.get(f"{P}/homes/{hid}/versions/1", headers=owner).json()

        notes = c.get(f"{P}/notifications?unread=true", headers=funder).json()
        assert any("versi baru" in n["isi"] for n in notes)
        c.post(f"{P}/notifications/{notes[0]['id']}/read", headers=funder)
        assert len(c.get(f"{P}/notifications?unread=true", headers=funder).json()) == len(notes) - 1
        c.post(f"{P}/notifications/read-all", headers=funder)
        assert c.get(f"{P}/notifications?unread=true", headers=funder).json() == []

        fid_ = c.get(f"{P}/funders", headers=owner).json()
        c.put(f"{P}/funder/program", headers=funder, json={"name": "Rumah Layak", "ceiling": 9_000_000, "covered_work": ["atap", "sanitasi"]})
        fid_ = c.get(f"{P}/funders", headers=owner).json()[0]["id"]
        d = c.put(f"{P}/homes/{hid}/dana", headers=owner, json={"jenis": "arisan RT", "per_bulan": 250000, "saldo": 0, "funder_id": fid_, "pilihan": {"Tahap 3": "tabungan sendiri"}}).json()
        assert {t["sumber"] for t in d["tahap"]} == {"lembaga", "tabungan"}
        assert d["butuh_tabungan"] > 0 and d["bulan_menabung"] >= 1
        assert c.get(f"{P}/homes/{hid}/dana", headers=owner).json()["tabungan"]["per_bulan"] == 250000


def test_reports():
    with TestClient(app) as c:
        owner, funder, hid = setup_home(c)
        c.put(f"{P}/funder/program", headers=funder, json={"name": "Rumah Layak", "ceiling": 9_000_000, "covered_work": ["atap", "sanitasi"]})
        fid_ = c.get(f"{P}/funders", headers=owner).json()[0]["id"]
        rep = c.get(f"{P}/funder/reports/program", headers=funder).json()
        row = next(r for r in rep["baris"] if True)
        assert rep["ringkasan"]["rumah"] >= 1 and row["didanai"] in ("ya", "tidak")
        csv_text = c.get(f"{P}/funder/reports/program.csv", headers=funder).text
        assert csv_text.startswith("id_berkas,rt")
        one = c.get(f"{P}/funder/reports/homes/{hid}", headers=funder).json()
        assert one["tahap"] and one["versi_terbaru"]
        assert c.get(f"{P}/funder/reports/program", headers=owner).status_code == 403
        ap = c.post(f"{P}/homes/{hid}/applications", headers=owner, json={"funder_id": fid_, "stage_orders": [1], "bagikan": {"kondisiFoto": True, "rencana": True}}).json()
        assert c.post(f"{P}/funder/applications/{ap['id']}/survey", headers=funder, json={"done": True}).json()["disurvei"] is True


def test_org_staff_and_regions():
    with TestClient(app) as c:
        admin = auth(c, "pendana@tapak.id")
        org = c.get(f"{P}/funder/org", headers=admin).json()
        assert org["nama"] == "Lembaga Contoh" and org["saya"]["peran_staf"] == "admin"
        s = {"pemilik_menjawab": False, "versi_baru": True, "ringkasan_mingguan": True}
        assert c.put(f"{P}/funder/org/settings", headers=admin, json=s).json()["notifikasi"] == s
        c.put(f"{P}/funder/org/settings", headers=admin, json={**s, "pemilik_menjawab": True})

        inv = c.post(f"{P}/funder/org/invite", headers=admin, json={"email": "peninjau@tapak.id", "name": "Mas V", "peran": "peninjau"})
        assert inv.status_code == 201 and inv.json()["status"] == "Diundang"
        assert c.post(f"{P}/auth/login", json={"email": "peninjau@tapak.id", "password": "apapun1"}).status_code == 401
        acc = c.post(f"{P}/auth/invite/accept", json={"token": inv.json()["invite_token"], "password": "rahasia1"})
        assert acc.status_code == 200
        rev = {"Authorization": f"Bearer {acc.json()['token']}"}
        assert c.post(f"{P}/auth/invite/accept", json={"token": inv.json()["invite_token"], "password": "rahasia1"}).status_code == 400

        assert c.put(f"{P}/funder/org/settings", headers=rev, json=s).status_code == 403
        assert c.put(f"{P}/funder/program", headers=rev, json={"name": "x", "ceiling": 1, "covered_work": []}).status_code == 403
        assert c.post(f"{P}/funder/org/invite", headers=rev, json={"email": "z@tapak.id", "name": "Z", "peran": "admin"}).status_code == 403
        assert c.get(f"{P}/funder/org", headers=rev).json()["nama"] == "Lembaga Contoh"
        assert isinstance(c.get(f"{P}/funder/homes", headers=rev).json(), list)

        mid = inv.json()["id"]
        assert c.delete(f"{P}/funder/org/members/{mid}", headers=admin).status_code == 200
        assert c.post(f"{P}/auth/login", json={"email": "peninjau@tapak.id", "password": "rahasia1"}).status_code == 401
        assert c.get(f"{P}/me", headers=rev).status_code == 401
        me = c.get(f"{P}/me", headers=admin).json()["id"]
        assert c.delete(f"{P}/funder/org/members/{me}", headers=admin).status_code == 409

        helper = auth(c, "pendamping@tapak.id")
        r = c.post(f"{P}/regions", headers=helper, json={"kelurahan": "KX", "rw": 2, "rt": 7, "nama": "RT 07 Kelurahan X"})
        assert r.json()["kode"] == "KX-02-RT07"
        assert c.post(f"{P}/regions", headers=helper, json={"kelurahan": "KX", "rw": 2, "rt": 7, "nama": "dup"}).status_code == 409
        assert c.post(f"{P}/regions", headers=helper, json={"kelurahan": "kx1", "rw": 2, "rt": 7, "nama": "bad"}).status_code == 422
        assert c.post(f"{P}/auth/region", json={"kode": "KX-02-RT07"}).status_code == 200
        qr = c.get(f"{P}/regions/KX-02-RT07/qr.svg", headers=helper)
        assert qr.status_code == 200 and b"<svg" in qr.content
        assert any(x["kode"] == "KX-02-RT07" for x in c.get(f"{P}/regions", headers=admin).json())
        assert c.post(f"{P}/regions", headers=auth(c, "pemilik@tapak.id"), json={"kelurahan": "KX", "rw": 1, "rt": 1, "nama": "x"}).status_code == 403


def test_findings_have_location_box_and_default_program():
    with TestClient(app) as c:
        owner, funder, hid = setup_home(c)
        t = c.get(f"{P}/homes/{hid}", headers=owner).json()["assessment"]["temuan"]
        for f in t["yakin"] + t["tanya"]:
            k = f["kotak"]
            assert 0 <= k["x"] <= 1 and 0 <= k["y"] <= 1 and 0 < k["w"] <= 1 and 0 < k["h"] <= 1 and f["foto_id"]
        fs = c.get(f"{P}/funders", headers=owner).json()
        assert fs and fs[0]["plafon"] > 0 and fs[0]["pekerjaan"]
        assert "plafon" in c.put(f"{P}/homes/{hid}/dana", headers=owner, json={"per_bulan": 250000, "funder_id": fs[0]["id"]}).json()
