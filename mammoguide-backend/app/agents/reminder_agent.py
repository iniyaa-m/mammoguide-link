from datetime import datetime
from app.services.email_service import send_screening_reminder
from app.services.calendar_service import create_calendar_event
from app.services.twilio_service import make_voice_call
from loguru import logger


class ReminderAgent:
    async def handle(self, payload: dict, user: dict = None) -> dict:
        return await self.create_reminders(payload, user, db=None)

    async def create_reminders(self, payload: dict, user: dict, db) -> dict:
        risk_level = payload.get("risk_level", "Low")
        appointment_id = payload.get("appointment_id")

        results = {
            "email_sent": False,
            "calendar_created": False,
            "voice_call_triggered": False,
            "calendar_event_link": None,
        }

        user_email = user.get("email") if user else None
        user_name = user.get("full_name", "User") if user else "User"
        user_phone = user.get("phone") if user else None
        language = user.get("preferred_language", "en") if user else "en"

        from app.ml.risk_model import get_recommendation
        recommendation = get_recommendation(risk_level)

        # LOW: email only
        if risk_level in ("Low", "Medium", "High") and user_email:
            try:
                sent = await send_screening_reminder(
                    user_email, user_name, risk_level, recommendation, language
                )
                results["email_sent"] = sent
            except Exception as e:
                logger.error(f"Email reminder failed: {e}")

        # MEDIUM+: add calendar
        if risk_level in ("Medium", "High"):
            try:
                if user_email:
                    cal_result = await create_calendar_event(
                        summary=f"MammoGuide – Breast Health Screening ({risk_level} Risk)",
                        description=f"Your personalized breast health screening reminder.\nRisk Level: {risk_level}\n{recommendation}",
                        date_str=payload.get("date", datetime.utcnow().strftime("%Y-%m-%d")),
                        time_str=payload.get("time", "10:00 AM"),
                        attendee_email=user_email,
                        location=payload.get("hospital_address", ""),
                    )
                    results["calendar_created"] = cal_result.get("status") == "created"
                    results["calendar_event_link"] = cal_result.get("event_link")
            except Exception as e:
                logger.error(f"Calendar reminder failed: {e}")

        # HIGH: add voice call
        if risk_level == "High" and user_phone:
            try:
                called = make_voice_call(user_phone, user_name, language)
                results["voice_call_triggered"] = called
            except Exception as e:
                logger.error(f"Voice call reminder failed: {e}")

        return results


reminder_agent = ReminderAgent()
