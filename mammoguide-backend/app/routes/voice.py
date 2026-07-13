"""
MammoGuard Voice Assistant API Routes
POST /api/voice/chat        – text → Groq LLM → optional ElevenLabs TTS
POST /api/voice/transcribe  – audio blob → Deepgram STT → transcript
POST /api/voice/speak       – text → ElevenLabs → MP3 stream
POST /api/voice/voice-chat  – audio → STT → LLM → TTS  (full pipeline, ALWAYS 200)
GET  /api/voice/history | DELETE /api/voice/history
GET  /api/voice/progress | GET /api/voice/persona
GET  /api/voice/preferences | PUT /api/voice/preferences
"""
import base64
from fastapi import APIRouter, Depends, File, Form, UploadFile, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
from typing import Optional, List

from app.database import get_db
from app.agents.mammoguard_agent import mammoguard_agent
from app.services.deepgram_service import transcribe_audio
from app.services.elevenlabs_service import synthesize_speech, list_voices
from app.utils.auth import get_current_user, get_optional_user
from app.utils.helpers import serialize_doc
from loguru import logger

router = APIRouter(prefix="/api/voice", tags=["MammoGuard Voice Assistant"])


# ── Schemas ───────────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    message: str
    language: str = "en"
    tts: bool = False
    session_history: Optional[List[dict]] = None


class SpeakRequest(BaseModel):
    text: str
    voice_id: Optional[str] = None


class PreferencesRequest(BaseModel):
    communication_style: Optional[str] = "friendly"
    reminder_preference: Optional[str] = "none"
    voice_preference: Optional[str] = "default"


# ── 1. Text Chat ──────────────────────────────────────────────────────────────
@router.post("/chat")
async def mammoguard_chat(
    payload: ChatRequest,
    current_user: dict = Depends(get_optional_user),
    db=Depends(get_db),
):
    try:
        result = await mammoguard_agent.chat(
            message=payload.message,
            language=payload.language,
            user=current_user,
            db=db,
            session_history=payload.session_history,
        )
    except Exception as e:
        logger.error(f"[/chat] mammoguard_agent.chat failed: {type(e).__name__}: {e}")
        result = {
            "response": (
                "I'm sorry, I had trouble processing your request. "
                "Please try again. Remember to consult a qualified healthcare professional for medical advice."
            ),
            "language": payload.language,
            "conversation_id": "",
            "topic_tag": "general",
            "agent_used": "Conversation Manager",
            "suggestions": [
                "What are symptoms of breast cancer?",
                "How do I perform a self-examination?",
                "When should I get screened?",
            ],
            "persona": {},
            "audio_url": None,
        }

    if payload.tts and result.get("response"):
        try:
            audio_bytes = await synthesize_speech(result["response"])
            result["audio_b64"] = base64.b64encode(audio_bytes).decode("utf-8") if audio_bytes else None
            result["audio_mime"] = "audio/mpeg" if audio_bytes else None
        except Exception as e:
            logger.warning(f"[/chat] TTS failed (non-fatal): {e}")
            result["audio_b64"] = None
            result["audio_mime"] = None
    else:
        result["audio_b64"] = None
        result["audio_mime"] = None

    return result


# ── 2. Deepgram STT only ──────────────────────────────────────────────────────
@router.post("/transcribe")
async def transcribe(
    audio: UploadFile = File(...),
    language: str = Form(default="en"),
    current_user: dict = Depends(get_optional_user),
):
    audio_bytes = await audio.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio file")

    mimetype = audio.content_type or "audio/webm"
    logger.info(f"[/transcribe] lang={language} mime={mimetype} bytes={len(audio_bytes)}")

    transcript = await transcribe_audio(audio_bytes, language=language, mimetype=mimetype)

    if not transcript:
        raise HTTPException(
            status_code=422,
            detail="Could not transcribe audio — please speak clearly and try again",
        )

    return {"transcript": transcript, "language": language}


# ── 3. ElevenLabs TTS only ────────────────────────────────────────────────────
@router.post("/speak")
async def speak(
    payload: SpeakRequest,
    current_user: dict = Depends(get_optional_user),
):
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="Text is required")

    audio_bytes = await synthesize_speech(payload.text, voice_id=payload.voice_id)
    if not audio_bytes:
        raise HTTPException(status_code=503, detail="TTS service unavailable — please try again")

    return Response(
        content=audio_bytes,
        media_type="audio/mpeg",
        headers={"Content-Disposition": "inline; filename=mammoguard.mp3"},
    )


# ── 4. Full pipeline: audio → STT → LLM → TTS  (ALWAYS returns 200) ──────────
from fastapi.responses import JSONResponse

@router.post("/voice-chat")
async def voice_chat_pipeline(
    audio: UploadFile = File(...),
    language: str = Form(default="en"),
    tts: str = Form(default="true"),
    current_user: dict = Depends(get_optional_user),
    db=Depends(get_db),
):
    """Full voice pipeline — always HTTP 200, never raises."""

    # ── Read audio ──────────────────────────────────────────────────────────
    try:
        audio_bytes = await audio.read()
    except Exception:
        return JSONResponse({"transcript": "", "response": "Failed to read audio.",
                             "audio_b64": None, "audio_mime": None,
                             "error": "read_failed", "language": language})

    if not audio_bytes:
        return JSONResponse({"transcript": "", "response": "No audio received.",
                             "audio_b64": None, "audio_mime": None,
                             "error": "no_audio", "language": language})

    # Sanitise mimetype — strip codec params, map browser types
    raw_mime = (audio.content_type or "audio/webm").split(";")[0].strip().lower()
    _mime_map = {
        "audio/webm": "audio/webm", "audio/ogg": "audio/ogg",
        "audio/mp4": "audio/mp4", "audio/mpeg": "audio/mpeg",
        "audio/wav": "audio/wav", "audio/x-wav": "audio/wav",
        "video/webm": "audio/webm", "application/octet-stream": "audio/webm",
    }
    mimetype = _mime_map.get(raw_mime, "audio/webm")

    logger.info(f"[/voice-chat] lang={language} tts={tts} mime={mimetype} bytes={len(audio_bytes)}")

    # ── Step 1: Deepgram STT ────────────────────────────────────────────────
    transcript = await transcribe_audio(audio_bytes, language=language, mimetype=mimetype)

    if not transcript:
        return JSONResponse({
            "transcript": "",
            "response": "I couldn't understand that. Please speak clearly or type your question.",
            "audio_b64": None, "audio_mime": None, "error": "stt_failed", "language": language,
            "suggestions": ["What are the symptoms of breast cancer?",
                             "How do I do a self-examination?",
                             "When should I get a mammogram?"],
        })

    # ── Step 2: Groq LLM ────────────────────────────────────────────────────
    try:
        llm_result = await mammoguard_agent.chat(
            message=transcript, language=language,
            user=current_user, db=db, session_history=None,
        )
        ai_text = llm_result.get("response", "")
    except Exception as e:
        logger.error(f"[/voice-chat] LLM error: {e}")
        return JSONResponse({
            "transcript": transcript,
            "response": "I understood your question but had trouble generating a response. Please try again.",
            "audio_b64": None, "audio_mime": None, "error": "llm_failed", "language": language,
        })

    # ── Step 3: ElevenLabs / Deepgram TTS ──────────────────────────────────
    audio_b64 = None
    if tts.lower() in ("true", "1", "yes") and ai_text:
        try:
            out = await synthesize_speech(ai_text)
            if out:
                audio_b64 = base64.b64encode(out).decode("utf-8")
        except Exception as e:
            logger.error(f"[/voice-chat] TTS error (non-fatal): {e}")

    return JSONResponse({
        "transcript": transcript,
        "response": ai_text,
        "audio_b64": audio_b64,
        "audio_mime": "audio/mpeg" if audio_b64 else None,
        "error": None,
        "language": language,
        "topic_tag": llm_result.get("topic_tag"),
        "agent_used": llm_result.get("agent_used"),
        "suggestions": llm_result.get("suggestions", []),
        "persona": llm_result.get("persona", {}),
        "conversation_id": llm_result.get("conversation_id"),
    })


# ── 5. Voices ─────────────────────────────────────────────────────────────────
@router.get("/voices")
async def get_voices():
    voices = await list_voices()
    return {"voices": [{"id": v["voice_id"], "name": v["name"]} for v in voices]}


# ── 6. History ────────────────────────────────────────────────────────────────
@router.get("/history")
async def get_chat_history(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
    limit: int = 50,
):
    cursor = db.chat_history.find(
        {"user_id": current_user["id"]},
        sort=[("timestamp", -1)],
        limit=limit,
    )
    docs = await cursor.to_list(length=limit)
    return [serialize_doc(d) for d in docs]


@router.delete("/history")
async def clear_chat_history(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    result = await db.chat_history.delete_many({"user_id": current_user["id"]})
    return {"deleted": result.deleted_count}


# ── 7. Progress ───────────────────────────────────────────────────────────────
@router.get("/progress")
async def get_awareness_progress(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    progress = await db.awareness_progress.find_one({"user_id": current_user["id"]})
    if not progress:
        return {"topics_completed": [], "awareness_score": 0, "milestones": [], "total_conversations": 0}
    total = await db.chat_history.count_documents({"user_id": current_user["id"]})
    return {
        "topics_completed": progress.get("topics_completed", []),
        "awareness_score": progress.get("awareness_score", 0),
        "milestones": progress.get("milestones", []),
        "total_conversations": total,
        "last_updated": str(progress.get("last_updated", "")),
    }


# ── 8. Persona ────────────────────────────────────────────────────────────────
@router.get("/persona")
async def get_persona(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    from app.agents.memory_agent import memory_agent
    return await memory_agent.get_user_persona(current_user["id"], db)


# ── 9. Preferences ────────────────────────────────────────────────────────────
@router.get("/preferences")
async def get_preferences(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    prefs = await db.user_preferences.find_one({"user_id": current_user["id"]})
    if not prefs:
        return {"communication_style": "friendly", "reminder_preference": "none", "voice_preference": "default"}
    return serialize_doc(prefs)


@router.put("/preferences")
async def update_preferences(
    payload: PreferencesRequest,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    from app.agents.memory_agent import memory_agent
    await memory_agent.upsert_preferences(
        user_id=current_user["id"],
        prefs=payload.model_dump(exclude_none=True),
        db=db,
    )
    return {"success": True, "message": "Preferences updated"}
