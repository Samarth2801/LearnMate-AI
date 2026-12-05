import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional
from apscheduler.schedulers.background import BackgroundScheduler
from app.config import settings
from app.database import SessionLocal
from app.models import Notification, StudentProfile, SyllabusTopic
from app.services.quiz_service import create_quiz_for_student

logger = logging.getLogger("learnmate.scheduler")

_scheduler: Optional[BackgroundScheduler] = None


def run_weekly_test_check() -> None:
    """Check eligible students whose scheduled weekly test window has arrived and generate real tests."""
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        profiles = (
            db.query(StudentProfile)
            .filter(StudentProfile.weekly_test_enabled.is_(True))
            .all()
        )
        for profile in profiles:
            # Check day of week and hour (UTC)
            if now.weekday() != profile.weekly_test_day or now.hour < profile.weekly_test_hour:
                continue
            if profile.last_weekly_test_at and (now - profile.last_weekly_test_at) < timedelta(days=6):
                continue

            has_topics = (
                db.query(SyllabusTopic.id)
                .filter(SyllabusTopic.user_id == profile.user_id)
                .first()
            )
            if not has_topics:
                continue

            try:
                quiz = asyncio.run(
                    create_quiz_for_student(
                        db=db,
                        user_id=profile.user_id,
                        quiz_type="weekly_test",
                        question_count=10,
                        duration_minutes=30,
                        is_scheduled=True,
                    )
                )
                profile.last_weekly_test_at = now
                db.add(
                    Notification(
                        user_id=profile.user_id,
                        title="Your Weekly Assessment is Ready",
                        message=f"'{quiz.title}' has been generated from your recent study topics.",
                        notification_type="weekly_test",
                        link="/tests",
                    )
                )
                db.commit()
            except Exception as exc:
                logger.warning("Weekly test generation skipped for user %s: %s", profile.user_id, exc)
                db.rollback()
    finally:
        db.close()


def start_scheduler() -> None:
    global _scheduler
    if not settings.WEEKLY_TEST_SCHEDULER_ENABLED:
        logger.info("Weekly test scheduler disabled via configuration.")
        return
    if _scheduler and _scheduler.running:
        return
    _scheduler = BackgroundScheduler(timezone="UTC")
    _scheduler.add_job(
        run_weekly_test_check,
        trigger="interval",
        minutes=max(5, settings.WEEKLY_TEST_CHECK_INTERVAL_MINUTES),
        id="weekly_test_generator",
        replace_existing=True,
    )
    _scheduler.start()
    logger.info("APScheduler weekly test generator started.")


def stop_scheduler() -> None:
    global _scheduler
    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)
        _scheduler = None


def get_scheduler_status() -> dict:
    running = bool(_scheduler and _scheduler.running)
    next_run = None
    if running:
        job = _scheduler.get_job("weekly_test_generator")
        if job and job.next_run_time:
            next_run = job.next_run_time.isoformat()
    return {
        "enabled": settings.WEEKLY_TEST_SCHEDULER_ENABLED,
        "running": running,
        "check_interval_minutes": settings.WEEKLY_TEST_CHECK_INTERVAL_MINUTES,
        "next_check_at": next_run,
    }
