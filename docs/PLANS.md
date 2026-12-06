# PLANS.md — Execution State & Maintenance Ledger

## Current Milestone: Harness Engineering 2.0 + LLM Wiki Compliance

| Phase | Scope | Status | Verification Gate |
| :--- | :--- | :--- | :--- |
| 1 | Core Backend, Auth, DB Schema & Alembic Migrations | Done | `pytest -v` (`2 passed`) |
| 2 | Document Ingestion (`PDF/DOCX/PPTX/TXT/Image`) & RAG | Done | `test_full_learning_lifecycle` |
| 3 | Syllabus Analyzer, Roadmap Engine, Tutor, Quizzes, Flashcards | Done | `test_full_learning_lifecycle` |
| 4 | Selected Purple Dashboard UI & All 16 React Pages | Done | `tsc -b && vite build` |
| 5 | 1-Click Dev Demo Login & Seeded Workspace (`APP_ENV=development`) | Done | `test_dev_login_seeds_demo_workspace` |
| 6 | OpenAI Harness Engineering 2.0 + Cascade `AGENTS.md` + Karpathy Wiki | Done | `scripts/harness_verify.ps1` |
| 7 | Production Deployment Prep (Render Blueprint, Vercel SPA, Postgres & Supabase) | Done | `scripts/harness_verify.ps1` |

## Pending Optional External Integrations (User-Configured in `.env`)
- Google OAuth Login (`GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID`)
- Supabase Remote Storage (`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`)
- PostgreSQL Production Connection (`DATABASE_URL=postgresql+psycopg://...`)
