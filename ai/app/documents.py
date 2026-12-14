"""Pembacaan dokumen (nota, bukti transfer, surat keterangan RT, bukti status tanah) dengan Gemini + validasi deterministik.

Prinsip: minimisasi data (UU PDP). Skema sengaja tidak meminta nama, NIK, nomor rekening, atau alamat.
KTP tidak diproses di layanan ini: gambar identitas memang dirancang diproses di infrastruktur sendiri (VPC), bukan dikirim ke model.
Hasil model dicek ulang oleh kode (jumlah item vs total, tanggal masuk akal); yang janggal ditandai `perlu_tinjau`.
"""
import os
from datetime import date, datetime
from typing import Literal, Optional

from google.genai import types
from pydantic import BaseModel, Field

from . import llm
from .obs import REVIEW
from .prompts import PROMPT_VERSION, SYSTEM_DOC

MODEL = os.getenv("TAPAK_AI_MODEL", "gemini-2.5-flash")
JENIS = ("nota", "bukti_transfer", "surat_keterangan", "status_tanah")
DITOLAK = {"ktp": "KTP tidak diproses oleh layanan AI. Gambar identitas diproses di infrastruktur sendiri."}


class Item(BaseModel):
    uraian: str = Field(max_length=120)
    jumlah: Optional[float] = None
    satuan: Optional[str] = Field(default=None, max_length=20)
    harga_satuan: Optional[int] = Field(default=None, ge=0)
    subtotal: Optional[int] = Field(default=None, ge=0)


class Nota(BaseModel):
    terbaca: bool
    toko: Optional[str] = Field(default=None, max_length=80)
    tanggal: Optional[str] = Field(default=None, description="YYYY-MM-DD")
    item: list[Item] = Field(default_factory=list, max_length=60)
    total: Optional[int] = Field(default=None, ge=0, description="rupiah, bilangan bulat")


class BuktiTransfer(BaseModel):
    terbaca: bool
    nominal: Optional[int] = Field(default=None, ge=0, description="rupiah")
    tanggal: Optional[str] = Field(default=None, description="YYYY-MM-DD")
    berhasil: Optional[bool] = None
    referensi: Optional[str] = Field(default=None, max_length=40)


class SuratKeterangan(BaseModel):
    terbaca: bool
    jenis: Optional[Literal["waris", "domisili", "tidak_mampu", "kepemilikan_rumah", "lainnya"]] = None
    penerbit: Optional[Literal["rt", "rw", "kelurahan", "lainnya"]] = None
    tanggal: Optional[str] = Field(default=None, description="YYYY-MM-DD")
    ada_tanda_tangan: Optional[bool] = None
    ada_stempel: Optional[bool] = None


class StatusTanah(BaseModel):
    terbaca: bool
    jenis: Optional[Literal["shm", "shgb", "ajb", "girik", "petok_d", "lainnya"]] = None
    ada_stempel_atau_tanda_tangan_pejabat: Optional[bool] = None


SKEMA = {"nota": Nota, "bukti_transfer": BuktiTransfer, "surat_keterangan": SuratKeterangan, "status_tanah": StatusTanah}
PETUNJUK = {
    "nota": "nota atau struk toko bahan bangunan: nama toko, tanggal, daftar item, total",
    "bukti_transfer": "bukti transfer bank: nominal, tanggal, apakah berhasil, nomor referensi (bukan nomor rekening)",
    "surat_keterangan": "surat keterangan dari RT/RW/kelurahan: jenis, penerbit, tanggal, ada tanda tangan, ada stempel",
    "status_tanah": "dokumen status tanah: jenis (SHM/SHGB/AJB/girik/petok D), ada stempel atau tanda tangan pejabat",
}


class HasilDokumen(BaseModel):
    jenis: str
    terbaca: bool
    data: dict
    peringatan: list[str]
    perlu_tinjau: bool
    model: str
    versi_prompt: str


def _tgl(s: Optional[str]) -> Optional[date]:
    try:
        return datetime.strptime(s, "%Y-%m-%d").date() if s else None
    except ValueError:
        return None


def validasi(jenis: str, d: BaseModel, hari_ini: date | None = None) -> list[str]:
    """Pemeriksaan deterministik atas hasil model. Kembalikan daftar peringatan (kosong = tidak ada yang janggal)."""
    hari_ini = hari_ini or date.today()
    w: list[str] = []
    raw = d.model_dump()
    if not raw.get("terbaca"):
        return ["dokumen tidak terbaca atau bukan jenis yang diminta"]
    if "tanggal" in raw:
        t = _tgl(raw["tanggal"])
        if raw["tanggal"] and t is None:
            w.append("format tanggal tidak valid")
        elif t is None:
            w.append("tanggal tidak terbaca")
        elif t > hari_ini:
            w.append("tanggal di masa depan")
        elif (hari_ini - t).days > 400:
            w.append("tanggal lebih dari 13 bulan lalu")
    if jenis == "nota":
        total, item = raw.get("total"), raw.get("item") or []
        if total is None:
            w.append("total nota tidak terbaca")
        if not item:
            w.append("daftar item tidak terbaca")
        subs = [i["subtotal"] for i in item if i.get("subtotal") is not None]
        if total and subs and len(subs) == len(item):
            if abs(sum(subs) - total) > max(1000, round(total * 0.01)):
                w.append(f"jumlah item ({sum(subs)}) tidak sama dengan total ({total})")
        for i in item:
            if i.get("jumlah") and i.get("harga_satuan") and i.get("subtotal"):
                if abs(i["jumlah"] * i["harga_satuan"] - i["subtotal"]) > max(500, i["subtotal"] * 0.02):
                    w.append(f"hitungan baris '{i['uraian'][:30]}' tidak cocok")
                    break
    elif jenis == "bukti_transfer":
        if not raw.get("nominal"):
            w.append("nominal tidak terbaca")
        if raw.get("berhasil") is False:
            w.append("status transfer tidak berhasil")
    elif jenis == "surat_keterangan":
        if raw.get("ada_tanda_tangan") is not True:
            w.append("tanda tangan tidak terlihat")
        if raw.get("ada_stempel") is not True:
            w.append("stempel tidak terlihat")
        if not raw.get("jenis"):
            w.append("jenis surat tidak jelas")
    elif jenis == "status_tanah":
        if not raw.get("jenis"):
            w.append("jenis dokumen tanah tidak jelas")
    return w


async def baca(image: bytes, mime: str, jenis: str) -> HasilDokumen:
    if jenis in DITOLAK:
        raise PermissionError(DITOLAK[jenis])
    if jenis not in SKEMA:
        raise ValueError(f"jenis dokumen tidak dikenal: {jenis}")
    skema = SKEMA[jenis]
    config = types.GenerateContentConfig(
        system_instruction=SYSTEM_DOC, temperature=0.0, response_mime_type="application/json", response_schema=skema,
        max_output_tokens=2500, thinking_config=types.ThinkingConfig(thinking_budget=0),
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
    )
    resp = await llm.generate(feature="document", model=MODEL, config=config,
                              contents=[f"Jenis dokumen: {PETUNJUK[jenis]}.", types.Part.from_bytes(data=image, mime_type=mime)])
    parsed = getattr(resp, "parsed", None)
    try:
        d = parsed if isinstance(parsed, skema) else skema.model_validate_json(resp.text or "")
    except Exception as e:  # noqa: BLE001
        raise ValueError("jawaban model tidak sesuai skema") from e
    w = validasi(jenis, d)
    if w:
        REVIEW.labels("document").inc()
    return HasilDokumen(jenis=jenis, terbaca=d.terbaca, data=d.model_dump(), peringatan=w, perlu_tinjau=bool(w), model=MODEL, versi_prompt=PROMPT_VERSION)
