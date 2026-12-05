# LearnMate AI — REST API Reference

Base URL: `/api` (FastAPI OpenAPI UI served at `/docs`)

All endpoints except `/api/health`, `/api/auth/providers`, `/api/auth/register`, `/api/auth/login`, and `/api/auth/google` require `Authorization: Bearer <jwt_token>`.

## Authentication
- `GET /api/auth/providers` — Check local & Google OAuth availability.
- `POST /api/auth/register` — Create student account + default profile.
- `POST /api/auth/login` — Email/password login returning JWT.
- `POST /api/auth/google` — Verify Google ID token (`GOOGLE_CLIENT_ID` required).
- `GET /api/auth/me` — Current authenticated student & profile.

## Profile & Diagnostics
- `GET /api/profile` — Get student profile.
- `PUT /api/profile` — Update academic profile, daily hours, language, theme, and weekly test schedule.
- `GET /api/profile/system-status` — Inspect AI provider mode, OAuth, OCR, storage backend, and APScheduler status.

## Subjects
- `GET /api/subjects` — List student's subjects with document/topic counts and progress %.
- `POST /api/subjects` — Create a subject.
- `PUT /api/subjects/{subject_id}` — Update subject.
- `DELETE /api/subjects/{subject_id}` — Delete subject.

## Study Materials
- `GET /api/documents` — List uploaded documents (optional `subject_id`, `doc_category` filters).
- `POST /api/documents/upload` — Multipart multi-file upload (`PDF`, `DOCX`, `PPT/PPTX`, `TXT`, `JPG`, `PNG`) with text extraction & chunk indexing.
- `GET /api/documents/{doc_id}` — Document details + full extracted text.
- `GET /api/documents/{doc_id}/file` — Download/preview original file.
- `PATCH /api/documents/{doc_id}` — Associate document with a subject/category.
- `PUT /api/documents/{doc_id}/replace` — Replace file and re-index chunks.
- `DELETE /api/documents/{doc_id}` — Delete file and chunks.

## Syllabus Analyzer
- `GET /api/syllabus/topics` — List extracted/custom syllabus topics.
- `POST /api/syllabus/analyze` — Extract units, chapters, topics, subtopics, concepts, dependencies, and difficulty from a document.
- `POST /api/syllabus/topics` — Add custom topic.
- `PUT /api/syllabus/topics/{topic_id}` — Edit topic or toggle completion.
- `DELETE /api/syllabus/topics/{topic_id}` — Delete topic.

## Learning Roadmap
- `GET /api/roadmaps` — List student roadmaps with tasks.
- `POST /api/roadmaps/generate` — Generate dependency-aware day-by-day study roadmap.
- `PATCH /api/roadmaps/tasks/{task_id}` — Mark task completed or reschedule `scheduled_date`.
- `DELETE /api/roadmaps/{roadmap_id}` — Delete roadmap.

## AI Personal Tutor (RAG)
- `GET /api/tutor/conversations` — List saved tutor chats.
- `GET /api/tutor/conversations/{conversation_id}` — Get chat messages.
- `POST /api/tutor/ask` — Ask a question (`en` or `hi`, modes: `explain`, `simple`, `step_by_step`, `examples`, `summarize`, `important_questions`) with source citations.
- `DELETE /api/tutor/conversations/{conversation_id}` — Delete conversation.

## Quizzes & Weekly Tests
- `GET /api/quizzes/scheduler-status` — Inspect APScheduler weekly test generator state.
- `GET /api/quizzes` — List quizzes (`daily_practice`, `topic_test`, `weekly_test`, `retest`).
- `POST /api/quizzes/generate` — Generate quiz from syllabus topics & notes.
- `GET /api/quizzes/{quiz_id}` — Fetch quiz questions (student view without answer key).
- `POST /api/quizzes/{quiz_id}/submit` — Submit answers, grade, update `topic_performance` & streak, return full review.
- `GET /api/quizzes/attempts` — List attempt history.
- `GET /api/quizzes/attempts/{attempt_id}` — Detailed question-by-question result review.

## Weak Topics, Flashcards, Dashboard & Analytics
- `GET /api/weak-topics` — List analyzed topic performance with weak-topic flags and improvement plans.
- `POST /api/weak-topics/{topic_id}/refresh-plan` — Regenerate improvement plan.
- `GET /api/flashcards` — List flashcards (`subject_id`, `due_only`, `difficulty` filters).
- `POST /api/flashcards` — Create manual flashcard.
- `POST /api/flashcards/generate` — Auto-generate flashcards from uploaded notes/topics.
- `POST /api/flashcards/{card_id}/review` — Record `easy` | `medium` | `difficult` SM-2 spaced repetition review.
- `DELETE /api/flashcards/{card_id}` — Delete flashcard.
- `GET /api/dashboard` — Aggregated student dashboard summary.
- `GET /api/analytics` — Weekly study time, subject progress, and quiz accuracy trend.
- `POST /api/study-sessions` — Log a study session manually.
- `GET /api/notifications` — List notifications.
- `PATCH /api/notifications/{notif_id}/read` — Mark notification read.
