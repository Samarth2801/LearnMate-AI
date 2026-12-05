from datetime import date, datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import (
    Flashcard,
    Notification,
    Quiz,
    QuizAttempt,
    StudentProfile,
    StudySession,
    StudyTask,
    Subject,
    SyllabusTopic,
    TopicPerformance,
    UploadedDocument,
    User,
)
from app.schemas import NotificationOut, StudySessionCreate
from app.services.quiz_service import _update_streak

router = APIRouter(prefix="/api", tags=["Dashboard & Analytics"])


@router.get("/dashboard")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    today = date.today()
    profile = current_user.profile
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    docs_count = db.query(UploadedDocument).filter(UploadedDocument.user_id == current_user.id).count()
    topics = db.query(SyllabusTopic).filter(SyllabusTopic.user_id == current_user.id).all()
    completed_topics = sum(1 for t in topics if t.is_completed)
    progress_pct = round((completed_topics / len(topics)) * 100.0, 1) if topics else 0.0

    # Today's study goal & minutes studied today
    today_sessions = (
        db.query(StudySession)
        .filter(StudySession.user_id == current_user.id, StudySession.session_date == today)
        .all()
    )
    today_minutes = sum(s.duration_minutes for s in today_sessions)
    daily_goal_minutes = int((profile.daily_study_hours if profile else 2.5) * 60)

    # Today's pending roadmap tasks
    today_tasks = (
        db.query(StudyTask)
        .filter(StudyTask.user_id == current_user.id, StudyTask.scheduled_date <= today, StudyTask.status != "completed")
        .order_by(StudyTask.scheduled_date.asc(), StudyTask.order_index.asc())
        .limit(5)
        .all()
    )

    # Upcoming weekly tests (unattempted weekly tests or next scheduled window)
    attempted_quiz_ids = {
        row[0] for row in db.query(QuizAttempt.quiz_id).filter(QuizAttempt.user_id == current_user.id).all()
    }
    weekly_quizzes = (
        db.query(Quiz)
        .filter(Quiz.user_id == current_user.id, Quiz.quiz_type == "weekly_test")
        .order_by(Quiz.created_at.desc())
        .limit(5)
        .all()
    )
    upcoming_tests = [
        {
            "id": q.id,
            "title": q.title,
            "duration_minutes": q.duration_minutes,
            "total_questions": q.total_questions,
            "created_at": q.created_at.isoformat(),
            "attempted": q.id in attempted_quiz_ids,
        }
        for q in weekly_quizzes
    ]

    # Weak topics preview
    weak_rows = (
        db.query(TopicPerformance, SyllabusTopic)
        .join(SyllabusTopic, TopicPerformance.topic_id == SyllabusTopic.id)
        .filter(TopicPerformance.user_id == current_user.id, TopicPerformance.is_weak.is_(True))
        .order_by(TopicPerformance.weakness_score.desc())
        .limit(5)
        .all()
    )
    weak_topics = [
        {
            "topic_id": t.id,
            "topic_title": t.title,
            "accuracy_percent": perf.accuracy_percent,
            "weakness_score": perf.weakness_score,
            "incorrect_count": perf.incorrect_count,
        }
        for perf, t in weak_rows
    ]

    # Recent activities (sessions + quiz attempts + uploads)
    recent_activities = []
    for s in (
        db.query(StudySession)
        .filter(StudySession.user_id == current_user.id)
        .order_by(StudySession.created_at.desc())
        .limit(5)
        .all()
    ):
        recent_activities.append(
            {
                "id": s.id,
                "type": s.activity_type,
                "description": s.notes or f"Studied for {s.duration_minutes} min",
                "duration_minutes": s.duration_minutes,
                "timestamp": s.created_at.isoformat(),
            }
        )
    for d in (
        db.query(UploadedDocument)
        .filter(UploadedDocument.user_id == current_user.id)
        .order_by(UploadedDocument.created_at.desc())
        .limit(3)
        .all()
    ):
        recent_activities.append(
            {
                "id": d.id,
                "type": "upload",
                "description": f"Uploaded {d.original_filename} ({d.doc_category})",
                "duration_minutes": 0,
                "timestamp": d.created_at.isoformat(),
            }
        )
    recent_activities.sort(key=lambda x: x["timestamp"], reverse=True)

    due_flashcards = (
        db.query(Flashcard)
        .filter(Flashcard.user_id == current_user.id, Flashcard.next_review_at <= datetime.now(timezone.utc))
        .count()
    )

    return {
        "student_name": current_user.full_name,
        "total_subjects": len(subjects),
        "uploaded_materials": docs_count,
        "total_topics": len(topics),
        "completed_topics": completed_topics,
        "learning_progress_percent": progress_pct,
        "today_study_minutes": today_minutes,
        "daily_goal_minutes": daily_goal_minutes,
        "current_streak": profile.current_streak if profile else 0,
        "longest_streak": profile.longest_streak if profile else 0,
        "due_flashcards": due_flashcards,
        "upcoming_weekly_tests": upcoming_tests,
        "weak_topics_overview": weak_topics,
        "today_tasks": [
            {
                "id": t.id,
                "title": t.title,
                "task_type": t.task_type,
                "estimated_minutes": t.estimated_minutes,
                "scheduled_date": t.scheduled_date.isoformat(),
                "status": t.status,
            }
            for t in today_tasks
        ],
        "recent_activities": recent_activities[:8],
    }


@router.get("/analytics")
def get_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = current_user.profile
    subjects = db.query(Subject).filter(Subject.user_id == current_user.id).all()
    topics = db.query(SyllabusTopic).filter(SyllabusTopic.user_id == current_user.id).all()
    attempts = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.completed_at.asc())
        .all()
    )
    sessions = db.query(StudySession).filter(StudySession.user_id == current_user.id).all()

    # Subject-wise progress
    subject_progress = []
    for s in subjects:
        s_topics = [t for t in topics if t.subject_id == s.id]
        s_done = sum(1 for t in s_topics if t.is_completed)
        s_attempts = [a for a in attempts if a.subject_id == s.id]
        avg_acc = round(sum(a.accuracy_percent for a in s_attempts) / len(s_attempts), 1) if s_attempts else 0.0
        subject_progress.append(
            {
                "subject": s.name,
                "color": s.color,
                "total_topics": len(s_topics),
                "completed_topics": s_done,
                "completion_percent": round((s_done / len(s_topics)) * 100.0, 1) if s_topics else 0.0,
                "avg_quiz_accuracy": avg_acc,
            }
        )

    # Last 7 days study time & quiz performance
    today = date.today()
    daily_study = []
    for offset in range(6, -1, -1):
        day = today - timedelta(days=offset)
        day_mins = sum(s.duration_minutes for s in sessions if s.session_date == day)
        day_attempts = [a for a in attempts if a.completed_at and a.completed_at.date() == day]
        day_acc = round(sum(a.accuracy_percent for a in day_attempts) / len(day_attempts), 1) if day_attempts else None
        daily_study.append(
            {
                "date": day.strftime("%b %d"),
                "minutes": day_mins,
                "quiz_accuracy": day_acc,
            }
        )

    # Improvement over time (per quiz attempt)
    quiz_trend = [
        {
            "attempt": idx + 1,
            "date": a.completed_at.strftime("%b %d") if a.completed_at else "",
            "accuracy": a.accuracy_percent,
            "score": a.score,
            "max_score": a.max_score,
        }
        for idx, a in enumerate(attempts[-15:])
    ]

    total_study_minutes = sum(s.duration_minutes for s in sessions)
    overall_accuracy = round(sum(a.accuracy_percent for a in attempts) / len(attempts), 1) if attempts else 0.0
    completed_topics = sum(1 for t in topics if t.is_completed)
    topic_completion_pct = round((completed_topics / len(topics)) * 100.0, 1) if topics else 0.0

    return {
        "summary": {
            "total_study_minutes": total_study_minutes,
            "total_quizzes_taken": len(attempts),
            "overall_quiz_accuracy": overall_accuracy,
            "topic_completion_percent": topic_completion_pct,
            "current_streak": profile.current_streak if profile else 0,
            "longest_streak": profile.longest_streak if profile else 0,
        },
        "subject_progress": subject_progress,
        "daily_study": daily_study,
        "quiz_trend": quiz_trend,
    }


@router.post("/study-sessions", status_code=status.HTTP_201_CREATED)
def log_study_session(
    payload: StudySessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sess = StudySession(
        user_id=current_user.id,
        subject_id=payload.subject_id,
        topic_id=payload.topic_id,
        activity_type=payload.activity_type,
        duration_minutes=payload.duration_minutes,
        notes=payload.notes,
    )
    db.add(sess)
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    _update_streak(profile)
    db.commit()
    return {"status": "logged", "duration_minutes": payload.duration_minutes}


@router.get("/notifications", response_model=List[NotificationOut])
def list_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(30)
        .all()
    )
    return [NotificationOut.model_validate(n) for n in items]


@router.patch("/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notif = db.query(Notification).filter(
        Notification.id == notif_id, Notification.user_id == current_user.id
    ).first()
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    notif.is_read = True
    db.commit()
    return {"status": "ok"}
