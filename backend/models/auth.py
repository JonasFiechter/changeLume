from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str


class CsrfTokenResponse(BaseModel):
    csrfToken: str


class SsoProviderInfo(BaseModel):
    key: str
    displayName: str
    type: Literal["oidc", "github"]


class ExternalProviderInfo(BaseModel):
    key: str
    displayName: str


class AuthProvidersResponse(BaseModel):
    passwordLogin: bool
    selfRegistration: bool
    ssoProviders: list[SsoProviderInfo]
    externalProviders: list[ExternalProviderInfo]


class OrganizationSummary(BaseModel):
    id: str
    name: str
    slug: str
    role: str
    ssoEnforced: bool


class UserProfile(BaseModel):
    id: str
    email: EmailStr
    fullName: str
    isVerified: bool
    linkedProviders: list[str]
    organization: OrganizationSummary | None
    authMethods: list[str] = Field(default_factory=list)


class AuthSuccessResponse(BaseModel):
    status: Literal["authenticated"] = "authenticated"
    user: UserProfile
    csrfToken: str


class EmailVerificationRequiredResponse(BaseModel):
    status: Literal["verification_required"] = "verification_required"
    email: EmailStr
    maskedEmail: str
    expiresInSeconds: int


LoginResponse = AuthSuccessResponse | EmailVerificationRequiredResponse
RegisterResponse = AuthSuccessResponse | EmailVerificationRequiredResponse


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RegisterRequest(BaseModel):
    email: EmailStr
    fullName: str = Field(min_length=2, max_length=150)
    organizationName: str = Field(min_length=2, max_length=150)
    password: str = Field(min_length=8, max_length=128)


class OtpSentResponse(BaseModel):
    status: Literal["otp_sent"] = "otp_sent"
    maskedEmail: str
    expiresInSeconds: int
    resendCooldownSeconds: int


class ExternalTokenVerifyRequest(BaseModel):
    idToken: str = Field(min_length=10)
    organizationName: str | None = Field(default=None, max_length=150)


class SsoAuthorizeResponse(BaseModel):
    authorizationUrl: str


class MessageResponse(BaseModel):
    detail: str


class SessionItem(BaseModel):
    id: str
    authMethod: str
    userAgent: str | None
    ipAddress: str | None
    createdAt: datetime
    lastUsedAt: datetime
    expiresAt: datetime
    isCurrent: bool
