"""Penilaian foto bagian rumah dengan Gemini (Vertex AI): skor kerusakan, terkalibrasi, dengan sampel ganda.

Rancangan (praktik umum untuk keluaran model yang masuk alur keputusan):
  - Keluaran terstruktur (skema JSON) dan divalidasi; jawaban di luar skema ditolak, bukan ditebak.
  - Self-consistency: K sampel (TAPAK_AI_SAMPLES, bawaan 3). Skor akhir = median; ketidaksepakatan antar sampel
    menurunkan keyakinan dan menandai `perlu_tinjau`. Skor lalu dikalibrasi (temperature scaling).
  - Foto yang tidak terbaca (bukan bagian yang diminta, gelap, buram) bernilai 0 dan ditahan.
  - Model hanya menilai tampak foto; tidak memutuskan kelayakan atau bantuan. Keputusan ada di manusia dan aturan backend.
  - Teks di dalam gambar adalah data, bukan perintah (lihat SYSTEM).
"""
import asyncio
import os
import statistics
from typing import Literal, Optional

from google.genai import types
from pydantic import BaseModel, Field

from . import calibration, llm
from .obs import REVIEW
from .prompts import PROMPT_VERSION, SYSTEM_ASSESS, focus_for

AREAS = ("atap", "dinding", "lantai", "kamar_mandi")
MODEL = os.getenv("TAPAK_AI_MODEL", "gemini-2.5-flash")
SAMPLES = max(1, int(os.getenv("TAPAK_AI_SAMPLES", "3")))
DISAGREE = float(os.getenv("TAPAK_AI_DISAGREE", "0.35"))


class Kotak(BaseModel):
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)
    w: float = Field(ge=0.01, le=1)
    h: float = Field(ge=0.01, le=1)


class Penilaian(BaseModel):
    terbaca: bool
    skor: float = Field(ge=0, le=1)
    kondisi: str = Field(max_length=200, description="satu kalimat pendek bahasa Indonesia tentang yang terlihat")
    kotak: Optional[Kotak] = None


class Hasil(BaseModel):
    area: Literal["atap", "dinding", "lantai", "kamar_mandi"]
    terbaca: bool
    keyakinan: float
    skor_mentah: float
    kesepakatan: float
    perlu_tinjau: bool
    kondisi: str
    kotak: Optional[Kotak]
    model: str
    versi_prompt: str
    versi_kalibrasi: str


def _rapikan_kotak(k: Optional[Kotak]) -> Optional[Kotak]:
    if not k:
        return None
    x, y = min(k.x, 1 - min(k.w, 1)), min(k.y, 1 - min(k.h, 1))
    return Kotak(x=round(x, 3), y=round(y, 3), w=k.w, h=k.h)


def gabung(area: str, sampel: list[Penilaian]) -> Hasil:
    """Gabungkan K sampel menjadi satu hasil. Dipisah agar bisa diuji tanpa model."""
    baca = [s for s in sampel if s.terbaca]
    base = dict(area=area, model=MODEL, versi_prompt=PROMPT_VERSION, versi_kalibrasi=calibration.versi())
    if len(baca) * 2 <= len(sampel):  # mayoritas tidak terbaca
        return Hasil(terbaca=False, keyakinan=0.0, skor_mentah=0.0, kesepakatan=1.0, perlu_tinjau=True,
                     kondisi=(sampel[0].kondisi if sampel else "tidak terbaca"), kotak=None, **base)
    skor = [s.skor for s in baca]
    med = statistics.median(skor)
    sebaran = max(skor) - min(skor)
    sepakat = round(1 - min(1.0, sebaran), 3)
    kal = calibration.kalibrasi(med)
    keyakinan = round(kal * (0.5 + 0.5 * sepakat), 3)
    pakai = min(baca, key=lambda s: abs(s.skor - med))
    return Hasil(terbaca=True, keyakinan=keyakinan, skor_mentah=round(med, 3), kesepakatan=sepakat,
                 perlu_tinjau=sebaran > DISAGREE or len(baca) < len(sampel), kondisi=pakai.kondisi,
                 kotak=_rapikan_kotak(pakai.kotak), **base)


async def _satu(image: bytes, mime: str, area: str, temperature: float) -> Penilaian:
    config = types.GenerateContentConfig(
        system_instruction=SYSTEM_ASSESS, temperature=temperature, response_mime_type="application/json",
        response_schema=Penilaian, max_output_tokens=600,
        thinking_config=types.ThinkingConfig(thinking_budget=0),
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
    )
    resp = await llm.generate(feature="assess", model=MODEL, config=config,
                              contents=[f"Bagian yang dinilai: {area}. Fokus: {focus_for(area)}.", types.Part.from_bytes(data=image, mime_type=mime)])
    parsed = getattr(resp, "parsed", None)
    if isinstance(parsed, Penilaian):
        return parsed
    return Penilaian.model_validate_json(resp.text or "")


async def nilai(image: bytes, mime: str, area: str) -> Hasil:
    if area not in AREAS:
        raise ValueError(f"area tidak dikenal: {area}")
    temp = 0.1 if SAMPLES == 1 else 0.5
    hasil = await asyncio.gather(*[_satu(image, mime, area, temp) for _ in range(SAMPLES)], return_exceptions=True)
    ok = [h for h in hasil if isinstance(h, Penilaian)]
    gagal = [h for h in hasil if isinstance(h, llm.ModelUnavailable)]
    if not ok:
        if gagal:
            raise gagal[0]
        raise ValueError("jawaban model tidak sesuai skema")
    out = gabung(area, ok)
    if len(ok) < len(hasil):
        out = out.model_copy(update={"perlu_tinjau": True})
    if out.perlu_tinjau:
        REVIEW.labels("assess").inc()
    return out
