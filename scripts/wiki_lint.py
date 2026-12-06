"""Deterministic linter for Andrej Karpathy-style LLM Wiki under wiki/."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WIKI_DIR = ROOT / "wiki"
PAGES_DIR = WIKI_DIR / "pages"
INDEX_FILE = WIKI_DIR / "index.md"
LOG_FILE = WIKI_DIR / "log.md"
SCHEMA_FILE = WIKI_DIR / "SCHEMA.md"

WIKILINK_RE = re.compile(r"\[\[([a-zA-Z0-9_-]+)\]\]")
REQUIRED_FRONTMATTER = ("title:", "status:", "sources:", "last_updated:")


def main() -> int:
    errors = []

    for req in (SCHEMA_FILE, INDEX_FILE, LOG_FILE):
        if not req.exists() or not req.read_text(encoding="utf-8").strip():
            errors.append(f"Missing or empty required wiki file: {req.relative_to(ROOT)}")

    if not PAGES_DIR.exists():
        errors.append("Missing wiki/pages directory.")
        print("\n".join(errors))
        return 1

    pages = sorted(PAGES_DIR.glob("*.md"))
    if not pages:
        errors.append("No compiled wiki pages found under wiki/pages/.")

    slugs = {p.stem for p in pages}
    index_text = INDEX_FILE.read_text(encoding="utf-8") if INDEX_FILE.exists() else ""
    index_links = set(WIKILINK_RE.findall(index_text))

    incoming = {s: 0 for s in slugs}
    outgoing = {s: 0 for s in slugs}

    for page in pages:
        slug = page.stem
        text = page.read_text(encoding="utf-8")

        # 1. Frontmatter check
        if not text.startswith("---\n"):
            errors.append(f"{page.name}: missing YAML frontmatter block.")
        else:
            fm_end = text.find("\n---", 3)
            if fm_end == -1:
                errors.append(f"{page.name}: unclosed YAML frontmatter block.")
            else:
                fm = text[:fm_end]
                for key in REQUIRED_FRONTMATTER:
                    if key not in fm:
                        errors.append(f"{page.name}: missing frontmatter key '{key[:-1]}'.")

        # 2. Index registration check
        if slug not in index_links:
            errors.append(f"{page.name}: orphan page not referenced as [[{slug}]] in wiki/index.md.")

        # 3. Wiki-link resolution check
        for target in WIKILINK_RE.findall(text):
            if target == "SCHEMA":
                continue
            if target not in slugs:
                errors.append(f"{page.name}: broken wiki-link [[{target}]].")
            elif target != slug:
                outgoing[slug] += 1
                incoming[target] += 1

    for slug in slugs:
        if incoming[slug] == 0 and outgoing[slug] == 0:
            errors.append(f"{slug}.md: isolated page with zero incoming or outgoing [[wiki-links]].")

    if errors:
        print("WIKI LINT FAILED:")
        for err in errors:
            print(f" - {err}")
        return 1

    print(f"WIKI LINT PASSED: {len(pages)} atomic pages verified, zero broken links, zero orphans.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
