from app.config import settings
from app.services.translation_service import get_translation
from loguru import logger
from typing import Optional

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


async def get_gemini_response(
    user_message: str,
    language: str = "en",
    conversation_history: list = None
) -> str:
    """Get AI response from Google Gemini API."""
    if not settings.GEMINI_API_KEY:
        return _get_fallback_response(user_message, language)

    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")

        lang_instruction = _get_language_instruction(language)
        full_prompt = f"{SYSTEM_PROMPT}\n\n{lang_instruction}\n\nUser: {user_message}"

        if conversation_history:
            history_text = "\n".join([
                f"User: {h['user_message']}\nAssistant: {h['ai_response']}"
                for h in conversation_history[-4:]  # last 4 exchanges
            ])
            full_prompt = f"{SYSTEM_PROMPT}\n\n{lang_instruction}\n\nConversation History:\n{history_text}\n\nUser: {user_message}"

        response = model.generate_content(full_prompt)
        return response.text

    except Exception as e:
        logger.error(f"Gemini API error: {e}")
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
    """Rule-based fallback when Gemini is unavailable."""
    msg = message.lower()
    responses = {
        "en": {
            "symptom": "Common breast cancer symptoms include: breast lump, skin dimpling, nipple discharge, nipple inversion, and changes in breast shape or size. If you experience any of these, please consult a doctor immediately. Please consult a qualified healthcare professional for personalized advice.",
            "mammogram": "A mammogram is recommended annually for women aged 40 and above. Women with family history of breast cancer should start screenings earlier (around age 30). It's a low-dose X-ray that can detect cancer before symptoms appear. Please consult a qualified healthcare professional for personalized advice.",
            "risk": "Breast cancer risk factors include: age over 45, family history, obesity (BMI > 30), smoking, alcohol consumption, and low physical activity. Use our Risk Assessment tool for personalized analysis. Please consult a qualified healthcare professional for personalized advice.",
            "default": "I'm MammoGuide, your breast health AI assistant. I can help you understand symptoms, risk factors, screening procedures, and guide you to find hospitals. Please consult a qualified healthcare professional for personalized advice."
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
