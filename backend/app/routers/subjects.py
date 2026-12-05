from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import Subject, SyllabusTopic, UploadedDocument, User
from app.schemas import SubjectCreate, SubjectOut, SubjectUpdate

router = APIRouter(prefix="/api/subjects", tags=["Subjects"])


def _to_subject_out(db: Session, s: Subject) -> SubjectOut:
    doc_count = db.query(UploadedDocument).filter(UploadedDocument.subject_id == s.id).count()
    topics = db.query(SyllabusTopic).filter(SyllabusTopic.subject_id == s.id).all()
    t_count = len(topics)
    completed = sum(1 for t in topics if t.is_completed)
    pct = round((completed / t_count) * 100.0, 1) if t_count else 0.0
    return SubjectOut(
        id=s.id,
        name=s.name,
        code=s.code,
        description=s.description,
        color=s.color,
        exam_date=s.exam_date,
        target_hours=s.target_hours,
        created_at=s.created_at,
        document_count=doc_count,
        topic_count=t_count,
        completed_topic_count=completed,
        progress_percent=pct,
    )


@router.get("", response_model=List[SubjectOut])
def list_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subjects = (
        db.query(Subject)
        .filter(Subject.user_id == current_user.id)
        .order_by(Subject.created_at.desc())
        .all()
    )
    return [_to_subject_out(db, s) for s in subjects]


@router.post("", response_model=SubjectOut, status_code=status.HTTP_201_CREATED)
def create_subject(
    payload: SubjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subject = Subject(
        user_id=current_user.id,
        name=payload.name.strip(),
        code=payload.code.strip() if payload.code else None,
        description=payload.description,
        color=payload.color,
        exam_date=payload.exam_date,
        target_hours=payload.target_hours,
    )
    db.add(subject)
    db.commit()
    db.refresh(subject)
    return _to_subject_out(db, subject)


@router.put("/{subject_id}", response_model=SubjectOut)
def update_subject(
    subject_id: str,
    payload: SubjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subject = db.query(Subject).filter(Subject.id == subject_id, Subject.user_id == current_user.id).first()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(subject, field, val)
    db.commit()
    db.refresh(subject)
    return _to_subject_out(db, subject)


@router.delete("/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subject(
    subject_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subject = db.query(Subject).filter(Subject.id == subject_id, Subject.user_id == current_user.id).first()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")
    db.delete(subject)
    db.commit()
