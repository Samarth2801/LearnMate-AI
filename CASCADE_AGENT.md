# CASCADE_AGENT.md — Cascade / Antigravity Workspace Contract

This repository conforms to **OpenAI Harness Engineering 2.0**, **Cascade Agent (`AGENTS.md` + `.agents/`)**, and **Andrej Karpathy's LLM Wiki** conventions.

## Agent Execution Loop
1. **Orient:** Read `AGENTS.md`, `docs/PLANS.md`, and `wiki/index.md`.
2. **Plan:** Pick one coherent slice of work from `docs/feature_list.json` or the user's prompt.
3. **Implement:** Respect module boundaries (`backend/app/services/` for business/AI logic, `backend/app/routers/` for HTTP transport, `frontend/src/pages/` for views).
4. **Verify:** Execute `powershell -ExecutionPolicy Bypass -File .\scripts\harness_verify.ps1` and inspect actual command output.
5. **Compile Knowledge:** When architecture, APIs, or schemas change, update the corresponding atomic page in `wiki/pages/`, run `python scripts/wiki_lint.py`, and append an entry to `wiki/log.md`.

## Workspace Customizations Loaded Automatically
- `.agents/rules/harness.md` — Always-on harness guardrails.
- `.agents/skills/wiki-curator/SKILL.md` — Protocol for updating & linting `wiki/`.
- `.agents/skills/verify-harness/SKILL.md` — Protocol for running end-to-end verification.

## Protected Files (Never Commit or Leak)
- `.env` (contains `SECRET_KEY`, `GEMINI_API_KEY`, etc.)
- `idea` (personal scratch notes)
- `backend/learnmate.db`, `backend/uploads/`, `backend/.venv/`, `frontend/node_modules/`
