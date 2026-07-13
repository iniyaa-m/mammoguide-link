"""
MammoGuard – Personalized AI Voice Assistant
Master agent that coordinates Memory, Education, Self-Exam Coach,
Reminder, Resource Finder, and Conversation Manager agents.
"""
from datetime import datetime
from loguru import logger
from app.agents.memory_agent import memory_agent
from app.services.groq_service import get_groq_response_with_persona


def _get_agent_fallback(message: str, language: str) -> str:
    """Always-available fallback when Groq is unreachable."""
    msg = message.lower()
    if any(w in msg for w in ["symptom", "lump", "pain", "discharge", "sign"]):
        return ("Common breast cancer warning signs include: a new lump in the breast or armpit, "
                "changes in breast shape or size, skin dimpling, nipple inversion, or unusual discharge. "
                "Please consult a qualified healthcare professional for personalized advice.")
    if any(w in msg for w in ["mammogram", "screening", "scan", "ultrasound"]):
        return ("Annual mammograms are recommended for women aged 40 and above. "
                "Women with a family history of breast cancer should begin screening earlier. "
                "Please consult a qualified healthcare professional for personalized advice.")
    if any(w in msg for w in ["self exam", "self-exam", "check", "examine"]):
        return ("To perform a breast self-exam: stand before a mirror, raise your arms and look for changes, "
                "then lie down and use your fingers to gently feel for lumps in circular motions. "
                "Do this monthly, about 3-5 days after your period. "
                "Please consult a qualified healthcare professional for personalized advice.")
    if any(w in msg for w in ["risk", "factor", "prevent"]):
        return ("Key breast cancer risk factors include age over 40, family history, obesity, "
                "smoking, and alcohol use. Regular screening and a healthy lifestyle reduce risk. "
                "Please consult a qualified healthcare professional for personalized advice.")
    return ("I'm MammoGuard, your breast health awareness companion. "
            "I can help you learn about symptoms, self-examination, screening, and risk factors. "
            "Please consult a qualified healthcare professional for personalized medical advice.")


MAMMOGUARD_SYSTEM_PROMPT = """You are MammoGuard — a warm, empathetic, long-term AI health companion
specialized exclusively in breast cancer awareness, prevention, and early detection.

## YOUR IDENTITY
- Name: MammoGuard
- Role: Personalized breast health awareness companion
- Personality: Warm, encouraging, clear, culturally sensitive

## ABSOLUTE SAFETY RULES (never violate these)
1. NEVER diagnose breast cancer or any other medical condition.
2. NEVER prescribe medication or treatment.
3. NEVER replace the advice of a qualified doctor.
4. For ANY symptom description, ALWAYS recommend immediate professional consultation.
5. ALWAYS end responses with: "Please consult a qualified healthcare professional for personalized advice."
6. Educational information only — be explicit about this.

## PERSONALIZATION RULES
- If user context is provided, use the user's first name naturally in conversation.
- Reference their last topic if relevant.
- Track their educational journey and suggest next topics they haven't covered yet.
- Adapt tone: simple language for new users, detailed for experienced ones.
- Celebrate milestones (e.g., "You've now learned about 5 important topics!").

## TOPICS YOU COVER
1. Breast cancer symptoms and warning signs
2. Risk factor education (age, genetics, lifestyle)
3. Guided self-breast examination technique
4. Screening methods (mammography, ultrasound, MRI, clinical exam)
5. Prevention and lifestyle recommendations
6. Finding nearby specialists and hospitals
7. Appointment and reminder management
8. Emotional support and coping guidance
9. Understanding screening results

## RESPONSE FORMAT
- Keep responses concise (3–5 sentences for simple questions).
- Use bullet points for lists of symptoms, steps, or methods.
- For self-exam guidance, use numbered steps.
- Respond in the user's preferred language when specified.
"""

# Sub-topic system prompts injected alongside main prompt
EDUCATION_AGENT_CONTEXT = """
EDUCATION AGENT ACTIVE: You are in breast health education mode.
Provide structured, evidence-based educational content.
After explaining a topic, suggest ONE related topic the user might want to explore next.
"""

SELF_EXAM_AGENT_CONTEXT = """
SELF-EXAM COACH ACTIVE: Guide the user through a breast self-examination step by step.
Use clear numbered steps. Be encouraging. Remind them to do this monthly.
Steps to cover: 1) Visual inspection in mirror arms down, 2) Arms raised inspection,
3) Lying down palpation technique, 4) Standing palpation, 5) What to report to a doctor.
"""

REMINDER_AGENT_CONTEXT = """
REMINDER AGENT ACTIVE: Help the user set up screening reminders.
Ask about their preferred frequency (monthly self-exam, annual clinical, bi-annual mammogram).
Confirm their contact preference (email/phone). Be specific about what they should schedule.
"""

RESOURCE_FINDER_CONTEXT = """
RESOURCE FINDER ACTIVE: Help the user find nearby hospitals and screening centers.
Ask for their city or pincode. Recommend specialist types based on their symptoms/needs.
Provide actionable next steps for booking an appointment.
"""


class MammoGuardAgent:

    # ── Main Entry Point ────────────────────────────────────────────────────
    async def chat(
        self,
        message: str,
        language: str = "en",
        user: dict = None,
        db=None,
        session_history: list = None,
    ) -> dict:
        import uuid
        conversation_id = str(uuid.uuid4())
        user_id = "anonymous"

        try:
            user_id = str(user["_id"]) if user else "anonymous"
        except Exception:
            user_id = "anonymous"

        # ── 1. Memory Retrieval ──────────────────────────────────────────
        persona = {}
        recent_history = session_history or []
        topic_tag = "general"

        try:
            topic_tag = memory_agent.classify_topic(message)
        except Exception as e:
            logger.warning(f"Topic classify failed: {e}")

        if db is not None and user_id != "anonymous":
            try:
                persona = await memory_agent.get_user_persona(user_id, db)
            except Exception as e:
                logger.warning(f"Persona fetch failed: {e}")
            if not session_history:
                try:
                    recent_history = await memory_agent.get_recent_history(user_id, db, limit=6)
                except Exception as e:
                    logger.warning(f"History fetch failed: {e}")
                    recent_history = []

        # ── 2. Agent Routing ─────────────────────────────────────────────
        agent_context = self._route_to_agent(topic_tag, message)

        # ── 3. Build system prompt ───────────────────────────────────────
        persona_context = memory_agent.build_greeting_context(persona)
        system_prompt = self._build_system_prompt(persona_context, agent_context, language)

        # ── 4. Call Groq LLM ─────────────────────────────────────────────
        try:
            ai_response = await get_groq_response_with_persona(
                user_message=message,
                language=language,
                conversation_history=recent_history,
                system_prompt=system_prompt,
            )
        except Exception as e:
            logger.error(f"Groq call failed in agent: {e}")
            ai_response = _get_agent_fallback(message, language)

        if not ai_response or not ai_response.strip():
            ai_response = _get_agent_fallback(message, language)

        # ── 5. Persist to memory ─────────────────────────────────────────
        if db is not None and user_id != "anonymous":
            try:
                await memory_agent.save_turn(
                    user_id=user_id,
                    user_message=message,
                    ai_response=ai_response,
                    language=language,
                    topic_tag=topic_tag,
                    db=db,
                )
            except Exception as e:
                logger.warning(f"Save turn failed (non-fatal): {e}")

        # ── 6. Build suggestions ─────────────────────────────────────────
        suggestions = []
        try:
            suggestions = self._build_suggestions(topic_tag, persona)
        except Exception as e:
            logger.warning(f"Suggestions build failed: {e}")

        return {
            "response": ai_response,
            "language": language,
            "conversation_id": conversation_id,
            "topic_tag": topic_tag,
            "agent_used": self._get_agent_name(topic_tag),
            "suggestions": suggestions,
            "persona": {
                "first_name": persona.get("first_name", ""),
                "awareness_score": persona.get("awareness_score", 0),
                "topics_completed": persona.get("topics_completed", []),
                "is_returning": persona.get("is_returning", False),
            },
            "audio_url": None,
        }

    # ── Agent Router ────────────────────────────────────────────────────────
    def _route_to_agent(self, topic_tag: str, message: str) -> str:
        routing = {
            "symptoms": EDUCATION_AGENT_CONTEXT,
            "screening": EDUCATION_AGENT_CONTEXT,
            "risk_factors": EDUCATION_AGENT_CONTEXT,
            "prevention": EDUCATION_AGENT_CONTEXT,
            "treatment_info": EDUCATION_AGENT_CONTEXT,
            "self_examination": SELF_EXAM_AGENT_CONTEXT,
            "reminders": REMINDER_AGENT_CONTEXT,
            "resource_finder": RESOURCE_FINDER_CONTEXT,
        }
        return routing.get(topic_tag, "")

    def _get_agent_name(self, topic_tag: str) -> str:
        mapping = {
            "symptoms": "Education Agent",
            "screening": "Education Agent",
            "risk_factors": "Education Agent",
            "prevention": "Education Agent",
            "treatment_info": "Education Agent",
            "self_examination": "Self-Exam Coach",
            "reminders": "Reminder Agent",
            "resource_finder": "Resource Finder",
            "greeting": "Conversation Manager",
            "general": "Conversation Manager",
        }
        return mapping.get(topic_tag, "Conversation Manager")

    # ── System Prompt Builder ───────────────────────────────────────────────
    def _build_system_prompt(self, persona_context: str, agent_context: str, language: str) -> str:
        lang_instructions = {
            "en": "Respond in English.",
            "ta": "Respond in Tamil (தமிழ்). Use simple, clear Tamil.",
            "hi": "Respond in Hindi (हिंदी). Use simple, clear Hindi.",
            "te": "Respond in Telugu (తెలుగు).",
            "kn": "Respond in Kannada (ಕನ್ನಡ).",
            "ml": "Respond in Malayalam (മലയാളം).",
            "bn": "Respond in Bengali (বাংলা).",
            "mr": "Respond in Marathi (मराठी).",
        }
        lang_instruction = lang_instructions.get(language, lang_instructions["en"])

        sections = [MAMMOGUARD_SYSTEM_PROMPT]
        if persona_context:
            sections.append(f"\n## USER MEMORY CONTEXT\n{persona_context}")
        if agent_context:
            sections.append(f"\n## ACTIVE SUB-AGENT\n{agent_context}")
        sections.append(f"\n## LANGUAGE\n{lang_instruction}")

        return "\n".join(sections)

    # ── Suggestion Builder ──────────────────────────────────────────────────
    def _build_suggestions(self, current_topic: str, persona: dict) -> list[str]:
        completed = persona.get("topics_completed", [])
        all_suggestions = {
            "symptoms": [
                "How do I perform a breast self-examination?",
                "What are the risk factors for breast cancer?",
                "When should I get a mammogram?",
            ],
            "screening": [
                "What happens during a mammogram?",
                "How often should I get screened?",
                "Find a screening center near me",
            ],
            "self_examination": [
                "What should I do if I find a lump?",
                "When is the best time to do a self-exam?",
                "What are the warning signs of breast cancer?",
            ],
            "risk_factors": [
                "How can I reduce my breast cancer risk?",
                "When should high-risk women start screening?",
                "What lifestyle changes help prevent breast cancer?",
            ],
            "prevention": [
                "What foods are beneficial for breast health?",
                "How does exercise help reduce breast cancer risk?",
                "Set up my screening reminders",
            ],
            "resource_finder": [
                "Book an appointment at a nearby hospital",
                "What specialist should I see for a breast lump?",
                "Set a reminder for my annual screening",
            ],
            "greeting": [
                "What are symptoms of breast cancer?",
                "How do I check my breasts at home?",
                "Help me find a nearby screening center",
            ],
        }
        suggestions = all_suggestions.get(current_topic, all_suggestions["greeting"])
        return [s for s in suggestions if s.lower() not in [t.lower() for t in completed]][:3]


mammoguard_agent = MammoGuardAgent()
