"""Layanan AI Tapak: penilaian foto rumah dengan Gemini di Vertex AI. Dipanggil backend lewat jaringan internal."""
import hmac
import io
import logging
import os

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from . import assessor, gemini_client

logging.basicConfig(level=logging.INFO)
app = FastAPI(title="Tapak AI", docs_url=None if os.getenv("TAPAK_ENV") == "production" else "/docs", redoc_url=None)

MAX_BYTES = 10 * 1024 * 1024
TOKEN = os.getenv("TAPAK_AI_TOKEN", "")
MIME = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}


def periksa_token(x_internal_token: str = Header(default="")):
    if TOKEN and not hmac.compare_digest(x_internal_token, TOKEN):
        raise HTTPException(401, "Token internal salah.")


@app.get("/health")
def health():
    return {"ok": True, "model": assessor.MODEL, "gemini_siap": gemini_client.is_configured()}


@app.post("/v1/photo-assessment", dependencies=[Depends(periksa_token)])
async def photo_assessment(area: str = Form(...), file: UploadFile = File(...)) -> assessor.Hasil:
    if area not in assessor.AREAS:
        raise HTTPException(422, f"area harus salah satu dari {', '.join(assessor.AREAS)}.")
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
    if not gemini_client.is_configured():
        raise HTTPException(503, "Gemini belum dikonfigurasi di layanan AI.")
    try:
        return await assessor.nilai(data, MIME[fmt], area)
    except ValueError as e:
        raise HTTPException(502, str(e)) from e
    except Exception:  # noqa: BLE001
        logging.getLogger("tapak-ai").exception("Panggilan Gemini gagal")
        raise HTTPException(502, "Layanan model gagal merespons.") from None
