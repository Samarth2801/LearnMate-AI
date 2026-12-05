import re
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple
from sqlalchemy.orm import Session
from app.models import (
    DocumentChunk,
    Quiz,
    QuizAnswer,
    QuizAttempt,
    QuizQuestion,
    StudentProfile,
    StudySession,
    StudyTask,
    Subject,
    SyllabusTopic,
    TopicPerformance,
)
from app.services.ai_provider import generate_json, is_ai_configured


def _update_streak(profile: Optional[StudentProfile]) -> None:
    if not profile:
        return
    today = datetime.now(timezone.utc).date()
    if profile.last_study_date is None:
        profile.current_streak = 1
    elif profile.last_study_date == today:
        if profile.current_streak == 0:
            profile.current_streak = 1
    elif profile.last_study_date == today - timedelta(days=1):
        profile.current_streak += 1
    else:
        profile.current_streak = 1
    profile.longest_streak = max(profile.longest_streak, profile.current_streak)
    profile.last_study_date = today


def _local_generate_questions(
    topics: List[SyllabusTopic],
    chunks_by_subject: Dict[str, List[str]],
    question_count: int,
    question_types: List[str],
) -> List[Dict[str, Any]]:
    """Build grounded questions from actual syllabus topics, concepts, subtopics, and uploaded note chunks."""
    if not question_types:
        question_types = ["mcq", "multi_select", "true_false", "short_answer"]

    all_titles = [t.title for t in topics]
    all_concepts = [c for t in topics for c in (t.important_concepts or [])]
    questions: List[Dict[str, Any]] = []

    for i in range(question_count):
        topic = topics[i % len(topics)]
        q_type = question_types[i % len(question_types)]
        concepts = topic.important_concepts or topic.subtopics or [topic.title]
        target_concept = concepts[i % len(concepts)]
        notes_list = chunks_by_subject.get(topic.subject_id, [])
        snippet = ""
        for ch in notes_list:
            if target_concept.lower() in ch.lower() or topic.title.lower() in ch.lower():
                snippet = " ".join(ch.split())[:220]
                break
        if not snippet and notes_list:
            snippet = " ".join(notes_list[i % len(notes_list)].split())[:220]

        if q_type == "mcq":
            distractors = [c for c in all_concepts + all_titles if c.lower() != target_concept.lower()]
            # Pad deterministically from other units/topics if needed
            while len(distractors) < 3:
                distractors.append(f"Unrelated concept ({len(distractors) + 1})")
            opts = [target_concept, distractors[0], distractors[1], distractors[2]]
            # Rotate correct answer position deterministically
            shift = i % 4
            opts = opts[-shift:] + opts[:-shift] if shift else opts
            questions.append(
                {
                    "topic_id": topic.id,
                    "question_type": "mcq",
                    "question_text": (
                        f"Which key concept belongs directly to '{topic.title}' ({topic.unit_name})?"
                        + (f" Context: \"{snippet[:130]}...\"" if snippet else "")
                    ),
                    "options": opts,
                    "correct_answer": target_concept,
                    "explanation": f"'{target_concept}' is explicitly listed under '{topic.title}' in your syllabus/notes.",
                    "difficulty": topic.difficulty,
                    "points": 1.0,
                }
            )
        elif q_type == "multi_select":
            valid = list(dict.fromkeys((topic.important_concepts or []) + (topic.subtopics or [])))[:2]
            if not valid:
                valid = [topic.title]
            others = [t.title for t in topics if t.id != topic.id][:2]
            while len(others) < 2:
                others.append(f"External module {len(others) + 1}")
            opts = valid + others
            questions.append(
                {
                    "topic_id": topic.id,
                    "question_type": "multi_select",
                    "question_text": f"Select ALL concepts or subtopics covered under '{topic.title}':",
                    "options": opts,
                    "correct_answer": valid,
                    "explanation": f"From your syllabus, {', '.join(valid)} belong to '{topic.title}'.",
                    "difficulty": topic.difficulty,
                    "points": 2.0,
                }
            )
        elif q_type == "true_false":
            is_true = i % 2 == 0
            if is_true:
                stmt = f"True or False: '{target_concept}' is part of '{topic.title}' in {topic.unit_name}."
                ans = "True"
                exp = f"True — '{target_concept}' appears in '{topic.title}'."
            else:
                other_topic = next((t for t in topics if t.id != topic.id), None)
                wrong_unit = other_topic.unit_name if other_topic and other_topic.unit_name != topic.unit_name else "an unrelated prerequisite"
                stmt = f"True or False: '{topic.title}' has difficulty '{'hard' if topic.difficulty == 'easy' else 'easy'}' and excludes '{target_concept}'."
                ans = "False"
                exp = f"False — '{topic.title}' is rated '{topic.difficulty}' and includes '{target_concept}' ({wrong_unit})."
            questions.append(
                {
                    "topic_id": topic.id,
                    "question_type": "true_false",
                    "question_text": stmt,
                    "options": ["True", "False"],
                    "correct_answer": ans,
                    "explanation": exp,
                    "difficulty": topic.difficulty,
                    "points": 1.0,
                }
            )
        else:
            expected = ", ".join(concepts[:3])
            questions.append(
                {
                    "topic_id": topic.id,
                    "question_type": "short_answer",
                    "question_text": f"Briefly explain '{topic.title}' and list at least two key concepts or subtopics from your syllabus/notes.",
                    "options": None,
                    "correct_answer": expected,
                    "explanation": f"Key expected points from your syllabus/notes: {expected}." + (f" Reference excerpt: {snippet}" if snippet else ""),
                    "difficulty": topic.difficulty,
                    "points": 2.0,
                }
            )

    return questions


async def create_quiz_for_student(
    db: Session,
    user_id: str,
    subject_id: Optional[str] = None,
    topic_id: Optional[str] = None,
    quiz_type: str = "daily_practice",
    question_count: int = 6,
    duration_minutes: int = 15,
    question_types: Optional[List[str]] = None,
    is_scheduled: bool = False,
) -> Quiz:
    q = db.query(SyllabusTopic).filter(SyllabusTopic.user_id == user_id)
    if topic_id:
        q = q.filter(SyllabusTopic.id == topic_id)
    elif subject_id:
        q = q.filter(SyllabusTopic.subject_id == subject_id)

    topics = q.order_by(SyllabusTopic.order_index.asc()).all()

    # For weekly tests, prioritize topics studied in the past 7 days
    if quiz_type == "weekly_test" and topics:
        week_ago = datetime.now(timezone.utc) - timedelta(days=7)
        recent_task_topic_ids = {
            row[0]
            for row in db.query(StudyTask.topic_id)
            .filter(
                StudyTask.user_id == user_id,
                StudyTask.topic_id.isnot(None),
                StudyTask.completed_at >= week_ago,
            )
            .all()
        }
        recent_session_topic_ids = {
            row[0]
            for row in db.query(StudySession.topic_id)
            .filter(
                StudySession.user_id == user_id,
                StudySession.topic_id.isnot(None),
                StudySession.created_at >= week_ago,
            )
            .all()
        }
        studied_ids = recent_task_topic_ids | recent_session_topic_ids
        if studied_ids:
            studied_topics = [t for t in topics if t.id in studied_ids]
            if studied_topics:
                topics = studied_topics

    if not topics:
        raise ValueError(
            "No syllabus topics available to generate a quiz. Please upload a syllabus and run Syllabus Analyzer first."
        )

    # Fetch uploaded study chunks for context
    chunk_rows = (
        db.query(DocumentChunk)
        .filter(DocumentChunk.user_id == user_id)
        .limit(60)
        .all()
    )
    chunks_by_subject: Dict[str, List[str]] = {}
    for c in chunk_rows:
        sid = c.subject_id or ""
        chunks_by_subject.setdefault(sid, []).append(c.content)

    q_types = question_types or ["mcq", "multi_select", "true_false", "short_answer"]
    generation_mode = "local_extractive"
    generated: List[Dict[str, Any]] = []

    if is_ai_configured():
        topic_ctx = [
            {
                "topic_id": t.id,
                "title": t.title,
                "unit": t.unit_name,
                "subtopics": t.subtopics[:5],
                "concepts": t.important_concepts[:5],
                "difficulty": t.difficulty,
            }
            for t in topics[:12]
        ]
        sample_notes = "\n---\n".join(
            [c.content[:500] for c in chunk_rows if not subject_id or c.subject_id == subject_id][:8]
        )
        system_prompt = (
            "You are an expert academic assessment designer. Generate accurate quiz questions strictly "
            "from the provided syllabus topics and study notes."
        )
        user_prompt = f"""Create {question_count} quiz questions using types from {q_types}.
Topics: {topic_ctx}
Study notes excerpts:
\"\"\"
{sample_notes[:8000]}
\"\"\"

Return JSON with key "questions", an array of objects:
- "topic_id": one of the topic_id values above
- "question_type": one of "mcq", "multi_select", "true_false", "short_answer"
- "question_text": string
- "options": array of strings (4 options for mcq/multi_select, ["True", "False"] for true_false, null for short_answer)
- "correct_answer": string (exact option text for mcq/true_false, expected key concepts for short_answer) OR array of strings (for multi_select)
- "explanation": clear explanation referencing the concept
- "difficulty": "easy" | "medium" | "hard"
- "points": 1 for mcq/true_false, 2 for multi_select/short_answer
"""
        try:
            ai_res = await generate_json(system_prompt, user_prompt, temperature=0.25, max_tokens=3200)
            if isinstance(ai_res, dict) and isinstance(ai_res.get("questions"), list) and ai_res["questions"]:
                generated = ai_res["questions"]
                generation_mode = "llm"
        except Exception:
            generated = []

    if not generated:
        generated = _local_generate_questions(topics, chunks_by_subject, question_count, q_types)
        generation_mode = "local_extractive"

    subject_name = ""
    if subject_id:
        subj = db.query(Subject).filter(Subject.id == subject_id, Subject.user_id == user_id).first()
        if subj:
            subject_name = subj.name

    title_prefix = {
        "daily_practice": "Daily Practice Quiz",
        "topic_test": f"Topic Test: {topics[0].title}",
        "weekly_test": f"Weekly Assessment ({datetime.now(timezone.utc).strftime('%b %d')})",
        "retest": f"Weak-Topic Retest: {topics[0].title}",
    }.get(quiz_type, "Practice Quiz")

    full_title = f"{title_prefix} — {subject_name}" if subject_name and quiz_type != "topic_test" else title_prefix

    valid_topic_ids = {t.id for t in topics}
    quiz = Quiz(
        user_id=user_id,
        subject_id=subject_id or topics[0].subject_id,
        topic_id=topic_id,
        title=full_title[:255],
        quiz_type=quiz_type,
        duration_minutes=duration_minutes,
        total_questions=len(generated),
        generation_mode=generation_mode,
        source_topic_ids=[t.id for t in topics[:15]],
        is_scheduled=is_scheduled,
    )
    db.add(quiz)
    db.flush()

    for idx, q_item in enumerate(generated):
        q_type = str(q_item.get("question_type", "mcq"))
        if q_type not in ("mcq", "multi_select", "true_false", "short_answer"):
            q_type = "mcq"
        tid = q_item.get("topic_id")
        if tid not in valid_topic_ids:
            tid = topics[idx % len(topics)].id

        pts = float(q_item.get("points", 2.0 if q_type in ("multi_select", "short_answer") else 1.0))
        opts = q_item.get("options")
        if q_type == "true_false":
            opts = ["True", "False"]
        elif q_type == "short_answer":
            opts = None

        db.add(
            QuizQuestion(
                user_id=user_id,
                quiz_id=quiz.id,
                topic_id=tid,
                question_type=q_type,
                question_text=str(q_item.get("question_text", f"Question {idx + 1}")),
                options=opts,
                correct_answer=q_item.get("correct_answer", ""),
                explanation=str(q_item.get("explanation", "")),
                difficulty=str(q_item.get("difficulty", "medium")),
                points=pts,
                order_index=idx,
            )
        )

    db.commit()
    db.refresh(quiz)
    return quiz


def _evaluate_answer(question: QuizQuestion, selected: Any) -> Tuple[bool, float, str]:
    q_type = question.question_type
    correct = question.correct_answer
    max_pts = float(question.points or 1.0)

    if selected is None or selected == "" or selected == []:
        return False, 0.0, "No answer submitted."

    if q_type in ("mcq", "true_false"):
        sel_norm = str(selected).strip().lower()
        cor_norm = str(correct).strip().lower()
        ok = sel_norm == cor_norm
        return ok, (max_pts if ok else 0.0), ("Correct!" if ok else f"Expected: {correct}")

    if q_type == "multi_select":
        sel_set = {str(x).strip().lower() for x in (selected if isinstance(selected, list) else [selected])}
        cor_set = {str(x).strip().lower() for x in (correct if isinstance(correct, list) else [correct])}
        if not cor_set:
            return False, 0.0, ""
        if sel_set == cor_set:
            return True, max_pts, "All correct options selected."
        overlap = len(sel_set & cor_set)
        wrong = len(sel_set - cor_set)
        ratio = max(0.0, (overlap - wrong) / len(cor_set))
        awarded = round(max_pts * ratio, 2)
        return False, awarded, f"Partial match ({overlap}/{len(cor_set)} correct)."

    # short_answer: keyword/concept overlap scoring
    sel_text = str(selected).strip().lower()
    cor_tokens = [
        t for t in re.split(r"[,;\s]+", str(correct).lower())
        if len(t) >= 3
    ]
    if not cor_tokens:
        ok = len(sel_text) >= 10
        return ok, (max_pts if ok else 0.0), "Evaluated on response completeness."
    matched = sum(1 for tok in set(cor_tokens) if tok in sel_text)
    ratio = matched / len(set(cor_tokens))
    ok = ratio >= 0.45 and len(sel_text) >= 8
    awarded = round(max_pts * min(1.0, ratio * 1.35), 2) if len(sel_text) >= 5 else 0.0
    feedback = (
        f"Matched {matched}/{len(set(cor_tokens))} expected key concepts."
        if len(sel_text) >= 5
        else "Answer too brief."
    )
    return ok, awarded, feedback


def submit_quiz_attempt(
    db: Session,
    user_id: str,
    quiz: Quiz,
    answers_payload: List[Dict[str, Any]],
    time_spent_seconds: int = 0,
) -> QuizAttempt:
    q_map = {q.id: q for q in quiz.questions}
    submitted_map = {a["question_id"]: a for a in answers_payload}

    max_score = sum(float(q.points or 1.0) for q in quiz.questions)
    total_score = 0.0

    attempt = QuizAttempt(
        user_id=user_id,
        quiz_id=quiz.id,
        subject_id=quiz.subject_id,
        score=0.0,
        max_score=max_score,
        accuracy_percent=0.0,
        time_spent_seconds=max(time_spent_seconds, 1),
        status="completed",
        started_at=datetime.now(timezone.utc) - timedelta(seconds=max(time_spent_seconds, 1)),
        completed_at=datetime.now(timezone.utc),
    )
    db.add(attempt)
    db.flush()

    per_q_time_default = max(time_spent_seconds // max(len(quiz.questions), 1), 15)

    for question in quiz.questions:
        sub = submitted_map.get(question.id, {})
        sel_val = sub.get("selected_answer")
        q_time = int(sub.get("time_spent_seconds") or per_q_time_default)
        is_ok, awarded, feedback = _evaluate_answer(question, sel_val)
        total_score += awarded

        db.add(
            QuizAnswer(
                user_id=user_id,
                attempt_id=attempt.id,
                question_id=question.id,
                topic_id=question.topic_id,
                selected_answer=sel_val,
                is_correct=is_ok,
                score_awarded=awarded,
                ai_feedback=feedback,
                time_spent_seconds=q_time,
            )
        )

        # Update TopicPerformance for weak-topic detection
        if question.topic_id:
            topic_obj = db.query(SyllabusTopic).filter(SyllabusTopic.id == question.topic_id).first()
            subj_id = topic_obj.subject_id if topic_obj else quiz.subject_id
            if subj_id:
                perf = (
                    db.query(TopicPerformance)
                    .filter(TopicPerformance.user_id == user_id, TopicPerformance.topic_id == question.topic_id)
                    .first()
                )
                if not perf:
                    perf = TopicPerformance(
                        user_id=user_id,
                        subject_id=subj_id,
                        topic_id=question.topic_id,
                        attempts_count=0,
                        correct_count=0,
                        incorrect_count=0,
                        repeated_mistakes=0,
                        accuracy_percent=0.0,
                        total_time_seconds=0,
                        is_weak=False,
                        weakness_score=0.0,
                    )
                    db.add(perf)
                    db.flush()

                perf.attempts_count += 1
                if is_ok:
                    perf.correct_count += 1
                else:
                    perf.incorrect_count += 1
                    if perf.incorrect_count >= 2:
                        perf.repeated_mistakes += 1
                perf.total_time_seconds += q_time
                perf.accuracy_percent = round((perf.correct_count / max(perf.attempts_count, 1)) * 100.0, 1)
                perf.last_practiced_at = datetime.now(timezone.utc)
                # Compute weakness score (0..100, higher = weaker)
                perf.weakness_score = round(
                    min(100.0, (100.0 - perf.accuracy_percent) + perf.repeated_mistakes * 10.0),
                    1,
                )
                perf.is_weak = perf.accuracy_percent < 70.0 or perf.repeated_mistakes >= 2

    attempt.score = round(total_score, 2)
    attempt.accuracy_percent = round((total_score / max(max_score, 1.0)) * 100.0, 1)

    # Record study session & streak
    mins = max(1, round(time_spent_seconds / 60)) if time_spent_seconds else max(5, quiz.duration_minutes // 2)
    db.add(
        StudySession(
            user_id=user_id,
            subject_id=quiz.subject_id,
            topic_id=quiz.topic_id,
            activity_type="quiz",
            duration_minutes=mins,
            notes=f"Completed {quiz.title} ({attempt.accuracy_percent}%)",
        )
    )
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    _update_streak(profile)

    db.commit()
    db.refresh(attempt)
    return attempt
