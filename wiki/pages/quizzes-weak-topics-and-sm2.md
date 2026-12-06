---
title: "Quizzes, Weak Topics, and SM-2 Flashcards"
status: "stable"
sources: ["backend/app/services/quiz_service.py", "backend/app/services/weak_topic_service.py", "backend/app/services/flashcard_service.py", "backend/app/services/scheduler_service.py"]
last_updated: 2026-12-06
---

# Quizzes, Weak Topics, and SM-2 Flashcards

Closes the feedback loop between studying, testing, weak-area detection, and spaced repetition.

## Quizzes & Weekly Scheduler
- `quiz_service.py` generates `daily_practice`, `topic_test`, `weekly_test`, and `retest` quizzes supporting `mcq`, `multi_select`, `true_false`, and `short_answer`.
- `scheduler_service.py` runs `APScheduler` (`WEEKLY_TEST_SCHEDULER_ENABLED`) to generate weekly tests from topics studied in the past 7 days and emit `Notification` rows, alongside a manual trigger on `/tests`.

## Weak Topic Detection (`weak_topic_service.py`)
- Every submitted `QuizAnswer` updates `TopicPerformance` (`attempts_count`, `correct_count`, `incorrect_count`, `repeated_mistakes`, `accuracy_percent`, `total_time_seconds`).
- Topics with `accuracy_percent < 70.0` or `repeated_mistakes >= 2` are flagged `is_weak=True` with `weakness_score` and an improvement plan linking relevant uploaded notes.

## Spaced Repetition (`flashcard_service.py`)
- `apply_spaced_repetition_review()` applies SM-2 updates for `easy`, `medium`, and `difficult` ratings (`ease_factor`, `interval_days`, `repetitions`, `next_review_at`).

## Related Pages
- [[syllabus-and-roadmap-engine]]
- [[document-ingestion-and-rag]]
- [[system-architecture]]
