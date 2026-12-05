import math
import re
from typing import Dict, List, Optional, Tuple
import numpy as np
from sqlalchemy.orm import Session
from app.models import DocumentChunk, UploadedDocument
from app.services.ai_provider import embed_texts
from app.services.document_processor import PageText

TOKEN_RE = re.compile(r"[a-zA-Z0-9\u0900-\u097F]{2,}")

STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
    "what", "when", "where", "which", "who", "whom", "whose", "why", "how",
    "can", "could", "would", "should", "will", "shall", "have", "has", "had",
    "not", "but", "into", "onto", "about", "than", "then", "there", "their",
    "they", "them", "these", "those", "your", "you", "our", "out", "use",
    "using", "used", "explain", "describe", "define", "tell", "give", "me",
    "is", "in", "on", "at", "to", "of", "by", "an", "as", "or", "it", "be",
}


def chunk_pages(pages: List[PageText], max_chars: int = 900, overlap: int = 140) -> List[Tuple[Optional[int], str]]:
    """Split extracted pages into overlapping semantic chunks preserving page numbers."""
    chunks: List[Tuple[Optional[int], str]] = []
    for page in pages:
        text = re.sub(r"\s+\n", "\n", page.text).strip()
        if not text:
            continue
        if len(text) <= max_chars:
            chunks.append((page.page_number, text))
            continue

        start = 0
        while start < len(text):
            end = min(start + max_chars, len(text))
            # Try breaking at sentence/newline boundary
            if end < len(text):
                split_nl = text.rfind("\n", start + max_chars // 2, end)
                split_dot = text.rfind(". ", start + max_chars // 2, end)
                best = max(split_nl, split_dot)
                if best > start + 100:
                    end = best + 1
            piece = text[start:end].strip()
            if piece:
                chunks.append((page.page_number, piece))
            if end >= len(text):
                break
            start = max(end - overlap, start + 1)
    return chunks


async def index_document_chunks(
    db: Session,
    document: UploadedDocument,
    pages: List[PageText],
) -> int:
    """Create DocumentChunk records with embeddings (when configured) and store them in DB."""
    db.query(DocumentChunk).filter(DocumentChunk.document_id == document.id).delete()

    raw_chunks = chunk_pages(pages)
    if not raw_chunks:
        document.chunk_count = 0
        db.commit()
        return 0

    texts = [c[1] for c in raw_chunks]
    vectors = await embed_texts(texts)

    for idx, (page_num, text) in enumerate(raw_chunks):
        emb = vectors[idx] if vectors and idx < len(vectors) else None
        db.add(
            DocumentChunk(
                user_id=document.user_id,
                document_id=document.id,
                subject_id=document.subject_id,
                chunk_index=idx,
                page_number=page_num,
                content=text,
                embedding=emb,
                token_estimate=max(len(text) // 4, 1),
            )
        )
    document.chunk_count = len(raw_chunks)
    db.commit()
    return len(raw_chunks)


def _tokenize(text: str) -> List[str]:
    return [t.lower() for t in TOKEN_RE.findall(text) if t.lower() not in STOPWORDS]


def _cosine_dense(a: List[float], b: List[float]) -> float:
    va = np.asarray(a, dtype=np.float32)
    vb = np.asarray(b, dtype=np.float32)
    na = float(np.linalg.norm(va))
    nb = float(np.linalg.norm(vb))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return float(np.dot(va, vb) / (na * nb))


def _tfidf_scores(query: str, docs: List[str]) -> List[float]:
    """Compute BM25/TF-IDF cosine relevance across candidate chunks for grounded local retrieval."""
    q_tokens = _tokenize(query)
    if not q_tokens or not docs:
        return [0.0] * len(docs)

    doc_tokens_list = [_tokenize(d) for d in docs]
    n_docs = len(docs)
    df: Dict[str, int] = {}
    for tokens in doc_tokens_list:
        for tok in set(tokens):
            df[tok] = df.get(tok, 0) + 1

    idf = {tok: math.log((n_docs + 1.0) / (df.get(tok, 0) + 1.0)) + 1.0 for tok in set(q_tokens)}
    q_tf: Dict[str, float] = {}
    for tok in q_tokens:
        q_tf[tok] = q_tf.get(tok, 0.0) + 1.0
    q_vec = {tok: tf * idf[tok] for tok, tf in q_tf.items()}
    q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0

    scores: List[float] = []
    q_lower = query.lower().strip()
    for idx, tokens in enumerate(doc_tokens_list):
        if not tokens:
            scores.append(0.0)
            continue
        tf_map: Dict[str, int] = {}
        for t in tokens:
            tf_map[t] = tf_map.get(t, 0) + 1
        doc_len = max(len(tokens), 1)
        dot = 0.0
        d_sq = 0.0
        for tok, q_w in q_vec.items():
            tf = tf_map.get(tok, 0)
            if tf > 0:
                d_w = (1.0 + math.log(tf)) * idf[tok]
                dot += q_w * d_w
                d_sq += d_w * d_w
        # Also include full document norm approximation for fair ranking
        norm_denom = q_norm * (math.sqrt(d_sq) if d_sq > 0 else 1.0) * math.sqrt(max(doc_len / 40.0, 1.0))
        sim = dot / norm_denom if dot > 0 else 0.0
        # Slight boost for exact multi-word phrase match
        if len(q_lower) >= 6 and q_lower in docs[idx].lower():
            sim = min(1.0, sim + 0.25)
        scores.append(round(float(sim), 4))
    return scores


async def retrieve_relevant_chunks(
    db: Session,
    user_id: str,
    query: str,
    subject_id: Optional[str] = None,
    document_id: Optional[str] = None,
    top_k: int = 5,
    min_score: float = 0.08,
) -> List[Dict]:
    q = (
        db.query(DocumentChunk, UploadedDocument)
        .join(UploadedDocument, DocumentChunk.document_id == UploadedDocument.id)
        .filter(DocumentChunk.user_id == user_id)
    )
    if subject_id:
        q = q.filter(DocumentChunk.subject_id == subject_id)
    if document_id:
        q = q.filter(DocumentChunk.document_id == document_id)

    rows = q.all()
    if not rows:
        return []

    chunks = [r[0] for r in rows]
    docs_map = {r[0].id: r[1] for r in rows}

    # Check if dense embeddings exist and can embed query
    has_dense = all(c.embedding is not None for c in chunks)
    dense_scores: Optional[List[float]] = None
    if has_dense:
        q_embs = await embed_texts([query])
        if q_embs and len(q_embs) == 1 and len(q_embs[0]) > 0:
            q_vec = q_embs[0]
            dense_scores = [_cosine_dense(q_vec, c.embedding) for c in chunks]

    lexical_scores = _tfidf_scores(query, [c.content for c in chunks])

    scored: List[Tuple[float, DocumentChunk]] = []
    for idx, chunk in enumerate(chunks):
        if dense_scores is not None:
            score = 0.7 * dense_scores[idx] + 0.3 * lexical_scores[idx]
        else:
            score = lexical_scores[idx]
        if score >= min_score:
            scored.append((score, chunk))

    scored.sort(key=lambda x: x[0], reverse=True)
    results = []
    for score, chunk in scored[:top_k]:
        doc = docs_map[chunk.id]
        results.append(
            {
                "chunk_id": chunk.id,
                "document_id": doc.id,
                "filename": doc.original_filename,
                "page_number": chunk.page_number,
                "content": chunk.content,
                "excerpt": chunk.content[:280] + ("..." if len(chunk.content) > 280 else ""),
                "score": round(float(score), 4),
            }
        )
    return results
