from pydantic import BaseModel
from typing import List, Optional


# Hospital Schemas
class HospitalResponse(BaseModel):
    id: str
    hospital_name: str
    city: str
    address: str
    phone: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    services: List[str]
    type: str
    pincode: Optional[str] = None
    rating: Optional[float] = None
    distance: Optional[float] = None


# Appointment Schemas
class AppointmentRequest(BaseModel):
    hospital_id: str
    hospital_name: str
    appointment_type: str
    appointment_date: str
    appointment_time: str
    doctor_name: Optional[str] = None
    notes: Optional[str] = None


class AppointmentResponse(BaseModel):
    id: str
    hospital_id: str
    hospital_name: str
    appointment_type: str
    appointment_date: str
    appointment_time: str
    doctor_name: Optional[str] = None
    status: str
    calendar_event_link: Optional[str] = None
    created_at: str


# Reminder Schemas
class ReminderCreateRequest(BaseModel):
    appointment_id: Optional[str] = None
    risk_level: str
    message: Optional[str] = None


class ReminderResponse(BaseModel):
    id: str
    risk_level: str
    reminder_type: str
    message: str
    email_sent: bool
    calendar_created: bool
    voice_call_triggered: bool
    created_at: str


# Follow-up Schemas
class FollowUpRequest(BaseModel):
    appointment_id: Optional[str] = None
    last_screening_date: Optional[str] = None
    next_screening_date: Optional[str] = None
    screening_type: Optional[str] = None
    status: str = "pending"
    result: Optional[str] = None
    notes: Optional[str] = None
    doctor_name: Optional[str] = None


class FollowUpResponse(BaseModel):
    id: str
    last_screening_date: Optional[str] = None
    next_screening_date: Optional[str] = None
    screening_type: Optional[str] = None
    status: str
    result: Optional[str] = None
    notes: Optional[str] = None
    doctor_name: Optional[str] = None
    created_at: str


# Voice Chat Schemas
class VoiceChatRequest(BaseModel):
    message: str
    language: str = "en"


class VoiceChatResponse(BaseModel):
    response: str
    language: str
    audio_url: Optional[str] = None
    conversation_id: str


# Follow-Up Coordinator Schemas
class CoordinatorRequest(BaseModel):
    name: str
    email: str
    phone: str = ""
    riskScore: float
    riskCategory: str  # "Low" | "Medium" | "High"
    language: str = "en"


class CoordinatorExecutionResult(BaseModel):
    email_sent: bool
    calendar_created: bool
    calendar_event_link: Optional[str] = None
    voice_call_triggered: bool
    errors: List[str] = []


class CoordinatorDecision(BaseModel):
    email_required: bool
    calendar_required: bool
    call_required: bool
    followup_date: str
    email_subject: str
    email_message: str
    call_script: str


class CoordinatorResponse(BaseModel):
    decision: CoordinatorDecision
    execution: CoordinatorExecutionResult


# Dashboard Schema
class DashboardResponse(BaseModel):
    user_id: str
    risk_status: Optional[dict] = None
    upcoming_appointments: List[dict] = []
    nearby_hospitals: List[dict] = []
    reminder_status: dict = {}
    follow_up_status: dict = {}
    recent_assessments: List[dict] = []
    screening_progress: dict = {}
