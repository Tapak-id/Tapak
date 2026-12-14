"""Pemeriksaan kualitas dan keaslian foto tanpa model (deterministik, CPU saja).

Kecerahan rata-rata, ketajaman (varians Laplacian pada gambar dikecilkan), resolusi minimum, sidik jari dHash 64-bit
untuk mendeteksi foto ganda, serta EXIF waktu/lokasi bila ada. Ambang dapat diubah lewat env.
"""
import io
import os
from datetime import datetime
from typing import Optional

import numpy as np
from PIL import ExifTags, Image, ImageOps
from pydantic import BaseModel

MIN_BRIGHT = float(os.getenv("TAPAK_MIN_BRIGHT", "60"))
MIN_SHARP = float(os.getenv("TAPAK_MIN_SHARP", "40"))
MIN_SIDE = int(os.getenv("TAPAK_MIN_SIDE", "480"))


class Kualitas(BaseModel):
    lolos: bool
    kecerahan: float
    ketajaman: float
    lebar: int
    tinggi: int
    sidik: str
    alasan: list[str]
    pesan: Optional[str]
    exif_waktu: Optional[str]
    exif_lat: Optional[float]
    exif_lng: Optional[float]


def _dms(v, ref) -> float | None:
    try:
        d, m, s = (float(x) for x in v)
        r = d + m / 60 + s / 3600
        return -r if ref in ("S", "W") else r
    except Exception:  # noqa: BLE001
        return None


def exif_info(im: Image.Image) -> tuple[Optional[str], Optional[float], Optional[float]]:
    try:
        ex = im.getexif()
    except Exception:  # noqa: BLE001
        return None, None, None
    waktu = None
    for tag in (36867, 306):  # DateTimeOriginal, DateTime
        v = ex.get_ifd(0x8769).get(tag) if tag == 36867 else ex.get(tag)
        if v:
            try:
                waktu = datetime.strptime(str(v), "%Y:%m:%d %H:%M:%S").isoformat()
            except ValueError:
                pass
            break
    gps = ex.get_ifd(ExifTags.IFD.GPSInfo) if hasattr(ExifTags, "IFD") else {}
    lat = lng = None
    if gps and 2 in gps and 4 in gps:
        lat, lng = _dms(gps[2], gps.get(1)), _dms(gps[4], gps.get(3))
    return waktu, lat, lng


def dhash(gray: Image.Image) -> int:
    a = np.asarray(gray.resize((9, 8), Image.LANCZOS), dtype=np.int16)
    bits = (a[:, 1:] > a[:, :-1]).flatten()
    return int("".join("1" if b else "0" for b in bits), 2)


def jarak(a: str, b: str) -> int:
    return bin(int(a, 16) ^ int(b, 16)).count("1")


def periksa(data: bytes) -> Kualitas:
    with Image.open(io.BytesIO(data)) as raw:
        im = ImageOps.exif_transpose(raw)
        waktu, lat, lng = exif_info(raw)
        w, h = im.size
        gray = im.convert("L")
    small = gray.copy()
    small.thumbnail((640, 640))
    a = np.asarray(small, dtype=np.float32)
    terang = float(a.mean())
    lap = 4 * a[1:-1, 1:-1] - a[:-2, 1:-1] - a[2:, 1:-1] - a[1:-1, :-2] - a[1:-1, 2:]
    tajam = float(lap.var())
    alasan, pesan = [], None
    if terang < MIN_BRIGHT:
        alasan.append("terlalu_gelap"); pesan = "Foto terlalu gelap. Nyalakan lampu atau senter, lalu foto ulang."
    if tajam < MIN_SHARP:
        alasan.append("buram"); pesan = pesan or "Foto buram. Tahan HP dengan stabil, lalu foto ulang."
    if min(w, h) < MIN_SIDE:
        alasan.append("resolusi_rendah"); pesan = pesan or "Foto terlalu kecil. Pakai kamera langsung, bukan tangkapan layar."
    return Kualitas(lolos=not alasan, kecerahan=round(terang, 1), ketajaman=round(tajam, 1), lebar=w, tinggi=h,
                    sidik=f"{dhash(gray):016x}", alasan=alasan, pesan=pesan, exif_waktu=waktu, exif_lat=lat, exif_lng=lng)
