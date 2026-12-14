"""Klien Gemini lewat Vertex AI (satu instance per proses).

Dua cara autentikasi, dipilih dari env:
  1. ADC penuh (GOOGLE_CLOUD_PROJECT diisi): pakai service account JSON di
     GOOGLE_APPLICATION_CREDENTIALS dengan peran "Vertex AI User". Lokasi bisa dipilih lewat GOOGLE_CLOUD_LOCATION.
  2. Express Mode (hanya GEMINI_API_KEY/GOOGLE_API_KEY): API key yang terikat service account; tagihan tetap ke project GCP.
     VERTEX_EXPRESS_PROJECT + VERTEX_EXPRESS_LOCATION (mis. "global") bila region bawaan project tidak punya modelnya.
GOOGLE_GENAI_USE_VERTEXAI=false memakai Gemini Developer API biasa (hanya untuk uji lokal).
"""
import logging
import os
from typing import Optional

from google import genai
from google.genai import types

logger = logging.getLogger("tapak-ai")
_client: Optional[genai.Client] = None


def get_client() -> genai.Client:
    global _client
    if _client is not None:
        return _client
    use_vertex = os.getenv("GOOGLE_GENAI_USE_VERTEXAI", "true").lower() not in ("false", "0", "no")
    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    project = os.getenv("GOOGLE_CLOUD_PROJECT")

    if use_vertex and not project and api_key:
        ex_proj, ex_loc = os.getenv("VERTEX_EXPRESS_PROJECT"), os.getenv("VERTEX_EXPRESS_LOCATION")
        if ex_proj and ex_loc:
            _client = genai.Client(vertexai=True, api_key=api_key,
                                   http_options=types.HttpOptions(api_version=f"v1/projects/{ex_proj}/locations/{ex_loc}"))
        else:
            _client = genai.Client(vertexai=True, api_key=api_key)
        logger.info("Klien Gemini: Vertex AI Express Mode")
    elif use_vertex:
        if not project:
            raise RuntimeError("Isi GOOGLE_CLOUD_PROJECT (ADC) atau GEMINI_API_KEY (Express Mode), atau set GOOGLE_GENAI_USE_VERTEXAI=false.")
        location = os.getenv("GOOGLE_CLOUD_LOCATION", "us-central1")
        _client = genai.Client(vertexai=True, project=project, location=location)
        logger.info("Klien Gemini: Vertex AI ADC (project=%s, location=%s)", project, location)
    else:
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY wajib bila GOOGLE_GENAI_USE_VERTEXAI=false.")
        _client = genai.Client(api_key=api_key)
        logger.info("Klien Gemini: Gemini Developer API")
    return _client


def is_configured() -> bool:
    try:
        get_client()
        return True
    except Exception as e:  # noqa: BLE001
        logger.warning("Klien Gemini belum dikonfigurasi: %s", e)
        return False
