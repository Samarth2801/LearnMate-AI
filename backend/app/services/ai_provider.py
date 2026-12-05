import base64
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Optional
import httpx
from app.config import settings


def resolve_provider() -> str:
    pref = (settings.AI_PROVIDER or "auto").lower().strip()
    if pref == "none":
        return "none"
    if pref == "gemini":
        return "gemini" if settings.GEMINI_API_KEY else "none"
    if pref in ("openai", "openai_compatible"):
        return "openai_compatible" if settings.OPENAI_API_KEY else "none"
    # auto
    if settings.GEMINI_API_KEY:
        return "gemini"
    if settings.OPENAI_API_KEY:
        return "openai_compatible"
    return "none"


def is_ai_configured() -> bool:
    return resolve_provider() != "none"


def has_tesseract() -> bool:
    if settings.TESSERACT_CMD and Path(settings.TESSERACT_CMD).exists():
        return True
    return shutil.which("tesseract") is not None


def get_ai_status() -> Dict[str, Any]:
    provider = resolve_provider()
    configured = provider != "none"
    model = None
    embedding_model = None
    if provider == "gemini":
        model = settings.GEMINI_MODEL
        embedding_model = settings.GEMINI_EMBEDDING_MODEL
    elif provider == "openai_compatible":
        model = settings.OPENAI_MODEL
        embedding_model = settings.OPENAI_EMBEDDING_MODEL

    missing_env = []
    if not configured:
        missing_env.append("GEMINI_API_KEY or OPENAI_API_KEY")
    if not settings.GOOGLE_CLIENT_ID:
        missing_env.append("GOOGLE_CLIENT_ID (optional, for Google Sign-In)")
    if not configured and not has_tesseract():
        missing_env.append("TESSERACT_CMD or Vision API key (optional, for image OCR)")

    return {
        "ai_configured": configured,
        "provider": provider,
        "mode": "llm" if configured else "local_extractive",
        "model": model,
        "embedding_model": embedding_model,
        "google_oauth_configured": bool(settings.GOOGLE_CLIENT_ID),
        "ocr_available": configured or has_tesseract(),
        "tesseract_installed": has_tesseract(),
        "supabase_storage_configured": bool(settings.SUPABASE_URL and settings.SUPABASE_SERVICE_KEY),
        "scheduler_enabled": settings.WEEKLY_TEST_SCHEDULER_ENABLED,
        "missing_env_vars": missing_env,
    }


def _strip_json_fences(raw: str) -> str:
    cleaned = raw.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if fence_match:
        return fence_match.group(1).strip()
    return cleaned


async def generate_text(
    system_prompt: str,
    user_prompt: str,
    temperature: float = 0.3,
    max_tokens: int = 3000,
) -> Optional[str]:
    provider = resolve_provider()
    if provider == "none":
        return None

    async with httpx.AsyncClient(timeout=60.0) as client:
        if provider == "gemini":
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.GEMINI_MODEL}:generateContent"
            )
            payload = {
                "system_instruction": {"parts": [{"text": system_prompt}]},
                "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                "generationConfig": {
                    "temperature": temperature,
                    "maxOutputTokens": max_tokens,
                },
            }
            resp = await client.post(url, params={"key": settings.GEMINI_API_KEY}, json=payload)
            resp.raise_for_status()
            data = resp.json()
            candidates = data.get("candidates") or []
            if not candidates:
                return None
            parts = candidates[0].get("content", {}).get("parts", [])
            return "".join(p.get("text", "") for p in parts).strip()

        # openai / openai_compatible
        base = settings.OPENAI_BASE_URL.rstrip("/")
        url = f"{base}/chat/completions"
        headers = {
            "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": settings.OPENAI_MODEL,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        resp = await client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        choices = data.get("choices") or []
        if not choices:
            return None
        return (choices[0].get("message", {}).get("content") or "").strip()


async def generate_json(
    system_prompt: str,
    user_prompt: str,
    temperature: float = 0.2,
    max_tokens: int = 3500,
) -> Optional[Any]:
    raw = await generate_text(
        system_prompt=system_prompt + "\nReturn ONLY valid JSON with no markdown commentary.",
        user_prompt=user_prompt,
        temperature=temperature,
        max_tokens=max_tokens,
    )
    if not raw:
        return None
    cleaned = _strip_json_fences(raw)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        # Try extracting first JSON object or array
        obj_match = re.search(r"(\{[\s\S]*\}|\[[\s\S]*\])", cleaned)
        if obj_match:
            try:
                return json.loads(obj_match.group(1))
            except json.JSONDecodeError:
                return None
        return None


async def embed_texts(texts: List[str]) -> Optional[List[List[float]]]:
    if not texts:
        return []
    provider = resolve_provider()
    if provider == "none":
        return None

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            if provider == "gemini":
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{settings.GEMINI_EMBEDDING_MODEL}:batchEmbedContents"
                )
                requests_payload = [
                    {
                        "model": f"models/{settings.GEMINI_EMBEDDING_MODEL}",
                        "content": {"parts": [{"text": t[:6000]}]},
                    }
                    for t in texts
                ]
                resp = await client.post(
                    url,
                    params={"key": settings.GEMINI_API_KEY},
                    json={"requests": requests_payload},
                )
                resp.raise_for_status()
                embeddings = resp.json().get("embeddings", [])
                if len(embeddings) == len(texts):
                    return [e.get("values", []) for e in embeddings]
                return None

            base = settings.OPENAI_BASE_URL.rstrip("/")
            url = f"{base}/embeddings"
            headers = {
                "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
                "Content-Type": "application/json",
            }
            payload = {
                "model": settings.OPENAI_EMBEDDING_MODEL,
                "input": [t[:8000] for t in texts],
            }
            resp = await client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json().get("data", [])
            data.sort(key=lambda x: x.get("index", 0))
            if len(data) == len(texts):
                return [item["embedding"] for item in data]
            return None
    except Exception:
        return None


async def extract_text_from_image(image_bytes: bytes, mime_type: str) -> tuple[str, Optional[str]]:
    """Extract text from JPG/PNG using Vision LLM if configured, else local Tesseract if installed."""
    provider = resolve_provider()
    if provider == "gemini":
        try:
            b64 = base64.b64encode(image_bytes).decode("ascii")
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.GEMINI_MODEL}:generateContent"
            )
            payload = {
                "contents": [
                    {
                        "parts": [
                            {
                                "text": (
                                    "Transcribe all readable study text, headings, formulas, and notes from this image "
                                    "accurately. Return plain text only."
                                )
                            },
                            {"inline_data": {"mime_type": mime_type, "data": b64}},
                        ]
                    }
                ]
            }
            async with httpx.AsyncClient(timeout=60.0) as client:
                resp = await client.post(url, params={"key": settings.GEMINI_API_KEY}, json=payload)
                resp.raise_for_status()
                parts = resp.json().get("candidates", [{}])[0].get("content", {}).get("parts", [])
                text = "".join(p.get("text", "") for p in parts).strip()
                return text, None
        except Exception as exc:
            return "", f"Gemini Vision extraction failed: {exc}"

    if provider == "openai_compatible":
        try:
            b64 = base64.b64encode(image_bytes).decode("ascii")
            base = settings.OPENAI_BASE_URL.rstrip("/")
            url = f"{base}/chat/completions"
            headers = {
                "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
                "Content-Type": "application/json",
            }
            payload = {
                "model": settings.OPENAI_MODEL,
                "messages": [
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "text",
                                "text": "Transcribe all readable study text, headings, formulas, and notes from this image accurately. Return plain text only.",
                            },
                            {
                                "type": "image_url",
                                "image_url": {"url": f"data:{mime_type};base64,{b64}"},
                            },
                        ],
                    }
                ],
                "max_tokens": 2500,
            }
            async with httpx.AsyncClient(timeout=60.0) as client:
                resp = await client.post(url, headers=headers, json=payload)
                resp.raise_for_status()
                text = (resp.json().get("choices", [{}])[0].get("message", {}).get("content") or "").strip()
                return text, None
        except Exception as exc:
            return "", f"Vision API extraction failed: {exc}"

    # Fallback: local Tesseract CLI if available
    cmd = settings.TESSERACT_CMD if settings.TESSERACT_CMD and Path(settings.TESSERACT_CMD).exists() else shutil.which("tesseract")
    if cmd:
        try:
            suffix = ".png" if "png" in mime_type else ".jpg"
            with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
                tmp.write(image_bytes)
                tmp_path = tmp.name
            proc = subprocess.run([cmd, tmp_path, "stdout"], capture_output=True, text=True, timeout=30)
            Path(tmp_path).unlink(missing_ok=True)
            if proc.returncode == 0:
                return proc.stdout.strip(), None
            return "", f"Tesseract OCR error: {proc.stderr.strip()}"
        except Exception as exc:
            return "", f"Tesseract OCR execution failed: {exc}"

    return (
        "",
        "Image uploaded successfully, but OCR requires GEMINI_API_KEY, OPENAI_API_KEY, or local Tesseract (TESSERACT_CMD) to extract text from JPG/PNG.",
    )
