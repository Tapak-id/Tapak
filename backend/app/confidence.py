from .config import konfig


def route_by_confidence(p: float, structural: bool = False) -> str:
    t = konfig()["ambang"]
    if structural and p < t["tanya"]:
        return "engineer_review"
    if p >= t["yakin"]:
        return "confirm"
    if p >= t["tanya"]:
        return "helper_review"
    return "engineer_review"


def split_findings(findings: list[dict]) -> dict:
    out = {"yakin": [], "tanya": [], "tersembunyi": []}
    for f in findings:
        action = route_by_confidence(f["keyakinan"], f.get("struktur", False))
        out[{"confirm": "yakin", "helper_review": "tanya", "engineer_review": "tersembunyi"}[action]].append(f)
    return out
