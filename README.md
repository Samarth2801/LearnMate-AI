# LearnMate AI — Your Syllabus. Your Pace. Your Personal AI Tutor.

LearnMate AI is a full-stack, AI-powered personalized educational platform built with **React + TypeScript + Tailwind CSS + Recharts** on the frontend and **Python + FastAPI + SQLAlchemy + Alembic** on the backend.

## Architecture Overview

```text
Student Uploads (PDF / DOCX / PPTX / TXT / JPG / PNG)
   ↓
Document Processing & Page-Level Text Extraction
   ↓
Semantic Chunking + Vector Embeddings (OpenAI / Gemini / Hybrid TF-IDF Fallback)
   ↓
Persistent Chunk Vector Store (document_chunks)
   ↓
AI Syllabus Analyzer ──► Personalized Study Roadmap (Timeline + Calendar)
   ↓                         ↓
RAG Personal Tutor (EN/HI)   Quizzes, Scheduled Weekly Tests & Flashcards (SM-2)
   ↓                         ↓
Weak Topic Detection & Analytics Dashboard
```

## Key Features & Pages (All 16 Views)

1. **Landing Page** (`/`) — Product overview, workflow, light/dark mode.
2. **Sign Up / Login** (`/login`, `/register`) — JWT authentication + optional Google OAuth (`GOOGLE_CLIENT_ID`).
3. **Student Dashboard** (`/dashboard`) — Live stats, daily goal progress, streak, upcoming tests, weak topics, recent activity.
4. **My Subjects** (`/subjects`) — Subject CRUD with course codes, exam dates, colors, and progress bars.
5. **Upload Study Materials** (`/materials`) — Multi-file drag-and-drop upload (`PDF`, `DOCX`, `PPT/PPTX`, `TXT`, `JPG`, `PNG`), preview, replace, delete, subject assignment.
6. **Syllabus Analyzer** (`/syllabus`) — Extracts units, chapters, topics, subtopics, important concepts, dependencies, difficulty, and estimated hours with inline editing.
7. **Learning Roadmap** (`/roadmap`) — Generates dependency-ordered day-by-day plans with Timeline & Calendar views, completion toggles, and rescheduling.
8. **AI Personal Tutor** (`/tutor`) — Grounded RAG Q&A in **English & Hindi** with clickable source document & page number citations and strict anti-hallucination guardrails.
9. **Daily Practice** (`/practice`) — Mixed MCQ, multi-select, True/False, and short-answer quizzes generated from real syllabus topics.
10. **Weekly Tests** (`/tests`) — APScheduler-backed automated weekly tests + manual generation trigger.
11. **Quiz Results** (`/results`, `/results/:attemptId`) — Detailed score breakdown, explanations, and test history.
12. **Weak Topics** (`/weak-topics`) — Computed from quiz accuracy, repeated mistakes, and time spent, with improvement plans and 1-click retests.
13. **Flashcards** (`/flashcards`) — Auto-generated from notes with SM-2 spaced repetition (`Easy`, `Medium`, `Difficult`).
14. **Progress Analytics** (`/analytics`) — Recharts visualizations of weekly study time, subject progress, and quiz accuracy trends.
15. **Student Profile** (`/profile`) — Academic profile, daily hour target, knowledge level, and tutor language.
16. **Settings** (`/settings`) — Theme toggle, weekly test scheduler configuration, and AI/OAuth/OCR/storage diagnostics.

---

## Project Structure

```text
├── .env.example
├── docker-compose.yml
├── README.md
├── docs/
│   └── API.md
├── backend/
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   ├── app/
│   │   ├── auth.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── routers/
│   │   └── services/
│   ├── tests/
│   │   └── test_end_to_end.py
│   ├── alembic.ini
│   ├── pytest.ini
│   ├── requirements.txt
│   └── Dockerfile
└── frontend/
    ├── src/
    │   ├── api/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   └── types/
    ├── package.json
    ├── vite.config.ts
    └── Dockerfile
```

---

## Environment Configuration

Copy `.env.example` to `.env` in the repository root and fill in your credentials:

```bash
cp .env.example .env
```

### Important Variables
- `SECRET_KEY`: Random 32+ character JWT signing secret.
- `DATABASE_URL`: Defaults to local SQLite (`sqlite:///./learnmate.db`). For PostgreSQL, use `postgresql+psycopg://user:pass@host:5432/learnmate`.
- `AI_PROVIDER`: `auto` (default), `gemini`, `openai_compatible`, or `none`.
- `GEMINI_API_KEY` / `OPENAI_API_KEY`: Enables full LLM syllabus extraction, RAG tutoring (English & Hindi), quiz synthesis, flashcards, and Vision OCR for JPG/PNG uploads.
  - When no API key is configured, LearnMate AI runs transparently in **Local Extractive Mode** (real file parsing, chunking, TF-IDF RAG retrieval with citations, deterministic syllabus/roadmap/quiz/flashcard generation) and clearly displays the active mode in the UI.
- `GOOGLE_CLIENT_ID`: Optional Google OAuth 2.0 client ID for Google Sign-In.
- `TESSERACT_CMD`: Optional local Tesseract OCR path if using image OCR without a Vision LLM key.
- `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_STORAGE_BUCKET`: Optional Supabase Storage for uploaded files (defaults to `./uploads`).

---

## Local Development Commands

### 1. Backend (FastAPI)

```powershell
cd backend
.\.venv\Scripts\activate
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

### 3. Run Backend Tests

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

---

## Deployment

### Docker Compose (PostgreSQL + FastAPI + Nginx Frontend)

1. Create `.env` from `.env.example` and set a production `SECRET_KEY` and any AI keys.
2. Build and start all services:

```bash
docker compose up --build -d
```

- Frontend: `http://localhost:5173`
- Backend API & Docs: `http://localhost:8000/docs`
- PostgreSQL: `localhost:5432`
