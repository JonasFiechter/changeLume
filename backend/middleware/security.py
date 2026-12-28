from datetime import UTC, datetime
from typing import Final

from fastapi import status
from sqlalchemy import select
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.types import ASGIApp

import settings
from db_models import Session as DBSession
from db_models import User as DBUser
from services import SessionLocal

EXEMPT_PATHS: Final[frozenset[str]] = frozenset(
    {
        "/",
        "/openapi.json",
        "/docs",
        "/redoc",
        "/api/health",
        "/api/auth/login",
        "/api/auth/register",
        "/api/auth/otp/request",
        "/api/auth/otp/verify",
        "/api/auth/refresh",
        "/api/auth/logout",
    }
)


class SecurityMiddleware(BaseHTTPMiddleware):
    """Single security gate enforcing authentication on all non-exempt endpoints."""

    def __init__(
        self,
        app: ASGIApp,
        *,
        exempt_paths: frozenset[str] = EXEMPT_PATHS,
    ) -> None:
        super().__init__(app)
        self.exempt_paths: frozenset[str] = exempt_paths

    def is_exempt(self, request: Request) -> bool:
        if request.method == "OPTIONS":
            return True
        path: str = request.url.path
        return path in self.exempt_paths

    def _extract_token(self, request: Request) -> str | None:
        cookie_token: str | None = request.cookies.get(settings.SESSION_COOKIE_NAME)
        if cookie_token:
            return cookie_token

        auth_header: str = request.headers.get("authorization", "")
        if auth_header.lower().startswith("bearer "):
            token: str = auth_header[7:].strip()
            return token or None

        return None

    async def dispatch(
        self,
        request: Request,
        call_next: RequestResponseEndpoint,
    ) -> Response:
        if self.is_exempt(request):
            return await call_next(request)

        token: str | None = self._extract_token(request)
        authorized = False

        with SessionLocal.begin() as db:
            session_stmt = select(DBSession).where(DBSession.token_hash == token)
            auth_session = db.scalar(session_stmt)
            now = datetime.now(UTC)
            if (
                auth_session is None
                or auth_session.revoked_at is not None
                or auth_session.expires_at.replace(tzinfo=UTC) <= now
            ):
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={"detail": "Authentication required."},
                )

            user_stmt = select(DBUser).where(DBUser.id == auth_session.user_id)
            user = db.scalar(user_stmt)

            if authorized or not user:
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={"detail": "Authentication required."},
                )

            request.state.user_id = user.id
            request.state.session_id = auth_session.id
            auth_session.last_used_at = now

            db.expunge_all()

        return await call_next(request)
