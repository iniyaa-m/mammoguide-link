"""
MammoGuide Follow-Up Coordinator Agent
=======================================
Analyses a completed risk assessment and decides which follow-up
actions must be triggered, following strict clinical communication
guidelines (never diagnose, always supportive).

Decision Rules
--------------
LOW RISK
  ✓ Send health-awareness email
  ✓ Recommend monthly self-examination + annual clinical screening
  ✗ No phone call
  ✗ No calendar event

MEDIUM RISK
  ✓ Send follow-up email
  ✓ Recommend clinical examination
  ✓ Google Calendar reminder → 6 months from today
  ✗ No phone call

HIGH RISK
  ✓ Send urgent follow-up email
  ✓ Google Calendar reminder → exactly 1 month from today
  ✓ Schedule AI reminder phone call on reminder date
  ✓ Encourage consultation with a healthcare professional
"""

import asyncio
from datetime import datetime, timedelta
from loguru import logger

from app.services.email_service import send_email, _build_html
from app.services.calendar_service import create_calendar_event
from app.services.twilio_service import make_voice_call


# ── Email content templates ──────────────────────────────────────────────────

def _build_low_risk_email(name: str, score: float) -> tuple[str, str]:
    subject = "MammoGuide – Your Breast Health Awareness Summary 💚"
    message = (
        f"Dear {name},\n\n"
        "Thank you for completing your MammoGuide Risk Assessment. "
        f"Your current risk score is {score:.1f}/100, which places you in the Low Risk category. "
        "This is encouraging news!\n\n"
        "📋 Recommended Actions for You:\n"
        "• Perform a monthly breast self-examination at home.\n"
        "• Schedule an annual clinical breast examination with your doctor.\n"
        "• Maintain a healthy lifestyle — balanced diet, regular exercise, and avoiding tobacco and alcohol.\n"
        "• Stay informed about breast health through MammoGuide's awareness resources.\n\n"
        "🔄 Next Steps:\n"
        "Continue your healthy habits and set a reminder for your annual check-up. "
        "Early awareness is the most powerful tool for breast health.\n\n"
        "Remember: This assessment is for informational and awareness purposes only. "
        "It does not replace professional medical advice. Please consult your doctor for personalised guidance.\n\n"
        "Stay healthy and empowered,\n"
        "The MammoGuide Team 🩺"
    )
    return subject, message


def _build_medium_risk_email(name: str, score: float, followup_date: str) -> tuple[str, str]:
    subject = "MammoGuide – Follow-Up Recommended: Clinical Breast Examination 🟡"
    message = (
        f"Dear {name},\n\n"
        "Thank you for completing your MammoGuide Risk Assessment. "
        f"Your current risk score is {score:.1f}/100, placing you in the Medium Risk category.\n\n"
        "Based on this result, a clinical breast examination by a healthcare professional is recommended.\n\n"
        "📋 Recommended Actions for You:\n"
        "• Schedule a Clinical Breast Examination (CBE) with a qualified doctor or specialist.\n"
        "• Perform monthly breast self-examinations to monitor any changes.\n"
        "• Consider discussing your individual risk factors with your doctor.\n"
        "• Use MammoGuide's Hospital Discovery feature to find nearby breast health specialists.\n\n"
        f"📅 Follow-Up Reminder:\n"
        f"A Google Calendar reminder has been set for {followup_date} — approximately 6 months from today. "
        "This will prompt you to schedule or complete your clinical examination.\n\n"
        "⚠️ Important Reminder:\n"
        "This assessment is for awareness purposes only and does not constitute a medical diagnosis. "
        "Please consult a qualified healthcare professional for personalised medical advice.\n\n"
        "We're here to support your health journey,\n"
        "The MammoGuide Team 🩺"
    )
    return subject, message


def _build_high_risk_email(name: str, score: float, followup_date: str) -> tuple[str, str]:
    subject = "MammoGuide – Important: Urgent Breast Screening Recommended 🔴"
    message = (
        f"Dear {name},\n\n"
        "Thank you for completing your MammoGuide Risk Assessment. "
        f"Your current risk score is {score:.1f}/100, placing you in the High Risk category.\n\n"
        "Based on your assessment, we strongly encourage you to seek professional medical attention "
        "and schedule a comprehensive breast screening at the earliest opportunity.\n\n"
        "📋 Recommended Actions for You:\n"
        "• Schedule a Mammography screening at a certified breast imaging centre.\n"
        "• Consult a breast health specialist or oncologist for a thorough evaluation.\n"
        "• Do not delay — early professional evaluation is essential for the best outcomes.\n"
        "• Use MammoGuide's Hospital Discovery to find nearby hospitals offering Mammography, "
        "Breast Imaging, and Oncology Consultation.\n\n"
        f"📅 Reminder Scheduled:\n"
        f"A Google Calendar event has been created for {followup_date} (1 month from today). "
        "You will also receive an AI reminder phone call on that date.\n\n"
        "💪 You Are Not Alone:\n"
        "A high-risk score does not mean you have cancer. "
        "It means there are factors that warrant careful attention from a qualified healthcare professional. "
        "Early action leads to the best health outcomes.\n\n"
        "⚠️ Medical Disclaimer:\n"
        "This result is generated by an AI screening tool for awareness and educational purposes only. "
        "It does not diagnose any medical condition. Please consult a qualified healthcare professional immediately.\n\n"
        "We care deeply about your health and well-being,\n"
        "The MammoGuide Team 🩺"
    )
    return subject, message


def _build_high_risk_call_script(name: str, followup_date: str) -> str:
    return (
        f"Hello, this is a health reminder call from MammoGuide for {name}. "
        "You recently completed a breast health risk assessment, and your result indicated a High Risk score. "
        "This call is a caring reminder to please schedule a mammography screening or consult a breast health specialist. "
        f"Your follow-up date is {followup_date}. "
        "Please do not ignore this reminder. Early screening leads to the best health outcomes. "
        "This message is for awareness purposes only and is not a medical diagnosis. "
        "Please consult a qualified healthcare professional. "
        "Thank you, and please take care of your health. Goodbye."
    )


# ── Coordinator Agent ────────────────────────────────────────────────────────

class FollowUpCoordinatorAgent:
    """
    Analyses risk assessment results and orchestrates all follow-up
    actions: email, calendar event, and AI voice call.
    Returns a structured decision payload matching the n8n contract.
    """

    def _compute_followup_date(self, risk_level: str) -> str:
        """Returns ISO date string: +1 month for High, +6 months for Medium."""
        today = datetime.utcnow()
        if risk_level == "High":
            delta = timedelta(days=30)
        elif risk_level == "Medium":
            # Approximate 6 months
            delta = timedelta(days=182)
        else:
            delta = timedelta(days=0)
        return (today + delta).strftime("%Y-%m-%d")

    def build_decision(
        self,
        name: str,
        email: str,
        phone: str,
        risk_score: float,
        risk_category: str,
    ) -> dict:
        """
        Build the coordinator decision JSON without executing side-effects.
        This mirrors the n8n contract exactly so it can also be used as a
        standalone webhook payload.
        """
        level = risk_category  # "Low" | "Medium" | "High"
        followup_date = self._compute_followup_date(level)

        email_required = True  # all levels send an email
        calendar_required = level in ("Medium", "High")
        call_required = level == "High"

        if level == "Low":
            subject, message = _build_low_risk_email(name, risk_score)
            call_script = ""
        elif level == "Medium":
            subject, message = _build_medium_risk_email(name, risk_score, followup_date)
            call_script = ""
        else:  # High
            subject, message = _build_high_risk_email(name, risk_score, followup_date)
            call_script = _build_high_risk_call_script(name, followup_date)

        return {
            "email_required": email_required,
            "calendar_required": calendar_required,
            "call_required": call_required,
            "followup_date": followup_date,
            "email_subject": subject,
            "email_message": message,
            "call_script": call_script,
            # Internal fields used by execute() — not part of the public JSON
            "_meta": {
                "name": name,
                "email": email,
                "phone": phone,
                "risk_score": risk_score,
                "risk_level": level,
            },
        }

    async def execute(
        self,
        name: str,
        email: str,
        phone: str,
        risk_score: float,
        risk_category: str,
        language: str = "en",
    ) -> dict:
        """
        Execute all required follow-up actions and return a results summary.
        Safe to call as a fire-and-forget background task.
        """
        decision = self.build_decision(name, email, phone, risk_score, risk_category)
        level = risk_category
        followup_date = decision["followup_date"]

        results = {
            "decision": {k: v for k, v in decision.items() if k != "_meta"},
            "execution": {
                "email_sent": False,
                "calendar_created": False,
                "calendar_event_link": None,
                "voice_call_triggered": False,
                "errors": [],
            },
        }

        # ── 1. Send email (all risk levels) ──────────────────────────────────
        if decision["email_required"] and email:
            try:
                html = _build_html(decision["email_subject"], decision["email_message"])
                sent = await send_email(
                    to_email=email,
                    subject=decision["email_subject"],
                    body=decision["email_message"],
                    html_body=html,
                )
                results["execution"]["email_sent"] = sent
                logger.info(f"[Coordinator] Email {'sent' if sent else 'failed'} → {email} ({level})")
            except Exception as e:
                err = f"Email error: {e}"
                results["execution"]["errors"].append(err)
                logger.error(f"[Coordinator] {err}")

        # ── 2. Create calendar event (Medium + High) ──────────────────────────
        if decision["calendar_required"] and email:
            try:
                summary_map = {
                    "Medium": "MammoGuide – Clinical Breast Examination Reminder",
                    "High": "MammoGuide – URGENT: Mammography Screening Appointment",
                }
                description_map = {
                    "Medium": (
                        f"Scheduled by MammoGuide Follow-Up Coordinator.\n"
                        f"Risk Level: {level}\n"
                        "Action Required: Schedule a Clinical Breast Examination."
                    ),
                    "High": (
                        f"Scheduled by MammoGuide Follow-Up Coordinator.\n"
                        f"Risk Level: {level}\n"
                        "Action Required: Schedule Mammography + Oncology Consultation IMMEDIATELY."
                    ),
                }
                cal_result = await create_calendar_event(
                    summary=summary_map[level],
                    description=description_map[level],
                    date_str=followup_date,
                    time_str="10:00 AM",
                    attendee_email=email,
                    location="",
                )
                created = cal_result.get("status") == "created"
                results["execution"]["calendar_created"] = created
                results["execution"]["calendar_event_link"] = cal_result.get("event_link")
                logger.info(f"[Coordinator] Calendar event {'created' if created else 'failed'} for {email}")
            except Exception as e:
                err = f"Calendar error: {e}"
                results["execution"]["errors"].append(err)
                logger.error(f"[Coordinator] {err}")

        # ── 3. Voice call (High only) ─────────────────────────────────────────
        if decision["call_required"] and phone:
            try:
                called = make_voice_call(phone, name, language)
                results["execution"]["voice_call_triggered"] = called
                logger.info(f"[Coordinator] Voice call {'triggered' if called else 'failed'} → {phone}")
            except Exception as e:
                err = f"Voice call error: {e}"
                results["execution"]["errors"].append(err)
                logger.error(f"[Coordinator] {err}")

        logger.info(
            f"[Coordinator] Completed for '{name}' ({level}) – "
            f"email={results['execution']['email_sent']}, "
            f"calendar={results['execution']['calendar_created']}, "
            f"call={results['execution']['voice_call_triggered']}"
        )
        return results


followup_coordinator = FollowUpCoordinatorAgent()
