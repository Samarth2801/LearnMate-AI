# RELIABILITY.md — Guardrails, Fallbacks & Recovery Playbooks

## 1. AI Provider Degradation
- **Configured (`GEMINI_API_KEY` or `OPENAI_API_KEY`):** Calls remote LLM + embeddings (`gemini-2.5-flash` / `gemini-embedding-001` or OpenAI-compatible).
- **Unconfigured or Transient API Failure:** Gracefully degrades to `local_extractive` mode (deterministic syllabus heading parser, TF-IDF cosine RAG with stopword filtering, topological roadmap packer, extractive quiz/flashcard generators) and labels responses `generation_mode="local_extractive"`.

## 2. Image OCR Availability
- Tries Vision LLM when configured → falls back to local `TESSERACT_CMD` if installed → otherwise stores file safely and sets `extraction_status="partial"` with an explicit error explaining required configuration.

## 3. Weekly Test Scheduling
- `APScheduler` (`scheduler_service.py`) checks eligible students on a configured interval.
- If disabled (`WEEKLY_TEST_SCHEDULER_ENABLED=false`) or user pauses auto-generation, `/tests` exposes an explicit manual **"Generate Weekly Test"** button and live scheduler status.

## 4. Local Recovery Commands
- **Reset local SQLite DB & re-apply migrations:**
  ```powershell
  cd backend
  Remove-Item .\learnmate.db -ErrorAction SilentlyContinue
  .\.venv\Scripts\alembic.exe upgrade head
  ```
- **Re-verify full stack:**
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\harness_verify.ps1
  ```
