from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.config import settings
from loguru import logger
from typing import Optional

client: Optional[AsyncIOMotorClient] = None
db: Optional[AsyncIOMotorDatabase] = None


async def connect_db():
    global client, db
    try:
        client = AsyncIOMotorClient(settings.MONGODB_URL)
        db = client[settings.DATABASE_NAME]
        await client.admin.command("ping")
        logger.info(f"Connected to MongoDB: {settings.DATABASE_NAME}")
        await create_indexes()
    except Exception as e:
        logger.error(f"MongoDB connection failed: {e}")
        raise


async def disconnect_db():
    global client
    if client is not None:
        client.close()
        logger.info("MongoDB connection closed")


async def create_indexes():
    await db.users.create_index("email", unique=True)
    await db.risk_assessments.create_index("user_id")
    await db.appointments.create_index("user_id")
    await db.followups.create_index("user_id")
    await db.chat_history.create_index("user_id")
    await db.chat_history.create_index([("user_id", 1), ("timestamp", -1)])
    await db.chat_history.create_index("topic_tag")
    await db.awareness_progress.create_index("user_id", unique=True)
    await db.user_preferences.create_index("user_id", unique=True)
    await db.reminders.create_index("user_id")
    await db.hospitals.create_index([("city", 1), ("type", 1)])
    logger.info("MongoDB indexes created")


def get_db() -> AsyncIOMotorDatabase:
    return db


# Collection accessors
def get_collection(name: str):
    return db[name]
