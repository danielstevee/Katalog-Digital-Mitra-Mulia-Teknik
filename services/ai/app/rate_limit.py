"""In-memory chat request limiting."""

import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

CHAT_LIMIT = 20
CHAT_WINDOW_SECONDS = 60
chat_requests: dict[str, deque[float]] = defaultdict(deque)


def enforce_chat_rate_limit(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    timestamps = chat_requests[client_ip]
    while timestamps and now - timestamps[0] >= CHAT_WINDOW_SECONDS:
        timestamps.popleft()
    if len(timestamps) >= CHAT_LIMIT:
        retry_after = max(1, int(CHAT_WINDOW_SECONDS - (now - timestamps[0])))
        raise HTTPException(
            status_code=429,
            detail={"message": "Terlalu banyak pesan. Coba lagi sebentar."},
            headers={"Retry-After": str(retry_after)},
        )
    timestamps.append(now)
