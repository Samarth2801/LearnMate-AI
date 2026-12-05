import re
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import Subject, SyllabusTopic, UploadedDocument
from app.services.ai_provider import generate_json, is_ai_configured


UNIT_RE = re.compile(r"^(?:unit|module|part|section)\s*[-:#.]?\s*(\d+|[ivx]+)?[:.\-\s]*(.*)$", re.IGNORECASE)
CHAPTER_RE = re.compile(r"^(?:chapter|ch\.?|lesson)\s*[-:#.]?\s*(\d+|[ivx]+)?[:.\-\s]*(.*)$", re.IGNORECASE)
NUMBERED_RE = re.compile(r"^(\d+(?:\.\d+)*)[.)]\s+(.+)$")
BULLET_RE = re.compile(r"^[-*•▪◦]\s+(.+)$")
PAGE_MARKER_RE = re.compile(r"^\[(?:Page|Slide)\s+\d+\]$", re.IGNORECASE)


def _infer_difficulty(text: str) -> str:
    low = text.lower()
    if any(k in low for k in ("introduction", "overview", "basics", "fundamentals", "history", "definition", "getting started")):
        return "easy"
    if any(k in low for k in ("advanced", "optimization", "theorem", "proof", "architecture", "distributed", "dynamic programming", "concurrency", "differential", "calculus", "cryptography", "neural")):
        return "hard"
    return "medium"


def _infer_hours(subtopics_count: int, difficulty: str) -> float:
    base = 1.5 + min(subtopics_count, 6) * 0.5
    if difficulty == "hard":
        base += 1.0
    elif difficulty == "easy":
        base = max(1.0, base - 0.5)
    return round(min(base, 8.0), 1)


def _extract_concepts(text: str) -> List[str]:
    # Extract capitalized phrases or comma/colon separated terms
    parts = [p.strip(" .;-") for p in re.split(r"[,;/|]", text) if len(p.strip()) >= 3]
    seen = []
    for p in parts:
        if p and p not in seen and len(p) <= 60:
            seen.append(p)
    return seen[:6]


def _local_parse_syllabus(raw_text: str, subject_name: str) -> List[Dict[str, Any]]:
    """Deterministic parser that structures actual uploaded syllabus text into units, chapters, topics, subtopics."""
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip() and not PAGE_MARKER_RE.match(ln.strip())]
    topics: List[Dict[str, Any]] = []

    current_unit = "Unit 1"
    current_chapter = subject_name or "Core Concepts"
    current_topic: Optional[Dict[str, Any]] = None

    def flush_topic():
        nonlocal current_topic
        if current_topic:
            if not current_topic["important_concepts"]:
                current_topic["important_concepts"] = _extract_concepts(
                    ", ".join(current_topic["subtopics"]) or current_topic["title"]
                )
            current_topic["difficulty"] = _infer_difficulty(
                current_topic["title"] + " " + " ".join(current_topic["subtopics"])
            )
            current_topic["estimated_hours"] = _infer_hours(
                len(current_topic["subtopics"]), current_topic["difficulty"]
            )
            topics.append(current_topic)
            current_topic = None

    for line in lines:
        if len(line) < 3:
            continue

        u_match = UNIT_RE.match(line)
        if u_match:
            flush_topic()
            num = (u_match.group(1) or "").strip()
            rest = (u_match.group(2) or "").strip()
            current_unit = f"Unit {num}: {rest}".strip(": ") if num else (rest or current_unit)
            continue

        c_match = CHAPTER_RE.match(line)
        if c_match:
            flush_topic()
            num = (c_match.group(1) or "").strip()
            rest = (c_match.group(2) or "").strip()
            current_chapter = f"Chapter {num}: {rest}".strip(": ") if num else (rest or current_chapter)
            continue

        n_match = NUMBERED_RE.match(line)
        if n_match:
            code, body = n_match.group(1), n_match.group(2).strip()
            if "." in code and current_topic is not None:
                current_topic["subtopics"].append(body[:140])
                continue
            flush_topic()
            if ":" in body:
                title_part, rest_part = body.split(":", 1)
                subs = [s.strip() for s in re.split(r"[,;•]", rest_part) if s.strip()]
            else:
                title_part, subs = body, []
            current_topic = {
                "unit_name": current_unit,
                "chapter_name": current_chapter,
                "title": title_part[:220].strip(),
                "subtopics": subs[:8],
                "important_concepts": _extract_concepts(body),
                "dependencies": [],
            }
            continue

        b_match = BULLET_RE.match(line)
        if b_match and current_topic is not None:
            current_topic["subtopics"].append(b_match.group(1).strip()[:140])
            continue

        # Colon-headed line like "Binary Trees: Traversal, BST, AVL"
        if ":" in line and len(line.split(":", 1)[0]) <= 70:
            left, right = [p.strip() for p in line.split(":", 1)]
            if right:
                flush_topic()
                subs = [s.strip() for s in re.split(r"[,;•]", right) if len(s.strip()) >= 2]
                current_topic = {
                    "unit_name": current_unit,
                    "chapter_name": current_chapter,
                    "title": left[:220],
                    "subtopics": subs[:8],
                    "important_concepts": _extract_concepts(right),
                    "dependencies": [],
                }
                continue

        # Fallback: treat standalone medium-length headings/sentences as topics or subtopics
        if len(line) <= 90 and not line.endswith("."):
            flush_topic()
            current_topic = {
                "unit_name": current_unit,
                "chapter_name": current_chapter,
                "title": line[:220],
                "subtopics": [],
                "important_concepts": _extract_concepts(line),
                "dependencies": [],
            }
        elif current_topic is not None and len(current_topic["subtopics"]) < 6:
            # Split long syllabus paragraph by commas/semicolons into subtopics
            chunks = [s.strip() for s in re.split(r"[.;,]", line) if len(s.strip()) >= 4]
            current_topic["subtopics"].extend(chunks[:4])
        else:
            chunks = [s.strip() for s in re.split(r"[.;]", line) if len(s.strip()) >= 6]
            for ch in chunks[:3]:
                topics.append(
                    {
                        "unit_name": current_unit,
                        "chapter_name": current_chapter,
                        "title": ch[:180],
                        "subtopics": _extract_concepts(ch),
                        "important_concepts": _extract_concepts(ch),
                        "dependencies": [],
                        "difficulty": _infer_difficulty(ch),
                        "estimated_hours": 2.0,
                    }
                )

    flush_topic()

    # If still sparse (e.g., dense single paragraph), split into meaningful chunks
    if not topics and lines:
        joined = " ".join(lines)
        parts = [p.strip() for p in re.split(r"[.;\n]", joined) if len(p.strip()) >= 8]
        for idx, p in enumerate(parts[:12], start=1):
            topics.append(
                {
                    "unit_name": f"Unit {(idx - 1) // 3 + 1}",
                    "chapter_name": subject_name,
                    "title": p[:180],
                    "subtopics": _extract_concepts(p),
                    "important_concepts": _extract_concepts(p),
                    "dependencies": [],
                    "difficulty": _infer_difficulty(p),
                    "estimated_hours": 2.0,
                }
            )

    # Infer sequential prerequisite dependencies across units/topics
    for idx, t in enumerate(topics):
        if idx > 0 and t["difficulty"] in ("medium", "hard"):
            prev_title = topics[idx - 1]["title"]
            if prev_title != t["title"]:
                t["dependencies"] = [prev_title]

    return topics[:40]


async def analyze_syllabus_document(
    db: Session,
    user_id: str,
    subject: Subject,
    document: UploadedDocument,
    replace_existing: bool = True,
) -> tuple[List[SyllabusTopic], str, bool]:
    if not document.extracted_text.strip():
        raise ValueError(
            "This document has no extracted text to analyze. Upload a readable PDF, DOCX, PPTX, TXT, or OCR-enabled image."
        )

    ai_used = False
    mode = "local_extractive"
    parsed_items: List[Dict[str, Any]] = []

    if is_ai_configured():
        system_prompt = (
            "You are an expert academic curriculum architect. Analyze the uploaded syllabus/study document and "
            "extract an accurate, structured breakdown based strictly on the document text."
        )
        user_prompt = f"""Subject: {subject.name}
Document filename: {document.original_filename}

Extracted document text:
\"\"\"
{document.extracted_text[:18000]}
\"\"\"

Return JSON with key "topics" containing an ordered array of topic objects. Each topic object MUST have:
- "unit_name": string (e.g. "Unit 1: Foundations")
- "chapter_name": string
- "title": string (concise topic title)
- "subtopics": array of strings
- "important_concepts": array of strings
- "dependencies": array of strings (titles of prerequisite topics from this list, if any)
- "difficulty": "easy" | "medium" | "hard"
- "estimated_hours": number (between 0.5 and 10.0)
"""
        try:
            ai_json = await generate_json(system_prompt, user_prompt, temperature=0.15, max_tokens=3800)
            if isinstance(ai_json, dict) and isinstance(ai_json.get("topics"), list) and ai_json["topics"]:
                parsed_items = ai_json["topics"]
                ai_used = True
                mode = "llm"
        except Exception:
            parsed_items = []

    if not parsed_items:
        parsed_items = _local_parse_syllabus(document.extracted_text, subject.name)
        mode = "local_extractive"

    if replace_existing:
        db.query(SyllabusTopic).filter(
            SyllabusTopic.user_id == user_id,
            SyllabusTopic.subject_id == subject.id,
        ).delete()
        db.flush()

    created_topics: List[SyllabusTopic] = []
    for idx, item in enumerate(parsed_items):
        diff = str(item.get("difficulty", "medium")).lower()
        if diff not in ("easy", "medium", "hard"):
            diff = "medium"
        try:
            est = float(item.get("estimated_hours", 2.0))
        except (TypeError, ValueError):
            est = 2.0
        est = max(0.5, min(est, 20.0))

        topic = SyllabusTopic(
            user_id=user_id,
            subject_id=subject.id,
            document_id=document.id,
            unit_name=str(item.get("unit_name") or "Unit 1")[:200],
            chapter_name=str(item.get("chapter_name") or subject.name)[:200],
            title=str(item.get("title") or f"Topic {idx + 1}")[:255],
            subtopics=[str(s)[:180] for s in (item.get("subtopics") or [])][:12],
            important_concepts=[str(c)[:100] for c in (item.get("important_concepts") or [])][:10],
            dependencies=[str(d)[:200] for d in (item.get("dependencies") or [])][:5],
            difficulty=diff,
            estimated_hours=est,
            order_index=idx,
        )
        db.add(topic)
        created_topics.append(topic)

    db.commit()
    for t in created_topics:
        db.refresh(t)

    return created_topics, mode, ai_used
