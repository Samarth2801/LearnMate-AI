# AGENTS.md — LearnMate AI Agent Harness Map

> **Model + Harness = Agent.** This file is the root routing map for all AI coding agents (Codex, Antigravity, Cascade, Cursor, Claude Code). Keep it concise; deep context lives in `docs/` and `wiki/`.

## 1. Repository Map
- `backend/` — FastAPI + SQLAlchemy + Alembic REST API (`app/main.py`, `app/models.py`, `app/routers/`, `app/services/`).
- `frontend/` — React 18 + TypeScript + Tailwind + Recharts SPA (`src/pages/`, `src/components/`, `src/api/client.ts`).
- `docs/` — OpenAI Harness Engineering specs (`DESIGN.md`, `FRONTEND.md`, `PLANS.md`, `PRODUCT_SENSE.md`, `QUALITY_SCORE.md`, `RELIABILITY.md`, `API.md`, `feature_list.json`).
- `wiki/` — Andrej Karpathy-style LLM-compiled knowledge base (`SCHEMA.md`, `index.md`, `log.md`, `raw/`, `pages/`).
- `scripts/` — Deterministic verification & wiki-linting gates (`harness_verify.ps1`, `wiki_lint.py`).

## 2. Startup Routine (Every New Session)
1. Confirm working directory (`pwd`) and read `docs/PLANS.md` + `docs/feature_list.json`.
2. Read `wiki/index.md` for compiled architectural context before exploring files blindly.
3. Never assume an API key or service is active without checking `.env` and `/api/profile/system-status`.

## 3. Hard Engineering Invariants
- **User Isolation:** Every DB query on student data (`subjects`, `uploaded_documents`, `syllabus_topics`, `learning_roadmaps`, `quizzes`, `flashcards`, `study_sessions`, `notifications`) MUST filter by `user_id == current_user.id`.
- **AI Provider Separation:** External LLM/embedding/OCR calls live strictly in `backend/app/services/ai_provider.py`. Never hardcode keys; never pretend an unconfigured external API succeeded.
- **Anti-Hallucination RAG:** `tutor_service.py` must ground answers in retrieved `document_chunks` with citations or explicitly state the topic is missing from uploaded materials.
- **No Fake Automation:** Weekly tests use real `APScheduler` (`scheduler_service.py`) plus an explicit manual trigger.
- **UI Design Contract:** Follow `docs/DESIGN.md` (lavender `#F3F0FF` canvas, purple-gradient `#8B5CF6 -> #5B21B6` sidebar, white `card-float` surfaces).

## 4. Mandatory Verification Gate (Before Reporting Done)
Never stack changes on a broken build. Run the full harness gate:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\harness_verify.ps1
```
This runs:
1. Backend `pytest -v` (`backend/.venv/Scripts/pytest.exe`)
2. Frontend `npm run build` (`tsc -b && vite build`)
3. Karpathy Wiki Linter (`scripts/wiki_lint.py`)

## 5. Deep Context Index
- System boundaries & DB schema → `ARCHITECTURE.md`
- UI/UX visual specification → `docs/DESIGN.md`
- Frontend routes & state → `docs/FRONTEND.md`
- Active plan & feature status → `docs/PLANS.md`, `docs/feature_list.json`
- Product requirements & edge cases → `docs/PRODUCT_SENSE.md`
- Quality rubrics & eval gates → `docs/QUALITY_SCORE.md`
- Reliability & fallback playbooks → `docs/RELIABILITY.md`
- Knowledge base maintenance protocol → `wiki/SCHEMA.md`
