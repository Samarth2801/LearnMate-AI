# Raw Snapshot: Repository & Service Architecture

- Backend root: `backend/app/` (`main.py`, `config.py`, `database.py`, `models.py`, `schemas.py`, `auth.py`)
- Backend routers: `auth.py`, `profile.py`, `subjects.py`, `documents.py`, `syllabus.py`, `roadmap.py`, `tutor.py`, `quizzes.py`, `weak_topics.py`, `flashcards.py`, `dashboard.py`
- Backend services: `ai_provider.py`, `document_processor.py`, `vector_store.py`, `syllabus_analyzer.py`, `roadmap_generator.py`, `tutor_service.py`, `quiz_service.py`, `weak_topic_service.py`, `flashcard_service.py`, `scheduler_service.py`, `demo_seed.py`
- Frontend root: `frontend/src/` (`App.tsx`, `api/client.ts`, `context/AuthContext.tsx`, `context/ThemeContext.tsx`, `components/`, `pages/`)
- Infrastructure: `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `backend/alembic/`
