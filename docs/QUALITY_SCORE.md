# QUALITY_SCORE.md — Automated Quality & Evaluation Gates

## Hard Release Gates (Must Pass Before Merging or Pushing)
1. **Backend Integration Suite (`pytest -v`):**
   - Multi-user isolation (`user B` cannot access `user A` resources).
   - File upload extraction & chunk indexing.
   - Syllabus analysis & inline topic edits.
   - Roadmap generation, task completion, and rescheduling.
   - RAG citation presence on matched queries + `grounded=False` guardrail on unrelated queries.
   - Quiz grading, weak-topic detection, SM-2 flashcard interval progression, and analytics aggregation.
   - 1-click dev login workspace seeding (`APP_ENV=development`).
2. **Frontend Type-Safety & Bundle (`tsc -b && vite build`):**
   - Zero TypeScript errors, zero unresolved imports, clean production bundle.
3. **Wiki Knowledge Graph Integrity (`python scripts/wiki_lint.py`):**
   - Every markdown file in `wiki/pages/` has valid YAML frontmatter (`title`, `status`, `sources`, `last_updated`).
   - Zero broken `[[wiki-links]]`.
   - Zero orphan pages omitted from `wiki/index.md`.

## Security & Honesty Rubric
- Zero hardcoded secrets in tracked files (`.env` excluded via `.gitignore`).
- Unconfigured external providers (`GOOGLE_CLIENT_ID`, `TESSERACT_CMD`, `SUPABASE_*`, LLM keys) are surfaced transparently via `/api/profile/system-status`.
