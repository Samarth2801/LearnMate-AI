from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import DocumentChunk, Flashcard, SyllabusTopic
from app.services.ai_provider import generate_json, is_ai_configured


def _local_generate_flashcards(
    topics: List[SyllabusTopic],
    chunks: List[DocumentChunk],
    count: int,
) -> List[Dict[str, str]]:
    cards: List[Dict[str, str]] = []
    # Prefer document chunk sentences containing definitions (" is ", " refers to ", ":")
    for ch in chunks:
        if len(cards) >= count:
            break
        lines = [ln.strip() for ln in ch.content.splitlines() if 20 <= len(ln.strip()) <= 260]
        for ln in lines:
            if len(cards) >= count:
                break
            if ":" in ln:
                term, desc = [p.strip() for p in ln.split(":", 1)]
                if 3 <= len(term) <= 75 and len(desc) >= 12:
                    cards.append(
                        {
                            "front_question": f"What is {term}?",
                            "back_answer": desc,
                            "topic_id": ch.subject_id,
                        }
                    )
            elif " is " in ln.lower():
                idx = ln.lower().find(" is ")
                term = ln[:idx].strip()
                if 3 <= len(term) <= 65:
                    cards.append(
                        {
                            "front_question": f"Define / explain: {term}",
                            "back_answer": ln,
                            "topic_id": ch.subject_id,
                        }
                    )

    # Supplement from syllabus topics & concepts
    t_idx = 0
    while len(cards) < count and topics:
        t = topics[t_idx % len(topics)]
        concepts = ", ".join(t.important_concepts[:4] or t.subtopics[:4]) or t.title
        cards.append(
            {
                "front_question": f"What are the core concepts & subtopics in '{t.title}' ({t.unit_name})?",
                "back_answer": f"{concepts}. (Difficulty: {t.difficulty}, Est. study: {t.estimated_hours}h)",
                "topic_id": t.id,
            }
        )
        t_idx += 1
        if t_idx > count * 2:
            break

    return cards[:count]


async def generate_flashcards_for_student(
    db: Session,
    user_id: str,
    subject_id: Optional[str] = None,
    topic_id: Optional[str] = None,
    document_id: Optional[str] = None,
    count: int = 8,
) -> List[Flashcard]:
    tq = db.query(SyllabusTopic).filter(SyllabusTopic.user_id == user_id)
    if topic_id:
        tq = tq.filter(SyllabusTopic.id == topic_id)
    elif subject_id:
        tq = tq.filter(SyllabusTopic.subject_id == subject_id)
    topics = tq.order_by(SyllabusTopic.order_index.asc()).all()

    cq = db.query(DocumentChunk).filter(DocumentChunk.user_id == user_id)
    if document_id:
        cq = cq.filter(DocumentChunk.document_id == document_id)
    elif subject_id:
        cq = cq.filter(DocumentChunk.subject_id == subject_id)
    chunks = cq.limit(30).all()

    if not topics and not chunks:
        raise ValueError("Upload study materials or analyze a syllabus first before generating flashcards.")

    raw_cards: List[Dict[str, str]] = []
    if is_ai_configured():
        notes_text = "\n---\n".join(c.content[:600] for c in chunks[:10])
        topic_names = [f"{t.title} ({', '.join(t.important_concepts[:4])})" for t in topics[:12]]
        try:
            ai_res = await generate_json(
                system_prompt="You create concise, high-retention active-recall flashcards from student study notes.",
                user_prompt=(
                    f"Generate {count} flashcards.\nTopics: {topic_names}\n"
                    f"Study Notes:\n\"\"\"\n{notes_text[:9000]}\n\"\"\"\n"
                    "Return JSON: {\"flashcards\": [{\"front_question\": \"...\", \"back_answer\": \"...\"}]}"
                ),
                temperature=0.3,
                max_tokens=2200,
            )
            if isinstance(ai_res, dict) and isinstance(ai_res.get("flashcards"), list):
                raw_cards = ai_res["flashcards"][:count]
        except Exception:
            raw_cards = []

    if not raw_cards:
        raw_cards = _local_generate_flashcards(topics, chunks, count)

    created: List[Flashcard] = []
    now = datetime.now(timezone.utc)
    default_topic_id = topic_id or (topics[0].id if topics else None)
    default_subject_id = subject_id or (topics[0].subject_id if topics else (chunks[0].subject_id if chunks else None))

    for item in raw_cards:
        front = str(item.get("front_question", "")).strip()
        back = str(item.get("back_answer", "")).strip()
        if not front or not back:
            continue
        card = Flashcard(
            user_id=user_id,
            subject_id=default_subject_id,
            topic_id=default_topic_id,
            document_id=document_id,
            front_question=front,
            back_answer=back,
            difficulty_rating="new",
            ease_factor=2.5,
            interval_days=0,
            repetitions=0,
            review_count=0,
            next_review_at=now,
        )
        db.add(card)
        created.append(card)

    db.commit()
    for c in created:
        db.refresh(c)
    return created


def apply_spaced_repetition_review(db: Session, card: Flashcard, rating: str) -> Flashcard:
    """Apply SM-2 style spaced repetition update based on easy | medium | difficult."""
    r = rating.lower().strip()
    if r not in ("easy", "medium", "difficult"):
        raise ValueError("Rating must be 'easy', 'medium', or 'difficult'.")

    now = datetime.now(timezone.utc)
    ef = float(card.ease_factor or 2.5)

    if r == "difficult":
        card.repetitions = 0
        card.interval_days = 1
        card.ease_factor = round(max(1.3, ef - 0.2), 2)
    elif r == "medium":
        card.repetitions += 1
        if card.repetitions == 1:
            card.interval_days = 1
        elif card.repetitions == 2:
            card.interval_days = 3
        else:
            card.interval_days = max(1, round(card.interval_days * ef))
    else:  # easy
        card.repetitions += 1
        if card.repetitions == 1:
            card.interval_days = 2
        elif card.repetitions == 2:
            card.interval_days = 6
        else:
            card.interval_days = max(2, round(card.interval_days * ef * 1.3))
        card.ease_factor = round(min(3.0, ef + 0.1), 2)

    card.difficulty_rating = r
    card.review_count += 1
    card.last_reviewed_at = now
    card.next_review_at = now + timedelta(days=card.interval_days)
    db.commit()
    db.refresh(card)
    return card
