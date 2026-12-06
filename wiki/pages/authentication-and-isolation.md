---
title: "Authentication and User Isolation"
status: "stable"
sources: ["backend/app/auth.py", "backend/app/routers/auth.py", "backend/app/services/demo_seed.py"]
last_updated: 2026-12-06
---

# Authentication and User Isolation

Every student workspace in LearnMate AI is strictly isolated by `user_id`.

## Mechanisms
- **Local Email/Password:** Passwords are salted and hashed using `bcrypt` (`hash_password`, `verify_password` in `backend/app/auth.py`).
- **JWT Sessions:** `create_access_token()` signs HS256 JWT tokens using `SECRET_KEY` with expiration `ACCESS_TOKEN_EXPIRE_MINUTES`.
- **Google OAuth (`POST /api/auth/google`):** Verifies Google ID tokens via `https://oauth2.googleapis.com/tokeninfo` only when `GOOGLE_CLIENT_ID` is configured.
- **1-Click Dev Demo Login (`POST /api/auth/dev-login`):** Active only when `APP_ENV=development`; provisions `dev@learnmate.local` (`ensure_dev_user_and_seed()`) with 3 real courses, notes, syllabus topics, roadmap, quiz history, and flashcards.

## Isolation Invariant
All queries in routers (`subjects`, `documents`, `syllabus`, `roadmap`, `tutor`, `quizzes`, `weak_topics`, `flashcards`, `dashboard`) filter with `Model.user_id == current_user.id`.

## Related Pages
- [[system-architecture]]
- [[deployment-and-operations]]
