---
title: "System Architecture"
status: "stable"
sources: ["backend/app/main.py", "ARCHITECTURE.md", "wiki/raw/architecture-raw.md"]
last_updated: 2026-12-06
---

# System Architecture

LearnMate AI separates transport, business orchestration, AI providers, and UI rendering into clean layers.

## Layers
- **Frontend SPA (`frontend/src/`):** Built with React 18, TypeScript, Tailwind CSS, and Recharts. Talks exclusively over `/api/*` via `apiRequest()` in `frontend/src/api/client.ts`. See [[ui-design-system]].
- **HTTP Transport (`backend/app/routers/`):** FastAPI routers validate schemas (`backend/app/schemas.py`), enforce [[authentication-and-isolation]], and delegate to services.
- **Business & AI Services (`backend/app/services/`):** Encapsulates [[document-ingestion-and-rag]], [[syllabus-and-roadmap-engine]], [[quizzes-weak-topics-and-sm2]], and [[ai-provider-and-fallbacks]].
- **Relational Persistence (`backend/app/models.py`):** 19 tables managed by SQLAlchemy 2.0 and Alembic migrations (`backend/alembic/`). See [[deployment-and-operations]].

## Related Pages
- [[authentication-and-isolation]]
- [[document-ingestion-and-rag]]
- [[ai-provider-and-fallbacks]]
- [[ui-design-system]]
