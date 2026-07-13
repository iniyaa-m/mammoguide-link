import time
from fastapi import Request
from loguru import logger
import uuid


async def logging_middleware(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    start = time.time()

    logger.info(f"[{request_id}] → {request.method} {request.url.path}")

    try:
        response = await call_next(request)
        duration = round((time.time() - start) * 1000, 2)
        logger.info(f"[{request_id}] ← {response.status_code} ({duration}ms)")
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time"] = str(duration)
        return response
    except Exception as e:
        logger.error(f"[{request_id}] ✗ Unhandled error: {e}")
        raise
