from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserModel(BaseModel):
    full_name: str
    email: EmailStr
    password_hash: str
    phone: Optional[str] = None
    age: Optional[int] = None
    preferred_language: str = "en"
    city: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True

    model_config = {"populate_by_name": True}
