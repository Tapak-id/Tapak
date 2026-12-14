import io
import itertools
import random
from datetime import datetime, timezone

from PIL import Image

LAT, LNG = -6.2615, 106.8431
_n = itertools.count(1)


def image_bytes(seed: int = 0, dark: bool = False):
    """Gambar uji berpola acak yang unik tiap panggilan (supaya pemeriksaan foto ganda tidak menolak data uji)."""
    rng = random.Random(next(_n) * 7919 + seed)
    lo, hi = (3, 25) if dark else (110, 200)
    small = Image.new("L", (9, 8))
    small.putdata([rng.randint(lo, hi) for _ in range(72)])
    img = small.resize((96, 96), Image.NEAREST).convert("RGB")
    buf = io.BytesIO()
    img.save(buf, "PNG")
    return buf.getvalue()


def post_photo(c, url, headers, kind, seed=0, lat=LAT, lng=LNG, acc=5, taken=None, dark=False):
    return c.post(
        url,
        headers=headers,
        data={"kind": kind, "lat": lat, "lng": lng, "accuracy_m": acc, "taken_at": taken or datetime.now(timezone.utc).isoformat()},
        files={"file": ("a.jpg", io.BytesIO(image_bytes(seed, dark)), "image/jpeg")},
    )
