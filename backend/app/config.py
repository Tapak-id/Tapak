import json
from functools import lru_cache
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


@lru_cache(maxsize=None)
def load(name: str):
    return json.loads((DATA_DIR / f"{name}.json").read_text(encoding="utf-8"))


def konfig() -> dict:
    return load("konfig")


def tabel_harga() -> dict:
    return load("harga")


def template_rab() -> list:
    return load("rab-template")
