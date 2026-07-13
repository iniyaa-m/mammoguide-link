import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings
from app.services.translation_service import get_translation
from loguru import logger


async def send_email(to_email: str, subject: str, body: str, html_body: str = None):
    """Send email via SMTP."""
    if not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
        logger.warning("SMTP not configured – email not sent")
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{settings.FROM_NAME} <{settings.FROM_EMAIL}>"
    msg["To"] = to_email

    msg.attach(MIMEText(body, "plain", "utf-8"))
    if html_body:
        msg.attach(MIMEText(html_body, "html", "utf-8"))

    try:
        await aiosmtplib.send(
            msg,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USERNAME,
            password=settings.SMTP_PASSWORD,
            start_tls=True,
        )
        logger.info(f"Email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Email send failed: {e}")
        return False


def _build_html(subject: str, body: str) -> str:
    return f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {{ font-family: 'Inter', Arial, sans-serif; background: #F8FAFC; margin: 0; padding: 20px; }}
    .container {{ max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); }}
    .header {{ background: linear-gradient(135deg, #0F766E, #10B981); padding: 32px; text-align: center; }}
    .header h1 {{ color: white; margin: 0; font-size: 24px; font-weight: 800; }}
    .header p {{ color: rgba(255,255,255,0.85); margin: 6px 0 0; font-size: 13px; }}
    .body {{ padding: 32px; color: #334155; line-height: 1.7; font-size: 15px; }}
    .body h2 {{ color: #0F766E; margin-top: 0; }}
    .footer {{ background: #F1F5F9; padding: 20px 32px; text-align: center; font-size: 12px; color: #94A3B8; }}
    .btn {{ display: inline-block; background: #0F766E; color: white; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: 600; margin-top: 16px; }}
    .disclaimer {{ background: #FEF2F2; border: 1px solid #FCA5A5; border-radius: 8px; padding: 12px; margin-top: 20px; font-size: 13px; color: #EF4444; }}
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🩺 MammoGuide</h1>
      <p>AI-Powered Multilingual Breast Cancer Screening Navigator</p>
    </div>
    <div class="body">
      <h2>{subject}</h2>
      <p>{body.replace(chr(10), '<br>')}</p>
      <div class="disclaimer">
        <strong>Medical Disclaimer:</strong> This message is for informational purposes only and does not constitute medical advice. Please consult a qualified healthcare professional.
      </div>
    </div>
    <div class="footer">
      © 2025 MammoGuide · <a href="#" style="color:#0F766E">Unsubscribe</a> · <a href="#" style="color:#0F766E">Privacy Policy</a>
    </div>
  </div>
</body>
</html>
"""


async def send_appointment_reminder(
    to_email: str,
    name: str,
    appointment_type: str,
    hospital: str,
    date: str,
    time: str,
    language: str = "en"
):
    t = get_translation(language)
    subject = t["email"]["appointment_subject"]
    body = t["email"]["appointment_body"].format(
        name=name, type=appointment_type,
        hospital=hospital, date=date, time=time
    )
    await send_email(to_email, subject, body, _build_html(subject, body))


async def send_screening_reminder(
    to_email: str,
    name: str,
    risk_level: str,
    recommendation: str,
    language: str = "en"
):
    t = get_translation(language)
    subject = t["email"]["screening_subject"]
    body = t["email"]["screening_body"].format(
        name=name, risk_level=risk_level, recommendation=recommendation
    )
    await send_email(to_email, subject, body, _build_html(subject, body))


async def send_followup_reminder(
    to_email: str,
    name: str,
    last_date: str,
    next_date: str,
    language: str = "en"
):
    t = get_translation(language)
    subject = t["email"]["followup_subject"]
    body = t["email"]["followup_body"].format(
        name=name, last_date=last_date, next_date=next_date
    )
    await send_email(to_email, subject, body, _build_html(subject, body))
