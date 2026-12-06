---
title: "Syllabus and Roadmap Engine"
status: "stable"
sources: ["backend/app/services/syllabus_analyzer.py", "backend/app/services/roadmap_generator.py"]
last_updated: 2026-12-06
---

# Syllabus and Roadmap Engine

Turns unstructured uploaded syllabus files into editable topic graphs and day-by-day schedules.

## Syllabus Analyzer (`syllabus_analyzer.py`)
- Uses `generate_json()` when an LLM provider is configured, or `_local_parse_syllabus()` (detects Unit/Module/Chapter headings, numbered items, bullets, and colon-separated subtopics).
- Produces `SyllabusTopic` rows editable inline in `/syllabus` before roadmap generation.

## Roadmap Generator (`roadmap_generator.py`)
1. **Topological Ordering:** `_topological_sort_topics()` orders incomplete topics so prerequisite `dependencies` appear first.
2. **Pacing:** Scales topic hours by `knowledge_level` (`beginner: 1.25x`, `intermediate: 1.0x`, `advanced: 0.8x`) and splits large topics into `learn` + `practice` blocks.
3. **Revision Checkpoints:** Inserts a `revision` task after every 3 topics.
4. **Exam-Date Compression:** Scales minutes proportionally if `exam_date` is tighter than natural daily capacity (`daily_hours * 60`).
5. **Interactive Tracking:** Students can mark tasks completed (updating `SyllabusTopic.is_completed`, `StudySession`, and streak) or reschedule `scheduled_date`.

## Related Pages
- [[document-ingestion-and-rag]]
- [[quizzes-weak-topics-and-sm2]]
- [[ui-design-system]]
