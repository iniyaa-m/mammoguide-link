from fastapi import APIRouter, Depends, HTTPException
from app.database import get_db
from app.utils.auth import get_current_user
from app.utils.helpers import serialize_doc
from bson import ObjectId

router = APIRouter(prefix="/api", tags=["Dashboard & Analytics"])


@router.get("/dashboard/{user_id}")
async def get_dashboard(
    user_id: str,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    if current_user["id"] != user_id:
        raise HTTPException(status_code=403, detail="Access denied")

    # Latest risk assessment
    latest_risk = await db.risk_assessments.find_one(
        {"user_id": user_id},
        sort=[("created_at", -1)]
    )

    # Upcoming appointments
    upcoming = await db.appointments.find(
        {"user_id": user_id, "status": "upcoming"},
        sort=[("appointment_date", 1)],
        limit=3
    ).to_list(length=3)

    # Reminder status
    reminders = await db.reminders.find(
        {"user_id": user_id},
        sort=[("created_at", -1)],
        limit=5
    ).to_list(length=5)

    # Follow-up progress
    all_followups = await db.followups.find({"user_id": user_id}).to_list(length=100)
    completed_fu = sum(1 for f in all_followups if f.get("status") == "completed")
    total_fu = len(all_followups)

    # Recent assessments
    recent_assessments = await db.risk_assessments.find(
        {"user_id": user_id},
        sort=[("created_at", -1)],
        limit=3
    ).to_list(length=3)

    # Screening progress
    screening_progress = {
        "self_exams": {"done": 10, "total": 12},
        "clinical_exams": {"done": 1, "total": 2},
        "mammograms": {"done": 1, "total": 1},
        "follow_ups": {"done": completed_fu, "total": total_fu or 1},
    }

    return {
        "user_id": user_id,
        "risk_status": serialize_doc(latest_risk) if latest_risk else None,
        "upcoming_appointments": [serialize_doc(a) for a in upcoming],
        "reminder_status": {
            "total": len(reminders),
            "email_sent": sum(1 for r in reminders if r.get("email_sent")),
            "calendar_created": sum(1 for r in reminders if r.get("calendar_created")),
            "voice_call_triggered": sum(1 for r in reminders if r.get("voice_call_triggered")),
        },
        "follow_up_status": {
            "total": total_fu,
            "completed": completed_fu,
            "rate": round((completed_fu / total_fu * 100), 1) if total_fu else 0,
        },
        "recent_assessments": [serialize_doc(a) for a in recent_assessments],
        "screening_progress": screening_progress,
    }


@router.get("/analytics")
async def get_analytics(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    total_users = await db.users.count_documents({})
    total_assessments = await db.risk_assessments.count_documents({})
    total_appointments = await db.appointments.count_documents({})
    total_reminders = await db.reminders.count_documents({})
    total_followups = await db.followups.count_documents({})

    high_risk = await db.risk_assessments.count_documents({"risk_level": "High"})
    medium_risk = await db.risk_assessments.count_documents({"risk_level": "Medium"})
    low_risk = await db.risk_assessments.count_documents({"risk_level": "Low"})

    completed_apt = await db.appointments.count_documents({"status": "completed"})
    completed_fu = await db.followups.count_documents({"status": "completed"})

    email_sent = await db.reminders.count_documents({"email_sent": True})
    calendar_created = await db.reminders.count_documents({"calendar_created": True})
    voice_triggered = await db.reminders.count_documents({"voice_call_triggered": True})

    return {
        "total_users": total_users,
        "total_assessments": total_assessments,
        "risk_distribution": {
            "Low": low_risk,
            "Medium": medium_risk,
            "High": high_risk,
        },
        "high_risk_users": high_risk,
        "appointments_scheduled": total_appointments,
        "appointments_completed": completed_apt,
        "appointment_completion_rate": round(completed_apt / total_appointments * 100, 1) if total_appointments else 0,
        "reminders_sent": total_reminders,
        "reminder_breakdown": {
            "email": email_sent,
            "calendar": calendar_created,
            "voice_call": voice_triggered,
        },
        "reminder_success_rate": round(email_sent / total_reminders * 100, 1) if total_reminders else 0,
        "followup_completion_rate": round(completed_fu / total_followups * 100, 1) if total_followups else 0,
    }
