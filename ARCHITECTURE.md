# ARCHITECTURE.md — LearnMate AI System Architecture

## 1. High-Level Topology

```text
+-------------------------------------------------------------------+
|  Frontend SPA (React 18 + TypeScript + Tailwind + Recharts)       |
|  - Vite dev proxy (/api -> 127.0.0.1:8000) or Nginx in Docker     |
|  - AuthContext (JWT), ThemeContext, 16 routed pages               |
+---------------------------------+---------------------------------+
                                  | REST / JSON + Multipart
                                  v
+-------------------------------------------------------------------+
|  Backend API (FastAPI + Pydantic v2 + PyJWT + APScheduler)        |
|  - Routers: auth, profile, subjects, documents, syllabus,         |
|    roadmap, tutor, quizzes, weak_topics, flashcards, dashboard    |
|  - Services: isolated business & AI orchestration layer           |
+----------------+--------------------------------+-----------------+
                 |                                |
                 v                                v
+--------------------------------+   +------------------------------+
|  Persistence (SQLAlchemy 2.0)  |   |  AI Provider Abstraction     |
|  - 19 relational tables        |   |  - services/ai_provider.py   |
|  - Alembic migrations          |   |  - Gemini / OpenAI-compat /  |
|  - SQLite (dev) / Postgres     |   |    Local Extractive fallback |
|  - File Storage: local / Supa  |   +------------------------------+
+--------------------------------+
```

## 2. Core Data Pipeline

1. **Ingestion (`document_processor.py` -> `vector_store.py`):**
   - Accepts `PDF`, `DOCX`, `PPT/PPTX`, `TXT`, `JPG/PNG`.
   - Extracts text with page/slide metadata (`[Page N]`), chunks with overlap (`900` chars / `140` overlap), computes dense embeddings if configured (`gemini-embedding-001` or `text-embedding-3-small`), and persists `DocumentChunk` rows.
2. **Syllabus Structuring (`syllabus_analyzer.py`):**
   - Parses uploaded syllabus into `SyllabusTopic` rows (`unit_name`, `chapter_name`, `title`, `subtopics`, `important_concepts`, `dependencies`, `difficulty`, `estimated_hours`).
3. **Planning (`roadmap_generator.py`):**
   - Topologically sorts incomplete topics by `dependencies`, adjusts duration by `knowledge_level` (`beginner: 1.25x`, `intermediate: 1.0x`, `advanced: 0.8x`), inserts revision checkpoints every 3 topics, and bin-packs into `StudyTask` rows up to `exam_date`.
4. **Grounded Tutoring (`tutor_service.py`):**
   - Queries `retrieve_relevant_chunks()` scoped strictly to `user_id` (+ optional `subject_id`) using dense+TF-IDF hybrid scoring with stopword filtering.
   - Returns cited answer (`filename`, `page_number`, `excerpt`) or explicit refusal (`grounded=False`) when no chunk clears threshold (`0.07`).
5. **Assessment & Remediation (`quiz_service.py`, `weak_topic_service.py`, `flashcard_service.py`):**
   - Generates `mcq`, `multi_select`, `true_false`, `short_answer` quizzes; evaluates answers; updates `TopicPerformance`; triggers weak-topic flags (`accuracy_percent < 70` or `repeated_mistakes >= 2`); schedules flashcards via SM-2.

## 3. Database Schema (19 Tables)
- **Identity:** `users`, `student_profiles`
- **Knowledge & Files:** `subjects`, `uploaded_documents`, `document_chunks`, `syllabus_topics`
- **Planning:** `learning_roadmaps`, `study_tasks`, `study_sessions`
- **Tutor:** `tutor_conversations`, `tutor_messages`
- **Assessments & Revision:** `quizzes`, `quiz_questions`, `quiz_attempts`, `quiz_answers`, `topic_performance`, `flashcards`
- **System:** `notifications`, `alembic_version`
