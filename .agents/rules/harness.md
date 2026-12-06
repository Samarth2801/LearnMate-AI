# LearnMate AI Harness Rules

1. Always consult `AGENTS.md` and `docs/PLANS.md` before structural changes.
2. Never place AI API calls directly inside FastAPI router handlers—route all LLM/embedding/OCR calls through `backend/app/services/ai_provider.py`.
3. Every database query accessing student-owned resources MUST enforce `user_id == current_user.id`.
4. Never commit `.env`, `idea`, `*.db`, `backend/.venv/`, `backend/uploads/`, or `frontend/node_modules/`.
5. After editing backend or frontend code, run `scripts/harness_verify.ps1` (or `pytest -v`, `npm run build`, and `python scripts/wiki_lint.py`).
6. Keep `wiki/pages/` synchronized with architectural changes and log updates in `wiki/log.md`.
