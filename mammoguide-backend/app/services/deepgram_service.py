"""
Deepgram Speech-to-Text Service
Transcribes audio using Deepgram Nova-2 (English) or Nova (multilingual).
"""
import httpx
from loguru import logger
from app.config import settings

DEEPGRAM_URL = "https://api.deepgram.com/v1/listen"

# Nova-2 only supports a limited set — use nova for Indic languages
# nova-2: en, hi  |  nova: ta, te, kn, ml, bn, mr
_NOVA2_LANGS = {"en", "hi"}

LANG_CODES = {
    "en": "en",
    "ta": "ta",
    "hi": "hi",
    "te": "te",
    "kn": "kn",
    "ml": "ml",
    "bn": "bn",
    "mr": "mr",
}


def _clean_mimetype(raw: str) -> str:
    """Strip codec params and map to Deepgram-accepted content-type."""
    if not raw:
        return "audio/webm"
    base = raw.split(";")[0].strip().lower()
    mapping = {
        "audio/webm": "audio/webm",
        "audio/ogg": "audio/ogg",
        "audio/mp4": "audio/mp4",
        "audio/mpeg": "audio/mpeg",
        "audio/wav": "audio/wav",
        "audio/x-wav": "audio/wav",
        "video/webm": "audio/webm",
        "application/octet-stream": "audio/webm",  # browser FormData fallback
    }
    return mapping.get(base, "audio/webm")


async def transcribe_audio(
    audio_bytes: bytes,
    language: str = "en",
    mimetype: str = "audio/webm",
) -> str:
    """
    Send raw audio bytes to Deepgram and return transcript.
    Uses nova-2 for English/Hindi, nova for other Indic languages.
    Returns empty string on any failure — never raises.
    """
    if not settings.DEEPGRAM_API_KEY:
        logger.warning("DEEPGRAM_API_KEY not set — STT unavailable")
        return ""

    if not audio_bytes:
        logger.warning("Deepgram called with empty audio bytes")
        return ""

    lang_code = LANG_CODES.get(language, "en")
    model = "nova-2" if lang_code in _NOVA2_LANGS else "nova"
    clean_mime = _clean_mimetype(mimetype)

    params = {
        "model": model,
        "language": lang_code,
        "punctuate": "true",
        "smart_format": "true",
    }

    headers = {
        "Authorization": f"Token {settings.DEEPGRAM_API_KEY}",
        "Content-Type": clean_mime,
    }

    logger.info(
        f"Deepgram STT → model={model}, lang={lang_code}, "
        f"mime={clean_mime}, bytes={len(audio_bytes)}, "
        f"key_prefix={settings.DEEPGRAM_API_KEY[:8]}..."
    )

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                DEEPGRAM_URL,
                content=audio_bytes,
                headers=headers,
                params=params,
            )

            logger.info(f"Deepgram HTTP {resp.status_code}")

            if resp.status_code != 200:
                logger.error(f"Deepgram error {resp.status_code}: {resp.text[:300]}")
                return ""

            data = resp.json()
            transcript = (
                data.get("results", {})
                    .get("channels", [{}])[0]
                    .get("alternatives", [{}])[0]
                    .get("transcript", "")
                    .strip()
            )

            logger.info(f"Deepgram transcript ({len(transcript)} chars): '{transcript[:80]}'")
            return transcript

    except httpx.TimeoutException:
        logger.error("Deepgram request timed out after 30s")
        return ""
    except Exception as e:
        logger.error(f"Deepgram unexpected error: {type(e).__name__}: {e}")
        return ""
