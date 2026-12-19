"""Strict in-memory rate limit for image analysis requests."""

import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

IMAGE_CHAT_LIMIT = 5
IMAGE_CHAT_WINDOW_SECONDS = 60
image_chat_requests: dict[str, deque[float]] = defaultdict(deque)


def enforce_image_chat_rate_limit(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    timestamps = image_chat_requests[client_ip]
    while timestamps and now - timestamps[0] >= IMAGE_CHAT_WINDOW_SECONDS:
        timestamps.popleft()
    if len(timestamps) >= IMAGE_CHAT_LIMIT:
        retry_after = max(
            1, int(IMAGE_CHAT_WINDOW_SECONDS - (now - timestamps[0]))
        )
        raise HTTPException(
            status_code=429,
            detail={"message": "Batas analisis foto tercapai. Coba lagi sebentar."},
            headers={"Retry-After": str(retry_after)},
        )
    timestamps.append(now)
