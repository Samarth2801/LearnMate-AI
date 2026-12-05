from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import Subject, SyllabusTopic, UploadedDocument, User
from app.schemas import (
    SyllabusAnalysisResponse,
    SyllabusAnalyzeRequest,
    SyllabusTopicCreate,
    SyllabusTopicOut,
    SyllabusTopicUpdate,
)
from app.services.syllabus_analyzer import analyze_syllabus_document

router = APIRouter(prefix="/api/syllabus", tags=["Syllabus Analyzer"])


@router.get("/topics", response_model=List[SyllabusTopicOut])
def list_topics(
    subject_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(SyllabusTopic).filter(SyllabusTopic.user_id == current_user.id)
    if subject_id:
        q = q.filter(SyllabusTopic.subject_id == subject_id)
    topics = q.order_by(SyllabusTopic.order_index.asc(), SyllabusTopic.created_at.asc()).all()
    return [SyllabusTopicOut.model_validate(t) for t in topics]


@router.post("/analyze", response_model=SyllabusAnalysisResponse)
async def analyze_syllabus(
    payload: SyllabusAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subject = db.query(Subject).filter(
        Subject.id == payload.subject_id, Subject.user_id == current_user.id
    ).first()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")

    document = db.query(UploadedDocument).filter(
        UploadedDocument.id == payload.document_id, UploadedDocument.user_id == current_user.id
    ).first()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Uploaded document not found.")

    # Associate document with subject if unassigned
    if not document.subject_id:
        document.subject_id = subject.id
        for ch in document.chunks:
            ch.subject_id = subject.id
        db.commit()

    try:
        topics, mode, ai_used = await analyze_syllabus_document(
            db=db,
            user_id=current_user.id,
            subject=subject,
            document=document,
            replace_existing=payload.replace_existing,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    msg = (
        f"Extracted {len(topics)} structured topics using AI ({mode})."
        if ai_used
        else f"Extracted {len(topics)} structured topics using local syllabus parser (configure GEMINI_API_KEY or OPENAI_API_KEY in .env for deep LLM analysis). Review and edit below."
    )
    return SyllabusAnalysisResponse(
        subject_id=subject.id,
        document_id=document.id,
        generation_mode=mode,
        ai_configured=ai_used,
        topics=[SyllabusTopicOut.model_validate(t) for t in topics],
        message=msg,
    )


@router.post("/topics", response_model=SyllabusTopicOut, status_code=status.HTTP_201_CREATED)
def create_topic(
    payload: SyllabusTopicCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subject = db.query(Subject).filter(
        Subject.id == payload.subject_id, Subject.user_id == current_user.id
    ).first()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")
    topic = SyllabusTopic(user_id=current_user.id, **payload.model_dump())
    db.add(topic)
    db.commit()
    db.refresh(topic)
    return SyllabusTopicOut.model_validate(topic)


@router.put("/topics/{topic_id}", response_model=SyllabusTopicOut)
def update_topic(
    topic_id: str,
    payload: SyllabusTopicUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    topic = db.query(SyllabusTopic).filter(
        SyllabusTopic.id == topic_id, SyllabusTopic.user_id == current_user.id
    ).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Syllabus topic not found.")

    data = payload.model_dump(exclude_unset=True)
    for field, val in data.items():
        setattr(topic, field, val)
    if "is_completed" in data:
        topic.completed_at = datetime.now(timezone.utc) if data["is_completed"] else None
    db.commit()
    db.refresh(topic)
    return SyllabusTopicOut.model_validate(topic)


@router.delete("/topics/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_topic(
    topic_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    topic = db.query(SyllabusTopic).filter(
        SyllabusTopic.id == topic_id, SyllabusTopic.user_id == current_user.id
    ).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Syllabus topic not found.")
    db.delete(topic)
    db.commit()
