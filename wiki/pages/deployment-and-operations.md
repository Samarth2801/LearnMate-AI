---
title: "Deployment and Operations"
status: "stable"
sources: [".env.example", "docker-compose.yml", "render.yaml", "frontend/vercel.json", "backend/runtime.txt", "README.md", "scripts/harness_verify.ps1"]
last_updated: 2026-12-06
---

# Deployment and Operations

## Local Development
- **Backend:** `cd backend && .\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload`
- **Frontend:** `cd frontend && npm run dev -- --port 5173 --strictPort`
- **Migrations:** `cd backend && .\.venv\Scripts\alembic.exe upgrade head`

## Verification Gate
Run `powershell -ExecutionPolicy Bypass -File .\scripts\harness_verify.ps1` to validate backend `pytest`, frontend `tsc -b && vite build`, and `scripts/wiki_lint.py`.

## Production (Render + Vercel + Supabase)
- **Backend (Render Blueprint `render.yaml`):** Python `3.13.2` (`backend/runtime.txt`), `rootDir: backend`, `buildCommand: pip install -r requirements.txt`, `startCommand: alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`, `healthCheckPath: /api/health` (verifies DB connectivity via `SELECT 1`).
- **Database & Storage:** Render PostgreSQL (`learnmate-db`, `DATABASE_URL` auto-normalized to `postgresql+psycopg://` in `backend/app/config.py`) + Supabase Storage (`study-materials` bucket, uploaded via `document_processor.py` and served via `GET /api/documents/{doc_id}/file`).
- **Frontend (Vercel `frontend/vercel.json`):** Vite React SPA (`npm run build` -> `dist/`) with SPA client-route rewrites and `VITE_API_URL` pointing to the Render backend URL.

## Production (Docker Compose)
`docker compose up --build -d` starts PostgreSQL 16, FastAPI (running `alembic upgrade head` on boot), and Nginx serving the built Vite SPA while proxying `/api/*`.

## Related Pages
- [[system-architecture]]
- [[ai-provider-and-fallbacks]]
- [[authentication-and-isolation]]
