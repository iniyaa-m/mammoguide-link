"""
Run script for MammoGuide FastAPI backend.
Usage: python run.py
"""
import uvicorn
from app.config import settings
import os

if __name__ == "__main__":
    os.makedirs("logs", exist_ok=True)
    os.makedirs("uploads", exist_ok=True)
    os.makedirs("ml_models", exist_ok=True)

    uvicorn.run(
        "app.main:app",
        host=settings.APP_HOST,
        port=settings.APP_PORT,
        reload=settings.APP_ENV == "development",
        log_level="info",
        access_log=True,
    )
