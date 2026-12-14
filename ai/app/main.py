"""Layanan AI Tapak (Gemini di Vertex AI). Dipanggil backend lewat jaringan internal; tidak dibuka ke publik."""
import hmac
import io
import logging
import os
import time

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, Response, UploadFile
from PIL import Image, UnidentifiedImageError
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest

from . import assessor, calibration, compare, documents, gemini_client, llm, obs, quality

obs.setup_logging()
log = logging.getLogger("tapak-ai")
app = FastAPI(title="Tapak AI", docs_url=None if os.getenv("TAPAK_ENV") == "production" else "/docs", redoc_url=None)

MAX_BYTES = 10 * 1024 * 1024
TOKEN = os.getenv("TAPAK_AI_TOKEN", "")
MIME = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}


@app.middleware("http")
async def pantau(request: Request, call_next):
    rid = obs.new_request_id(request.headers.get("x-request-id"))
    mulai = time.perf_counter()
    status = 500
    try:
        resp = await call_next(request)
        status = resp.status_code
        resp.headers["x-request-id"] = rid
        return resp
    finally:
        ep = request.url.path
        obs.REQS.labels(ep, str(status)).inc()
        obs.LATENCY.labels(ep).observe(time.perf_counter() - mulai)
        log.info("selesai", extra={"ctx": {"endpoint": ep, "status": status, "ms": round((time.perf_counter() - mulai) * 1000)}})


def periksa_token(x_internal_token: str = Header(default="")):
    if TOKEN and not hmac.compare_digest(x_internal_token, TOKEN):
        raise HTTPException(401, "Token internal salah.")


async def baca_gambar(file: UploadFile) -> tuple[bytes, str]:
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Foto maksimal 10 MB.")
    try:
        with Image.open(io.BytesIO(data)) as im:
            fmt = im.format or ""
            im.verify()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(422, "Berkas bukan gambar yang valid.") from None
    if fmt not in MIME:
        raise HTTPException(422, "Format foto harus JPEG, PNG, atau WEBP.")
    return data, MIME[fmt]


def butuh_model():
    if not gemini_client.is_configured():
        raise HTTPException(503, "Gemini belum dikonfigurasi di layanan AI.")


def galat_model(e: Exception):
    if isinstance(e, llm.ModelUnavailable):
        raise HTTPException(503, "Layanan model sedang tidak tersedia.") from None
    if isinstance(e, ValueError):
        raise HTTPException(502, str(e)) from e
    log.exception("galat tak terduga")
    raise HTTPException(502, "Layanan model gagal merespons.") from None


@app.get("/health")
def health():
    return {"ok": True, "model": assessor.MODEL, "gemini_siap": gemini_client.is_configured(),
            "versi_kalibrasi": calibration.versi(), "sampel": assessor.SAMPLES}


@app.get("/metrics", dependencies=[Depends(periksa_token)])
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)


@app.post("/v1/photo-quality", dependencies=[Depends(periksa_token)])
async def photo_quality(file: UploadFile = File(...)) -> quality.Kualitas:
    data, _ = await baca_gambar(file)
    return quality.periksa(data)


@app.post("/v1/photo-assessment", dependencies=[Depends(periksa_token)])
async def photo_assessment(area: str = Form(...), file: UploadFile = File(...)) -> assessor.Hasil:
    if area not in assessor.AREAS:
        raise HTTPException(422, f"area harus salah satu dari {', '.join(assessor.AREAS)}.")
    data, mime = await baca_gambar(file)
    butuh_model()
    try:
        return await assessor.nilai(data, mime, area)
    except Exception as e:  # noqa: BLE001
        galat_model(e)


@app.post("/v1/document-extraction", dependencies=[Depends(periksa_token)])
async def document_extraction(jenis: str = Form(...), file: UploadFile = File(...)) -> documents.HasilDokumen:
    if jenis in documents.DITOLAK:
        raise HTTPException(422, documents.DITOLAK[jenis])
    if jenis not in documents.JENIS:
        raise HTTPException(422, f"jenis harus salah satu dari {', '.join(documents.JENIS)}.")
    data, mime = await baca_gambar(file)
    butuh_model()
    try:
        return await documents.baca(data, mime, jenis)
    except Exception as e:  # noqa: BLE001
        galat_model(e)


@app.post("/v1/before-after", dependencies=[Depends(periksa_token)])
async def before_after(bagian: str = Form(...), sebelum: UploadFile = File(...), sesudah: UploadFile = File(...)) -> compare.HasilBanding:
    if bagian not in assessor.AREAS and bagian not in ("rangka", "bangunan"):
        raise HTTPException(422, "bagian tidak dikenal.")
    a, ma = await baca_gambar(sebelum)
    b, mb = await baca_gambar(sesudah)
    butuh_model()
    try:
        return await compare.banding(a, b, ma, mb, bagian)
    except Exception as e:  # noqa: BLE001
        galat_model(e)
