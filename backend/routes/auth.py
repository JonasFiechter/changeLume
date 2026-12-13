import secrets
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query, Request, Response, status

from models.auth import (
    AuthProvidersResponse,
    AuthSuccessResponse,
    CsrfTokenResponse,
    ExternalProviderInfo,
    ExternalTokenVerifyRequest,
    LoginRequest,
    LoginResponse,
    MessageResponse,
    OrganizationSummary,
    RegisterRequest,
    RegisterResponse,
    SessionItem,
    SsoAuthorizeResponse,
    SsoProviderInfo,
    UserProfile,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.get("/csrf", response_model=CsrfTokenResponse)
def get_csrf_token(response: Response) -> CsrfTokenResponse:
    # TODO: Persist/validate CSRF cookie attributes from backend settings
    token: str = secrets.token_urlsafe(32)
    response.set_cookie(
        key="changelume_csrf", value=token, httponly=False, samesite="lax", path="/"
    )
    return CsrfTokenResponse(csrfToken=token)


@router.get("/providers", response_model=AuthProvidersResponse)
def list_auth_providers() -> AuthProvidersResponse:
    # TODO: Load enabled OIDC & external providers dynamically from config
    return AuthProvidersResponse(
        passwordLogin=True,
        selfRegistration=True,
        ssoProviders=[
            SsoProviderInfo(key="google", displayName="Google", type="oidc"),
            SsoProviderInfo(key="gitlab", displayName="GitLab", type="oidc"),
            SsoProviderInfo(key="github", displayName="GitHub", type="github"),
            SsoProviderInfo(key="entra", displayName="Microsoft", type="oidc"),
        ],
        externalProviders=[
            ExternalProviderInfo(key="firebase", displayName="Firebase Auth"),
        ],
    )


@router.post("/login", response_model=LoginResponse)
def sign_in(payload: LoginRequest, response: Response) -> LoginResponse:
    # TODO: Replace mocked user with real credential check, session creation, and HttpOnly cookies
    csrf_token: str = secrets.token_urlsafe(32)
    mock_user = UserProfile(
        id=str(uuid4()),
        email=payload.email,
        fullName="Mocked User",
        isVerified=True,
        linkedProviders=[],
        organization=OrganizationSummary(
            id=str(uuid4()),
            name="changeLume Demo",
            slug="changelume-demo",
            role="owner",
            ssoEnforced=False,
        ),
        authMethods=["pwd"],
    )
    response.set_cookie(
        key="changelume_csrf", value=csrf_token, httponly=False, samesite="lax", path="/"
    )
    return AuthSuccessResponse(user=mock_user, csrfToken=csrf_token)


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
def register_account(payload: RegisterRequest) -> RegisterResponse:
    # TODO: Create user + organization, send verification OTP, and return verification_required
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: Account registration is not implemented yet.",
    )


@router.get("/sso/{provider}/authorize", response_model=SsoAuthorizeResponse)
def authorize_sso(
    provider: str,
    redirect_after: str = Query(default="/dashboard"),
) -> SsoAuthorizeResponse:
    # TODO: Build OIDC/OAuth2 authorization URL with PKCE, state, and nonce
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: OIDC SSO authorization is not implemented yet.",
    )


@router.get("/sso/{provider}/callback")
def sso_callback(
    provider: str,
    code: str | None = Query(default=None),
    state: str | None = Query(default=None),
) -> MessageResponse:
    # TODO: Validate state, exchange code, provision/link user, set cookies, redirect to frontend
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: OIDC SSO callback is not implemented yet.",
    )


@router.post("/external/{provider}/verify", response_model=AuthSuccessResponse)
def verify_external_auth(
    provider: str,
    payload: ExternalTokenVerifyRequest,
) -> AuthSuccessResponse:
    # TODO: Verify external identity provider token (e.g., Firebase) and issue session
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="TODO: External token verification is not implemented yet.",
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
