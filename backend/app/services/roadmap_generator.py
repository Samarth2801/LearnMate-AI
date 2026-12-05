from collections import defaultdict, deque
from datetime import date, timedelta
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import LearningRoadmap, StudyTask, Subject, SyllabusTopic
from app.services.ai_provider import generate_json, is_ai_configured


def _topological_sort_topics(topics: List[SyllabusTopic]) -> List[SyllabusTopic]:
    """Order topics respecting declared dependencies, falling back to order_index."""
    by_id = {t.id: t for t in topics}
    by_title = {t.title.lower().strip(): t for t in topics}

    adj: Dict[str, List[str]] = defaultdict(list)
    indegree: Dict[str, int] = {t.id: 0 for t in topics}

    for t in topics:
        for dep in t.dependencies or []:
            dep_key = str(dep).lower().strip()
            prereq = by_id.get(dep) or by_title.get(dep_key)
            if prereq and prereq.id != t.id and t.id not in adj[prereq.id]:
                adj[prereq.id].append(t.id)
                indegree[t.id] += 1

    queue = deque(sorted([t for t in topics if indegree[t.id] == 0], key=lambda x: x.order_index))
    ordered: List[SyllabusTopic] = []
    seen = set()

    while queue:
        cur = queue.popleft()
        if cur.id in seen:
            continue
        seen.add(cur.id)
        ordered.append(cur)
        for nxt_id in adj[cur.id]:
            indegree[nxt_id] -= 1
            if indegree[nxt_id] == 0:
                queue.append(by_id[nxt_id])

    # Add any cycle leftovers in original order
    for t in sorted(topics, key=lambda x: x.order_index):
        if t.id not in seen:
            ordered.append(t)
    return ordered


async def generate_learning_roadmap(
    db: Session,
    user_id: str,
    daily_hours: float,
    knowledge_level: str,
    subject_id: Optional[str] = None,
    exam_date: Optional[date] = None,
    start_date: Optional[date] = None,
    title: Optional[str] = None,
) -> LearningRoadmap:
    q = db.query(SyllabusTopic).filter(SyllabusTopic.user_id == user_id)
    subject_obj: Optional[Subject] = None
    if subject_id:
        subject_obj = db.query(Subject).filter(Subject.id == subject_id, Subject.user_id == user_id).first()
        if not subject_obj:
            raise ValueError("Selected subject not found.")
        q = q.filter(SyllabusTopic.subject_id == subject_id)
        if not exam_date and subject_obj.exam_date:
            exam_date = subject_obj.exam_date

    topics = q.order_by(SyllabusTopic.order_index.asc()).all()
    if not topics:
        raise ValueError(
            "No syllabus topics found. Upload a syllabus and run the Syllabus Analyzer first (or add topics manually)."
        )

    ordered_topics = _topological_sort_topics([t for t in topics if not t.is_completed] or topics)

    # Adjust pacing factor based on student knowledge level
    level_factor = {"beginner": 1.25, "intermediate": 1.0, "advanced": 0.8}.get(knowledge_level, 1.0)
    today = start_date or date.today()

    # Determine available days if exam_date is set
    available_days: Optional[int] = None
    if exam_date and exam_date > today:
        available_days = (exam_date - today).days

    daily_minutes_budget = max(int(daily_hours * 60), 30)

    # Optionally enrich objectives/activities with LLM if configured
    llm_enrichments: Dict[str, dict] = {}
    generation_mode = "local_extractive"
    if is_ai_configured():
        try:
            topic_summaries = [
                {
                    "id": t.id,
                    "title": t.title,
                    "unit": t.unit_name,
                    "difficulty": t.difficulty,
                    "subtopics": t.subtopics[:5],
                    "concepts": t.important_concepts[:5],
                }
                for t in ordered_topics[:25]
            ]
            ai_res = await generate_json(
                system_prompt="You are a personalized academic study planner.",
                user_prompt=(
                    f"Student knowledge level: {knowledge_level}, daily hours: {daily_hours}.\n"
                    f"For each topic below, provide concise 'learning_objectives' (2-3 strings) and "
                    f"'practice_activities' (2 strings).\nTopics: {topic_summaries}\n"
                    f"Return JSON: {{\"items\": [{{\"id\": \"...\", \"learning_objectives\": [...], \"practice_activities\": [...]}}]}}"
                ),
                temperature=0.2,
                max_tokens=2500,
            )
            if isinstance(ai_res, dict) and isinstance(ai_res.get("items"), list):
                for item in ai_res["items"]:
                    if isinstance(item, dict) and item.get("id"):
                        llm_enrichments[item["id"]] = item
                generation_mode = "llm"
        except Exception:
            llm_enrichments = {}

    # Build atomic study blocks (Learn + Practice + periodic Revision)
    blocks = []
    for idx, t in enumerate(ordered_topics):
        est_minutes = max(25, int(t.estimated_hours * 60 * level_factor))
        enr = llm_enrichments.get(t.id, {})
        objectives = enr.get("learning_objectives") or (
            [f"Understand core concept: {c}" for c in (t.important_concepts[:3] or [t.title])]
        )
        activities = enr.get("practice_activities") or [
            f"Review notes & summarize {t.title} in your own words",
            f"Complete a quick self-quiz on {t.subtopics[0] if t.subtopics else t.title}",
        ]
        dep_note = f"Requires: {', '.join(t.dependencies[:2])}" if t.dependencies else None

        # Split long topics (> daily budget) into Learn + Practice sessions
        if est_minutes > daily_minutes_budget and est_minutes >= 70:
            learn_mins = int(est_minutes * 0.65)
            practice_mins = max(25, est_minutes - learn_mins)
            blocks.append(
                {
                    "topic": t,
                    "title": f"Study: {t.title}",
                    "task_type": "learn",
                    "minutes": learn_mins,
                    "objectives": objectives,
                    "activities": [activities[0]],
                    "dep_note": dep_note,
                }
            )
            blocks.append(
                {
                    "topic": t,
                    "title": f"Practice: {t.title}",
                    "task_type": "practice",
                    "minutes": practice_mins,
                    "objectives": [f"Apply and test understanding of {t.title}"],
                    "activities": activities,
                    "dep_note": dep_note,
                }
            )
        else:
            blocks.append(
                {
                    "topic": t,
                    "title": t.title,
                    "task_type": "learn",
                    "minutes": est_minutes,
                    "objectives": objectives,
                    "activities": activities,
                    "dep_note": dep_note,
                }
            )

        # Insert a spaced revision block after every 3 topics
        if (idx + 1) % 3 == 0:
            recent_titles = [ordered_topics[j].title for j in range(max(0, idx - 2), idx + 1)]
            blocks.append(
                {
                    "topic": t,
                    "title": f"Revision Checkpoint: {t.unit_name}",
                    "task_type": "revision",
                    "minutes": min(45, max(25, daily_minutes_budget // 2)),
                    "objectives": [f"Consolidate memory for: {', '.join(recent_titles)}"],
                    "activities": [
                        "Review flashcards for the last 3 topics",
                        "Take a 10-minute topic practice quiz",
                    ],
                    "dep_note": None,
                }
            )

    # Compress block minutes proportionally if exam_date is tighter than natural pace
    total_block_minutes = sum(b["minutes"] for b in blocks)
    if available_days:
        max_total_budget = available_days * daily_minutes_budget
        if total_block_minutes > max_total_budget and max_total_budget > 0:
            ratio = max_total_budget / total_block_minutes
            for b in blocks:
                b["minutes"] = max(20, int(b["minutes"] * ratio))

    # Bin-pack blocks day-by-day respecting daily_minutes_budget
    day_num = 1
    day_used = 0
    order_in_day = 0
    scheduled_tasks: List[StudyTask] = []

    # Deactivate prior roadmaps for same scope
    deactivate_q = db.query(LearningRoadmap).filter(LearningRoadmap.user_id == user_id)
    if subject_id:
        deactivate_q = deactivate_q.filter(LearningRoadmap.subject_id == subject_id)
    deactivate_q.update({"is_active": False})

    roadmap_title = title or (
        f"{subject_obj.name} Personalized Roadmap" if subject_obj else "All-Subjects Study Roadmap"
    )
    total_hours = round(sum(b["minutes"] for b in blocks) / 60.0, 1)

    roadmap = LearningRoadmap(
        user_id=user_id,
        subject_id=subject_id,
        title=roadmap_title,
        daily_hours=daily_hours,
        exam_date=exam_date,
        knowledge_level=knowledge_level,
        total_days=1,
        total_estimated_hours=total_hours,
        generation_mode=generation_mode,
        summary=(
            f"{len(ordered_topics)} topics organized across {knowledge_level} pacing "
            f"at {daily_hours}h/day" + (f" targeting exam on {exam_date.isoformat()}." if exam_date else ".")
        ),
        is_active=True,
    )
    db.add(roadmap)
    db.flush()

    for b in blocks:
        mins = b["minutes"]
        if day_used > 0 and day_used + mins > daily_minutes_budget:
            if not available_days or day_num < available_days:
                day_num += 1
                day_used = 0
                order_in_day = 0

        sched_date = today + timedelta(days=day_num - 1)
        t: SyllabusTopic = b["topic"]
        task = StudyTask(
            user_id=user_id,
            roadmap_id=roadmap.id,
            subject_id=t.subject_id,
            topic_id=t.id,
            day_number=day_num,
            scheduled_date=sched_date,
            title=b["title"][:255],
            task_type=b["task_type"],
            learning_objectives=b["objectives"],
            practice_activities=b["activities"],
            estimated_minutes=mins,
            difficulty=t.difficulty,
            dependencies_note=b["dep_note"],
            status="pending",
            order_index=order_in_day,
        )
        db.add(task)
        scheduled_tasks.append(task)
        day_used += mins
        order_in_day += 1

    roadmap.total_days = day_num
    db.commit()
    db.refresh(roadmap)
    return roadmap
