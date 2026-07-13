from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime
from bson import ObjectId
from app.database import get_db
from app.schemas.schemas import ReminderCreateRequest
from app.agents.reminder_agent import reminder_agent
from app.utils.auth import get_current_user
from app.utils.helpers import serialize_doc

router = APIRouter(prefix="/api/reminders", tags=["Smart Reminders"])


@router.post("/create", status_code=201)
async def create_reminder(
    payload: ReminderCreateRequest,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    results = await reminder_agent.create_reminders(
        payload=payload.model_dump(),
        user=current_user,
        db=db
    )

    # Determine reminder types triggered
    reminder_types = []
    if results.get("email_sent"):
        reminder_types.append("email")
    if results.get("calendar_created"):
        reminder_types.append("calendar")
    if results.get("voice_call_triggered"):
        reminder_types.append("voice_call")

    doc = {
        "user_id": current_user["id"],
        "appointment_id": payload.appointment_id,
        "risk_level": payload.risk_level,
        "reminder_type": ",".join(reminder_types) if reminder_types else "email",
        "message": payload.message or f"Screening reminder for {payload.risk_level} risk user",
        "email_sent": results.get("email_sent", False),
        "calendar_created": results.get("calendar_created", False),
        "voice_call_triggered": results.get("voice_call_triggered", False),
        "calendar_event_link": results.get("calendar_event_link"),
        "created_at": datetime.utcnow(),
    }
    result = await db.reminders.insert_one(doc)
    doc["id"] = str(result.inserted_id)

    return {
        "success": True,
        "id": doc["id"],
        "email_sent": doc["email_sent"],
        "calendar_created": doc["calendar_created"],
        "voice_call_triggered": doc["voice_call_triggered"],
        "calendar_event_link": doc.get("calendar_event_link"),
        "message": "Reminders triggered successfully",
    }


@router.get("/{user_id}")
async def get_reminders(
    user_id: str,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    if current_user["id"] != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    cursor = db.reminders.find({"user_id": user_id}, sort=[("created_at", -1)])
    docs = await cursor.to_list(length=50)
    return [serialize_doc(d) for d in docs]


@router.get("")
async def get_my_reminders(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    cursor = db.reminders.find({"user_id": current_user["id"]}, sort=[("created_at", -1)])
    docs = await cursor.to_list(length=50)
    return [serialize_doc(d) for d in docs]
