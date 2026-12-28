import secrets
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import select, update

import settings
from db_models import Session as DBSession
from db_models import User as DBUser
from models import (
    ExternalProviders,
    LoginRequest,
    LoginResponse,
    MessageResponse,
    OrganizationSummary,
    RegisterRequest,
    RegisterResponse,
    SessionItem,
    UserProfile,
)
from services import PasswordService, SessionLocal

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/login", response_model=LoginResponse)
async def sign_in(
    payload: LoginRequest,
    request: Request,
    response: Response,
) -> LoginResponse:

    crypto_service = PasswordService()
    user = None

    with SessionLocal.begin() as db:
        user_stmt = select(DBUser).where(DBUser.email == payload.email)
        user = db.scalar(user_stmt)

        if user is None:
            raise HTTPException(status_code=401)

        else:
            if not crypto_service.verify_password(
                password=payload.password, password_hash=user.password_hash
            ):
                raise HTTPException(status_code=401)

        # Generate an opaque authentication token.
        session_token = secrets.token_urlsafe(32)

        session = DBSession(
            user_id=user.id,
            token_hash=session_token,
            expires_at=datetime.now(UTC) + settings.SESSION_DURATION,
            ip_address=request.client.host if request.client else None,
            user_agent=request.headers.get("user-agent"),
            auth_method="password",
        )

        db.add(session)
        db.commit()
        db.expunge_all()

    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=session_token,
        httponly=True,
        secure=True,
        samesite="lax",
        path="/",
        max_age=int(settings.SESSION_DURATION.total_seconds()),
    )

    # Build the frontend response.
    return LoginResponse(
        session=SessionItem(
            id=session.id,
            token=session_token,
            auth_method="pwd",
            user_id=user.id,
            user_agent=request.headers.get("user-agent"),
            ip_address=request.client.host if request.client else None,
            created_at=datetime.now(),
            last_used_at=datetime.now(),
            is_current=True,
        )
    )


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
async def register_account(payload: RegisterRequest) -> RegisterResponse:
    with SessionLocal.begin() as db:
        # Verify unique constraints
        user_stmt = select(DBUser).where(DBUser.email == payload.email)
        existing_user = db.scalar(statement=user_stmt)

        if existing_user:
            raise HTTPException(409, f"User with e-mail {payload.email} already exists.")

        user = DBUser(
            id=str(uuid4()),
            full_name=payload.full_name,
            email=payload.email,
            password_hash=PasswordService.hash_password(payload.password),
            created_at=datetime.now(UTC),
        )
        db.add(user)

    return RegisterResponse(detail="User created.")


@router.post("/refresh", response_model=LoginResponse)
async def refresh_session(request: Request, response: Response) -> LoginResponse:
    token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    user = None
    now = datetime.now(UTC)

    if not token:
        raise HTTPException(status_code=401, detail="Authentication required.")

    with SessionLocal.begin() as db:
        auth_session = db.query(DBSession).filter_by(token=token).first()

        if not auth_session or auth_session.revoked_at is not None:
            raise HTTPException(status_code=401, detail="Authentication required.")

        user = db.get(DBUser, auth_session.user_id)

        if user is None:
            raise HTTPException(status_code=401, detail="Authentication required.")

        auth_session.expires_at = now + settings.SESSION_DURATION
        auth_session.last_used_at = now

    response.set_cookie(
        settings.SESSION_COOKIE_NAME,
        token,
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="lax",
        path="/",
        max_age=int(settings.SESSION_DURATION.total_seconds()),
    )
    return LoginResponse(
        session=SessionItem(
            id=auth_session.id,
            token=token,
            auth_method=auth_session.auth_method,
            created_at=auth_session.created_at,
            user_agent=request.headers.get("user-agent"),
            is_current=True,
            ip_address=auth_session.ip_address,
            last_used_at=now,
            user_id=user.id,
        )
    )


@router.delete("/sessions/{session_id}", response_model=MessageResponse)
async def revoke(request: Request, response: Response, session_id: str) -> MessageResponse:

    with SessionLocal.begin() as db:
        stmt = (
            update(DBSession).where(DBSession.id == session_id).values(revoked_at=datetime.now(UTC))
        )
        result = db.execute(stmt)

        if not result.rowcount:  # type: ignore
            raise HTTPException(404, "Session not found.")

    return MessageResponse(detail="Signed out.")


@router.post("/logout", response_model=MessageResponse)
async def logout(request: Request, response: Response) -> MessageResponse:

    with SessionLocal.begin() as db:
        stmt = select(DBSession).where(DBSession.id == request.state.auth_session.id)
        auth_session = db.scalar(stmt)

        if not auth_session:
            raise HTTPException(401, "Unauthorized")

        auth_session.revoked_at = datetime.now(UTC)

    response.delete_cookie(settings.SESSION_COOKIE_NAME, path="/")

    return MessageResponse(detail="Signed out.")


@router.post("/logout-all", response_model=MessageResponse)
async def logout_all(request: Request, response: Response) -> MessageResponse:
    with SessionLocal.begin() as db:
        stmt = (
            update(DBSession)
            .where(DBSession.user_id == request.state.user_id, DBSession.revoked_at.is_(None))
            .values(revoked_at=datetime.now(UTC))
        )
        db.execute(stmt)

    response.delete_cookie(settings.SESSION_COOKIE_NAME, path="/")
    return MessageResponse(detail="Signed out of all sessions.")


@router.get("/me", response_model=UserProfile)
async def get_current_user_profile(request: Request) -> UserProfile:
    user = None
    user_id = request.state.user_id

    with SessionLocal.begin() as db:
        stmt = select(DBUser).where(DBUser.id == user_id)
        user = db.scalar(stmt)

    if user is None:
        raise HTTPException(status_code=401, detail="Authentication required.")

    return UserProfile(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        is_verified=user.is_verified,
        linked_providers=[ExternalProviders.GOOGLE],
        organization=OrganizationSummary(
            id="123", name="MockedOrg", slug="Not sure what is this", role="admin"
        ),
    )


@router.get("/sessions", response_model=list[SessionItem])
async def list_sessions(request: Request) -> list[SessionItem]:

    with SessionLocal.begin() as db:
        stmt = select(DBSession).where(
            DBSession.user_id == request.state.user_id, DBSession.revoked_at.is_(None)
        )
        sessions = db.scalars(stmt).fetchall()

    return [
        SessionItem(
            id=s.id,
            token=s.token_hash,
            auth_method=s.auth_method,
            user_agent=s.user_agent,
            ip_address=s.ip_address,
            created_at=s.created_at,
            last_used_at=s.last_used_at or s.created_at,
            is_current=s.id == request.state.session_id,
            user_id=s.user_id,
        )
        for s in sessions
    ]
