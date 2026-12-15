import hashlib
import os
from functools import lru_cache

AREA_PROMPTS = {
    "atap": (
        ["a photo of a damaged leaking roof with holes", "a photo of a rusty broken corrugated metal roof"],
        ["a photo of an intact well maintained roof"],
    ),
    "dinding": (
        ["a photo of a wall with cracks and damp stains", "a photo of a peeling moldy wall"],
        ["a photo of a clean intact wall"],
    ),
    "lantai": (
        ["a photo of a bare dirt floor inside a house", "a photo of a cracked broken floor"],
        ["a photo of a clean tiled or cemented floor"],
    ),
    "kamar_mandi": (
        ["a photo of a dirty makeshift toilet without septic tank", "a photo of an unsanitary bathroom"],
        ["a photo of a clean proper bathroom with a toilet"],
    ),
}

CLIP_MODEL = os.getenv("TAPAK_CLIP_MODEL", "openai/clip-vit-base-patch32")


def simulated_scorer(path: str, area: str) -> float:
    try:
        with open(path, "rb") as f:
            data = f.read(4096)
    except OSError:
        return 0.5
    h = hashlib.sha256(area.encode() + data).digest()
    return round(h[0] / 255, 3)


@lru_cache(maxsize=1)
def _load_clip():
    import torch
    from transformers import CLIPModel, CLIPProcessor

    model = CLIPModel.from_pretrained(CLIP_MODEL).eval()
    processor = CLIPProcessor.from_pretrained(CLIP_MODEL)
    return torch, model, processor


def clip_scorer(path: str, area: str) -> float:
    from PIL import Image

    torch, model, processor = _load_clip()
    damaged, ok = AREA_PROMPTS[area]
    prompts = damaged + ok
    image = Image.open(path).convert("RGB")
    inputs = processor(text=prompts, images=image, return_tensors="pt", padding=True)
    with torch.no_grad():
        logits = model(**inputs).logits_per_image[0]
    probs = logits.softmax(dim=0)
    return float(probs[: len(damaged)].sum())


_ai_cache: dict = {}


def _ai_call(path: str, area: str) -> dict:
    """Panggil layanan AI (Gemini di Vertex AI). Hasil disimpan agar skor dan kotak satu foto hanya memanggil model sekali."""
    key = (path, area)
    if key in _ai_cache:
        return _ai_cache[key]
    import httpx

    headers = {"X-Internal-Token": os.environ["TAPAK_AI_TOKEN"]} if os.getenv("TAPAK_AI_TOKEN") else {}
    with open(path, "rb") as f:
        r = httpx.post(
            os.getenv("TAPAK_AI_URL", "http://ai:8000").rstrip("/") + "/v1/photo-assessment",
            data={"area": area},
            files={"file": ("foto.jpg", f, "image/jpeg")},
            headers=headers,
            timeout=float(os.getenv("TAPAK_AI_TIMEOUT", "60")),
        )
    r.raise_for_status()
    if len(_ai_cache) > 256:
        _ai_cache.clear()
    _ai_cache[key] = r.json()
    return _ai_cache[key]


def ai_scorer(path: str, area: str) -> float:
    try:
        return float(_ai_call(path, area)["keyakinan"])
    except Exception:
        return simulated_scorer(path, area)


def ai_box(path: str, area: str) -> dict | None:
    try:
        return _ai_call(path, area).get("kotak")
    except Exception:
        return None


def get_scorer(name: str | None = None):
    name = name or os.getenv("TAPAK_ENGINE", "simulasi")
    if name == "ai":
        try:
            import httpx

            httpx.get(os.getenv("TAPAK_AI_URL", "http://ai:8000").rstrip("/") + "/health", timeout=3).raise_for_status()
            return "ai", ai_scorer
        except Exception:
            return "simulasi-fallback", simulated_scorer
    if name == "clip":
        try:
            _load_clip()
            return "clip", clip_scorer
        except Exception:
            return "simulasi-fallback", simulated_scorer
    return "simulasi-aturan", simulated_scorer


def simulated_box(path: str, area: str) -> dict:
    try:
        with open(path, "rb") as f:
            data = f.read(4096)
    except OSError:
        return {"x": 0.25, "y": 0.25, "w": 0.5, "h": 0.4}
    h = hashlib.sha256(b"box" + area.encode() + data).digest()
    w, ht = 0.4 + h[2] / 255 * 0.2, 0.3 + h[3] / 255 * 0.2
    return {"x": round(h[0] / 255 * (1 - w), 3), "y": round(h[1] / 255 * (1 - ht), 3), "w": round(w, 3), "h": round(ht, 3)}


def clip_box(path: str, area: str) -> dict | None:
    from PIL import Image

    torch, model, processor = _load_clip()
    damaged, ok = AREA_PROMPTS[area]
    image = Image.open(path).convert("RGB")
    W, H = image.size
    cells = [(cx, cy) for cy in (0, 0.25, 0.5) for cx in (0, 0.25, 0.5)]
    crops = [image.crop((int(cx * W), int(cy * H), int((cx + 0.5) * W), int((cy + 0.5) * H))) for cx, cy in cells]
    inputs = processor(text=damaged + ok, images=crops, return_tensors="pt", padding=True)
    with torch.no_grad():
        probs = model(**inputs).logits_per_image.softmax(dim=1)[:, : len(damaged)].sum(dim=1)
    i = int(probs.argmax())
    cx, cy = cells[i]
    return {"x": cx, "y": cy, "w": 0.5, "h": 0.5}


def get_locator(engine_name: str):
    if engine_name == "ai":
        return ai_box
    return clip_box if engine_name == "clip" else simulated_box


AREA_LABELS = {
    "atap": "indikasi kerusakan atap",
    "dinding": "indikasi lembap atau retak pada dinding",
    "lantai": "indikasi lantai rusak atau tidak kedap",
    "kamar_mandi": "indikasi sanitasi tidak layak",
}


def build_findings(photos: list, scorer, locator=None) -> list[dict]:
    from .config import konfig

    structural = set(konfig()["areaStruktural"])
    by_kind = {p.kind: p for p in photos}
    findings = []
    for area, label in AREA_LABELS.items():
        photo = by_kind.get(area)
        if not photo:
            continue
        score = round(float(scorer(photo.path, area)), 3)
        box = None
        if locator and score >= konfig()["ambang"]["tanya"]:
            try:
                box = locator(photo.path, area)
            except Exception:
                box = None
        findings.append(
            {
                "bagian": area,
                "label": label,
                "keyakinan": score,
                "struktur": area in structural,
                "foto_id": photo.id,
                "kotak": box,
            }
        )
    return findings
