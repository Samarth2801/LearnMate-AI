from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import Flashcard, StudentProfile, StudySession, User
from app.schemas import FlashcardCreate, FlashcardGenerateRequest, FlashcardOut, FlashcardReviewRequest
from app.services.flashcard_service import apply_spaced_repetition_review, generate_flashcards_for_student
from app.services.quiz_service import _update_streak

router = APIRouter(prefix="/api/flashcards", tags=["Flashcards"])


@router.get("", response_model=List[FlashcardOut])
def list_flashcards(
    subject_id: Optional[str] = None,
    due_only: bool = False,
    difficulty: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Flashcard).filter(Flashcard.user_id == current_user.id)
    if subject_id:
        q = q.filter(Flashcard.subject_id == subject_id)
    if due_only:
        q = q.filter(Flashcard.next_review_at <= datetime.now(timezone.utc))
    if difficulty:
        q = q.filter(Flashcard.difficulty_rating == difficulty)
    cards = q.order_by(Flashcard.next_review_at.asc(), Flashcard.created_at.desc()).all()
    return [FlashcardOut.model_validate(c) for c in cards]


@router.post("", response_model=FlashcardOut, status_code=status.HTTP_201_CREATED)
def create_flashcard(
    payload: FlashcardCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    card = Flashcard(
        user_id=current_user.id,
        subject_id=payload.subject_id,
        topic_id=payload.topic_id,
        front_question=payload.front_question.strip(),
        back_answer=payload.back_answer.strip(),
    )
    db.add(card)
    db.commit()
    db.refresh(card)
    return FlashcardOut.model_validate(card)


@router.post("/generate", response_model=List[FlashcardOut], status_code=status.HTTP_201_CREATED)
async def generate_flashcards(
    payload: FlashcardGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        cards = await generate_flashcards_for_student(
            db=db,
            user_id=current_user.id,
            subject_id=payload.subject_id,
            topic_id=payload.topic_id,
            document_id=payload.document_id,
            count=payload.count,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return [FlashcardOut.model_validate(c) for c in cards]


@router.post("/{card_id}/review", response_model=FlashcardOut)
def review_flashcard(
    card_id: str,
    payload: FlashcardReviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    card = db.query(Flashcard).filter(
        Flashcard.id == card_id, Flashcard.user_id == current_user.id
    ).first()
    if not card:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flashcard not found.")
    try:
        updated = apply_spaced_repetition_review(db, card, payload.rating)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    db.add(
        StudySession(
            user_id=current_user.id,
            subject_id=card.subject_id,
            topic_id=card.topic_id,
            activity_type="flashcards",
            duration_minutes=2,
            notes=f"Reviewed flashcard ({payload.rating})",
        )
    )
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    _update_streak(profile)
    db.commit()
    db.refresh(updated)
    return FlashcardOut.model_validate(updated)


@router.delete("/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_flashcard(
    card_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    card = db.query(Flashcard).filter(
        Flashcard.id == card_id, Flashcard.user_id == current_user.id
    ).first()
    if not card:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Flashcard not found.")
    db.delete(card)
    db.commit()
