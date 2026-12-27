"""
Gemini Multimodal LLM Client (stdlib urllib — zero extra dependencies).
Uses GEMINI_API_KEY from ai-service/.env. Never logs or exposes the key.
Falls back cleanly (returns None) if offline, unconfigured, or rate-limited.
"""

import base64
import json
import mimetypes
import re
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict, Optional

from config import GEMINI_API_KEY, GEMINI_MODEL


def is_llm_configured() -> bool:
    return bool(GEMINI_API_KEY)


def _extract_json_block(text: str) -> Optional[Dict[str, Any]]:
    """Extract and parse a JSON object from plain or fenced model output."""
    if not text:
        return None
    cleaned = text.strip()
    fence = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
    if fence:
        cleaned = fence.group(1)
    else:
        brace = re.search(r"(\{.*\})", cleaned, re.DOTALL)
        if brace:
            cleaned = brace.group(1)
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def generate_json(
    prompt: str,
    system_instruction: str = "",
    image_path: Optional[Path] = None,
    mime_type: Optional[str] = None,
    temperature: float = 0.25,
    timeout: int = 25,
) -> Optional[Dict[str, Any]]:
    """
    Call Gemini generateContent and parse the response as JSON.
    Supports optional image attachment for medical scan/report visual review.
    """
    if not GEMINI_API_KEY:
        return None

    parts = [{"text": prompt}]
    if image_path and image_path.exists():
        guessed_mime = mime_type or mimetypes.guess_type(str(image_path))[0] or "image/jpeg"
        if guessed_mime.startswith("image/") or guessed_mime == "application/pdf":
            encoded = base64.b64encode(image_path.read_bytes()).decode("ascii")
            parts.append(
                {
                    "inline_data": {
                        "mime_type": guessed_mime,
                        "data": encoded,
                    }
                }
            )

    payload: Dict[str, Any] = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": temperature,
            "responseMimeType": "application/json",
        },
    }
    if system_instruction:
        payload["system_instruction"] = {"parts": [{"text": system_instruction}]}

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
    )

    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        text = (
            data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
        )
        return _extract_json_block(text)
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, ValueError, KeyError, IndexError):
        return None
