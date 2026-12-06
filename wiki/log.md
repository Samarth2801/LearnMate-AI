# LearnMate AI — Wiki Activity & Ingestion Log

> Append-only chronological record of knowledge compilation, schema updates, and lint runs.

## 2026-12-06
- **[INIT]** Initialized Andrej Karpathy-style 3-layer LLM Wiki (`SCHEMA.md`, `index.md`, `log.md`, `raw/`, `pages/`).
- **[INGEST]** Captured raw snapshots in `wiki/raw/` (`architecture-raw.md`, `api-endpoints-raw.md`, `database-models-raw.md`).
- **[COMPILE]** Compiled 8 interconnected atomic concept pages in `wiki/pages/` covering backend architecture, auth/dev-login, document RAG, AI fallbacks, syllabus/roadmap, quizzes/weak-topics/SM-2, purple UI design system, and operations.
- **[HARNESS]** Aligned repository with OpenAI Harness Engineering 2.0 (`AGENTS.md`, `CASCADE_AGENT.md`, `ARCHITECTURE.md`, `docs/`, `.agents/`, `scripts/harness_verify.ps1`, `scripts/wiki_lint.py`).
- **[DEPLOY-PREP]** Added Render Blueprint (`render.yaml`, `backend/runtime.txt`), Vercel SPA rewrite (`frontend/vercel.json`), Render PostgreSQL `DATABASE_URL` normalization (`postgresql+psycopg://`), `CORS_ORIGIN_REGEX`, DB-checked `/api/health`, and Supabase Storage file preview support in `documents.py`.
