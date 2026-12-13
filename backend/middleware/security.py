from datetime import UTC, datetime
from typing import Final

from fastapi import status
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.types import ASGIApp

ACCESS_COOKIE_NAME: Final[str] = "changelume_session"

EXEMPT_PATHS: Final[frozenset[str]] = frozenset(
    {
        "/",
        "/openapi.json",
        "/docs",
        "/redoc",
        "/api/v1/health",
        "/api/v1/auth/login",
        "/api/v1/auth/register",
        "/api/v1/auth/otp/request",
        "/api/v1/auth/otp/verify",
        "/api/v1/auth/refresh",
        "/api/v1/auth/logout",
    }
)

EXEMPT_PREFIXES: Final[tuple[str, ...]] = (
    "/api/v1/auth/sso/",
    "/api/v1/auth/external/",
)


class SecurityMiddleware(BaseHTTPMiddleware):
    """Single security gate enforcing authentication on all non-exempt endpoints."""

    def __init__(
        self,
        app: ASGIApp,
        *,
        exempt_paths: frozenset[str] = EXEMPT_PATHS,
        exempt_prefixes: tuple[str, ...] = EXEMPT_PREFIXES,
    ) -> None:
        super().__init__(app)
        self.exempt_paths: frozenset[str] = exempt_paths
        self.exempt_prefixes: tuple[str, ...] = exempt_prefixes

    def is_exempt(self, request: Request) -> bool:
        if request.method == "OPTIONS":
            return True
        path: str = request.url.path
        return path in self.exempt_paths or path.startswith(self.exempt_prefixes)

    def _extract_token(self, request: Request) -> str | None:
        cookie_token: str | None = request.cookies.get(ACCESS_COOKIE_NAME)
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
        if not token:
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content={"detail": "Authentication required."},
            )

        from db_models import Session as UserSession
        from db_models import User
        from services.database import SessionLocal
        from services.sesssions import hash_session_token

        with SessionLocal() as db:
            session = db.query(UserSession).filter_by(token_hash=hash_session_token(token)).first()
            now = datetime.now(UTC)
            if (
                session is None
                or session.revoked_at is not None
                or session.expires_at.replace(tzinfo=UTC) <= now
            ):
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={"detail": "Authentication required."},
                )
            user = db.get(User, session.user_id)
            if user is None:
                return JSONResponse(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    content={"detail": "Authentication required."},
                )
            request.state.user_id = user.id
            request.state.user_email = user.email
            request.state.session_id = session.id
            session.last_used_at = now
            db.commit()
        return await call_next(request)
