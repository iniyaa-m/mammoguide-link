"""
MammoGuide – AI-Powered Multilingual Breast Cancer Screening Navigator
FastAPI Backend – Production Ready
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from loguru import logger
import sys

from app.config import settings
from app.database import connect_db, disconnect_db
from app.middleware.logging import logging_middleware

# Routes
from app.routes.auth import router as auth_router
from app.routes.awareness import router as awareness_router
from app.routes.risk import router as risk_router
from app.routes.voice import router as voice_router
from app.routes.hospitals import router as hospitals_router
from app.routes.reminders import router as reminders_router
from app.routes.followups import router as followups_router
from app.routes.videos import router as videos_router
from app.routes.dashboard import router as dashboard_router

# Agents
from app.agents.orchestrator import orchestrator
from app.agents.risk_agent import risk_agent
from app.agents.voice_agent import voice_agent
from app.agents.mammoguard_agent import mammoguard_agent
from app.agents.memory_agent import memory_agent
from app.agents.reminder_agent import reminder_agent
from app.agents.agents import hospital_agent, followup_agent
from app.agents.followup_coordinator import followup_coordinator

# Configure loguru
logger.remove()
logger.add(
    sys.stdout,
    format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
    level="INFO",
    colorize=True,
)
logger.add("logs/mammoguide.log", rotation="10 MB", retention="30 days", level="DEBUG", encoding="utf-8")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("🚀 MammoGuide Backend starting up...")
    await connect_db()

    # Register agents with orchestrator
    orchestrator.register("risk", risk_agent)
    orchestrator.register("voice", voice_agent)
    orchestrator.register("mammoguard", mammoguard_agent)
    orchestrator.register("memory", memory_agent)
    orchestrator.register("reminder", reminder_agent)
    orchestrator.register("hospital", hospital_agent)
    orchestrator.register("followup", followup_agent)
    orchestrator.register("followup_coordinator", followup_coordinator)
    logger.info("✅ All agents registered with orchestrator")

    # Pre-train ML models if needed
    try:
        from app.ml.risk_model import load_models
        load_models()
        logger.info("✅ ML models loaded successfully")
    except Exception as e:
        logger.warning(f"ML model loading warning: {e}")

    logger.info("✅ MammoGuide Backend is ready")
    yield

    # Shutdown
    await disconnect_db()
    logger.info("👋 MammoGuide Backend shut down")


app = FastAPI(
    title="MammoGuide API",
    description="""
## MammoGuide – AI-Powered Multilingual Breast Cancer Screening Navigator

### Features
- 🔐 JWT Authentication with bcrypt
- 🤖 AI Risk Assessment (RandomForest + XGBoost ensemble)
- 🗣️ Voice AI Assistant (Google Gemini)
- 🏥 Hospital Discovery with geolocation
- 📅 Smart Reminders (Email + Calendar + Voice Call)
- 📊 Follow-Up Tracking with Timeline
- 🌐 Multilingual Support (8 Indian languages)
- 📈 Dashboard Analytics

### Architecture
Frontend → FastAPI → Agent Orchestrator → Specialized Agents → MongoDB Atlas
    """,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── Middleware (order matters: last added = outermost) ──────────────────────
# BaseHTTPMiddleware added last so it wraps everything
app.add_middleware(BaseHTTPMiddleware, dispatch=logging_middleware)
app.add_middleware(GZipMiddleware, minimum_size=1000)
# CORSMiddleware must be the outermost layer – add it last
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Global Exception Handler ────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc} | Path: {request.url.path}")
    return JSONResponse(
        status_code=500,
        content={"success": False, "message": "Internal server error", "detail": str(exc)},
    )


# ── Routers ─────────────────────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(awareness_router)
app.include_router(risk_router)
app.include_router(voice_router)
app.include_router(hospitals_router)
app.include_router(reminders_router)
app.include_router(followups_router)
app.include_router(videos_router)
app.include_router(dashboard_router)


# ── Health & Root ────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
async def root():
    return {
        "service": "MammoGuide API",
        "version": "1.0.0",
        "status": "operational",
        "tagline": "AI-Powered Multilingual Breast Cancer Screening Navigator",
        "docs": "/docs",
        "redoc": "/redoc",
    }


@app.get("/health", tags=["Health"])
async def health_check():
    from app.database import db as _db
    try:
        if _db is not None:
            await _db.command("ping")
            db_status = "connected"
        else:
            db_status = "disconnected"
    except Exception:
        db_status = "disconnected"

    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "database": db_status,
        "environment": settings.APP_ENV,
        "agents": list(orchestrator.agents.keys()),
    }


@app.get("/api/agent/route", tags=["Agent Orchestrator"])
async def get_agent_info():
    return {
        "orchestrator": "active",
        "registered_agents": list(orchestrator.agents.keys()),
        "routing_map": {
            "awareness": "Symptoms, procedures, prevention, risk factors",
            "risk": "AI risk assessment with ML ensemble",
            "voice": "MammoGuard personalized AI companion",
            "mammoguard": "Long-term memory + multi-agent personalization",
            "memory": "User persona + educational progress tracking",
            "video": "AI-generated screening videos",
            "hospital": "Geolocation-based hospital discovery",
            "reminder": "Email + Calendar + Voice call reminders",
            "followup": "Screening timeline & progress tracking",
            "followup_coordinator": "Risk-based follow-up decision engine (email + calendar + call)",
        },
    }
