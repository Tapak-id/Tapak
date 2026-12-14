"""Cari suhu T yang meminimalkan NLL pada data berlabel lalu tulis config/kalibrasi.json.

Format masukan (JSONL, satu baris per foto): {"skor": 0.83, "label": 1}
  skor  = `skor_mentah` dari /v1/photo-assessment (bukan keyakinan yang sudah dikalibrasi)
  label = 1 bila dua ahli sipil sepakat ada kerusakan, 0 bila tidak
Gunakan data validasi (bukan data uji) dan pisahkan per rumah agar tidak bocor.

  python -m eval.fit_temperature data/validasi.jsonl --tulis
"""
import argparse
import json
from datetime import date
from pathlib import Path

from app.calibration import PATH, kalibrasi
from eval.metrics import ece, nll


def cari(label: list[int], skor: list[float]) -> float:
    best, best_t = float("inf"), 1.0
    t = 0.3
    while t <= 6.0:
        v = nll(label, [kalibrasi(p, t) for p in skor])
        if v < best:
            best, best_t = v, t
        t += 0.05
    return round(best_t, 2)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("jsonl")
    ap.add_argument("--tulis", action="store_true")
    a = ap.parse_args()
    rows = [json.loads(x) for x in Path(a.jsonl).read_text(encoding="utf-8").splitlines() if x.strip()]
    if len(rows) < 100:
        raise SystemExit(f"Hanya {len(rows)} contoh; minimal 100 (disarankan 600) agar kalibrasi bermakna.")
    label, skor = [int(r["label"]) for r in rows], [float(r["skor"]) for r in rows]
    t = cari(label, skor)
    sebelum, sesudah = ece(label, skor), ece(label, [kalibrasi(p, t) for p in skor])
    print(f"T={t}  ECE {sebelum} -> {sesudah}  (n={len(rows)})")
    if a.tulis:
        PATH.write_text(json.dumps({"versi": f"T{t}-{date.today().isoformat()}", "catatan": "Hasil eval/fit_temperature.py", "suhu": t,
                                    "dasar": {"n": len(rows), "ece_sebelum": sebelum, "ece_sesudah": sesudah}}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print("ditulis ke", PATH)


if __name__ == "__main__":
    main()
