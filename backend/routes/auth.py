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
    generate_csrf_token,
    generate_session_token,
    hash_session_token,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


MOCK_USER_ID = "00000000-0000-0000-0000-000000000001"
MOCK_ORG_ID = "00000000-0000-0000-0000-000000000010"

SESSION_DURATION = timedelta(hours=12)

SESSION_COOKIE_NAME = "changelume_session"
CSRF_COOKIE_NAME = "changelume_csrf"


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

    # Generate CSRF token.
    csrf_token = generate_csrf_token()

    # Authentication cookie: inaccessible to JavaScript.
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=session_token,
        httponly=True,
        secure=True,
        samesite="lax",
        path="/",
        max_age=int(SESSION_DURATION.total_seconds()),
    )

    # CSRF cookie: readable by Angular.
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        secure=True,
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
        csrfToken=csrf_token,
    )


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
def register_account(payload: RegisterRequest) -> RegisterResponse:
    # TODO: Create user + organization, send verification OTP, and return verification_required
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: Account registration is not implemented yet.",
    )


@router.post("/refresh", response_model=AuthSuccessResponse)
def refresh_session(request: Request) -> AuthSuccessResponse:
    # TODO: Rotate refresh token and issue new access token
    print(request.headers)
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: Session refresh is not implemented yet.",
    )


@router.post("/logout", response_model=MessageResponse)
def logout() -> MessageResponse:
    # TODO: Revoke current session and clear auth cookies
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: Logout is not implemented yet.",
    )


@router.post("/logout-all", response_model=MessageResponse)
def logout_all() -> MessageResponse:
    # TODO: Revoke all active sessions for the authenticated user
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: Logout-all is not implemented yet.",
    )


@router.get("/me", response_model=UserProfile)
def get_current_user_profile() -> UserProfile:
    # TODO: Resolve authenticated user from validated JWT / session context
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: Authenticated user lookup is not implemented yet.",
    )


@router.get("/sessions", response_model=list[SessionItem])
def list_sessions() -> list[SessionItem]:
    # TODO: List active sessions for the authenticated user
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: Session listing is not implemented yet.",
    )


@router.delete("/sessions/{session_id}", response_model=MessageResponse)
def revoke_session(session_id: str) -> MessageResponse:
    # TODO: Revoke the specified session owned by the authenticated user
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: Session revocation is not implemented yet.",
    )
