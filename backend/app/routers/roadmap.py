from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import LearningRoadmap, StudentProfile, StudySession, StudyTask, SyllabusTopic, User
from app.schemas import RoadmapGenerateRequest, RoadmapOut, StudyTaskOut, StudyTaskUpdate
from app.services.quiz_service import _update_streak
from app.services.roadmap_generator import generate_learning_roadmap

router = APIRouter(prefix="/api/roadmaps", tags=["Learning Roadmap"])


@router.get("", response_model=List[RoadmapOut])
def list_roadmaps(
    subject_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(LearningRoadmap).filter(LearningRoadmap.user_id == current_user.id)
    if subject_id:
        q = q.filter(LearningRoadmap.subject_id == subject_id)
    roadmaps = q.order_by(LearningRoadmap.is_active.desc(), LearningRoadmap.created_at.desc()).all()
    return [RoadmapOut.model_validate(r) for r in roadmaps]


@router.post("/generate", response_model=RoadmapOut, status_code=status.HTTP_201_CREATED)
async def generate_roadmap(
    payload: RoadmapGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        roadmap = await generate_learning_roadmap(
            db=db,
            user_id=current_user.id,
            daily_hours=payload.daily_hours,
            knowledge_level=payload.knowledge_level,
            subject_id=payload.subject_id,
            exam_date=payload.exam_date,
            start_date=payload.start_date,
            title=payload.title,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return RoadmapOut.model_validate(roadmap)


@router.patch("/tasks/{task_id}", response_model=StudyTaskOut)
def update_study_task(
    task_id: str,
    payload: StudyTaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(StudyTask).filter(
        StudyTask.id == task_id, StudyTask.user_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study task not found.")

    if payload.scheduled_date is not None:
        task.scheduled_date = payload.scheduled_date
        if payload.status is None and task.status != "completed":
            task.status = "rescheduled"

    if payload.status is not None:
        if payload.status not in ("pending", "in_progress", "completed", "rescheduled"):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid task status.")
        was_completed = task.status == "completed"
        task.status = payload.status
        if payload.status == "completed" and not was_completed:
            task.completed_at = datetime.now(timezone.utc)
            if task.topic_id:
                topic = db.query(SyllabusTopic).filter(
                    SyllabusTopic.id == task.topic_id, SyllabusTopic.user_id == current_user.id
                ).first()
                if topic and not topic.is_completed:
                    topic.is_completed = True
                    topic.completed_at = datetime.now(timezone.utc)
            db.add(
                StudySession(
                    user_id=current_user.id,
                    subject_id=task.subject_id,
                    topic_id=task.topic_id,
                    activity_type="roadmap_task",
                    duration_minutes=task.estimated_minutes,
                    notes=f"Completed task: {task.title}",
                )
            )
            profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
            _update_streak(profile)
        elif payload.status != "completed":
            task.completed_at = None

    db.commit()
    db.refresh(task)
    return StudyTaskOut.model_validate(task)


@router.delete("/{roadmap_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_roadmap(
    roadmap_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rm = db.query(LearningRoadmap).filter(
        LearningRoadmap.id == roadmap_id, LearningRoadmap.user_id == current_user.id
    ).first()
    if not rm:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap not found.")
    db.delete(rm)
    db.commit()
