import io
from datetime import date

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from app import assessor, calibration, compare, documents, llm, main, quality
from eval import metrics

client = TestClient(main.app)


def foto(fmt="JPEG", warna="gray", ukuran=(640, 480), garis=False):
    im = Image.new("RGB", ukuran, warna)
    if garis:
        d = ImageDraw.Draw(im)
        for i in range(0, ukuran[0], 8):
            d.line([(i, 0), (i, ukuran[1])], fill="black" if (i // 8) % 2 else "white", width=2)
    b = io.BytesIO()
    im.save(b, fmt)
    return b.getvalue()


@pytest.fixture(autouse=True)
def siap(monkeypatch):
    monkeypatch.setattr(main.gemini_client, "is_configured", lambda: True)
    monkeypatch.setattr(main, "TOKEN", "")


def hasil(skor=0.8, terbaca=True, kotak=None, **kw):
    base = dict(area="atap", terbaca=terbaca, keyakinan=skor, skor_mentah=skor, kesepakatan=1.0, perlu_tinjau=False,
                kondisi="atap berkarat", kotak=kotak, model="m", versi_prompt="v", versi_kalibrasi="k")
    base.update(kw)
    return assessor.Hasil(**base)


def post_foto(url="/v1/photo-assessment", data=None, content=None, name="a.jpg", mime="image/jpeg"):
    return client.post(url, data=data or {"area": "atap"}, files={"file": (name, content or foto(), mime)})


# ---------- penilaian foto ----------
def test_assessment_ok(monkeypatch):
    async def f(*a): return hasil(0.8)
    monkeypatch.setattr(assessor, "nilai", f)
    r = post_foto()
    assert r.status_code == 200 and r.json()["keyakinan"] == 0.8 and r.headers["x-request-id"]


def test_area_salah():
    assert post_foto(data={"area": "pagar"}).status_code == 422


def test_bukan_gambar_dan_format():
    assert post_foto(content=b"bukan gambar").status_code == 422
    assert post_foto(content=foto("GIF"), name="a.gif", mime="image/gif").status_code == 422


def test_terlalu_besar(monkeypatch):
    monkeypatch.setattr(main, "MAX_BYTES", 100)
    assert post_foto().status_code == 413


def test_token(monkeypatch):
    async def f(*a): return hasil()
    monkeypatch.setattr(assessor, "nilai", f)
    monkeypatch.setattr(main, "TOKEN", "rahasia")
    assert post_foto().status_code == 401
    r = client.post("/v1/photo-assessment", data={"area": "atap"}, files={"file": ("a.jpg", foto(), "image/jpeg")}, headers={"X-Internal-Token": "rahasia"})
    assert r.status_code == 200
    assert client.get("/metrics").status_code == 401


def test_model_tidak_tersedia_dan_galat(monkeypatch):
    async def mati(*a): raise llm.ModelUnavailable("x")
    monkeypatch.setattr(assessor, "nilai", mati)
    assert post_foto().status_code == 503

    async def aneh(*a): raise ValueError("skema salah")
    monkeypatch.setattr(assessor, "nilai", aneh)
    assert post_foto().status_code == 502


def test_gemini_belum_dikonfigurasi(monkeypatch):
    monkeypatch.setattr(main.gemini_client, "is_configured", lambda: False)
    assert post_foto().status_code == 503


def test_health_dan_metrics():
    h = client.get("/health").json()
    assert h["ok"] and "versi_kalibrasi" in h
    assert b"tapak_ai_requests_total" in client.get("/metrics").content


# ---------- penggabungan sampel dan kalibrasi ----------
def P(skor, terbaca=True):
    return assessor.Penilaian(terbaca=terbaca, skor=skor, kondisi="x", kotak=None)


def test_gabung_sepakat_dan_tidak():
    sepakat = assessor.gabung("atap", [P(0.8), P(0.82), P(0.78)])
    assert not sepakat.perlu_tinjau and sepakat.kesepakatan > 0.9 and sepakat.keyakinan > 0.7
    beda = assessor.gabung("atap", [P(0.1), P(0.9), P(0.5)])
    assert beda.perlu_tinjau and beda.keyakinan < sepakat.keyakinan


def test_gabung_tidak_terbaca_ditahan():
    h = assessor.gabung("atap", [P(0.9, False), P(0.9, False), P(0.8)])
    assert not h.terbaca and h.keyakinan == 0 and h.perlu_tinjau


def test_kotak_dirapikan():
    k = assessor._rapikan_kotak(assessor.Kotak(x=0.8, y=0.8, w=0.5, h=0.5))
    assert k.x + k.w <= 1.001 and k.y + k.h <= 1.001


def test_kalibrasi_suhu():
    assert abs(calibration.kalibrasi(0.8, 1.0) - 0.8) < 1e-3
    assert calibration.kalibrasi(0.9, 3.0) < 0.9
    assert calibration.kalibrasi(0.1, 3.0) > 0.1
    assert calibration.kalibrasi(0.5, 2.0) == pytest.approx(0.5)


# ---------- kualitas foto ----------
def test_kualitas_gelap_dan_buram():
    gelap = quality.periksa(foto(warna=(10, 10, 10), garis=False))
    assert not gelap.lolos and "terlalu_gelap" in gelap.alasan
    buram = quality.periksa(foto(warna=(128, 128, 128)))
    assert not buram.lolos and "buram" in buram.alasan
    kecil = quality.periksa(foto(ukuran=(100, 100), garis=True))
    assert "resolusi_rendah" in kecil.alasan


def test_kualitas_lolos_dan_sidik():
    a = quality.periksa(foto(garis=True))
    assert a.lolos and len(a.sidik) == 16 and a.pesan is None
    assert quality.jarak(a.sidik, a.sidik) == 0


def test_endpoint_quality():
    r = post_foto("/v1/photo-quality", data={}, content=foto(garis=True))
    assert r.status_code == 200 and r.json()["lolos"]


# ---------- dokumen ----------
def test_validasi_nota():
    ok = documents.Nota(terbaca=True, toko="TB Maju", tanggal="2026-12-01", total=300000,
                        item=[documents.Item(uraian="seng", jumlah=2, harga_satuan=100000, subtotal=200000), documents.Item(uraian="paku", jumlah=1, harga_satuan=100000, subtotal=100000)])
    assert documents.validasi("nota", ok, date(2026, 12, 10)) == []
    salah = ok.model_copy(update={"total": 450000})
    assert any("tidak sama dengan total" in w for w in documents.validasi("nota", salah, date(2026, 12, 10)))
    masa_depan = ok.model_copy(update={"tanggal": "2027-05-01"})
    assert "tanggal di masa depan" in documents.validasi("nota", masa_depan, date(2026, 12, 10))
    tak_terbaca = documents.Nota(terbaca=False)
    assert documents.validasi("nota", tak_terbaca)


def test_validasi_lain():
    assert "tanda tangan tidak terlihat" in documents.validasi("surat_keterangan", documents.SuratKeterangan(terbaca=True, jenis="waris", tanggal="2026-12-01", ada_tanda_tangan=False, ada_stempel=True), date(2026, 12, 10))
    assert "status transfer tidak berhasil" in documents.validasi("bukti_transfer", documents.BuktiTransfer(terbaca=True, nominal=1000, tanggal="2026-12-01", berhasil=False), date(2026, 12, 10))


def test_ktp_ditolak():
    r = client.post("/v1/document-extraction", data={"jenis": "ktp"}, files={"file": ("a.jpg", foto(), "image/jpeg")})
    assert r.status_code == 422 and "KTP" in r.json()["detail"]
    assert client.post("/v1/document-extraction", data={"jenis": "lain"}, files={"file": ("a.jpg", foto(), "image/jpeg")}).status_code == 422


def test_endpoint_dokumen(monkeypatch):
    async def f(image, mime, jenis):
        return documents.HasilDokumen(jenis=jenis, terbaca=True, data={"total": 1}, peringatan=[], perlu_tinjau=False, model="m", versi_prompt="v")
    monkeypatch.setattr(documents, "baca", f)
    r = client.post("/v1/document-extraction", data={"jenis": "nota"}, files={"file": ("a.jpg", foto(), "image/jpeg")})
    assert r.status_code == 200 and r.json()["jenis"] == "nota"


# ---------- sebelum/sesudah ----------
def test_keputusan_banding():
    ok = compare.Pertimbangan(objek_sama="ya", sudut_mirip="ya", perbaikan_terlihat="ya", alasan="a")
    assert compare.keputusan(12, ok) == (False, [])
    audit, alasan = compare.keputusan(1, ok)
    assert audit and any("identik" in a for a in alasan)
    assert compare.keputusan(40, ok)[0]
    assert compare.keputusan(12, None)[0]
    tdk = compare.Pertimbangan(objek_sama="ya", sudut_mirip="ya", perbaikan_terlihat="tidak", alasan="a")
    assert compare.keputusan(12, tdk)[0]


def test_endpoint_banding(monkeypatch):
    async def f(a, b, ma, mb, bagian):
        return compare.HasilBanding(jarak_sidik=10, identik=False, terlalu_beda=False, pertimbangan=None, perlu_audit=True, alasan_audit=["x"], model="m", versi_prompt="v")
    monkeypatch.setattr(compare, "banding", f)
    r = client.post("/v1/before-after", data={"bagian": "atap"}, files={"sebelum": ("a.jpg", foto(), "image/jpeg"), "sesudah": ("b.jpg", foto(), "image/jpeg")})
    assert r.status_code == 200 and r.json()["perlu_audit"]


# ---------- ketahanan pemanggil model ----------
@pytest.mark.asyncio
async def test_retry_lalu_berhasil(monkeypatch):
    class Err(Exception):
        code = 503
    panggilan = {"n": 0}

    class M:
        async def generate_content(self, **k):
            panggilan["n"] += 1
            if panggilan["n"] < 3:
                raise Err()
            return type("R", (), {"usage_metadata": None})()

    class C:
        aio = type("A", (), {"models": M()})()

    monkeypatch.setattr(llm.gemini_client, "get_client", lambda: C())
    monkeypatch.setattr(llm, "RETRIES", 3)

    async def cepat(_): return None
    monkeypatch.setattr(llm.asyncio, "sleep", cepat)
    await llm.generate(feature="t", model="m", contents=[], config=None)
    assert panggilan["n"] == 3


@pytest.mark.asyncio
async def test_error_tidak_bisa_diulang_dan_breaker(monkeypatch):
    class Err(Exception):
        code = 400

    class M:
        async def generate_content(self, **k): raise Err()

    class C:
        aio = type("A", (), {"models": M()})()

    monkeypatch.setattr(llm.gemini_client, "get_client", lambda: C())
    monkeypatch.setattr(llm, "_fails", 0)
    monkeypatch.setattr(llm, "_open_until", 0.0)
    for _ in range(llm.BREAKER_FAILS):
        with pytest.raises(llm.ModelUnavailable):
            await llm.generate(feature="t", model="m", contents=[], config=None)
    assert llm._open_until > 0  # sirkuit terbuka, panggilan berikut langsung ditolak
    with pytest.raises(llm.ModelUnavailable):
        await llm.generate(feature="t", model="m", contents=[], config=None)
    llm._open_until = 0.0


# ---------- metrik evaluasi ----------
def test_metrik():
    label = [1, 1, 1, 0, 0, 0]
    skor = [0.9, 0.8, 0.4, 0.3, 0.6, 0.1]
    k = metrics.konfusi(label, skor, 0.5)
    assert (k["tp"], k["fn"], k["fp"], k["tn"]) == (2, 1, 1, 2)
    assert k["recall"] == pytest.approx(0.6667, abs=1e-3)
    assert metrics.ece([1, 0], [1.0, 0.0]) == 0.0
    assert metrics.ece([0, 0, 0, 0], [0.9, 0.9, 0.9, 0.9]) == pytest.approx(0.9)
    r = metrics.laporan(label, skor)
    assert r["sebaran_tampil"] == {"yakin": 2, "tanya": 1, "ditahan": 3}


# ---------- skema harus diterima SDK Gemini (kesalahan ini baru ketahuan saat panggilan sungguhan) ----------
def test_semua_skema_diterima_sdk():
    from google import genai
    from google.genai import _transformers as t

    c = genai.Client(vertexai=True, project="x", location="us-central1")
    for m in (assessor.Penilaian, documents.Nota, documents.BuktiTransfer, documents.SuratKeterangan, documents.StatusTanah, compare.Pertimbangan):
        t.t_schema(c._api_client, m)


# ---------- jalur penuh dengan klien Gemini palsu ----------
class _Resp:
    def __init__(self, parsed=None, text=None):
        self.parsed, self.text, self.usage_metadata = parsed, text, None


def _klien(jawaban):
    class M:
        def __init__(self): self.i = 0

        async def generate_content(self, **k):
            j = jawaban[self.i % len(jawaban)]
            self.i += 1
            return j

    return type("C", (), {"aio": type("A", (), {"models": M()})()})()


async def test_nilai_penuh(monkeypatch):
    KL = lambda j: (lambda c: (lambda: c))(_klien(j))
    monkeypatch.setattr(llm.gemini_client, "get_client", KL([_Resp(parsed=P(0.7)), _Resp(parsed=P(0.75)), _Resp(text='{"terbaca":true,"skor":0.72,"kondisi":"karat","kotak":null}')]))
    monkeypatch.setattr(assessor, "SAMPLES", 3)
    h = await assessor.nilai(foto(), "image/jpeg", "atap")
    assert h.terbaca and 0.5 < h.keyakinan <= 0.75 and not h.perlu_tinjau


async def test_nilai_sebagian_gagal_ditandai_tinjau(monkeypatch):
    KL = lambda j: (lambda c: (lambda: c))(_klien(j))
    monkeypatch.setattr(llm.gemini_client, "get_client", KL([_Resp(parsed=P(0.7)), _Resp(text="bukan json"), _Resp(parsed=P(0.7))]))
    monkeypatch.setattr(assessor, "SAMPLES", 3)
    h = await assessor.nilai(foto(), "image/jpeg", "atap")
    assert h.perlu_tinjau


async def test_nilai_semua_skema_salah(monkeypatch):
    KL = lambda j: (lambda c: (lambda: c))(_klien(j))
    monkeypatch.setattr(llm.gemini_client, "get_client", KL([_Resp(text="x")]))
    monkeypatch.setattr(assessor, "SAMPLES", 2)
    with pytest.raises(ValueError):
        await assessor.nilai(foto(), "image/jpeg", "atap")


async def test_baca_dokumen_penuh(monkeypatch):
    n = documents.Nota(terbaca=True, toko="TB", tanggal=date.today().isoformat(), total=100000, item=[documents.Item(uraian="seng", jumlah=1, harga_satuan=100000, subtotal=100000)])
    KL = lambda j: (lambda c: (lambda: c))(_klien(j))
    monkeypatch.setattr(llm.gemini_client, "get_client", KL([_Resp(parsed=n)]))
    h = await documents.baca(foto(), "image/jpeg", "nota")
    assert h.terbaca and not h.perlu_tinjau and h.data["total"] == 100000
    with pytest.raises(PermissionError):
        await documents.baca(foto(), "image/jpeg", "ktp")


async def test_banding_tetap_jalan_saat_model_mati(monkeypatch):
    async def mati(**k): raise llm.ModelUnavailable("x")
    monkeypatch.setattr(llm, "generate", mati)
    h = await compare.banding(foto(garis=True), foto(garis=True), "image/jpeg", "image/jpeg", "atap")
    assert h.identik and h.perlu_audit and h.pertimbangan is None
