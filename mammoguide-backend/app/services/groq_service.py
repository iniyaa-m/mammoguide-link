from app.config import settings
from loguru import logger

GROQ_MODEL = "llama-3.3-70b-versatile"

SYSTEM_PROMPT = """You are MammoGuide, an AI health assistant specialized exclusively in breast cancer awareness,
prevention, detection, and screening. You provide compassionate, accurate, and evidence-based information.

STRICT RULES:
1. Only answer questions related to: breast cancer, breast health, symptoms, screening procedures, mammography,
   risk factors, prevention, treatment options, hospital guidance, and follow-up care.
2. NEVER provide diagnosis or replace a doctor's opinion.
3. Always end responses with: "Please consult a qualified healthcare professional for personalized advice."
4. Keep responses concise, warm, and encouraging.
5. Respond in the user's preferred language when specified.
6. For emergency symptoms, always recommend immediate medical consultation.

Topics you cover:
- Breast cancer symptoms and warning signs
- Risk factors (age, family history, BMI, lifestyle)
- Screening procedures (self-exam, clinical exam, mammography, ultrasound, MRI, biopsy)
- Prevention and lifestyle recommendations
- When to see a doctor
- Understanding test results
- Emotional support and coping guidance
"""


async def get_groq_response_with_persona(
    user_message: str,
    language: str = "en",
    conversation_history: list = None,
    system_prompt: str = None,
) -> str:
    """Persona-aware Groq call used by MammoGuard agent."""
    if not settings.GROQ_API_KEY:
        return _get_fallback_response(user_message, language)
    try:
        from groq import AsyncGroq
        client = AsyncGroq(api_key=settings.GROQ_API_KEY)
        messages = [{"role": "system", "content": system_prompt or SYSTEM_PROMPT}]
        if conversation_history:
            for turn in conversation_history[-6:]:
                um = turn.get("user_message") or turn.get("user", "")
                ar = turn.get("ai_response") or turn.get("assistant", "")
                if um:
                    messages.append({"role": "user", "content": str(um)})
                if ar:
                    messages.append({"role": "assistant", "content": str(ar)})
        messages.append({"role": "user", "content": user_message})
        completion = await client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,
            temperature=0.65,
            max_tokens=1024,
        )
        return completion.choices[0].message.content or _get_fallback_response(user_message, language)
    except Exception as e:
        logger.error(f"Groq persona call error: {type(e).__name__}: {e}")
        return _get_fallback_response(user_message, language)


async def get_groq_response(
    user_message: str,
    language: str = "en",
    conversation_history: list = None
) -> str:
    """Get AI response from Groq API using llama-3.3-70b-versatile."""
    if not settings.GROQ_API_KEY:
        return _get_fallback_response(user_message, language)

    try:
        from groq import AsyncGroq
        client = AsyncGroq(api_key=settings.GROQ_API_KEY)
        messages = [
            {"role": "system", "content": SYSTEM_PROMPT + "\n\n" + _get_language_instruction(language)}
        ]
        if conversation_history:
            for turn in conversation_history[-4:]:
                um = turn.get("user_message") or turn.get("user", "")
                ar = turn.get("ai_response") or turn.get("assistant", "")
                if um:
                    messages.append({"role": "user", "content": str(um)})
                if ar:
                    messages.append({"role": "assistant", "content": str(ar)})
        messages.append({"role": "user", "content": user_message})
        completion = await client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,
            temperature=0.6,
            max_tokens=1024,
        )
        return completion.choices[0].message.content or _get_fallback_response(user_message, language)
    except Exception as e:
        logger.error(f"Groq API error: {type(e).__name__}: {e}")
        return _get_fallback_response(user_message, language)


def _get_language_instruction(language: str) -> str:
    instructions = {
        "en": "Respond in English.",
        "ta": "Please respond in Tamil (தமிழ்). Use clear, simple Tamil.",
        "hi": "Please respond in Hindi (हिंदी). Use clear, simple Hindi.",
        "te": "Please respond in Telugu (తెలుగు). Use clear, simple Telugu.",
        "kn": "Please respond in Kannada (ಕನ್ನಡ). Use clear, simple Kannada.",
        "ml": "Please respond in Malayalam (മലയാളം). Use clear, simple Malayalam.",
        "bn": "Please respond in Bengali (বাংলা). Use clear, simple Bengali.",
        "mr": "Please respond in Marathi (मराठी). Use clear, simple Marathi.",
    }
    return instructions.get(language, instructions["en"])


def _get_fallback_response(message: str, language: str) -> str:
    """Rule-based fallback when Groq is unavailable."""
    msg = message.lower()
    responses = {
        "en": {
            "symptom": "Common breast cancer symptoms include: breast lump, skin dimpling, nipple discharge, nipple inversion, and changes in breast shape or size. If you experience any of these, please consult a doctor immediately. Please consult a qualified healthcare professional for personalized advice.",
            "mammogram": "A mammogram is recommended annually for women aged 40 and above. Women with family history of breast cancer should start screenings earlier (around age 30). It's a low-dose X-ray that can detect cancer before symptoms appear. Please consult a qualified healthcare professional for personalized advice.",
            "risk": "Breast cancer risk factors include: age over 45, family history, obesity (BMI > 30), smoking, alcohol consumption, and low physical activity. Use our Risk Assessment tool for personalized analysis. Please consult a qualified healthcare professional for personalized advice.",
            "default": "I'm MammoGuide, your breast health AI assistant. I can help you understand symptoms, risk factors, screening procedures, and guide you to find hospitals. Please consult a qualified healthcare professional for personalized advice.",
        }
    }
    t = responses.get(language, responses["en"])

    if any(w in msg for w in ["symptom", "sign", "lump", "pain", "discharge"]):
        return t.get("symptom", t["default"])
    elif any(w in msg for w in ["mammogram", "mammography", "screening", "scan"]):
        return t.get("mammogram", t["default"])
    elif any(w in msg for w in ["risk", "factor", "chance", "probability"]):
        return t.get("risk", t["default"])
    return t["default"]
