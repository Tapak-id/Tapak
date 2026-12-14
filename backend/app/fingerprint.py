"""Sidik jari foto untuk mendeteksi unggahan ganda (tanpa numpy; hanya Pillow).

Dua lapis: SHA-256 isi berkas (persis sama) dan dHash 64-bit (foto sama yang dikompres ulang atau diubah ukurannya).
Gambar yang hampir rata (varians sangat kecil) tidak informatif bagi dHash, jadi untuk gambar seperti itu hanya SHA-256 yang dipakai.
"""
import hashlib
import io
import os

from PIL import Image, ImageOps, ImageStat

DUP_BITS = int(os.getenv("TAPAK_DUP_BITS", "3"))
MIN_STD = 6.0


def hitung(data: bytes) -> dict:
    with Image.open(io.BytesIO(data)) as raw:
        g = ImageOps.exif_transpose(raw).convert("L")
    informatif = ImageStat.Stat(g.resize((64, 64))).stddev[0] >= MIN_STD
    px = list(g.resize((9, 8), Image.LANCZOS).tobytes())
    bits = "".join("1" if px[r * 9 + c + 1] > px[r * 9 + c] else "0" for r in range(8) for c in range(8))
    return {"sha": hashlib.sha256(data).hexdigest(), "dhash": f"{int(bits, 2):016x}", "informatif": informatif}


def sama(a: dict, b: dict) -> bool:
    if a["sha"] == b["sha"]:
        return True
    if a["informatif"] and b["informatif"]:
        return bin(int(a["dhash"], 16) ^ int(b["dhash"], 16)).count("1") <= DUP_BITS
    return False
