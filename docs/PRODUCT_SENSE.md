# PRODUCT_SENSE.md — Product Requirements & User Flows

## Target Users
- School, college, university students, and competitive exam aspirants.

## Core Student Journey
1. **Onboard & Organize:** Register/sign in (or use Dev Demo Login in local dev) → Create courses/subjects with target exam dates.
2. **Ingest Real Materials:** Upload syllabus and class notes (`PDF`, `DOCX`, `PPT/PPTX`, `TXT`, `JPG/PNG`). Text is extracted per page/slide and indexed into `document_chunks`.
3. **Structure Syllabus:** Run Syllabus Analyzer → review/edit extracted units, subtopics, dependencies, difficulty, and hours.
4. **Execute Study Plan:** Generate a dependency-ordered roadmap calibrated to daily hours & knowledge level → mark tasks completed or reschedule missed days.
5. **Learn with Grounded Tutor:** Ask questions in English or Hindi (`en` / `hi`) with strict source citations; never fabricate answers outside uploaded notes.
6. **Assess & Remediate:** Take daily practice quizzes and weekly tests → auto-grade objective answers → flag weak topics (`< 70%` accuracy or repeated mistakes) → study SM-2 flashcards and retest.
