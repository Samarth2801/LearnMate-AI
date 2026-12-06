# SCHEMA.md — Andrej Karpathy LLM Wiki Guidelines

This `wiki/` directory implements **Andrej Karpathy’s LLM-Curated Knowledge Base (Compiler Model)** for **LearnMate AI**. Rather than re-reading raw source files from scratch on every prompt, AI agents maintain a compiled, interlinked markdown wiki.

## 1. Three-Layer Directory Structure
```text
wiki/
├── SCHEMA.md        # Guidelines, ingestion protocol, formatting & linting rules
├── index.md         # Master catalog with summaries & links to all pages
├── log.md           # Append-only chronological action & ingestion log
├── raw/             # Layer 1: Immutable raw reference snapshots
└── pages/           # Layer 2: Atomic, LLM-compiled knowledge pages ([[wiki-links]])
```

## 2. Ingestion Protocol (When Source Code or Specs Change)
1. **Read Thoroughly:** Inspect changed files or raw snapshots in `wiki/raw/` without guessing.
2. **Check for Contradictions:** Compare new behavior against existing `wiki/pages/*.md`. Explicitly resolve or note architectural shifts.
3. **Compile Atomically:** Update existing atomic pages or create new focused files in `wiki/pages/` (one concept/subsystem per file).
4. **Maintain Backlinks:** Link related concepts using `[[page-slug]]` syntax (matching the filename without `.md` in `wiki/pages/`).
5. **Update Index & Log:** Register every page in `wiki/index.md` and append a dated entry to `wiki/log.md`.

## 3. Page Formatting Standard
Every file in `wiki/pages/` MUST begin with YAML frontmatter:
```yaml
---
title: "Human Readable Page Title"
status: "stable" # stable | draft
sources: ["backend/app/main.py", "wiki/raw/architecture-raw.md"]
last_updated: 2026-12-06
---
```
- **No Information Loss:** Preserve exact module paths, API routes, environment variable names, thresholds, and formulas.
- **Backlinks:** Every page should link to at least one related page via `[[slug]]`.

## 4. Maintenance & Linting Protocol
Run the deterministic wiki linter after every wiki change:
```powershell
.\backend\.venv\Scripts\python.exe .\scripts\wiki_lint.py
```
The linter enforces:
- Valid YAML frontmatter (`title`, `status`, `sources`, `last_updated`).
- Zero broken `[[wiki-links]]` (every `[[slug]]` resolves to `wiki/pages/<slug>.md`).
- Zero orphan pages (every page in `wiki/pages/` is indexed in `wiki/index.md` and linked).
