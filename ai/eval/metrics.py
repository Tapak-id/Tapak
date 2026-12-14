"""Metrik evaluasi sesuai rencana validasi pilot: matriks konfusi, presisi/recall/F1, recall bahaya, dan ECE."""
import math
from typing import Iterable, Sequence


def konfusi(label: Sequence[int], skor: Sequence[float], ambang: float = 0.5) -> dict:
    tp = fp = tn = fn = 0
    for y, p in zip(label, skor):
        pred = p >= ambang
        if y and pred: tp += 1
        elif y and not pred: fn += 1
        elif not y and pred: fp += 1
        else: tn += 1
    pres = tp / (tp + fp) if tp + fp else 0.0
    rec = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * pres * rec / (pres + rec) if pres + rec else 0.0
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn, "presisi": round(pres, 4), "recall": round(rec, 4), "f1": round(f1, 4)}


def ece(label: Sequence[int], skor: Sequence[float], bin_n: int = 10) -> float:
    """Expected Calibration Error pada skor kelas positif."""
    n = len(label)
    if n == 0:
        return 0.0
    total = 0.0
    for b in range(bin_n):
        lo, hi = b / bin_n, (b + 1) / bin_n
        idx = [i for i, p in enumerate(skor) if (lo <= p < hi) or (b == bin_n - 1 and p == 1.0)]
        if not idx:
            continue
        acc = sum(label[i] for i in idx) / len(idx)
        conf = sum(skor[i] for i in idx) / len(idx)
        total += len(idx) / n * abs(acc - conf)
    return round(total, 4)


def nll(label: Sequence[int], skor: Iterable[float]) -> float:
    eps = 1e-6
    return -sum(math.log(min(1 - eps, max(eps, p))) if y else math.log(min(1 - eps, max(eps, 1 - p))) for y, p in zip(label, skor)) / max(1, len(label))


def laporan(label: Sequence[int], skor: Sequence[float], ambang_tanya: float = 0.5, ambang_yakin: float = 0.75) -> dict:
    """Ringkasan pada ambang tampil produk: >= yakin, tanya..yakin, < tanya (ditahan, dicek tukang)."""
    k = konfusi(label, skor, ambang_tanya)
    n = len(label)
    return {
        "n": n, "positif": sum(label), "konfusi_di_ambang_tanya": k, "recall_bahaya": k["recall"],
        "ece": ece(label, skor), "nll": round(nll(label, skor), 4),
        "sebaran_tampil": {
            "yakin": sum(1 for p in skor if p >= ambang_yakin),
            "tanya": sum(1 for p in skor if ambang_tanya <= p < ambang_yakin),
            "ditahan": sum(1 for p in skor if p < ambang_tanya),
        },
        "target": {"recall_bahaya_min": 0.90, "kesepakatan_kelayakan_min": 0.80},
    }
