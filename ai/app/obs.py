"""Log JSON tanpa data pribadi (tidak mencatat gambar, teks hasil baca, atau nama) dan metrik Prometheus."""
import contextvars
import json
import logging
import time
import uuid

from prometheus_client import Counter, Histogram

request_id = contextvars.ContextVar("request_id", default="-")

REQS = Counter("tapak_ai_requests_total", "Permintaan ke layanan AI", ["endpoint", "status"])
LATENCY = Histogram("tapak_ai_latency_seconds", "Lama pemrosesan", ["endpoint"], buckets=(0.1, 0.3, 1, 2, 5, 10, 30, 60))
LLM_CALLS = Counter("tapak_ai_llm_calls_total", "Panggilan ke model", ["feature", "outcome"])
LLM_TOKENS = Counter("tapak_ai_llm_tokens_total", "Token model", ["feature", "kind"])
REVIEW = Counter("tapak_ai_needs_review_total", "Hasil yang diserahkan ke peninjau manusia", ["feature"])


class JsonFormatter(logging.Formatter):
    def format(self, r: logging.LogRecord) -> str:
        d = {"t": round(time.time(), 3), "level": r.levelname, "logger": r.name, "msg": r.getMessage(), "rid": request_id.get()}
        extra = getattr(r, "ctx", None)
        if extra:
            d.update(extra)
        if r.exc_info:
            d["exc"] = self.formatException(r.exc_info).splitlines()[-1]
        return json.dumps(d, ensure_ascii=False)


def setup_logging() -> None:
    h = logging.StreamHandler()
    h.setFormatter(JsonFormatter())
    root = logging.getLogger()
    root.handlers[:] = [h]
    root.setLevel(logging.INFO)


def new_request_id(incoming: str | None) -> str:
    rid = (incoming or "")[:64] or uuid.uuid4().hex[:16]
    request_id.set(rid)
    return rid
