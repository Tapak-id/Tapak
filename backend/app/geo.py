import math
from dataclasses import dataclass

from sqlalchemy import text

from .config import konfig


@dataclass
class GeoPoint:
    lat: float
    lng: float
    accuracy_m: float = 0.0


def haversine_m(a: GeoPoint, b: GeoPoint) -> float:
    r = 6371000
    p1, p2 = math.radians(a.lat), math.radians(b.lat)
    dp, dl = p2 - p1, math.radians(b.lng - a.lng)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def postgis_distance_m(db, a: GeoPoint, b: GeoPoint) -> float | None:
    if db is None or db.get_bind().dialect.name != "postgresql":
        return None
    try:
        row = db.execute(
            text(
                "SELECT ST_Distance(ST_SetSRID(ST_MakePoint(:lo1,:la1),4326)::geography,"
                " ST_SetSRID(ST_MakePoint(:lo2,:la2),4326)::geography)"
            ),
            {"lo1": a.lng, "la1": a.lat, "lo2": b.lng, "la2": b.lat},
        ).scalar()
        return float(row)
    except Exception:
        db.rollback()
        return None


def check_location(baseline: GeoPoint, proof: GeoPoint, db=None) -> dict:
    distance = postgis_distance_m(db, baseline, proof)
    if distance is None:
        distance = haversine_m(baseline, proof)
    budget = distance + baseline.accuracy_m + proof.accuracy_m
    return {
        "distance_m": round(distance, 1),
        "budget_m": round(budget, 1),
        "passed": budget <= konfig()["ambang"]["jarakM"],
    }
