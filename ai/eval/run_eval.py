"""Jalankan penilai pada foto berlabel lalu cetak laporan (matriks konfusi, F1, recall bahaya, ECE).

Struktur: <folder>/labels.jsonl dengan baris {"file": "rumah01_atap.jpg", "area": "atap", "label": 1, "rumah": "rumah01"}
Butuh kredensial Vertex AI (memanggil model sungguhan, berbayar). Tulis hasil mentah ke --keluar untuk fit_temperature.
"""
import argparse
import asyncio
import json
from pathlib import Path

from app import assessor
from eval.metrics import laporan


async def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("folder")
    ap.add_argument("--keluar", help="tulis JSONL {skor,label,area,rumah} untuk fit_temperature")
    a = ap.parse_args()
    d = Path(a.folder)
    rows = [json.loads(x) for x in (d / "labels.jsonl").read_text(encoding="utf-8").splitlines() if x.strip()]
    hasil = []
    for r in rows:
        data = (d / r["file"]).read_bytes()
        mime = "image/png" if r["file"].lower().endswith(".png") else "image/jpeg"
        h = await assessor.nilai(data, mime, r["area"])
        hasil.append({"skor": h.skor_mentah, "keyakinan": h.keyakinan, "label": r["label"], "area": r["area"], "rumah": r.get("rumah"), "terbaca": h.terbaca})
    baca = [h for h in hasil if h["terbaca"]]
    print(json.dumps({"semua": laporan([h["label"] for h in baca], [h["keyakinan"] for h in baca]), "tidak_terbaca": len(hasil) - len(baca)}, indent=2, ensure_ascii=False))
    if a.keluar:
        Path(a.keluar).write_text("\n".join(json.dumps(h, ensure_ascii=False) for h in hasil) + "\n", encoding="utf-8")


if __name__ == "__main__":
    asyncio.run(main())
