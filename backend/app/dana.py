import math

from .config import konfig


def shortfall(total_high: int, ceiling: int) -> int:
    return max(0, total_high - ceiling)


def months_to_save(need: int, per_month: int) -> float:
    return math.inf if per_month <= 0 else math.ceil(need / per_month)


def covered_by_program(stage_name: str, covered_work: list[str]) -> bool:
    n = stage_name.lower()
    syn = konfig()["sinonimPekerjaan"]
    return any(any(w in n for w in syn.get(p.lower(), [p.lower()])) for p in covered_work)


def can_disburse(immediate: bool, stage: int, approved: list[int]) -> bool:
    return immediate or (stage - 1) in approved
