---
title: "Deployment and Operations"
status: "stable"
sources: [".env.example", "docker-compose.yml", "README.md", "scripts/harness_verify.ps1"]
last_updated: 2026-12-06
---

# Deployment and Operations

## Local Development
- **Backend:** `cd backend && .\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload`
- **Frontend:** `cd frontend && npm run dev -- --port 5173 --strictPort`
- **Migrations:** `cd backend && .\.venv\Scripts\alembic.exe upgrade head`

## Verification Gate
Run `powershell -ExecutionPolicy Bypass -File .\scripts\harness_verify.ps1` to validate backend `pytest`, frontend `tsc -b && vite build`, and `scripts/wiki_lint.py`.

## Production (Docker Compose)
`docker compose up --build -d` starts PostgreSQL 16, FastAPI (running `alembic upgrade head` on boot), and Nginx serving the built Vite SPA while proxying `/api/*`.

## Related Pages
- [[system-architecture]]
- [[ai-provider-and-fallbacks]]
- [[authentication-and-isolation]]
