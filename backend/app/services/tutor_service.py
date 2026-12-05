from typing import Dict, List, Optional, Tuple
from sqlalchemy.orm import Session
from app.models import TutorConversation, TutorMessage
from app.services.ai_provider import generate_text, is_ai_configured
from app.services.vector_store import retrieve_relevant_chunks


MODE_INSTRUCTIONS = {
    "explain": "Explain the concept clearly in simple, student-friendly language.",
    "simple": "Explain this as if teaching a beginner using an everyday analogy.",
    "step_by_step": "Break down the explanation into clear, numbered step-by-step reasoning.",
    "examples": "Provide concrete worked examples based on the study material.",
    "summarize": "Provide a concise, well-structured revision summary with bullet points.",
    "important_questions": "Generate 5 important exam-style practice questions with brief answer hints from the material.",
}


async def ask_tutor(
    db: Session,
    user_id: str,
    question: str,
    subject_id: Optional[str] = None,
    conversation_id: Optional[str] = None,
    language: str = "en",
    action_mode: str = "explain",
) -> Tuple[TutorConversation, TutorMessage, TutorMessage]:
    lang = "hi" if language == "hi" else "en"

    conv: Optional[TutorConversation] = None
    if conversation_id:
        conv = (
            db.query(TutorConversation)
            .filter(TutorConversation.id == conversation_id, TutorConversation.user_id == user_id)
            .first()
        )
    if not conv:
        conv = TutorConversation(
            user_id=user_id,
            subject_id=subject_id,
            title=question[:70] + ("..." if len(question) > 70 else ""),
            language=lang,
        )
        db.add(conv)
        db.flush()

    user_msg = TutorMessage(
        conversation_id=conv.id,
        user_id=user_id,
        role="user",
        content=question,
        citations=[],
        grounded=True,
        generation_mode="user",
    )
    db.add(user_msg)
    db.flush()

    chunks = await retrieve_relevant_chunks(
        db=db,
        user_id=user_id,
        query=question,
        subject_id=subject_id or conv.subject_id,
        top_k=5,
        min_score=0.07,
    )

    citations: List[Dict] = [
        {
            "document_id": c["document_id"],
            "filename": c["filename"],
            "page_number": c["page_number"],
            "excerpt": c["excerpt"],
            "score": c["score"],
        }
        for c in chunks
    ]

    if not chunks:
        if lang == "hi":
            not_found = (
                "क्षमा करें, आपके द्वारा अपलोड किए गए स्टडी मटेरियल (नोट्स या सिलेबस) में इस प्रश्न से संबंधित जानकारी नहीं मिली। "
                "कृपया इस विषय से जुड़े नोट्स या PDF अपलोड करें ताकि मैं आपके मटेरियल के आधार पर सटीक उत्तर दे सकूं।"
            )
        else:
            not_found = (
                "I could not find information about this in your uploaded study materials or syllabus. "
                "To avoid guessing, please upload notes or PDFs covering this topic (or check your subject filter) "
                "and ask again."
            )
        assistant_msg = TutorMessage(
            conversation_id=conv.id,
            user_id=user_id,
            role="assistant",
            content=not_found,
            citations=[],
            grounded=False,
            generation_mode="rag_guardrail",
        )
        db.add(assistant_msg)
        db.commit()
        db.refresh(conv)
        db.refresh(user_msg)
        db.refresh(assistant_msg)
        return conv, user_msg, assistant_msg

    # Build grounded answer
    mode_hint = MODE_INSTRUCTIONS.get(action_mode, MODE_INSTRUCTIONS["explain"])
    generation_mode = "local_extractive"
    answer_text: Optional[str] = None

    if is_ai_configured():
        context_blocks = "\n\n".join(
            f"[Source: {c['filename']}, Page {c['page_number'] or 1}]\n{c['content']}"
            for c in chunks
        )
        lang_instruction = (
            "Respond in natural, clear Hindi (Devanagari script, keeping key technical terms in English brackets where helpful)."
            if lang == "hi"
            else "Respond in clear, encouraging English."
        )
        # Include up to 4 prior messages for follow-up continuity
        history = (
            db.query(TutorMessage)
            .filter(TutorMessage.conversation_id == conv.id, TutorMessage.id != user_msg.id)
            .order_by(TutorMessage.created_at.desc())
            .limit(4)
            .all()
        )
        history_str = "\n".join(f"{m.role.upper()}: {m.content[:400]}" for m in reversed(history))

        system_prompt = (
            "You are LearnMate AI, a personal academic tutor. "
            "Answer STRICTLY using the provided student study material excerpts. "
            "Cite sources inline like [Filename, Page X]. "
            "If the excerpts only partially answer the question, state clearly what is missing. "
            "Never fabricate facts outside the excerpts."
        )
        user_prompt = (
            f"Instruction: {mode_hint}\n"
            f"Language: {lang_instruction}\n\n"
            f"Recent Conversation:\n{history_str or 'None'}\n\n"
            f"Retrieved Study Material Excerpts:\n{context_blocks}\n\n"
            f"Student Question: {question}"
        )
        try:
            answer_text = await generate_text(system_prompt, user_prompt, temperature=0.25, max_tokens=1800)
            if answer_text:
                generation_mode = "llm"
        except Exception:
            answer_text = None

    if not answer_text:
        # Grounded local extractive fallback from actual retrieved chunks
        bullets = []
        for idx, c in enumerate(chunks[:3], start=1):
            page_lbl = f"Page {c['page_number']}" if c["page_number"] else "Doc"
            clean_excerpt = " ".join(c["content"].split())
            bullets.append(f"{idx}. **{c['filename']} ({page_lbl})**: {clean_excerpt[:420]}")

        if lang == "hi":
            header = (
                "आपके अपलोड किए गए स्टडी मटेरियल से प्राप्त मुख्य बिंदु (Local Extractive RAG — पूर्ण हिंदी अनुवाद व व्याख्या के लिए .env में GEMINI_API_KEY या OPENAI_API_KEY सेट करें):"
            )
        else:
            mode_title = {
                "summarize": "Summary from your uploaded notes",
                "step_by_step": "Step-by-step passages from your uploaded notes",
                "important_questions": "Key study checkpoints from your uploaded notes",
                "examples": "Relevant examples & excerpts from your uploaded notes",
            }.get(action_mode, "Answer grounded in your uploaded study materials")
            header = f"**{mode_title}** *(Local Extractive Mode — configure an LLM API key in `.env` for synthesized tutoring)*:"

        answer_text = header + "\n\n" + "\n\n".join(bullets)

    assistant_msg = TutorMessage(
        conversation_id=conv.id,
        user_id=user_id,
        role="assistant",
        content=answer_text,
        citations=citations,
        grounded=True,
        generation_mode=generation_mode,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(conv)
    db.refresh(user_msg)
    db.refresh(assistant_msg)
    return conv, user_msg, assistant_msg
