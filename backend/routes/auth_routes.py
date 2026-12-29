from fastapi import APIRouter, HTTPException, Depends , Request
from sqlalchemy.orm import Session
from database import get_db
from models.user import User
from models.schemas import SignupRequest, LoginRequest, OTPVerifyRequest, OTPRequest, ChangePasswordRequest
from auth.jwt_handler import hash_password, verify_password, create_access_token, verify_access_token
from middleware.auth_middleware import get_current_user
from auth.otp_service import otp_service
from auth.email_service import email_service
from middleware.rate_limiter import rate_limiter
from datetime import datetime, timezone

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.post("/signup")
def signup(req: SignupRequest, request: Request, db: Session = Depends(get_db)):
    email = req.email.lower().strip()
    ip = _client_ip(request)
    rate_limiter.check(f"signup_ip:{ip}", limit=5)
    rate_limiter.check(f"signup:{email}", limit=3)

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="This email is already registered")

    user = User(
        email=email,
        password_hash=hash_password(req.password),
        full_name=req.full_name.strip(),
        email_verified=True,
        email_verified_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id)
    return {
        "message": "Account created successfully.",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
        },
    }


@router.post("/login")
def login(req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    email = req.email.lower().strip()
    ip = _client_ip(request)
    rate_limiter.check(f"login_ip:{ip}", limit=10)
    rate_limiter.check(f"login:{email}", limit=5)

    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
        },
    }


@router.post("/change-password")
def change_password(
    req: ChangePasswordRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user),
):
    rate_limiter.check(f"pw_change:{user_id}", limit=5)

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not verify_password(req.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    if verify_password(req.new_password, user.password_hash):
        raise HTTPException(status_code=400, detail="New password must be different from your current password")

    user.password_hash = hash_password(req.new_password)
    db.commit()
    return {"message": "Password updated successfully."}


@router.post("/verify-otp")
def verify_otp(req: OTPVerifyRequest, db: Session = Depends(get_db)):
    result = otp_service.verify_otp(req.email.lower().strip(), req.otp, req.purpose)
    if not result["success"]:
        raise HTTPException(status_code=400, detail=result["message"])

    if req.purpose == "signup":
        user = db.query(User).filter(User.email == req.email.lower().strip()).first()
        if user:
            user.email_verified = True
            user.email_verified_at = datetime.now(timezone.utc)
            db.commit()

            # Auto-login: generate token
            token = create_access_token(user.id)
            return {
                "message": "Email verified successfully.",
                "access_token": token,
                "token_type": "bearer",
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "full_name": user.full_name,
                    "role": user.role,
                },
            }

    return {"message": "Email verified successfully."}

@router.post("/request-otp")
def request_otp(req: OTPRequest, db: Session = Depends(get_db)):
    email = req.email.lower().strip()
    purpose = req.purpose

    if not otp_service.can_request_otp(email):
        raise HTTPException(status_code=429, detail="Too many OTP requests. Please wait.")

    user = db.query(User).filter(User.email == email).first()
    name = user.full_name if user else "there"

    otp = otp_service.generate_otp()
    otp_service.store_otp(email, otp, purpose)
    email_service.send_otp_email(email, otp, purpose, name)

    return {"message": "Verification code sent to your email."}


@router.get("/me")
def get_me(
    request: Request,
    db: Session = Depends(get_db),
):
    auth_header = request.headers.get("Authorization", "")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")

    token = auth_header.replace("Bearer ", "")
    user_id = verify_access_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
    }