from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional
from app.models.user import UserRole
import re


class UserSignup(BaseModel):
    email: EmailStr
    username: str
    full_name: str
    password: str

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        if not re.match(r"^[a-zA-Z0-9_-]{3,30}$", v):
            raise ValueError(
                "Username must be 3-30 chars and contain only letters, numbers, underscores, hyphens"
            )
        return v.lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: "UserResponse"


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    full_name: str
    role: UserRole
    is_active: bool
    is_verified: bool
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    api_key: Optional[str] = None
    workspace_id: Optional[str] = None
    created_at: str

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_str(cls, obj):
        return cls(
            id=obj.id,
            email=obj.email,
            username=obj.username,
            full_name=obj.full_name,
            role=obj.role,
            is_active=obj.is_active,
            is_verified=obj.is_verified,
            avatar_url=obj.avatar_url,
            bio=obj.bio,
            api_key=obj.api_key,
            workspace_id=obj.workspace_id,
            created_at=obj.created_at.isoformat(),
        )


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    openrouter_api_key: Optional[str] = None
