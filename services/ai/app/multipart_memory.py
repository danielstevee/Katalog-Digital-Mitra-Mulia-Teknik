"""Keep bounded chat-image multipart bodies in memory, never temp files."""

from fastapi import HTTPException, Request
from starlette.formparsers import MultiPartParser
from starlette.responses import JSONResponse

from .image_rate_limit import enforce_image_chat_rate_limit

MAX_CHAT_IMAGE_BYTES = 3 * 1024 * 1024
MAX_CHAT_IMAGE_REQUEST_BYTES = MAX_CHAT_IMAGE_BYTES + 64 * 1024

# Starlette normally rolls uploads larger than 1 MiB to a temporary file.
# Raising this threshold above the strictly bounded endpoint body keeps every
# accepted chat image's SpooledTemporaryFile in memory for its whole lifetime.
MultiPartParser.spool_max_size = MAX_CHAT_IMAGE_REQUEST_BYTES


class ChatImageMemoryLimitMiddleware:
    """Reject oversized image requests before multipart parsing can spool them."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if (
            scope.get("type") != "http"
            or scope.get("path") != "/api/v1/ai/chat-image"
            or scope.get("method") != "POST"
        ):
            await self.app(scope, receive, send)
            return

        try:
            enforce_image_chat_rate_limit(Request(scope, receive=receive))
        except HTTPException as error:
            response = JSONResponse(
                status_code=error.status_code,
                content={
                    "success": False,
                    "message": str(error.detail.get("message", "Request gagal"))
                    if isinstance(error.detail, dict)
                    else str(error.detail),
                    "errors": None,
                },
                headers=error.headers,
            )
            await response(scope, receive, send)
            return

        content_length = next(
            (
                value.decode("latin-1")
                for name, value in scope.get("headers", [])
                if name.lower() == b"content-length"
            ),
            None,
        )
        if content_length and content_length.isdigit() and int(content_length) > MAX_CHAT_IMAGE_REQUEST_BYTES:
            await self._reject(scope, receive, send)
            return

        consumed = 0

        async def limited_receive():
            nonlocal consumed
            message = await receive()
            if message["type"] == "http.request":
                consumed += len(message.get("body", b""))
                if consumed > MAX_CHAT_IMAGE_REQUEST_BYTES:
                    raise _RequestTooLarge
            return message

        try:
            await self.app(scope, limited_receive, send)
        except _RequestTooLarge:
            await self._reject(scope, receive, send)

    @staticmethod
    async def _reject(scope, receive, send):
        response = JSONResponse(
            status_code=413,
            content={
                "success": False,
                "message": "Ukuran foto maksimal 3 MB.",
                "errors": None,
            },
        )
        await response(scope, receive, send)


class _RequestTooLarge(Exception):
    pass
