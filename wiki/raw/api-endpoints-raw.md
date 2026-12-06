# Raw Snapshot: REST API Endpoints

- Health & Root: `GET /`, `GET /api/health`
- Auth: `GET /api/auth/providers`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/dev-login`, `GET /api/auth/me`
- Profile & Diagnostics: `GET /api/profile`, `PUT /api/profile`, `GET /api/profile/system-status`
- Subjects: `GET/POST /api/subjects`, `PUT/DELETE /api/subjects/{subject_id}`
- Documents: `GET /api/documents`, `POST /api/documents/upload`, `GET /api/documents/{doc_id}`, `GET /api/documents/{doc_id}/file`, `PATCH /api/documents/{doc_id}`, `PUT /api/documents/{doc_id}/replace`, `DELETE /api/documents/{doc_id}`
- Syllabus: `GET /api/syllabus/topics`, `POST /api/syllabus/analyze`, `POST /api/syllabus/topics`, `PUT/DELETE /api/syllabus/topics/{topic_id}`
- Roadmap: `GET /api/roadmaps`, `POST /api/roadmaps/generate`, `PATCH /api/roadmaps/tasks/{task_id}`, `DELETE /api/roadmaps/{roadmap_id}`
- Tutor: `GET /api/tutor/conversations`, `GET /api/tutor/conversations/{id}`, `POST /api/tutor/ask`, `DELETE /api/tutor/conversations/{id}`
- Quizzes: `GET /api/quizzes/scheduler-status`, `GET /api/quizzes`, `POST /api/quizzes/generate`, `GET /api/quizzes/{id}`, `POST /api/quizzes/{id}/submit`, `GET /api/quizzes/attempts`, `GET /api/quizzes/attempts/{id}`
- Weak Topics, Flashcards, Dashboard & Analytics: `GET /api/weak-topics`, `POST /api/weak-topics/{topic_id}/refresh-plan`, `GET/POST /api/flashcards`, `POST /api/flashcards/generate`, `POST /api/flashcards/{id}/review`, `DELETE /api/flashcards/{id}`, `GET /api/dashboard`, `GET /api/analytics`, `POST /api/study-sessions`, `GET /api/notifications`, `PATCH /api/notifications/{id}/read`
