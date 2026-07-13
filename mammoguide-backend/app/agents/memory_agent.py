"""
MammoGuard Memory Agent
Handles long-term user memory, persona building, conversation context,
educational progress tracking, and personalized greeting generation.
"""
from datetime import datetime
from typing import Optional
from loguru import logger


class MemoryAgent:
    """
    Manages two memory tiers:
      - Short-term: current session turns (in-memory list)
      - Long-term:  MongoDB collections (user_profiles, chat_history,
                    awareness_progress, user_preferences)
    """

    # ── Persona Retrieval ───────────────────────────────────────────────────
    async def get_user_persona(self, user_id: str, db) -> dict:
        """Build a full persona snapshot for the given user."""
        try:
            # 1. base profile
            from bson import ObjectId
            user = await db.users.find_one({"_id": ObjectId(user_id)})
            if not user:
                return {}

            first_name = user.get("full_name", "").split()[0] if user.get("full_name") else ""

            # 2. preferences
            prefs = await db.user_preferences.find_one({"user_id": user_id}) or {}

            # 3. awareness progress
            progress = await db.awareness_progress.find_one({"user_id": user_id}) or {}

            # 4. last conversation summary
            last_conv = await db.chat_history.find_one(
                {"user_id": user_id},
                sort=[("timestamp", -1)]
            )

            # 5. topic frequency (last 20 messages)
            recent_cursor = db.chat_history.find(
                {"user_id": user_id},
                sort=[("timestamp", -1)],
                limit=20
            )
            recent = await recent_cursor.to_list(length=20)
            frequent_topics = self._extract_frequent_topics(recent)

            # 6. session count
            session_count = await db.chat_history.count_documents({"user_id": user_id})

            return {
                "user_id": user_id,
                "first_name": first_name,
                "full_name": user.get("full_name", ""),
                "language": user.get("preferred_language", "en"),
                "city": user.get("city", ""),
                "age": user.get("age"),
                "is_returning": session_count > 0,
                "session_count": session_count,
                "last_topic": last_conv.get("topic_tag") if last_conv else None,
                "last_message_preview": last_conv.get("user_message", "")[:80] if last_conv else None,
                "last_seen": last_conv.get("timestamp") if last_conv else None,
                "frequent_topics": frequent_topics,
                "topics_completed": progress.get("topics_completed", []),
                "awareness_score": progress.get("awareness_score", 0),
                "milestones": progress.get("milestones", []),
                "reminder_preference": prefs.get("reminder_preference", "none"),
                "voice_preference": prefs.get("voice_preference", "default"),
                "communication_style": prefs.get("communication_style", "friendly"),
            }
        except Exception as e:
            logger.error(f"MemoryAgent.get_user_persona error: {e}")
            return {}

    # ── Greeting Generation ─────────────────────────────────────────────────
    def build_greeting_context(self, persona: dict) -> str:
        """Return a rich context block injected into the system prompt."""
        if not persona:
            return ""

        lines = []

        if persona.get("is_returning") and persona.get("first_name"):
            lines.append(f"RETURNING USER: Address them as '{persona['first_name']}'.")
            if persona.get("last_topic"):
                lines.append(f"LAST TOPIC DISCUSSED: {persona['last_topic']}.")
            if persona.get("last_message_preview"):
                lines.append(f"LAST MESSAGE SNIPPET: \"{persona['last_message_preview']}\"")
            if persona.get("session_count"):
                lines.append(f"TOTAL CONVERSATIONS: {persona['session_count']}.")
        else:
            lines.append("NEW USER: Greet warmly and introduce yourself as MammoGuard.")

        if persona.get("frequent_topics"):
            lines.append(f"USER'S FREQUENT INTERESTS: {', '.join(persona['frequent_topics'][:3])}.")

        if persona.get("topics_completed"):
            lines.append(f"EDUCATION COMPLETED: {', '.join(persona['topics_completed'])}.")

        score = persona.get("awareness_score", 0)
        if score > 0:
            lines.append(f"AWARENESS SCORE: {score}/100.")

        if persona.get("city"):
            lines.append(f"USER'S CITY: {persona['city']}.")

        if persona.get("age"):
            lines.append(f"USER'S AGE: {persona['age']}.")

        if persona.get("communication_style") == "simple":
            lines.append("Use simple, plain language — avoid medical jargon.")
        elif persona.get("communication_style") == "detailed":
            lines.append("User prefers detailed, thorough explanations.")

        return "\n".join(lines)

    # ── Conversation History ────────────────────────────────────────────────
    async def get_recent_history(self, user_id: str, db, limit: int = 6) -> list:
        """Fetch the N most recent turns for short-term context injection."""
        try:
            cursor = db.chat_history.find(
                {"user_id": user_id},
                sort=[("timestamp", -1)],
                limit=limit
            )
            docs = await cursor.to_list(length=limit)
            docs.reverse()
            return docs
        except Exception as e:
            logger.error(f"MemoryAgent.get_recent_history error: {e}")
            return []

    # ── Save Turn ───────────────────────────────────────────────────────────
    async def save_turn(
        self,
        user_id: str,
        user_message: str,
        ai_response: str,
        language: str,
        topic_tag: str,
        db
    ):
        """Persist a conversation turn and update progress."""
        try:
            await db.chat_history.insert_one({
                "user_id": user_id,
                "user_message": user_message,
                "ai_response": ai_response,
                "language": language,
                "topic_tag": topic_tag,
                "timestamp": datetime.utcnow(),
            })
            await self._update_progress(user_id, topic_tag, db)
        except Exception as e:
            logger.error(f"MemoryAgent.save_turn error: {e}")

    # ── Progress Tracking ───────────────────────────────────────────────────
    async def _update_progress(self, user_id: str, topic_tag: str, db):
        """Increment awareness score and track completed topics."""
        try:
            existing = await db.awareness_progress.find_one({"user_id": user_id})
            if existing:
                completed = existing.get("topics_completed", [])
                score = existing.get("awareness_score", 0)
                if topic_tag and topic_tag not in completed:
                    completed.append(topic_tag)
                    score = min(score + 10, 100)
                await db.awareness_progress.update_one(
                    {"user_id": user_id},
                    {"$set": {
                        "topics_completed": completed,
                        "awareness_score": score,
                        "last_updated": datetime.utcnow(),
                    }}
                )
            else:
                await db.awareness_progress.insert_one({
                    "user_id": user_id,
                    "topics_completed": [topic_tag] if topic_tag else [],
                    "awareness_score": 10 if topic_tag else 0,
                    "milestones": [],
                    "last_updated": datetime.utcnow(),
                })
        except Exception as e:
            logger.error(f"MemoryAgent._update_progress error: {e}")

    # ── Preferences ─────────────────────────────────────────────────────────
    async def upsert_preferences(self, user_id: str, prefs: dict, db):
        try:
            await db.user_preferences.update_one(
                {"user_id": user_id},
                {"$set": {**prefs, "updated_at": datetime.utcnow()}},
                upsert=True
            )
        except Exception as e:
            logger.error(f"MemoryAgent.upsert_preferences error: {e}")

    # ── Topic Extraction ────────────────────────────────────────────────────
    def _extract_frequent_topics(self, history: list) -> list:
        topic_counts: dict = {}
        for doc in history:
            tag = doc.get("topic_tag")
            if tag:
                topic_counts[tag] = topic_counts.get(tag, 0) + 1
        sorted_topics = sorted(topic_counts, key=lambda k: topic_counts[k], reverse=True)
        return sorted_topics[:5]

    # ── Topic Classifier ────────────────────────────────────────────────────
    def classify_topic(self, message: str) -> str:
        """Rule-based topic tagger for message categorisation."""
        msg = message.lower()
        if any(w in msg for w in ["lump", "discharge", "dimpling", "inversion", "pain", "redness", "swelling", "symptom", "sign"]):
            return "symptoms"
        elif any(w in msg for w in ["mammogram", "mammography", "ultrasound", "mri", "biopsy", "screening", "scan"]):
            return "screening"
        elif any(w in msg for w in ["self exam", "self-exam", "self examination", "bse", "how to check"]):
            return "self_examination"
        elif any(w in msg for w in ["risk", "factor", "age", "family history", "genetic", "bmi", "obesity", "alcohol", "smoking"]):
            return "risk_factors"
        elif any(w in msg for w in ["prevent", "lifestyle", "diet", "exercise", "nutrition", "healthy"]):
            return "prevention"
        elif any(w in msg for w in ["hospital", "doctor", "specialist", "clinic", "where", "nearby", "find"]):
            return "resource_finder"
        elif any(w in msg for w in ["reminder", "appointment", "schedule", "when", "next"]):
            return "reminders"
        elif any(w in msg for w in ["stage", "treatment", "chemo", "radiation", "surgery", "prognosis"]):
            return "treatment_info"
        elif any(w in msg for w in ["hi", "hello", "hey", "good morning", "good evening", "vanakkam", "namaste"]):
            return "greeting"
        return "general"


memory_agent = MemoryAgent()
