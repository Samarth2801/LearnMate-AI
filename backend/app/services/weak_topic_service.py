from typing import Dict, List
from sqlalchemy.orm import Session
from app.models import Subject, SyllabusTopic, TopicPerformance
from app.services.ai_provider import generate_json, is_ai_configured
from app.services.vector_store import retrieve_relevant_chunks


async def build_improvement_plan(
    db: Session,
    user_id: str,
    perf: TopicPerformance,
    topic: SyllabusTopic,
) -> Dict:
    chunks = await retrieve_relevant_chunks(
        db=db,
        user_id=user_id,
        query=f"{topic.title} {' '.join(topic.important_concepts[:4])}",
        subject_id=topic.subject_id,
        top_k=3,
        min_score=0.04,
    )

    recommended_notes = [
        {
            "filename": c["filename"],
            "page_number": c["page_number"],
            "excerpt": c["excerpt"][:200],
        }
        for c in chunks
    ]

    if is_ai_configured():
        try:
            ai_res = await generate_json(
                system_prompt="You are an academic remediation coach.",
                user_prompt=(
                    f"Topic: {topic.title}\n"
                    f"Accuracy: {perf.accuracy_percent}%, Incorrect answers: {perf.incorrect_count}, "
                    f"Repeated mistakes: {perf.repeated_mistakes}.\n"
                    f"Important concepts: {topic.important_concepts}\n"
                    f"Notes excerpts: {[c['excerpt'] for c in chunks]}\n"
                    "Return JSON with:\n"
                    "- 'revision_summary': concise 2-3 sentence recap\n"
                    "- 'topics_to_revise': array of 3 specific subtopics/concepts\n"
                    "- 'action_steps': array of 3 concrete study steps\n"
                ),
                temperature=0.25,
                max_tokens=900,
            )
            if isinstance(ai_res, dict) and ai_res.get("revision_summary"):
                return {
                    "revision_summary": ai_res["revision_summary"],
                    "topics_to_revise": ai_res.get("topics_to_revise", topic.subtopics[:3] or [topic.title]),
                    "action_steps": ai_res.get("action_steps", []),
                    "recommended_notes": recommended_notes,
                    "retest_recommended": True,
                }
        except Exception:
            pass

    concepts = topic.important_concepts[:3] or topic.subtopics[:3] or [topic.title]
    note_summary = (
        chunks[0]["excerpt"][:240]
        if chunks
        else f"Focus on core principles of {topic.title}: {', '.join(concepts)}."
    )
    return {
        "revision_summary": f"Revision focus for {topic.title} ({perf.accuracy_percent}% accuracy): {note_summary}",
        "topics_to_revise": concepts,
        "action_steps": [
            f"Re-read uploaded notes covering {concepts[0]}",
            f"Review flashcards for {topic.title}",
            "Take a targeted 5-question retest to reach >= 80% accuracy",
        ],
        "recommended_notes": recommended_notes,
        "retest_recommended": True,
    }


async def get_weak_topics_with_plans(db: Session, user_id: str) -> List[Dict]:
    rows = (
        db.query(TopicPerformance, SyllabusTopic, Subject)
        .join(SyllabusTopic, TopicPerformance.topic_id == SyllabusTopic.id)
        .join(Subject, TopicPerformance.subject_id == Subject.id)
        .filter(TopicPerformance.user_id == user_id)
        .order_by(TopicPerformance.is_weak.desc(), TopicPerformance.weakness_score.desc())
        .all()
    )

    result: List[Dict] = []
    dirty = False
    for perf, topic, subject in rows:
        if perf.is_weak and not perf.improvement_plan:
            perf.improvement_plan = await build_improvement_plan(db, user_id, perf, topic)
            dirty = True
        result.append(
            {
                "id": perf.id,
                "subject_id": subject.id,
                "subject_name": subject.name,
                "topic_id": topic.id,
                "topic_title": topic.title,
                "attempts_count": perf.attempts_count,
                "correct_count": perf.correct_count,
                "incorrect_count": perf.incorrect_count,
                "repeated_mistakes": perf.repeated_mistakes,
                "accuracy_percent": perf.accuracy_percent,
                "total_time_seconds": perf.total_time_seconds,
                "is_weak": perf.is_weak,
                "weakness_score": perf.weakness_score,
                "improvement_plan": perf.improvement_plan,
                "last_practiced_at": perf.last_practiced_at,
            }
        )
    if dirty:
        db.commit()
    return result
