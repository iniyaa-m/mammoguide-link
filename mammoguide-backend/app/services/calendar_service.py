import os
from datetime import datetime, timedelta
from app.config import settings
from loguru import logger


def _get_calendar_service():
    from google.oauth2.credentials import Credentials
    from google.oauth2 import service_account
    from googleapiclient.discovery import build

    creds_file = settings.GOOGLE_CALENDAR_CREDENTIALS_FILE
    if not os.path.exists(creds_file):
        raise FileNotFoundError(f"Google credentials file not found: {creds_file}")

    scopes = ["https://www.googleapis.com/auth/calendar"]
    creds = service_account.Credentials.from_service_account_file(creds_file, scopes=scopes)
    return build("calendar", "v3", credentials=creds)


async def create_calendar_event(
    summary: str,
    description: str,
    date_str: str,
    time_str: str,
    attendee_email: str,
    location: str = ""
) -> dict:
    """Create a Google Calendar event and return event link."""
    try:
        service = _get_calendar_service()

        # Parse date and time
        dt_str = f"{date_str} {time_str}"
        try:
            start_dt = datetime.strptime(dt_str, "%Y-%m-%d %I:%M %p")
        except ValueError:
            start_dt = datetime.strptime(dt_str, "%Y-%m-%d %H:%M")

        end_dt = start_dt + timedelta(hours=1)

        event = {
            "summary": summary,
            "description": description,
            "location": location,
            "start": {"dateTime": start_dt.isoformat(), "timeZone": "Asia/Kolkata"},
            "end": {"dateTime": end_dt.isoformat(), "timeZone": "Asia/Kolkata"},
            "attendees": [{"email": attendee_email}],
            "reminders": {
                "useDefault": False,
                "overrides": [
                    {"method": "email", "minutes": 24 * 60},
                    {"method": "popup", "minutes": 60},
                ],
            },
            "colorId": "7",  # Teal
        }

        created = service.events().insert(
            calendarId=settings.GOOGLE_CALENDAR_ID,
            body=event,
            sendUpdates="all"
        ).execute()

        logger.info(f"Calendar event created: {created.get('id')}")
        return {
            "event_id": created.get("id"),
            "event_link": created.get("htmlLink"),
            "status": "created"
        }
    except Exception as e:
        logger.error(f"Calendar event creation failed: {e}")
        return {"event_id": None, "event_link": None, "status": "failed", "error": str(e)}


async def delete_calendar_event(event_id: str) -> bool:
    try:
        service = _get_calendar_service()
        service.events().delete(
            calendarId=settings.GOOGLE_CALENDAR_ID,
            eventId=event_id
        ).execute()
        logger.info(f"Calendar event deleted: {event_id}")
        return True
    except Exception as e:
        logger.error(f"Calendar event delete failed: {e}")
        return False


async def update_calendar_event(event_id: str, updates: dict) -> dict:
    try:
        service = _get_calendar_service()
        event = service.events().get(
            calendarId=settings.GOOGLE_CALENDAR_ID,
            eventId=event_id
        ).execute()
        event.update(updates)
        updated = service.events().update(
            calendarId=settings.GOOGLE_CALENDAR_ID,
            eventId=event_id,
            body=event
        ).execute()
        return {"event_id": updated.get("id"), "event_link": updated.get("htmlLink")}
    except Exception as e:
        logger.error(f"Calendar event update failed: {e}")
        return {}
