"""Pembanding foto sebelum dan sesudah. Sidik jari dHash (deterministik) + pertimbangan model; hanya menyarankan audit.

Tidak pernah menyetujui tahap. Hasil `perlu_audit=true` bila foto identik (kemungkinan unggah ganda), terlalu beda (kemungkinan
tempat lain), model menilai objek/sudut tidak sama, atau perbaikan tidak tampak.
"""
import io
import os
from typing import Literal

from google.genai import types
from PIL import Image
from pydantic import BaseModel, Field

from . import llm
from .obs import REVIEW
from .prompts import PROMPT_VERSION, SYSTEM_COMPARE
from .quality import dhash, jarak

MODEL = os.getenv("TAPAK_AI_MODEL", "gemini-2.5-flash")
IDENTIK = int(os.getenv("TAPAK_HASH_IDENTIK", "3"))
BEDA = int(os.getenv("TAPAK_HASH_BEDA", "30"))


class Pertimbangan(BaseModel):
    objek_sama: Literal["ya", "tidak", "tidak_jelas"]
    sudut_mirip: Literal["ya", "tidak", "tidak_jelas"]
    perbaikan_terlihat: Literal["ya", "tidak", "tidak_jelas"]
    alasan: str = Field(max_length=240)


class HasilBanding(BaseModel):
    jarak_sidik: int
    identik: bool
    terlalu_beda: bool
    pertimbangan: Pertimbangan | None
    perlu_audit: bool
    alasan_audit: list[str]
    model: str
    versi_prompt: str


def sidik_dari(data: bytes) -> str:
    with Image.open(io.BytesIO(data)) as im:
        return f"{dhash(im.convert('L')):016x}"


def keputusan(jarak_s: int, p: Pertimbangan | None) -> tuple[bool, list[str]]:
    a: list[str] = []
    if jarak_s <= IDENTIK:
        a.append("foto sebelum dan sesudah hampir identik")
    if jarak_s >= BEDA:
        a.append("foto sangat berbeda, mungkin bukan tempat yang sama")
    if p is None:
        a.append("pertimbangan model tidak tersedia")
    else:
        if p.objek_sama != "ya":
            a.append("objek tidak dipastikan sama")
        if p.sudut_mirip != "ya":
            a.append("sudut foto tidak dipastikan mirip")
        if p.perbaikan_terlihat != "ya":
            a.append("perbaikan tidak terlihat jelas")
    return bool(a), a


async def banding(sebelum: bytes, sesudah: bytes, mime_a: str, mime_b: str, bagian: str) -> HasilBanding:
    j = jarak(sidik_dari(sebelum), sidik_dari(sesudah))
    pert: Pertimbangan | None = None
    try:
        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_COMPARE, temperature=0.0, response_mime_type="application/json", response_schema=Pertimbangan,
            max_output_tokens=500, thinking_config=types.ThinkingConfig(thinking_budget=0),
            automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        )
        resp = await llm.generate(feature="compare", model=MODEL, config=config, contents=[
            f"Bagian: {bagian}. Foto pertama = SEBELUM, foto kedua = SESUDAH.",
            types.Part.from_bytes(data=sebelum, mime_type=mime_a), types.Part.from_bytes(data=sesudah, mime_type=mime_b)])
        parsed = getattr(resp, "parsed", None)
        pert = parsed if isinstance(parsed, Pertimbangan) else Pertimbangan.model_validate_json(resp.text or "")
    except llm.ModelUnavailable:
        pert = None
    except Exception:  # noqa: BLE001
        pert = None
    audit, alasan = keputusan(j, pert)
    if audit:
        REVIEW.labels("compare").inc()
    return HasilBanding(jarak_sidik=j, identik=j <= IDENTIK, terlalu_beda=j >= BEDA, pertimbangan=pert, perlu_audit=audit,
                        alasan_audit=alasan, model=MODEL, versi_prompt=PROMPT_VERSION)
