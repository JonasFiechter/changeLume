from datetime import datetime
from enum import Enum
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field
from pydantic.alias_generators import to_camel


class ExternalProviders(Enum):
    GOOGLE = "Google"
    GITHUB = "Github"
    FACEBOOK = "Facebook"
    GITLAB = "Gitlab"


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str


class OrganizationSummary(BaseModel):
    id: str
    name: str
    slug: str
    role: str


class UserProfile(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)
    id: str
    email: EmailStr
    full_name: str
    is_verified: bool
    linked_providers: list[ExternalProviders] | list[None]
    organization: OrganizationSummary | None
    auth_methods: list[str] = Field(default_factory=list)


class SessionItem(BaseModel):
    id: str
    model_config = ConfigDict(alias_generator=to_camel, validate_by_name=True)
    token: str
    auth_method: str
    user_id: str | None
    ip_address: str | None
    created_at: datetime
    last_used_at: datetime
    user_agent: str | None
    is_current: bool


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class LoginResponse(BaseModel):
    session: SessionItem


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=150)
    password: str = Field(min_length=8, max_length=128)


class RegisterResponse(BaseModel):
    detail: str


class MessageResponse(BaseModel):
    detail: str
