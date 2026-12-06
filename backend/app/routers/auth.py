from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_google_id_token,
    verify_password,
)
from app.config import settings
from app.database import get_db
from app.models import Notification, StudentProfile, User
from app.schemas import AuthResponse, GoogleLoginRequest, LoginRequest, RegisterRequest, UserOut
from app.services.demo_seed import ensure_dev_user_and_seed

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.get("/providers")
def get_auth_providers():
    return {
        "local_enabled": True,
        "google_enabled": bool(settings.GOOGLE_CLIENT_ID),
        "google_client_id": settings.GOOGLE_CLIENT_ID or None,
        "dev_login_enabled": settings.APP_ENV.lower() == "development",
    }


@router.post("/dev-login", response_model=AuthResponse)
def dev_login(db: Session = Depends(get_db)):
    if settings.APP_ENV.lower() != "development":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Developer demo login is disabled outside development mode.",
        )
    user = ensure_dev_user_and_seed(db)
    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email_norm = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == email_norm).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")

    user = User(
        email=email_norm,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        auth_provider="local",
    )
    db.add(user)
    db.flush()

    profile = StudentProfile(
        user_id=user.id,
        education_level=payload.education_level,
        target_exam=payload.target_exam,
        daily_study_hours=payload.daily_study_hours,
        preferred_language="hi" if payload.preferred_language == "hi" else "en",
    )
    db.add(profile)
    db.add(
        Notification(
            user_id=user.id,
            title="Welcome to LearnMate AI!",
            message="Start by creating a subject and uploading your syllabus or study notes.",
            notification_type="system",
            link="/materials",
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email_norm = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email_norm).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    if not user.profile:
        db.add(StudentProfile(user_id=user.id))
        db.commit()
        db.refresh(user)

    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/google", response_model=AuthResponse)
async def google_login(payload: GoogleLoginRequest, db: Session = Depends(get_db)):
    info = await verify_google_id_token(payload.id_token)
    email_norm = info["email"].lower().strip()
    sub = info.get("sub")
    name = info.get("name") or email_norm.split("@")[0]

    user = db.query(User).filter((User.google_sub == sub) | (User.email == email_norm)).first()
    if not user:
        user = User(
            email=email_norm,
            full_name=name,
            auth_provider="google",
            google_sub=sub,
        )
        db.add(user)
        db.flush()
        db.add(StudentProfile(user_id=user.id))
        db.commit()
        db.refresh(user)
    elif not user.google_sub and sub:
        user.google_sub = sub
        db.commit()
        db.refresh(user)

    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)
