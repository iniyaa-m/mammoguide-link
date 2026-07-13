from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class RiskAssessmentModel(BaseModel):
    user_id: str
    age: int
    family_history: bool
    bmi: float
    smoking: bool
    alcohol: bool
    physical_activity: str  # low | moderate | high
    symptoms: List[str] = []
    risk_score: float
    risk_level: str  # Low | Medium | High
    recommendation: str
    factors: List[dict] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}


class HospitalModel(BaseModel):
    hospital_name: str
    city: str
    address: str
    phone: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    services: List[str] = []
    type: str  # government | private | low_cost | women_health
    pincode: Optional[str] = None
    rating: Optional[float] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}


class AppointmentModel(BaseModel):
    user_id: str
    hospital_id: str
    hospital_name: str
    appointment_type: str
    appointment_date: str
    appointment_time: str
    doctor_name: Optional[str] = None
    status: str = "upcoming"  # upcoming | completed | missed | cancelled
    notes: Optional[str] = None
    calendar_event_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}


class FollowUpModel(BaseModel):
    user_id: str
    appointment_id: Optional[str] = None
    last_screening_date: Optional[str] = None
    next_screening_date: Optional[str] = None
    screening_type: Optional[str] = None
    status: str = "pending"  # pending | completed | missed
    result: Optional[str] = None
    notes: Optional[str] = None
    doctor_name: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}


class ChatHistoryModel(BaseModel):
    user_id: str
    user_message: str
    ai_response: str
    language: str = "en"
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}


class ReminderModel(BaseModel):
    user_id: str
    appointment_id: Optional[str] = None
    risk_level: str
    reminder_type: str  # email | calendar | voice_call
    message: str
    email_sent: bool = False
    calendar_created: bool = False
    voice_call_triggered: bool = False
    scheduled_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}
