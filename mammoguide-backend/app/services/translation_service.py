import json
import os
from functools import lru_cache
from loguru import logger

TRANSLATIONS_DIR = os.path.join(os.path.dirname(__file__), "../translations")
SUPPORTED_LANGUAGES = ["en", "ta", "hi", "te", "kn", "ml", "bn", "mr"]


@lru_cache(maxsize=16)
def get_translation(language: str) -> dict:
    lang = language if language in SUPPORTED_LANGUAGES else "en"
    filepath = os.path.join(TRANSLATIONS_DIR, f"{lang}.json")
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        logger.warning(f"Translation file not found for: {lang}, falling back to English")
        with open(os.path.join(TRANSLATIONS_DIR, "en.json"), "r", encoding="utf-8") as f:
            return json.load(f)


def get_all_translations() -> dict:
    result = {}
    for lang in SUPPORTED_LANGUAGES:
        result[lang] = get_translation(lang)
    return result
