from app.config import settings
from app.services.translation_service import get_translation
from loguru import logger


def make_voice_call(to_phone: str, name: str, language: str = "en") -> bool:
    """Trigger automated Twilio voice call for high-risk users."""
    if not all([settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN, settings.TWILIO_PHONE_NUMBER]):
        logger.warning("Twilio not configured – voice call not triggered")
        return False

    try:
        from twilio.rest import Client
        t = get_translation(language)
        message = t["voice"]["call_message"].format(name=name)

        twiml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="{_get_twilio_language(language)}">{message}</Say>
  <Pause length="2"/>
  <Say voice="alice" language="{_get_twilio_language(language)}">
    Please contact your nearest hospital to schedule your mammography screening immediately.
    This message was sent by MammoGuide. Thank you and stay healthy.
  </Say>
</Response>"""

        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        call = client.calls.create(
            twiml=twiml,
            to=to_phone,
            from_=settings.TWILIO_PHONE_NUMBER,
        )
        logger.info(f"Twilio call initiated: SID={call.sid} to {to_phone}")
        return True
    except Exception as e:
        logger.error(f"Twilio call failed: {e}")
        return False


def make_high_risk_call(to_phone: str, name: str, language: str = "en") -> bool:
    """Separate high-risk urgent call."""
    if not all([settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN, settings.TWILIO_PHONE_NUMBER]):
        logger.warning("Twilio not configured")
        return False

    try:
        from twilio.rest import Client
        t = get_translation(language)
        message = t["voice"]["high_risk_message"]

        twiml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="{_get_twilio_language(language)}">{message}</Say>
  <Pause length="1"/>
  <Say voice="alice">Please call your nearest cancer screening center immediately. MammoGuide cares about your health.</Say>
</Response>"""

        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        call = client.calls.create(
            twiml=twiml,
            to=to_phone,
            from_=settings.TWILIO_PHONE_NUMBER,
        )
        logger.info(f"High-risk Twilio call: SID={call.sid}")
        return True
    except Exception as e:
        logger.error(f"High-risk Twilio call failed: {e}")
        return False


def _get_twilio_language(lang: str) -> str:
    mapping = {
        "en": "en-IN", "hi": "hi-IN", "ta": "ta-IN",
        "te": "te-IN", "kn": "kn-IN", "ml": "ml-IN",
        "bn": "bn-IN", "mr": "mr-IN",
    }
    return mapping.get(lang, "en-IN")
