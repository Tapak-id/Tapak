"""Pemanggil model bersama: batas konkurensi, timeout, retry berbackoff, dan pemutus sirkuit sederhana."""
import asyncio
import logging
import os
import random
import time

from . import gemini_client
from .obs import LLM_CALLS, LLM_TOKENS

log = logging.getLogger("tapak-ai.llm")
TIMEOUT = float(os.getenv("TAPAK_AI_LLM_TIMEOUT", "40"))
RETRIES = int(os.getenv("TAPAK_AI_LLM_RETRIES", "3"))
_sem = asyncio.Semaphore(int(os.getenv("TAPAK_AI_MAX_CONCURRENCY", "8")))
BREAKER_FAILS, BREAKER_SECONDS = 5, 30.0
_fails = 0
_open_until = 0.0


class ModelUnavailable(RuntimeError):
    pass


def _retryable(e: Exception) -> bool:
    code = getattr(e, "code", None) or getattr(e, "status_code", None)
    if isinstance(code, int):
        return code in (408, 429, 500, 502, 503, 504)
    return isinstance(e, (asyncio.TimeoutError, ConnectionError, TimeoutError))


async def generate(*, feature: str, model: str, contents, config):
    """Satu panggilan generate_content dengan perlindungan. Melempar ModelUnavailable bila model tidak bisa dipakai."""
    global _fails, _open_until
    if time.monotonic() < _open_until:
        LLM_CALLS.labels(feature, "circuit_open").inc()
        raise ModelUnavailable("model sedang tidak tersedia, coba lagi sebentar")
    client = gemini_client.get_client()
    last: Exception | None = None
    for attempt in range(RETRIES):
        try:
            async with _sem:
                resp = await asyncio.wait_for(client.aio.models.generate_content(model=model, contents=contents, config=config), TIMEOUT)
            _fails = 0
            LLM_CALLS.labels(feature, "ok").inc()
            u = getattr(resp, "usage_metadata", None)
            if u:
                LLM_TOKENS.labels(feature, "input").inc(getattr(u, "prompt_token_count", 0) or 0)
                LLM_TOKENS.labels(feature, "output").inc(getattr(u, "candidates_token_count", 0) or 0)
            return resp
        except Exception as e:  # noqa: BLE001
            last = e
            if not _retryable(e) or attempt == RETRIES - 1:
                break
            await asyncio.sleep(0.5 * 2**attempt + random.random() * 0.25)
    _fails += 1
    if _fails >= BREAKER_FAILS:
        _open_until = time.monotonic() + BREAKER_SECONDS
        _fails = 0
    LLM_CALLS.labels(feature, "error").inc()
    log.warning("panggilan model gagal", extra={"ctx": {"feature": feature, "error": type(last).__name__}})
    raise ModelUnavailable("layanan model gagal merespons") from last
