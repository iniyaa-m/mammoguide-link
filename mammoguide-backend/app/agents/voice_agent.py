from datetime import datetime
from app.services.groq_service import get_groq_response
from app.database import get_db
from loguru import logger
import uuid


class VoiceAgent:

    async def chat(self, message: str, language: str = "en", user: dict = None, db=None) -> dict:
        user_id = str(user["_id"]) if user else "anonymous"
        conversation_id = str(uuid.uuid4())

        # Use injected db or fall back to get_db()
        _db = db if db is not None else get_db()

        # Fetch last 4 conversation turns for context
        history = []
        if _db is not None and user_id != "anonymous":
            try:
                cursor = _db.chat_history.find(
                    {"user_id": user_id},
                    sort=[("timestamp", -1)],
                    limit=4
                )
                history = await cursor.to_list(length=4)
                history.reverse()
            except Exception as e:
                logger.warning(f"Failed to fetch chat history: {e}")

        ai_response = await get_groq_response(message, language, history)

        # Always persist chat history
        if _db is not None:
            try:
                await _db.chat_history.insert_one({
                    "user_id": user_id,
                    "user_message": message,
                    "ai_response": ai_response,
                    "language": language,
                    "conversation_id": conversation_id,
                    "timestamp": datetime.utcnow(),
                })
                logger.info(f"Chat saved – user={user_id}, conv={conversation_id}")
            except Exception as e:
                logger.error(f"Chat history save failed: {e}")

        return {
            "response": ai_response,
            "language": language,
            "conversation_id": conversation_id,
            "audio_url": None,
        }


voice_agent = VoiceAgent()
