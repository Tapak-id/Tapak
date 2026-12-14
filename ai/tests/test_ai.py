import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import assessor, main

client = TestClient(main.app)


def foto(fmt="JPEG"):
    b = io.BytesIO()
    Image.new("RGB", (32, 32), "gray").save(b, fmt)
    return b.getvalue()


@pytest.fixture(autouse=True)
def siap(monkeypatch):
    monkeypatch.setattr(main.gemini_client, "is_configured", lambda: True)
    monkeypatch.setattr(main, "TOKEN", "")


def palsu(skor=0.8, terbaca=True, kotak=None):
    async def f(image, mime, area):
        return assessor.Hasil(area=area, terbaca=terbaca, keyakinan=skor, kondisi="atap berkarat", kotak=kotak, model="m")
    return f


def test_ok(monkeypatch):
    monkeypatch.setattr(assessor, "nilai", palsu(0.8))
    r = client.post("/v1/photo-assessment", data={"area": "atap"}, files={"file": ("a.jpg", foto(), "image/jpeg")})
    assert r.status_code == 200 and r.json()["keyakinan"] == 0.8


def test_area_salah():
    r = client.post("/v1/photo-assessment", data={"area": "pagar"}, files={"file": ("a.jpg", foto(), "image/jpeg")})
    assert r.status_code == 422


def test_bukan_gambar():
    r = client.post("/v1/photo-assessment", data={"area": "atap"}, files={"file": ("a.jpg", b"bukan gambar", "image/jpeg")})
    assert r.status_code == 422


def test_format_tidak_didukung():
    r = client.post("/v1/photo-assessment", data={"area": "atap"}, files={"file": ("a.gif", foto("GIF"), "image/gif")})
    assert r.status_code == 422


def test_token(monkeypatch):
    monkeypatch.setattr(main, "TOKEN", "rahasia")
    monkeypatch.setattr(assessor, "nilai", palsu())
    f = {"file": ("a.jpg", foto(), "image/jpeg")}
    assert client.post("/v1/photo-assessment", data={"area": "atap"}, files=f).status_code == 401
    assert client.post("/v1/photo-assessment", data={"area": "atap"}, files={"file": ("a.jpg", foto(), "image/jpeg")}, headers={"X-Internal-Token": "rahasia"}).status_code == 200


def test_model_gagal(monkeypatch):
    async def boom(*a):
        raise RuntimeError("down")
    monkeypatch.setattr(assessor, "nilai", boom)
    r = client.post("/v1/photo-assessment", data={"area": "atap"}, files={"file": ("a.jpg", foto(), "image/jpeg")})
    assert r.status_code == 502


def test_tidak_terbaca_dinolkan():
    p = assessor.Penilaian(terbaca=False, skor=0.9, kondisi="gelap", kotak=assessor.Kotak(x=0, y=0, w=1, h=1))
    c = assessor._bersihkan(p)
    assert c.skor == 0 and c.kotak is None


def test_kotak_dirapikan():
    p = assessor.Penilaian(terbaca=True, skor=0.7, kondisi="x", kotak=assessor.Kotak(x=0.8, y=0.8, w=0.5, h=0.5))
    k = assessor._bersihkan(p).kotak
    assert k.x + k.w <= 1.001 and k.y + k.h <= 1.001
