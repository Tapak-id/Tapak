from .config import konfig, tabel_harga


def price_stat(item: dict) -> dict:
    values = [v for v in item["toko"] if isinstance(v, (int, float))]
    if not values:
        raise ValueError(f"Harga {item['kode']} belum diisi")
    return {"min": min(values), "max": max(values), "avg": sum(values) / len(values)}


def find_price(code: str) -> dict:
    for item in tabel_harga()["items"]:
        if item["kode"] == code:
            return item
    raise ValueError(f"Kode harga tidak ada di {tabel_harga()['versi']}: {code}")


def compute_stage(stage: dict, override: dict[str, dict] | None = None) -> dict:
    override = override or {}
    lines = []
    for row in stage["baris"]:
        item = find_price(row["kode"])
        s = price_stat(item)
        o = override.get(row["kode"], {})
        vol_low = o.get("vol_bawah", row["volBawah"])
        vol_high = max(o.get("vol_atas", row["volAtas"]), vol_low)
        lines.append(
            {
                "kode": row["kode"],
                "uraian": item["uraian"],
                "satuan": item["satuan"],
                "vol_bawah": vol_low,
                "vol_atas": vol_high,
                "harga_min": s["min"],
                "harga_max": s["max"],
                "jumlah_bawah": round(vol_low * s["min"]),
                "jumlah_atas": round(vol_high * s["max"]),
                "sumber_dana": row.get("sumberDana"),
            }
        )
    return {
        "tahap": stage["tahap"],
        "nama": stage["nama"],
        "kelompok": stage["kelompok"],
        "baris": lines,
        "bawah": sum(l["jumlah_bawah"] for l in lines),
        "atas": sum(l["jumlah_atas"] for l in lines),
        "versi_harga": tabel_harga()["versi"],
    }


def roof_override(length: float, width: float, stage_name: str) -> dict:
    from .rules import roof_area_m2, zinc_sheets

    if "atap" not in stage_name.lower():
        return {}
    low, high = zinc_sheets(roof_area_m2(length, width))
    return {konfig()["atap"]["kodeSeng"]: {"vol_bawah": low, "vol_atas": high}}


def total(stages: list[dict]) -> dict:
    return {"bawah": sum(s["bawah"] for s in stages), "atas": sum(s["atas"] for s in stages)}
