from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import StudentProfile, User
from app.schemas import ProfileUpdate, UserOut
from app.services.ai_provider import get_ai_status
from app.services.scheduler_service import get_scheduler_status

router = APIRouter(prefix="/api/profile", tags=["Profile & Settings"])


@router.get("", response_model=UserOut)
def get_profile(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.put("", response_model=UserOut)
def update_profile(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()

    profile = current_user.profile
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
        db.flush()

    update_fields = payload.model_dump(exclude_unset=True, exclude={"full_name"})
    for field, value in update_fields.items():
        if hasattr(profile, field) and value is not None:
            setattr(profile, field, value)

    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.get("/system-status")
def system_status(current_user: User = Depends(get_current_user)):
    return {
        **get_ai_status(),
        "scheduler": get_scheduler_status(),
    }
