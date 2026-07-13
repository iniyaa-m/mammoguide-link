from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Optional, List
from datetime import datetime
from bson import ObjectId
from app.database import get_db
from app.schemas.schemas import HospitalResponse, AppointmentRequest, AppointmentResponse
from app.agents.agents import hospital_agent
from app.utils.auth import get_current_user, get_optional_user
from app.utils.helpers import serialize_doc
from app.services.calendar_service import create_calendar_event

router = APIRouter(prefix="/api", tags=["Hospitals & Appointments"])

# Seed data for development
SEED_HOSPITALS = [
    {"hospital_name": "Apollo Hospitals Cancer Institute", "city": "Chennai", "address": "21 Greams Lane, Chennai", "phone": "044-28293333", "latitude": 13.0569, "longitude": 80.2425, "services": ["Mammography", "Ultrasound", "Oncology Consultation", "MRI", "Biopsy"], "type": "private", "pincode": "600006", "rating": 4.8},
    {"hospital_name": "Government Cancer Hospital", "city": "Chennai", "address": "Park Town, Chennai", "phone": "044-24961393", "latitude": 13.0827, "longitude": 80.2707, "services": ["Mammography", "Ultrasound", "Clinical Exam"], "type": "government", "pincode": "600003", "rating": 4.2},
    {"hospital_name": "Adyar Cancer Institute", "city": "Chennai", "address": "38 Sardar Patel Road, Adyar", "phone": "044-22350241", "latitude": 13.0012, "longitude": 80.2565, "services": ["Mammography", "Ultrasound", "Oncology Consultation", "Biopsy"], "type": "low_cost", "pincode": "600020", "rating": 4.6},
    {"hospital_name": "Fortis Malar Hospital", "city": "Chennai", "address": "52 1st Main Road, Adyar", "phone": "044-42892222", "latitude": 13.0067, "longitude": 80.2574, "services": ["Mammography", "MRI", "Ultrasound", "Oncology Consultation"], "type": "private", "pincode": "600010", "rating": 4.7},
    {"hospital_name": "Women Health Centre TNHSP", "city": "Chennai", "address": "Kilpauk, Chennai", "phone": "044-28183837", "latitude": 13.0794, "longitude": 80.2394, "services": ["Clinical Exam", "Mammography", "Ultrasound"], "type": "women_health", "pincode": "600032", "rating": 4.4},
    {"hospital_name": "MIOT International", "city": "Chennai", "address": "4/112 Mount Poonamallee Road", "phone": "044-22490000", "latitude": 13.0358, "longitude": 80.1729, "services": ["Mammography", "Ultrasound", "Oncology Consultation", "MRI", "Biopsy"], "type": "private", "pincode": "600089", "rating": 4.9},
    {"hospital_name": "Rajiv Gandhi Government Hospital", "city": "Chennai", "address": "Park Town, Chennai", "phone": "044-25305000", "latitude": 13.0837, "longitude": 80.2750, "services": ["Mammography", "Clinical Exam", "Ultrasound"], "type": "government", "pincode": "600003", "rating": 4.0},
    {"hospital_name": "Sri Ramachandra Medical Centre", "city": "Chennai", "address": "Porur, Chennai", "phone": "044-45928888", "latitude": 13.0358, "longitude": 80.1630, "services": ["Mammography", "MRI", "Biopsy", "Oncology Consultation"], "type": "private", "pincode": "600116", "rating": 4.8},
]


async def _ensure_hospitals(db):
    if await db.hospitals.count_documents({}) == 0:
        for h in SEED_HOSPITALS:
            h["created_at"] = datetime.utcnow()
        await db.hospitals.insert_many(SEED_HOSPITALS)


@router.get("/hospitals", response_model=List[HospitalResponse])
async def get_hospitals(
    city: Optional[str] = Query(None),
    pincode: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    service: Optional[str] = Query(None),
    lat: Optional[float] = Query(None),
    lon: Optional[float] = Query(None),
    db=Depends(get_db)
):
    await _ensure_hospitals(db)
    query = {}
    if city:
        query["city"] = {"$regex": city, "$options": "i"}
    if pincode:
        query["pincode"] = pincode
    if type:
        query["type"] = type
    if service:
        query["services"] = {"$in": [service]}

    cursor = db.hospitals.find(query)
    docs = await cursor.to_list(length=100)
    hospitals = [serialize_doc(d) for d in docs]

    if lat and lon:
        hospitals = hospital_agent.enrich_with_distance(hospitals, lat, lon)
    return hospitals


@router.get("/hospitals/{hospital_id}", response_model=HospitalResponse)
async def get_hospital(hospital_id: str, db=Depends(get_db)):
    await _ensure_hospitals(db)
    doc = await db.hospitals.find_one({"_id": ObjectId(hospital_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Hospital not found")
    return serialize_doc(doc)


@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
async def create_appointment(
    payload: AppointmentRequest,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    calendar_event_link = None
    calendar_event_id = None

    try:
        cal_result = await create_calendar_event(
            summary=f"MammoGuide – {payload.appointment_type} at {payload.hospital_name}",
            description=f"Breast health screening appointment.\nType: {payload.appointment_type}\nDoctor: {payload.doctor_name or 'TBD'}",
            date_str=payload.appointment_date,
            time_str=payload.appointment_time,
            attendee_email=current_user["email"],
            location=payload.hospital_name,
        )
        calendar_event_link = cal_result.get("event_link")
        calendar_event_id = cal_result.get("event_id")
    except Exception:
        pass

    doc = {
        "user_id": current_user["id"],
        "hospital_id": payload.hospital_id,
        "hospital_name": payload.hospital_name,
        "appointment_type": payload.appointment_type,
        "appointment_date": payload.appointment_date,
        "appointment_time": payload.appointment_time,
        "doctor_name": payload.doctor_name,
        "notes": payload.notes,
        "status": "upcoming",
        "calendar_event_id": calendar_event_id,
        "calendar_event_link": calendar_event_link,
        "created_at": datetime.utcnow(),
    }
    result = await db.appointments.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return {**serialize_doc(doc), "calendar_event_link": calendar_event_link}


@router.get("/appointments")
async def get_appointments(
    status: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    query = {"user_id": current_user["id"]}
    if status:
        query["status"] = status
    cursor = db.appointments.find(query, sort=[("appointment_date", -1)])
    docs = await cursor.to_list(length=50)
    return [serialize_doc(d) for d in docs]


@router.put("/appointments/{appointment_id}/status")
async def update_appointment_status(
    appointment_id: str,
    body: dict,
    current_user: dict = Depends(get_current_user),
    db=Depends(get_db)
):
    new_status = body.get("status")
    if new_status not in ("upcoming", "completed", "missed", "cancelled"):
        raise HTTPException(status_code=400, detail="Invalid status")
    result = await db.appointments.update_one(
        {"_id": ObjectId(appointment_id), "user_id": current_user["id"]},
        {"$set": {"status": new_status}}
    )
    if not result.modified_count:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return {"success": True, "status": new_status}
