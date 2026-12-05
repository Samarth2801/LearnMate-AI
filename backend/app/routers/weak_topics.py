from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import SyllabusTopic, TopicPerformance, User
from app.schemas import WeakTopicOut
from app.services.weak_topic_service import build_improvement_plan, get_weak_topics_with_plans

router = APIRouter(prefix="/api/weak-topics", tags=["Weak Topics"])


@router.get("", response_model=List[WeakTopicOut])
async def list_weak_topics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_weak_topics_with_plans(db, current_user.id)


@router.post("/{topic_id}/refresh-plan")
async def refresh_improvement_plan(
    topic_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    perf = (
        db.query(TopicPerformance)
        .filter(TopicPerformance.user_id == current_user.id, TopicPerformance.topic_id == topic_id)
        .first()
    )
    topic = (
        db.query(SyllabusTopic)
        .filter(SyllabusTopic.id == topic_id, SyllabusTopic.user_id == current_user.id)
        .first()
    )
    if not perf or not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic performance record not found.")
    perf.improvement_plan = await build_improvement_plan(db, current_user.id, perf, topic)
    db.commit()
    return {"topic_id": topic_id, "improvement_plan": perf.improvement_plan}
