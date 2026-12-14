import math

from .config import konfig, template_rab


def _norm(s: str) -> str:
    return (s or "").strip().lower()


def evaluate_criteria(profile: dict, tanda_rusak: list[str], material: list[str]) -> list[dict]:
    k = konfig()
    area = profile["panjang_m"] * profile["lebar_m"] * profile["lantai"]
    per_person = area / profile["penghuni"] if profile["penghuni"] > 0 else 0

    if not material:
        k1 = "tidak jelas"
    elif all(_norm(m) in k["materialLayak"] for m in material) and not tanda_rusak:
        k1 = "memenuhi"
    else:
        k1 = "belum"

    air = _norm(profile.get("air_minum", ""))
    k3 = "tidak jelas" if not air else ("memenuhi" if air in k["airLayak"] else "tidak jelas")
    k4 = "memenuhi" if _norm(profile.get("jamban", "")) in k["jambanLayak"] else "belum"

    return [
        {"kode": "K1", "nama": "Ketahanan bangunan", "hasil": k1, "masuk_rencana": k1 == "belum"},
        {
            "kode": "K2",
            "nama": "Luas per penghuni",
            "hasil": "memenuhi" if per_person >= k["luasMinPerPenghuniM2"] else "belum",
            "catatan": f"{per_person:.1f} m² per orang",
            "masuk_rencana": False,
        },
        {
            "kode": "K3",
            "nama": "Air minum layak",
            "hasil": k3,
            "catatan": "dicek pendamping" if k3 == "tidak jelas" else None,
            "masuk_rencana": False,
        },
        {"kode": "K4", "nama": "Sanitasi layak", "hasil": k4, "masuk_rencana": k4 == "belum"},
    ]


def stage_group(name: str) -> str | None:
    n = name.lower()
    for word, group in konfig()["kelompokTahap"].items():
        if word in n:
            return group
    return None


def select_stages(criteria: list[dict], tanda_rusak: list[str]) -> list[dict]:
    k = konfig()
    need = {c["kode"] for c in criteria if c["masuk_rencana"]}
    comfort = any(w in t.lower() for t in tanda_rusak for w in k["kataKenyamanan"])
    chosen = []
    for t in template_rab():
        group = stage_group(t["nama"])
        keep = (
            (group == "keselamatan" and "K1" in need)
            or (group == "kesehatan" and "K4" in need)
            or (group == "kenyamanan" and comfort)
        )
        if keep:
            chosen.append({**t, "kelompok": group})
    order = k["urutan"]
    chosen.sort(key=lambda s: order.index(s["kelompok"]))
    for i, s in enumerate(chosen, 1):
        s["tahap"] = i
    return chosen


def roof_area_m2(length: float, width: float) -> float:
    a = konfig()["atap"]
    return (length + 2 * a["tritisanM"]) * (width + 2 * a["tritisanM"]) * a["kemiringan"]


def zinc_sheets(area_m2: float) -> tuple[int, int]:
    a = konfig()["atap"]
    low = math.ceil(area_m2 / a["sengEfektifPerLembarM2"])
    return low, math.ceil(low * (1 + a["cadangan"]))
