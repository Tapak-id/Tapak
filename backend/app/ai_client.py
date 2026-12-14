"""Klien ke layanan AI (ai/). Hanya aktif bila TAPAK_AI_URL diisi. Gagal-terbuka untuk pemeriksaan tambahan (kualitas foto):
bila layanan mati, unggahan tetap diterima dan pemeriksaan lokal tetap berlaku."""
import os

import httpx


def aktif() -> bool:
    return bool(os.getenv("TAPAK_AI_URL"))


def _headers() -> dict:
    t = os.getenv("TAPAK_AI_TOKEN")
    return {"X-Internal-Token": t} if t else {}


def _url(path: str) -> str:
    return os.environ["TAPAK_AI_URL"].rstrip("/") + path


def kualitas(data: bytes) -> dict | None:
    """Hasil /v1/photo-quality, atau None bila layanan tidak tersedia."""
    if not aktif():
        return None
    try:
        r = httpx.post(_url("/v1/photo-quality"), files={"file": ("foto.jpg", data, "image/jpeg")}, headers=_headers(), timeout=float(os.getenv("TAPAK_AI_QUALITY_TIMEOUT", "5")))
        r.raise_for_status()
        return r.json()
    except Exception:
        return None


def baca_dokumen(data: bytes, jenis: str) -> dict:
    """Hasil /v1/document-extraction. Melempar httpx.HTTPError bila layanan gagal."""
    r = httpx.post(_url("/v1/document-extraction"), data={"jenis": jenis}, files={"file": ("dokumen.jpg", data, "image/jpeg")},
                   headers=_headers(), timeout=float(os.getenv("TAPAK_AI_TIMEOUT", "60")))
    r.raise_for_status()
    return r.json()


def banding(sebelum: bytes, sesudah: bytes, bagian: str) -> dict | None:
    """Hasil /v1/before-after, atau None bila layanan tidak tersedia (saran saja, tidak menghalangi pengajuan)."""
    if not aktif():
        return None
    try:
        r = httpx.post(_url("/v1/before-after"), data={"bagian": bagian},
                       files={"sebelum": ("a.jpg", sebelum, "image/jpeg"), "sesudah": ("b.jpg", sesudah, "image/jpeg")},
                       headers=_headers(), timeout=float(os.getenv("TAPAK_AI_TIMEOUT", "60")))
        r.raise_for_status()
        return r.json()
    except Exception:
        return None
