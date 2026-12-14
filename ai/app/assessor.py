"""Penilaian satu foto bagian rumah dengan Gemini (Vertex AI).

Keluaran dipakai backend sebagai skor keyakinan kerusakan (0..1) dan kotak lokasi perkiraan.
Aturan yang dijaga di sini:
  - Model hanya menilai tampak luar foto; ia tidak memutuskan kelayakan atau bantuan.
  - Foto yang tidak menampilkan bagian yang diminta, atau terlalu gelap/buram, dinilai tidak terbaca (skor 0).
    Backend menahan skor rendah dan menyerahkannya ke pengecekan tukang di lokasi.
  - Orang atau wajah di foto diabaikan dan tidak dideskripsikan.
"""
import json
import os
from typing import Literal, Optional

from google.genai import types
from pydantic import BaseModel, Field

from . import gemini_client

AREAS = ("atap", "dinding", "lantai", "kamar_mandi")
MODEL = os.getenv("TAPAK_AI_MODEL", "gemini-2.5-flash")

FOKUS = {
    "atap": "atap atau plafon: bocor, berlubang, karat, rangka lapuk, noda air",
    "dinding": "dinding: retak, lembap, jamur, cat/plesteran mengelupas, material tidak tahan lama",
    "lantai": "lantai: tanah, retak, tidak kedap, rusak",
    "kamar_mandi": "kamar mandi/jamban: tidak ada tangki septik, tidak tertutup, tidak higienis, tidak ada leher angsa",
}

SYSTEM = (
    "Kamu membantu menilai kondisi rumah dari satu foto untuk program perbaikan rumah. "
    "Nilai HANYA bagian yang diminta. Beri skor kerusakan 0 sampai 1 (0 = baik, 1 = rusak berat) secara konservatif: "
    "jangan membesar-besarkan, dan beri skor tinggi hanya bila kerusakan terlihat jelas di foto. "
    "Jika foto tidak menampilkan bagian yang diminta, terlalu gelap, atau buram, set terbaca=false dan skor 0. "
    "Abaikan orang dan wajah; jangan mendeskripsikannya. Jangan menebak hal yang tidak terlihat. "
    "kotak adalah perkiraan area kerusakan paling jelas dalam koordinat 0..1 (x, y sudut kiri atas; w, h lebar dan tinggi), atau null."
)


class Kotak(BaseModel):
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)
    w: float = Field(gt=0, le=1)
    h: float = Field(gt=0, le=1)


class Penilaian(BaseModel):
    terbaca: bool
    skor: float = Field(ge=0, le=1)
    kondisi: str = Field(description="satu kalimat pendek bahasa Indonesia tentang yang terlihat")
    kotak: Optional[Kotak] = None


class Hasil(BaseModel):
    area: Literal["atap", "dinding", "lantai", "kamar_mandi"]
    terbaca: bool
    keyakinan: float
    kondisi: str
    kotak: Optional[Kotak]
    model: str


def _bersihkan(p: Penilaian) -> Penilaian:
    if not p.terbaca:
        return Penilaian(terbaca=False, skor=0.0, kondisi=p.kondisi, kotak=None)
    k = p.kotak
    if k and (k.x + k.w > 1.001 or k.y + k.h > 1.001):
        k = Kotak(x=min(k.x, 1 - min(k.w, 1)), y=min(k.y, 1 - min(k.h, 1)), w=k.w, h=k.h)
    return Penilaian(terbaca=True, skor=round(p.skor, 3), kondisi=p.kondisi, kotak=k)


async def nilai(image: bytes, mime: str, area: str) -> Hasil:
    if area not in AREAS:
        raise ValueError(f"area tidak dikenal: {area}")
    client = gemini_client.get_client()
    config = types.GenerateContentConfig(
        system_instruction=SYSTEM,
        temperature=0.1,
        response_mime_type="application/json",
        response_schema=Penilaian,
        max_output_tokens=600,
        thinking_config=types.ThinkingConfig(thinking_budget=0),
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
    )
    resp = await client.aio.models.generate_content(
        model=MODEL,
        contents=[f"Bagian yang dinilai: {area}. Fokus: {FOKUS[area]}.", types.Part.from_bytes(data=image, mime_type=mime)],
        config=config,
    )
    try:
        p = Penilaian.model_validate(getattr(resp, "parsed", None) or json.loads(resp.text or "{}"))
    except Exception as e:  # noqa: BLE001
        raise ValueError(f"jawaban model tidak sesuai skema: {e}") from e
    p = _bersihkan(p)
    return Hasil(area=area, terbaca=p.terbaca, keyakinan=p.skor, kondisi=p.kondisi, kotak=p.kotak, model=MODEL)
