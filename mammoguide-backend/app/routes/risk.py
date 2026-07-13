import asyncio
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from app.database import get_db
from app.schemas.risk import RiskAssessmentRequest, RiskAssessmentResponse
from app.agents.risk_agent import risk_agent
from app.agents.followup_coordinator import followup_coordinator
from app.utils.auth import get_current_user, get_optional_user
from app.utils.helpers import serialize_doc
from bson import ObjectId
from loguru import logger

router = APIRouter(prefix="/api/risk-assessment", tags=["Risk Assessment"])


@router.post("", response_model=RiskAssessmentResponse)
async def assess_risk(
    payload: RiskAssessmentRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_optional_user),
    db=Depends(get_db)
):
    user_id = current_user["id"] if current_user else None
    logger.info(f"Risk assessment request – user_id={user_id}, age={payload.age}, symptoms={payload.symptoms}")

    result = await risk_agent.assess(
        age=payload.age,
        family_history=payload.family_history,
        bmi=payload.bmi,
        smoking=payload.smoking,
        alcohol=payload.alcohol,
        physical_activity=payload.physical_activity,
        symptoms=payload.symptoms,
        user_id=user_id,
        db=db,
    )

    logger.info(f"Risk assessment complete – score={result['risk_score']}, level={result['risk_level']}, id={result['id']}")

    # ── Auto-trigger Follow-Up Coordinator as a background task ─────────────
    # Only runs when a logged-in user has an email on their profile.
    if current_user and current_user.get("email"):
        background_tasks.add_task(
            followup_coordinator.execute,
            name=current_user.get("full_name", "User"),
            email=current_user["email"],
            phone=current_user.get("phone", ""),
            risk_score=result["risk_score"],
            risk_category=result["risk_level"],
            language=current_user.get("preferred_language", "en"),
        )
        logger.info(f"[Risk Route] Follow-Up Coordinator queued for {current_user['email']} ({result['risk_level']})")

    return result


@router.get("/history")
async def get_risk_history(
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    cursor = db.risk_assessments.find(
        {"user_id": current_user["id"]},
        sort=[("created_at", -1)],
        limit=20
    )
    docs = await cursor.to_list(length=20)
    return [serialize_doc(d) for d in docs]


@router.get("/{assessment_id}")
async def get_assessment(
    assessment_id: str,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    try:
        oid = ObjectId(assessment_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid assessment ID")

    doc = await db.risk_assessments.find_one({
        "_id": oid,
        "user_id": current_user["id"]
    })
    if not doc:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return serialize_doc(doc)
