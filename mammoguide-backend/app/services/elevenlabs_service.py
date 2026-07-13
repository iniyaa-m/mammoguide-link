"""
ElevenLabs Text-to-Speech Service
Converts text to MP3 audio using ElevenLabs API.
Falls back to Deepgram Aura TTS on ElevenLabs auth failure (401/403).
"""
import re
import httpx
from loguru import logger
from app.config import settings

ELEVENLABS_BASE = "https://api.elevenlabs.io/v1"
TTS_MODEL = "eleven_multilingual_v2"
DEEPGRAM_TTS_URL = "https://api.deepgram.com/v1/speak"

VOICE_SETTINGS = {
    "stability": 0.55,
    "similarity_boost": 0.80,
    "style": 0.15,
    "use_speaker_boost": True,
}


def _clean_text_for_tts(text: str) -> str:
    """
    Strip markdown and truncate for TTS.
    ElevenLabs works best with plain prose — no **, *, #, bullets, etc.
    """
    # Remove markdown bold/italic
    text = re.sub(r"\*{1,3}(.*?)\*{1,3}", r"\1", text)
    # Remove markdown headers
    text = re.sub(r"^#{1,6}\s+", "", text, flags=re.MULTILINE)
    # Replace bullet points with natural pause
    text = re.sub(r"^\s*[-•*]\s+", "", text, flags=re.MULTILINE)
    # Collapse multiple newlines to single space
    text = re.sub(r"\n+", " ", text)
    # Collapse multiple spaces
    text = re.sub(r" {2,}", " ", text)
    return text.strip()[:600]


async def synthesize_speech(text: str, voice_id: str = None) -> bytes:
    """
    Convert text to MP3 audio bytes via ElevenLabs.
    Returns empty bytes on any failure — never raises.
    """
    if not settings.ELEVENLABS_API_KEY:
        logger.warning("ELEVENLABS_API_KEY not set — TTS unavailable")
        return b""

    if not text or not text.strip():
        logger.warning("ElevenLabs called with empty text")
        return b""

    vid = voice_id or settings.ELEVENLABS_VOICE_ID
    clean = _clean_text_for_tts(text)

    url = f"{ELEVENLABS_BASE}/text-to-speech/{vid}"
    headers = {
        "xi-api-key": settings.ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg",
    }
    payload = {
        "text": clean,
        "model_id": TTS_MODEL,
        "voice_settings": VOICE_SETTINGS,
    }

    logger.info(
        f"ElevenLabs TTS → voice={vid}, chars={len(clean)}, "
        f"key_prefix={settings.ELEVENLABS_API_KEY[:8]}..."
    )

    try:
        async with httpx.AsyncClient(timeout=40.0) as client:
            resp = await client.post(url, json=payload, headers=headers)

            logger.info(f"ElevenLabs HTTP {resp.status_code}")

            if resp.status_code in (401, 403):
                logger.warning(
                    f"ElevenLabs auth error {resp.status_code} — falling back to Deepgram TTS"
                )
                return await _deepgram_tts_fallback(clean)

            if resp.status_code != 200:
                logger.error(f"ElevenLabs error {resp.status_code}: {resp.text[:300]}")
                return b""

            audio_bytes = resp.content
            logger.info(f"ElevenLabs TTS success — {len(audio_bytes)} bytes")
            return audio_bytes

    except httpx.TimeoutException:
        logger.error("ElevenLabs request timed out after 40s")
        return b""
    except Exception as e:
        logger.error(f"ElevenLabs unexpected error: {type(e).__name__}: {e}")
        return b""


async def _deepgram_tts_fallback(text: str) -> bytes:
    """
    Fallback TTS using Deepgram Aura (MP3).
    Uses the same DEEPGRAM_API_KEY already configured for STT.
    """
    if not settings.DEEPGRAM_API_KEY:
        logger.warning("Deepgram TTS fallback skipped — DEEPGRAM_API_KEY not set")
        return b""

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                DEEPGRAM_TTS_URL,
                params={"model": "aura-asteria-en"},
                json={"text": text},
                headers={
                    "Authorization": f"Token {settings.DEEPGRAM_API_KEY}",
                    "Content-Type": "application/json",
                    "Accept": "audio/mpeg",
                },
            )
            if resp.status_code != 200:
                logger.error(f"Deepgram TTS fallback error {resp.status_code}: {resp.text[:200]}")
                return b""
            logger.info(f"Deepgram TTS fallback success — {len(resp.content)} bytes")
            return resp.content
    except Exception as e:
        logger.error(f"Deepgram TTS fallback failed: {type(e).__name__}: {e}")
        return b""


async def list_voices() -> list:
    """Return available ElevenLabs voices."""
    if not settings.ELEVENLABS_API_KEY:
        return []
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                f"{ELEVENLABS_BASE}/voices",
                headers={"xi-api-key": settings.ELEVENLABS_API_KEY},
            )
            resp.raise_for_status()
            return resp.json().get("voices", [])
    except Exception as e:
        logger.error(f"ElevenLabs list_voices error: {e}")
        return []
