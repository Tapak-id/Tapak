"""Kalibrasi skor dengan temperature scaling (Guo dkk., 2017): p' = sigmoid(logit(p) / T).

T dibaca dari config/kalibrasi.json (hasil eval/fit_temperature.py pada data berlabel ahli sipil).
Selama belum ada data berlabel, T = 1 dan versinya "belum-dikalibrasi", yang ikut dicatat di setiap hasil.
"""
import json
import math
import os
from functools import lru_cache
from pathlib import Path

PATH = Path(os.getenv("TAPAK_CALIBRATION", Path(__file__).resolve().parent.parent / "config" / "kalibrasi.json"))
EPS = 1e-4


@lru_cache(maxsize=1)
def muat() -> dict:
    d = json.loads(PATH.read_text(encoding="utf-8"))
    if not (0.1 <= float(d["suhu"]) <= 20):
        raise ValueError("suhu kalibrasi di luar rentang wajar")
    return d


def kalibrasi(p: float, suhu: float | None = None) -> float:
    t = suhu if suhu is not None else muat()["suhu"]
    p = min(1 - EPS, max(EPS, p))
    z = math.log(p / (1 - p)) / t
    return 1 / (1 + math.exp(-z))


def versi() -> str:
    return muat()["versi"]
