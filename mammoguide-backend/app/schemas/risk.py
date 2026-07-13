from pydantic import BaseModel, Field
from typing import List, Optional


class RiskAssessmentRequest(BaseModel):
    age: int = Field(..., ge=18, le=100)
    family_history: bool
    bmi: float = Field(..., ge=10.0, le=60.0)
    smoking: bool
    alcohol: bool
    physical_activity: str = Field(..., pattern="^(low|moderate|high)$")
    symptoms: List[str] = []


class RiskFactor(BaseModel):
    factor: str
    impact: float
    description: str


class RiskAssessmentResponse(BaseModel):
    id: str
    risk_score: float
    risk_level: str
    recommendation: str
    factors: List[RiskFactor]
    next_steps: List[str]
    created_at: str


class RiskHistoryItem(BaseModel):
    id: str
    risk_score: float
    risk_level: str
    created_at: str
