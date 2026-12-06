---
title: "Document Ingestion and RAG"
status: "stable"
sources: ["backend/app/services/document_processor.py", "backend/app/services/vector_store.py", "backend/app/services/tutor_service.py"]
last_updated: 2026-12-06
---

# Document Ingestion and RAG

LearnMate AI grounds tutoring and study tools in the actual files uploaded by each student.

## Ingestion Pipeline
1. **Validation & Storage (`document_processor.py`):** Validates `PDF`, `DOCX`, `PPT/PPTX`, `TXT`, `JPG/PNG` up to `MAX_UPLOAD_MB` (default `25`). Stores files locally in `UPLOAD_DIR` or remotely in Supabase Storage (`SUPABASE_URL`).
2. **Page-Aware Extraction:** Uses `pypdf` (per PDF page), `python-docx` (paragraphs + tables), `python-pptx` (per slide), UTF-8 decode for `.txt`, and Vision LLM or `TESSERACT_CMD` for images.
3. **Chunking & Embeddings (`vector_store.py`):** Splits text into `900`-char overlapping chunks (`140`-char overlap) preserving `page_number` and stores dense embeddings (`embed_texts()`) in `document_chunks`.

## Grounded Retrieval & Anti-Hallucination Guardrail
- `retrieve_relevant_chunks()` filters strictly by `user_id` (+ optional `subject_id`) using `0.7 * dense_cosine + 0.3 * tfidf` (or TF-IDF with stopword removal when dense embeddings are absent).
- In `tutor_service.py`, if no chunk scores `>= 0.07`, the tutor sets `grounded=False` and refuses to invent an answer.

## Related Pages
- [[ai-provider-and-fallbacks]]
- [[syllabus-and-roadmap-engine]]
- [[system-architecture]]
