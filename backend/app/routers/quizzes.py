from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import Quiz, QuizAnswer, QuizAttempt, QuizQuestion, User
from app.schemas import (
    QuizAnswerReviewOut,
    QuizAttemptOut,
    QuizGenerateRequest,
    QuizOut,
    QuizResultDetailOut,
    QuizSubmitRequest,
)
from app.services.quiz_service import create_quiz_for_student, submit_quiz_attempt
from app.services.scheduler_service import get_scheduler_status

router = APIRouter(prefix="/api/quizzes", tags=["Quizzes & Weekly Tests"])


@router.get("/scheduler-status")
def weekly_scheduler_status(current_user: User = Depends(get_current_user)):
    return {
        **get_scheduler_status(),
        "user_weekly_test_enabled": current_user.profile.weekly_test_enabled if current_user.profile else True,
        "user_weekly_test_day": current_user.profile.weekly_test_day if current_user.profile else 6,
        "user_weekly_test_hour": current_user.profile.weekly_test_hour if current_user.profile else 18,
    }


@router.get("", response_model=List[QuizOut])
def list_quizzes(
    quiz_type: Optional[str] = None,
    subject_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Quiz).filter(Quiz.user_id == current_user.id)
    if quiz_type:
        q = q.filter(Quiz.quiz_type == quiz_type)
    if subject_id:
        q = q.filter(Quiz.subject_id == subject_id)
    quizzes = q.order_by(Quiz.created_at.desc()).all()
    return [QuizOut.model_validate(item) for item in quizzes]


@router.post("/generate", response_model=QuizOut, status_code=status.HTTP_201_CREATED)
async def generate_quiz(
    payload: QuizGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        quiz = await create_quiz_for_student(
            db=db,
            user_id=current_user.id,
            subject_id=payload.subject_id,
            topic_id=payload.topic_id,
            quiz_type=payload.quiz_type,
            question_count=payload.question_count,
            duration_minutes=payload.duration_minutes,
            question_types=payload.question_types,
            is_scheduled=False,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return QuizOut.model_validate(quiz)


@router.get("/attempts", response_model=List[QuizAttemptOut])
def list_attempts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(QuizAttempt, Quiz)
        .join(Quiz, QuizAttempt.quiz_id == Quiz.id)
        .filter(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.completed_at.desc())
        .all()
    )
    out: List[QuizAttemptOut] = []
    for att, quiz in rows:
        base = QuizAttemptOut.model_validate(att)
        base.quiz_title = quiz.title
        base.quiz_type = quiz.quiz_type
        out.append(base)
    return out


@router.get("/attempts/{attempt_id}", response_model=QuizResultDetailOut)
def get_attempt_detail(
    attempt_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    att = db.query(QuizAttempt).filter(
        QuizAttempt.id == attempt_id, QuizAttempt.user_id == current_user.id
    ).first()
    if not att:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz attempt not found.")
    quiz = db.query(Quiz).filter(Quiz.id == att.quiz_id).first()
    ans_rows = (
        db.query(QuizAnswer, QuizQuestion)
        .join(QuizQuestion, QuizAnswer.question_id == QuizQuestion.id)
        .filter(QuizAnswer.attempt_id == att.id)
        .order_by(QuizQuestion.order_index.asc())
        .all()
    )
    reviews = [
        QuizAnswerReviewOut(
            question_id=q.id,
            topic_id=q.topic_id,
            question_type=q.question_type,
            question_text=q.question_text,
            options=q.options,
            selected_answer=ans.selected_answer,
            correct_answer=q.correct_answer,
            is_correct=ans.is_correct,
            score_awarded=ans.score_awarded,
            max_points=q.points,
            explanation=q.explanation,
            ai_feedback=ans.ai_feedback,
        )
        for ans, q in ans_rows
    ]
    return QuizResultDetailOut(
        id=att.id,
        quiz_id=att.quiz_id,
        quiz_title=quiz.title if quiz else "Quiz",
        quiz_type=quiz.quiz_type if quiz else "daily_practice",
        subject_id=att.subject_id,
        score=att.score,
        max_score=att.max_score,
        accuracy_percent=att.accuracy_percent,
        time_spent_seconds=att.time_spent_seconds,
        status=att.status,
        started_at=att.started_at,
        completed_at=att.completed_at,
        answers=reviews,
    )


@router.get("/{quiz_id}", response_model=QuizOut)
def get_quiz(
    quiz_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.user_id == current_user.id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")
    return QuizOut.model_validate(quiz)


@router.post("/{quiz_id}/submit", response_model=QuizResultDetailOut)
def submit_quiz(
    quiz_id: str,
    payload: QuizSubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.user_id == current_user.id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")
    attempt = submit_quiz_attempt(
        db=db,
        user_id=current_user.id,
        quiz=quiz,
        answers_payload=[a.model_dump() for a in payload.answers],
        time_spent_seconds=payload.time_spent_seconds,
    )
    return get_attempt_detail(attempt.id, db, current_user)
