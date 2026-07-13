from fastapi import APIRouter, Query
from typing import Optional
from app.services.translation_service import get_translation, get_all_translations, SUPPORTED_LANGUAGES

router = APIRouter(tags=["Videos & Translations"])

VIDEOS = [
    {"id": "1", "category": "Self Examination Guide", "title": "Complete Breast Self-Exam Guide", "description": "Step-by-step guide to performing a thorough monthly breast self-examination.", "language": "en", "duration": "8:32", "thumbnail": "/thumbnails/self-exam.jpg", "video_url": "https://youtu.be/-ygucOBbKJA?si=N0l9Hwo5GB1UmDYJ", "ai_generated": True, "subtitles": ["en", "ta", "hi"]},
    {"id": "2", "category": "Breast Cancer Symptoms", "title": "Recognizing Early Warning Signs", "description": "Learn to identify subtle and obvious breast cancer symptoms.", "language": "en", "duration": "12:15", "thumbnail": "/thumbnails/symptoms.jpg", "video_url": "https://youtube.com/shorts/cz5kCdPft2s?si=-MC7QlKDJIdqbo48", "ai_generated": True, "subtitles": ["en", "ta", "hi", "te"]},
    {"id": "3", "category": "Mammography Guide", "title": "Your First Mammogram: What to Expect", "description": "A calming walkthrough of the mammography procedure.", "language": "en", "duration": "10:45", "thumbnail": "/thumbnails/mammography.jpg", "video_url": "https://youtu.be/FRTY6G0vIgs?si=y7TVq24PgY-dJCvy", "ai_generated": True, "subtitles": ["en", "hi", "bn"]},
    {"id": "4", "category": "Screening Journey", "title": "Complete Breast Cancer Screening Journey", "description": "From initial symptoms to final diagnosis – a comprehensive overview.", "language": "en", "duration": "18:20", "thumbnail": "/thumbnails/journey.jpg", "video_url": "https://youtube.com/shorts/jidQBGt-6_I?si=0hSUXrKuNVLnNQCG", "ai_generated": False, "subtitles": ["en", "ta", "hi", "te", "kn"]},
    {"id": "5", "category": "Self Examination Guide", "title": "Advanced Self-Exam Techniques", "description": "Advanced techniques for thorough monthly self-examination.", "language": "en", "duration": "7:18", "thumbnail": "/thumbnails/advanced-exam.jpg", "video_url": "https://youtu.be/77mfZXAi3YI?si=3d-9QLHvlJ37TK-t", "ai_generated": True, "subtitles": ["en", "ml", "mr"]},
    {"id": "6", "category": "Mammography Guide", "title": "Digital vs. 3D Mammography Explained", "description": "Understanding the differences between standard and 3D mammography.", "language": "en", "duration": "9:44", "thumbnail": "/thumbnails/3d-mammo.jpg", "video_url": "/videos/3d-mammo.mp4", "ai_generated": True, "subtitles": ["en", "ta", "hi"]},
]

VIDEO_CATEGORIES = ["Self Examination Guide", "Breast Cancer Symptoms", "Mammography Guide", "Screening Journey"]


@router.get("/api/videos")
async def get_videos(
    category: Optional[str] = Query(None),
    language: Optional[str] = Query(None),
    ai_generated: Optional[bool] = Query(None)
):
    results = VIDEOS
    if category:
        results = [v for v in results if v["category"].lower() == category.lower()]
    if language:
        results = [v for v in results if language in v["subtitles"]]
    if ai_generated is not None:
        results = [v for v in results if v["ai_generated"] == ai_generated]
    return results


@router.get("/api/videos/categories")
async def get_video_categories():
    return VIDEO_CATEGORIES


@router.get("/api/translations/{language}")
async def get_translations_by_language(language: str):
    if language not in SUPPORTED_LANGUAGES:
        return {"error": f"Language '{language}' not supported", "supported": SUPPORTED_LANGUAGES}
    return get_translation(language)


@router.get("/api/translations")
async def get_all_langs():
    return {"supported_languages": SUPPORTED_LANGUAGES, "translations": get_all_translations()}
