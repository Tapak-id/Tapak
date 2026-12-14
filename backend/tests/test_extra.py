import io

from fastapi.testclient import TestClient

from app.main import app
from tests.helpers import LAT, LNG, image_bytes, post_photo
from tests.test_flow import PROFILE, auth

P = "/api/v1"


def img(seed=1):
    return {"file": ("a.jpg", io.BytesIO(image_bytes(seed)), "image/jpeg")}


def test_otp_and_region():
    with TestClient(app) as c:
        assert c.post(f"{P}/auth/region", json={"kode": "BR-01-RT05"}).json()["nama"]
        assert c.post(f"{P}/auth/region", json={"kode": "XX-99-ZZ99"}).status_code == 404
        assert c.post(f"{P}/auth/region", json={"kode": "salah"}).status_code == 404
        assert c.post(f"{P}/auth/otp/request", json={"phone": "123"}).status_code == 422
        r = c.post(f"{P}/auth/otp/request", json={"phone": "0812-3456-7001", "kode": "BR-01-RT05"})
        code = r.json()["dev_code"]
        assert c.post(f"{P}/auth/otp/request", json={"phone": "081234567001"}).status_code == 429
        wrong = "000000" if code != "000000" else "111111"
        assert c.post(f"{P}/auth/otp/verify", json={"phone": "081234567001", "code": wrong}).status_code == 400
        ok = c.post(f"{P}/auth/otp/verify", json={"phone": "081234567001", "code": code, "name": "Bu Sari"})
        assert ok.status_code == 200 and ok.json()["user"]["role"] == "pemilik"
        assert c.post(f"{P}/auth/otp/verify", json={"phone": "081234567001", "code": code}).status_code == 400
        tok = {"Authorization": f"Bearer {ok.json()['token']}"}
        assert c.get(f"{P}/me", headers=tok).json()["name"] == "Bu Sari"


def test_otp_lockout():
    with TestClient(app) as c:
        c.post(f"{P}/auth/otp/request", json={"phone": "081234567002"})
        codes = [c.post(f"{P}/auth/otp/verify", json={"phone": "081234567002", "code": "999999"}).status_code for _ in range(6)]
        assert codes[:5] == [400] * 5 and codes[5] == 429


def test_helper_flow_requests_inspection_funding():
    with TestClient(app) as c:
        helper, funder, tukang = auth(c, "pendamping@tapak.id"), auth(c, "pendana@tapak.id"), auth(c, "tukang@tapak.id")
        h = c.post(f"{P}/helper/homes", headers=helper, json={
            "owner_phone": "081200000111", "owner_name": "Pak A", "label": "Rumah RT05", "address": "Jl. B", "rt_rw": "RT05/RW02",
            "region_code": "BR-01-RT05", "lat": LAT, "lng": LNG, "accuracy_m": 5}).json()
        hid = h["id"]
        assert post_photo(c, f"{P}/homes/{hid}/photos", helper, "atap").status_code == 409
        consent = {"menyusun_berkas_dan_rencana": True, "lokasi_foto": True, "dibantu_pendamping": True, "dibacakan_oleh": "Bu R"}
        assert c.put(f"{P}/homes/{hid}/data-consent", headers=helper, json=consent).status_code == 200
        assert c.put(f"{P}/homes/{hid}/profile", headers=helper, json=PROFILE).status_code == 200
        post_photo(c, f"{P}/homes/{hid}/photos", helper, "atap", seed=1)
        post_photo(c, f"{P}/homes/{hid}/photos", helper, "lantai", seed=2)
        d = c.post(f"{P}/homes/{hid}/analyze", headers=helper).json()
        stages = d["plan"]["stages"]
        assert "keyakinan" not in str(d["assessment"]["temuan"])
        assert c.get(f"{P}/helper/homes", headers=helper).json()[0]["status"] == "Sudah dicek"

        ho = c.post(f"{P}/helper/homes/{hid}/handover", headers=helper).json()
        owner = c.post(f"{P}/auth/otp/verify", json={"phone": "081200000111", "code": ho["dev_code"]}).json()
        owner_h = {"Authorization": f"Bearer {owner['token']}"}
        assert c.get(f"{P}/homes/{hid}", headers=owner_h).status_code == 200

        c.post(f"{P}/homes/{hid}/consents", headers=owner_h, json={"funder_email": "pendana@tapak.id"})
        c.post(f"{P}/homes/{hid}/consents", headers=owner_h, json={"funder_email": "tukang@tapak.id"})

        rq = c.post(f"{P}/funder/requests", headers=funder, json={"home_id": hid, "minta": "Foto atap baru"}).json()
        assert c.get(f"{P}/requests", headers=owner_h).json()[0]["status"] == "menunggu"
        ans = c.post(f"{P}/requests/{rq['id']}/answer", headers=owner_h, json={"approve": True, "ask_helper": True}).json()
        assert ans["status"] == "disetujui" and ans["helper_check"] == "diminta"
        assert len(c.get(f"{P}/helper/checks", headers=helper).json()) == 1
        assert c.post(f"{P}/helper/checks/{rq['id']}/done", headers=helper).json()["helper_check"] == "selesai"
        assert c.post(f"{P}/requests/{rq['id']}/answer", headers=owner_h, json={"approve": False}).status_code == 409

        s1 = stages[0]
        assert c.get(f"{P}/inspector/homes", headers=tukang).json()[0]["id"] == hid
        bad = c.post(f"{P}/homes/{hid}/inspections", headers=tukang, json={"stage_id": s1["id"], "inspector_name": "Pak T", "pertanyaan": [], "rab_override": {"ZZZ": {"vol_bawah": 1, "vol_atas": 2}}})
        assert bad.status_code == 422
        ins = c.post(f"{P}/homes/{hid}/inspections", headers=tukang, json={
            "stage_id": s1["id"], "inspector_name": "Pak T", "pertanyaan": [{"cek": "Usuk lapuk?", "jawaban": "ya, 4 batang"}],
            "catatan_dampak": "usuk 10-12", "rab_override": {"M03": {"vol_bawah": 10, "vol_atas": 12}}})
        assert ins.status_code == 201
        after = c.get(f"{P}/homes/{hid}", headers=owner_h).json()["plan"]["stages"][0]
        m03 = next(l for l in after["lines"] if l["kode"] == "M03")
        assert m03["vol_atas"] == 12 and after["cost_high"] > s1["cost_high"]
        assert c.post(f"{P}/homes/{hid}/inspections", headers=owner_h, json={"inspector_name": "x", "pertanyaan": []}).status_code == 403

        assert c.put(f"{P}/funder/program", headers=funder, json={"name": "Rumah Layak", "ceiling": 9_000_000, "covered_work": ["atap", "sanitasi"]}).status_code == 200
        fid = c.get(f"{P}/funders", headers=owner_h).json()[0]["id"]
        m = c.get(f"{P}/homes/{hid}/matches", headers=owner_h).json()
        assert m[0]["cocok"] and m[0]["tahap_ditanggung"] == [1, 2]
        orders = [s["order"] for s in stages]
        assert c.post(f"{P}/homes/{hid}/applications", headers=owner_h, json={"funder_id": fid, "stage_orders": orders, "bagikan": {"kondisiFoto": True, "rencana": False}}).status_code == 422
        ap = c.post(f"{P}/homes/{hid}/applications", headers=owner_h, json={"funder_id": fid, "stage_orders": orders, "bagikan": {"kondisiFoto": True, "rencana": True}})
        assert ap.status_code == 201
        assert c.post(f"{P}/homes/{hid}/applications", headers=owner_h, json={"funder_id": fid, "stage_orders": orders, "bagikan": {"kondisiFoto": True, "rencana": True}}).status_code == 409
        aid = ap.json()["id"]
        fl = c.get(f"{P}/funder/applications", headers=funder).json()[0]
        assert fl["kelengkapan"] == {"foto": True, "rencana": True} and "address" not in str(fl)
        assert c.post(f"{P}/funder/applications/{aid}/status", headers=funder, json={"status": "perlu_kelengkapan"}).status_code == 422
        assert c.post(f"{P}/funder/applications/{aid}/status", headers=funder, json={"status": "ditinjau"}).json()["status"] == "ditinjau"

        too_much = {"termin": [{"tahap": 1, "nominal": 6_000_000, "syarat": "langsung"}, {"tahap": 2, "nominal": 4_000_000, "syarat": "setelah_tahap_sebelumnya"}]}
        assert c.post(f"{P}/funder/applications/{aid}/decision", headers=funder, json=too_much).status_code == 422
        ok = {"termin": [{"tahap": 1, "nominal": 5_800_000, "syarat": "langsung"}, {"tahap": 2, "nominal": 3_000_000, "syarat": "setelah_tahap_sebelumnya"}],
              "tidak_didanai": [{"tahap": 3, "alasan": "di luar jenis pekerjaan"}], "dasar": "rapat komite"}
        dec = c.post(f"{P}/funder/applications/{aid}/decision", headers=funder, json=ok).json()
        assert dec["status"] == "didanai" and dec["total_didanai"] == 8_800_000
        assert c.post(f"{P}/funder/applications/{aid}/decision", headers=funder, json=ok).status_code == 409

        mine = c.get(f"{P}/homes/{hid}/applications", headers=owner_h).json()[0]["termin"]
        assert [t["siap"] for t in mine] == [True, False]
        send = lambda did, nominal: c.post(f"{P}/disbursements/{did}/received", headers=owner_h, data={"nominal": nominal, "tanggal": "2026-12-20"}, files=img())
        assert send(mine[1]["id"], 3_000_000).status_code == 409
        assert send(mine[0]["id"], 5_800_000).json()["status"] == "diterima"
        assert send(mine[0]["id"], 5_800_000).status_code == 409

        sid = stages[0]["id"]
        offers = c.get(f"{P}/stages/{sid}/belanja", headers=owner_h).json()["toko"]
        assert len(offers) == 3
        r = c.post(f"{P}/stages/{sid}/receipt", headers=owner_h, data={"toko": 1, "total_nota": offers[0]["total"]}, files=img()).json()
        assert r["cocok"] is True
        r2 = c.post(f"{P}/stages/{sid}/receipt", headers=owner_h, data={"toko": 2, "total_nota": offers[1]["total"] + 5000}, files=img()).json()
        assert r2["cocok"] is False and r2["selisih"] == 5000
        assert c.post(f"{P}/stages/{sid}/receipt", headers=owner_h, data={"toko": 9, "total_nota": 1}, files=img()).status_code == 422

        import os
        from app import ai_client
        os.environ.pop("TAPAK_AI_URL", None)
        assert c.post(f"{P}/stages/{sid}/receipt/scan", headers=owner_h, files=img()).status_code == 503
        os.environ["TAPAK_AI_URL"] = "http://ai.test"
        ai_client.baca_dokumen = lambda data, jenis: {"terbaca": True, "data": {"toko": "TB Maju", "tanggal": "2026-12-01", "total": 123000}, "peringatan": [], "perlu_tinjau": False}
        scan = c.post(f"{P}/stages/{sid}/receipt/scan", headers=owner_h, files=img()).json()
        assert scan["total_nota"] == 123000 and scan["toko_nama"] == "TB Maju" and not scan["perlu_tinjau"]
        os.environ.pop("TAPAK_AI_URL", None)

        log = c.get(f"{P}/funder/access-log", headers=funder).json()
        assert any("mengajukan" in l["aksi"] for l in log) and all("objek" in l for l in log)
        assert c.delete(f"{P}/homes/{hid}/helper", headers=owner_h).status_code == 200
        assert c.get(f"{P}/homes/{hid}", headers=helper).status_code == 403
