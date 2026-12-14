import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import konfig
from app.engines import get_scorer

IMG = {".jpg", ".jpeg", ".png", ".webp"}


def collect(root: Path):
    for area_dir in sorted(p for p in root.iterdir() if p.is_dir()):
        for label_dir in sorted(p for p in area_dir.iterdir() if p.is_dir() and p.name in ("rusak", "baik")):
            for f in sorted(label_dir.iterdir()):
                if f.suffix.lower() in IMG:
                    yield area_dir.name, label_dir.name == "rusak", f


def metrics(rows):
    tp = sum(1 for t, p, _ in rows if t and p)
    tn = sum(1 for t, p, _ in rows if not t and not p)
    fp = sum(1 for t, p, _ in rows if not t and p)
    fn = sum(1 for t, p, _ in rows if t and not p)
    n = len(rows)
    return {
        "n": n,
        "accuracy": round((tp + tn) / n, 3) if n else None,
        "precision": round(tp / (tp + fp), 3) if tp + fp else None,
        "recall": round(tp / (tp + fn), 3) if tp + fn else None,
        "confusion": {"tp": tp, "fp": fp, "tn": tn, "fn": fn},
    }


def main():
    ap = argparse.ArgumentParser(description="Benchmark mesin indikasi pada foto berlabel")
    ap.add_argument("dataset", type=Path, help="folder: <area>/<rusak|baik>/*.jpg, area = atap, dinding, lantai, kamar_mandi")
    ap.add_argument("--engine", default=None, choices=["simulasi", "clip"])
    ap.add_argument("--out", type=Path, default=None)
    args = ap.parse_args()

    name, scorer = get_scorer(args.engine)
    t = konfig()["ambang"]
    per_area, all_rows = {}, []
    for area, truth, path in collect(args.dataset):
        p = scorer(str(path), area)
        row = (truth, p >= t["tanya"], p)
        per_area.setdefault(area, []).append(row)
        all_rows.append(row)

    report = {"engine": name, "overall": metrics(all_rows), "per_area": {a: metrics(r) for a, r in per_area.items()}}
    claims = [r for r in all_rows if r[1]]
    sure = [r for r in claims if r[2] >= t["yakin"]]
    unsure = [r for r in claims if r[2] < t["yakin"]]
    report["klaim_rusak"] = {
        "tidak_ditampilkan_share": round(1 - len(claims) / len(all_rows), 3) if all_rows else None,
        "yakin": {"n": len(sure), "benar": round(sum(1 for r in sure if r[0]) / len(sure), 3) if sure else None},
        "tanya": {"n": len(unsure), "benar": round(sum(1 for r in unsure if r[0]) / len(unsure), 3) if unsure else None},
    }
    report["sapuan_ambang"] = {
        f"{th:.2f}": metrics([(r[0], r[2] >= th, r[2]) for r in all_rows]) for th in (0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95)
    }
    report["skor"] = [{"area": a, "rusak": r[0], "skor": round(r[2], 3)} for a, rows in per_area.items() for r in rows]
    text = json.dumps(report, indent=2, ensure_ascii=False)
    print(text)
    if args.out:
        args.out.write_text(text, encoding="utf-8")


if __name__ == "__main__":
    main()
