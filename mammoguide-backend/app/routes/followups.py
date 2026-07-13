from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime
from bson import ObjectId
from app.database import get_db
from app.schemas.schemas import FollowUpRequest, FollowUpResponse, CoordinatorRequest, CoordinatorResponse
from app.agents.agents import followup_agent
from app.agents.followup_coordinator import followup_coordinator
from app.utils.auth import get_current_user
from app.utils.helpers import serialize_doc

router = APIRouter(prefix="/api/followups", tags=["Follow-Up Tracking"])


@router.post("", status_code=201)
async def create_followup(
    payload: FollowUpRequest,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    doc = {
        "user_id": current_user["id"],
        "appointment_id": payload.appointment_id,
        "last_screening_date": payload.last_screening_date,
        "next_screening_date": payload.next_screening_date,
        "screening_type": payload.screening_type,
        "status": payload.status,
        "result": payload.result,
        "notes": payload.notes,
        "doctor_name": payload.doctor_name,
        "created_at": datetime.utcnow(),
    }
    result = await db.followups.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return serialize_doc(doc)


@router.get("/{user_id}")
async def get_followups(
    user_id: str,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    if current_user["id"] != user_id:
        raise HTTPException(status_code=403, detail="Access denied")

    cursor = db.followups.find({"user_id": user_id}, sort=[("created_at", -1)])
    docs = await cursor.to_list(length=50)
    followups = [serialize_doc(d) for d in docs]

    timeline = followup_agent.generate_timeline(docs)
    progress = followup_agent.calculate_progress(docs)

    return {
        "followups": followups,
        "timeline": timeline,
        "progress": progress,
    }


@router.get("")
async def get_my_followups(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    cursor = db.followups.find({"user_id": current_user["id"]}, sort=[("created_at", -1)])
    docs = await cursor.to_list(length=50)
    followups = [serialize_doc(d) for d in docs]
    timeline = followup_agent.generate_timeline(docs)
    progress = followup_agent.calculate_progress(docs)
    return {"followups": followups, "timeline": timeline, "progress": progress}


@router.put("/{followup_id}")
async def update_followup(
    followup_id: str,
    payload: FollowUpRequest,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    result = await db.followups.update_one(
        {"_id": ObjectId(followup_id), "user_id": current_user["id"]},
        {"$set": updates}
    )
    if not result.modified_count:
        raise HTTPException(status_code=404, detail="Follow-up record not found")
    return {"success": True, "message": "Follow-up updated"}


# ── Follow-Up Coordinator ────────────────────────────────────────────────────

@router.post("/coordinate", tags=["Follow-Up Coordinator"])
async def coordinate_followup(
    payload: CoordinatorRequest,
    db=Depends(get_db)
):
    """
    MammoGuide Follow-Up Coordinator.

    Accepts a completed risk assessment result and:
    - Decides which actions are required based on risk level.
    - Sends the appropriate follow-up email.
    - Creates a Google Calendar reminder (Medium / High).
    - Triggers an AI voice call (High only).

    Returns the structured decision JSON plus execution results.
    Can be called directly from the frontend, n8n, or any webhook.
    """
    result = await followup_coordinator.execute(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        risk_score=payload.riskScore,
        risk_category=payload.riskCategory,
        language=payload.language,
    )

    # Persist coordinator record to DB for audit trail
    try:
        await db.followup_coordinator_logs.insert_one({
            "name": payload.name,
            "email": payload.email,
            "phone": payload.phone,
            "risk_score": payload.riskScore,
            "risk_category": payload.riskCategory,
            "decision": result["decision"],
            "execution": result["execution"],
            "created_at": datetime.utcnow(),
        })
    except Exception:
        pass  # Non-critical – never block the response

    return result


@router.post("/coordinate/decision-only", tags=["Follow-Up Coordinator"])
async def get_coordinator_decision(payload: CoordinatorRequest):
    """
    Returns only the decision JSON without executing any actions.
    Useful for previewing what the coordinator would do, or for
    driving an n8n workflow that handles execution externally.
    """
    decision = followup_coordinator.build_decision(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        risk_score=payload.riskScore,
        risk_category=payload.riskCategory,
    )
    # Strip internal _meta before returning
    decision.pop("_meta", None)
    return decision
