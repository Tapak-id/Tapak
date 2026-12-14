import io
from datetime import datetime, timezone

from PIL import Image

LAT, LNG = -6.2615, 106.8431


def image_bytes(seed: int = 0, dark: bool = False):
    base = 10 if dark else 150
    img = Image.new("RGB", (64, 64), (base + seed % 50, base + 20, base + 30))
    buf = io.BytesIO()
    img.save(buf, "JPEG")
    return buf.getvalue()


def post_photo(c, url, headers, kind, seed=0, lat=LAT, lng=LNG, acc=5, taken=None, dark=False):
    return c.post(
        url,
        headers=headers,
        data={"kind": kind, "lat": lat, "lng": lng, "accuracy_m": acc, "taken_at": taken or datetime.now(timezone.utc).isoformat()},
        files={"file": ("a.jpg", io.BytesIO(image_bytes(seed, dark)), "image/jpeg")},
    )
