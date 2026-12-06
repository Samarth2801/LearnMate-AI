---
title: "AI Provider and Fallbacks"
status: "stable"
sources: ["backend/app/services/ai_provider.py", "backend/app/config.py"]
last_updated: 2026-12-06
---

# AI Provider and Fallbacks

All external AI API calls are centralized in `backend/app/services/ai_provider.py` and never embedded in routers.

## Supported Providers (`AI_PROVIDER`)
- `auto` (default): Selects `gemini` if `GEMINI_API_KEY` is set, else `openai_compatible` if `OPENAI_API_KEY` is set, else `none`.
- `gemini`: Uses `GEMINI_MODEL` (default `gemini-2.5-flash`) and `GEMINI_EMBEDDING_MODEL` (default `gemini-embedding-001`) plus Gemini Vision for image OCR.
- `openai_compatible`: Works with OpenAI, OpenRouter, Groq, Ollama, or vLLM via `OPENAI_BASE_URL` and `OPENAI_MODEL`.
- `none`: Forces `local_extractive` mode.

## Honest Degradation
`/api/profile/system-status` reports `ai_configured`, `provider`, `mode`, `ocr_available`, `google_oauth_configured`, and `missing_env_vars`. When external keys are missing, deterministic local extractors handle syllabus parsing, TF-IDF RAG retrieval, roadmap bin-packing, and quiz/flashcard generation without pretending an LLM responded.

## Related Pages
- [[document-ingestion-and-rag]]
- [[syllabus-and-roadmap-engine]]
- [[deployment-and-operations]]
