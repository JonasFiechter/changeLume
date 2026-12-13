from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session as DBSession

from db_models import Session as UserSession
from db_models import User
from models.auth import (
    AuthSuccessResponse,
    LoginRequest,
    MessageResponse,
    OrganizationSummary,
    RegisterRequest,
    RegisterResponse,
    SessionItem,
    UserProfile,
)
from services.database import SessionLocal, get_db
from services.sesssions import (
    generate_session_token,
    hash_session_token,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


MOCK_USER_ID = "00000000-0000-0000-0000-000000000001"
MOCK_ORG_ID = "00000000-0000-0000-0000-000000000010"

SESSION_DURATION = timedelta(hours=12)

SESSION_COOKIE_NAME = "changelume_session"


def seed_mock_user(email: str) -> None:
    with SessionLocal() as db:
        existing_user = db.get(User, MOCK_USER_ID)

        if existing_user:
            print("Mock user already exists.")
            return

        # Adapt these fields to your actual User model.
        mock_user = User(id=MOCK_USER_ID, email=email, full_name="Mocked")

        db.add(mock_user)
        db.commit()

        print(f"Created mock user: {email}")


@router.post("/login", response_model=AuthSuccessResponse)
def sign_in(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: DBSession = Depends(get_db),
) -> AuthSuccessResponse:

    # TODO: Replace with real credential validation.
    # This currently accepts any credentials and is for development only.

    # Resolve the existing mock user.
    db_user = db.get(User, MOCK_USER_ID)

    if db_user is None:
        try:
            seed_mock_user(email=payload.email)
        except Exception as error:
            print(error)
            raise error

    now = datetime.now(UTC)

    # Generate an opaque authentication token.
    session_token = generate_session_token()
    token_hash = hash_session_token(session_token)

    # Create the persistent session.
    user_session = UserSession(
        user_id=MOCK_USER_ID,
        token_hash=token_hash,
        expires_at=now + SESSION_DURATION,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )

    db.add(user_session)

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

    secure_cookie = request.url.scheme == "https"
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_token,
        httponly=True,
        secure=secure_cookie,
        samesite="lax",
        path="/",
        max_age=int(SESSION_DURATION.total_seconds()),
    )

    # Build the frontend response.
    mock_user = UserProfile(
        id=MOCK_USER_ID,
        email=payload.email,
        fullName="Mocked User",
        isVerified=True,
        linkedProviders=[],
        organization=OrganizationSummary(
            id=MOCK_ORG_ID,
            name="changeLume Demo",
            slug="changelume-demo",
            role="owner",
            ssoEnforced=False,
        ),
        authMethods=["pwd"],
    )

    return AuthSuccessResponse(
        user=mock_user,
    )


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
def register_account(payload: RegisterRequest) -> RegisterResponse:
    # TODO: Create user + organization, send verification OTP, and return verification_required
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: Account registration is not implemented yet.",
    )


@router.post("/refresh", response_model=AuthSuccessResponse)
def refresh_session(
    request: Request, response: Response, db: DBSession = Depends(get_db)
) -> AuthSuccessResponse:
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required.")
    session = db.query(UserSession).filter_by(token_hash=hash_session_token(token)).first()
    now = datetime.now(UTC)
    if session is None or session.revoked_at is not None:
        raise HTTPException(status_code=401, detail="Authentication required.")
    session.expires_at = now + SESSION_DURATION
    session.last_used_at = now
    db.commit()
    user = db.get(User, session.user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Authentication required.")
    response.set_cookie(
        SESSION_COOKIE_NAME,
        token,
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="lax",
        path="/",
        max_age=int(SESSION_DURATION.total_seconds()),
    )
    return AuthSuccessResponse(user=profile_for(user))


@router.post("/logout", response_model=MessageResponse)
def logout(
    request: Request, response: Response, db: DBSession = Depends(get_db)
) -> MessageResponse:
    session = current_session(request, db)
    session.revoked_at = datetime.now(UTC)
    db.commit()
    response.delete_cookie(SESSION_COOKIE_NAME, path="/")
    return MessageResponse(detail="Signed out.")


@router.post("/logout-all", response_model=MessageResponse)
def logout_all(
    request: Request, response: Response, db: DBSession = Depends(get_db)
) -> MessageResponse:
    db.query(UserSession).filter_by(user_id=request.state.user_id, revoked_at=None).update(
        {"revoked_at": datetime.now(UTC)}
    )
    db.commit()
    response.delete_cookie(SESSION_COOKIE_NAME, path="/")
    return MessageResponse(detail="Signed out of all sessions.")


@router.get("/me", response_model=UserProfile)
def get_current_user_profile(request: Request, db: DBSession = Depends(get_db)) -> UserProfile:
    user = db.get(User, request.state.user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return profile_for(user)


@router.get("/sessions", response_model=list[SessionItem])
def list_sessions(request: Request, db: DBSession = Depends(get_db)) -> list[SessionItem]:
    sessions = db.query(UserSession).filter_by(user_id=request.state.user_id, revoked_at=None).all()
    return [
        SessionItem(
            id=s.id,
            authMethod="pwd",
            userAgent=s.user_agent,
            ipAddress=s.ip_address,
            createdAt=s.created_at,
            lastUsedAt=s.last_used_at or s.created_at,
            expiresAt=s.expires_at,
            isCurrent=s.id == request.state.session_id,
        )
        for s in sessions
    ]


@router.delete("/sessions/{session_id}", response_model=MessageResponse)
def revoke_session(
    session_id: str, request: Request, db: DBSession = Depends(get_db)
) -> MessageResponse:
    session = (
        db.query(UserSession)
        .filter_by(id=session_id, user_id=request.state.user_id, revoked_at=None)
        .first()
    )
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found.")
    session.revoked_at = datetime.now(UTC)
    db.commit()
    return MessageResponse(detail="Session revoked.")


def current_session(request: Request, db: DBSession) -> UserSession:
    session = db.query(UserSession).filter_by(id=request.state.session_id).first()
    if session is None:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return session


def profile_for(user: User) -> UserProfile:
    return UserProfile(
        id=user.id,
        email=user.email,
        fullName=user.full_name,
        isVerified=user.is_verified,
        linkedProviders=[],
        organization=OrganizationSummary(
            id=MOCK_ORG_ID,
            name="changeLume Demo",
            slug="changelume-demo",
            role="owner",
            ssoEnforced=False,
        ),
        authMethods=["pwd"],
    )
