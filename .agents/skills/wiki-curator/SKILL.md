---
name: wiki-curator
description: Maintain, compile, link, and lint the Andrej Karpathy-style markdown wiki in wiki/ when project specs, architecture, APIs, or schemas change.
---

# Wiki Curator Skill

Follow `wiki/SCHEMA.md` strictly whenever ingesting new sources or updating project knowledge:

1. **Read First:** Read `wiki/SCHEMA.md` and `wiki/index.md` before modifying any page.
2. **Atomic Compilation:** Keep one focused concept/domain per file under `wiki/pages/*.md` with valid YAML frontmatter (`title`, `status`, `sources`, `last_updated`).
3. **Cross-Link:** Connect related concepts using `[[page-slug]]` wiki-links so the knowledge graph has zero orphans.
4. **Update Indices:** Register every new or renamed page in `wiki/index.md` and append a dated entry to `wiki/log.md`.
5. **Lint:** Always run `python scripts/wiki_lint.py` (via `backend/.venv/Scripts/python.exe`) after edits to verify zero broken links, zero orphans, and valid frontmatter.
