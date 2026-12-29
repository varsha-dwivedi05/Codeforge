from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List


class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=128)


class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6)
    purpose: str


class ReviewRequest(BaseModel):
    code: str = Field(min_length=5)
    language: str = "python"
    project_id: Optional[int] = None
    title: Optional[str] = None
    intent: Optional[str] = None
    pr_description: Optional[str] = None


class GitHubReviewRequest(BaseModel):
    repo_url: str = Field(min_length=10, max_length=500)
    project_id: Optional[int] = None
    title: Optional[str] = None
    intent: Optional[str] = None


class OTPRequest(BaseModel):
    email: EmailStr
    purpose: str = "signup"


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    repo_url: Optional[str] = None
    language: Optional[str] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    repo_url: Optional[str] = None
    language: Optional[str] = None


class AddMemberRequest(BaseModel):
    email: EmailStr


class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)