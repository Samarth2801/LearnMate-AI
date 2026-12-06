import mimetypes
from pathlib import Path
from typing import List, Optional
import httpx
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.config import settings
from app.database import get_db
from app.models import Subject, UploadedDocument, User
from app.schemas import DocumentAssociateRequest, DocumentDetailOut, DocumentOut
from app.services.document_processor import (
    delete_stored_file,
    extract_document_text,
    save_uploaded_file,
    validate_file,
)
from app.services.vector_store import index_document_chunks

router = APIRouter(prefix="/api/documents", tags=["Study Materials"])


def _to_doc_out(db: Session, d: UploadedDocument) -> DocumentOut:
    subj_name = None
    if d.subject_id:
        subj = db.query(Subject).filter(Subject.id == d.subject_id).first()
        subj_name = subj.name if subj else None
    preview = d.extracted_text[:300] + ("..." if len(d.extracted_text) > 300 else "")
    return DocumentOut(
        id=d.id,
        subject_id=d.subject_id,
        subject_name=subj_name,
        filename=d.filename,
        original_filename=d.original_filename,
        file_type=d.file_type,
        doc_category=d.doc_category,
        file_size_bytes=d.file_size_bytes,
        storage_backend=d.storage_backend,
        page_count=d.page_count,
        extraction_status=d.extraction_status,
        extraction_error=d.extraction_error,
        chunk_count=d.chunk_count,
        text_preview=preview,
        created_at=d.created_at,
    )


@router.get("", response_model=List[DocumentOut])
def list_documents(
    subject_id: Optional[str] = None,
    doc_category: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(UploadedDocument).filter(UploadedDocument.user_id == current_user.id)
    if subject_id:
        q = q.filter(UploadedDocument.subject_id == subject_id)
    if doc_category:
        q = q.filter(UploadedDocument.doc_category == doc_category)
    docs = q.order_by(UploadedDocument.created_at.desc()).all()
    return [_to_doc_out(db, d) for d in docs]


@router.post("/upload", response_model=List[DocumentOut], status_code=status.HTTP_201_CREATED)
async def upload_documents(
    files: List[UploadFile] = File(...),
    subject_id: Optional[str] = Form(default=None),
    doc_category: str = Form(default="notes"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if subject_id:
        subj = db.query(Subject).filter(Subject.id == subject_id, Subject.user_id == current_user.id).first()
        if not subj:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected subject not found.")

    category = doc_category if doc_category in ("syllabus", "notes", "reference") else "notes"
    uploaded: List[DocumentOut] = []

    for f in files:
        raw_bytes = await f.read()
        orig_name = f.filename or "document.txt"
        try:
            file_type = validate_file(orig_name, len(raw_bytes))
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"{orig_name}: {exc}")

        try:
            stored_name, storage_path, backend = await save_uploaded_file(current_user.id, orig_name, raw_bytes)
        except RuntimeError as exc:
            raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))

        extraction = await extract_document_text(file_type, raw_bytes)

        doc = UploadedDocument(
            user_id=current_user.id,
            subject_id=subject_id or None,
            filename=stored_name,
            original_filename=orig_name,
            file_type=file_type,
            doc_category=category,
            file_size_bytes=len(raw_bytes),
            storage_path=storage_path,
            storage_backend=backend,
            page_count=extraction.page_count,
            extracted_text=extraction.full_text,
            extraction_status=extraction.status,
            extraction_error=extraction.error,
            chunk_count=0,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)

        if extraction.pages:
            await index_document_chunks(db, doc, extraction.pages)
            db.refresh(doc)

        uploaded.append(_to_doc_out(db, doc))

    return uploaded


@router.get("/{doc_id}", response_model=DocumentDetailOut)
def get_document(
    doc_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(UploadedDocument).filter(
        UploadedDocument.id == doc_id, UploadedDocument.user_id == current_user.id
    ).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    base = _to_doc_out(db, doc)
    return DocumentDetailOut(**base.model_dump(), extracted_text=doc.extracted_text)


@router.get("/{doc_id}/file")
async def download_or_preview_file(
    doc_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(UploadedDocument).filter(
        UploadedDocument.id == doc_id, UploadedDocument.user_id == current_user.id
    ).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    if doc.storage_backend == "supabase":
        if not (settings.SUPABASE_URL and settings.SUPABASE_SERVICE_KEY):
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Supabase Storage credentials are not configured.",
            )
        download_url = (
            f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/"
            f"{settings.SUPABASE_STORAGE_BUCKET}/{doc.storage_path}"
        )
        headers = {
            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_KEY}",
            "apikey": settings.SUPABASE_SERVICE_KEY,
        }
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.get(download_url, headers=headers)
                resp.raise_for_status()
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to retrieve file from Supabase Storage.",
            )
        media_type = mimetypes.guess_type(doc.original_filename)[0] or "application/octet-stream"
        safe_name = doc.original_filename.replace('"', "")
        return Response(
            content=resp.content,
            media_type=media_type,
            headers={"Content-Disposition": f'inline; filename="{safe_name}"'},
        )
    if doc.storage_backend != "local":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported storage backend.")
    p = Path(doc.storage_path)
    if not p.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stored file missing on disk.")
    return FileResponse(path=str(p), filename=doc.original_filename)


@router.patch("/{doc_id}", response_model=DocumentOut)
def update_document_metadata(
    doc_id: str,
    payload: DocumentAssociateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(UploadedDocument).filter(
        UploadedDocument.id == doc_id, UploadedDocument.user_id == current_user.id
    ).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    if payload.subject_id is not None:
        if payload.subject_id:
            subj = db.query(Subject).filter(Subject.id == payload.subject_id, Subject.user_id == current_user.id).first()
            if not subj:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found.")
            doc.subject_id = subj.id
        else:
            doc.subject_id = None
        # Keep chunk subject_id in sync
        for ch in doc.chunks:
            ch.subject_id = doc.subject_id
    if payload.doc_category in ("syllabus", "notes", "reference"):
        doc.doc_category = payload.doc_category
    db.commit()
    db.refresh(doc)
    return _to_doc_out(db, doc)


@router.put("/{doc_id}/replace", response_model=DocumentOut)
async def replace_document(
    doc_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(UploadedDocument).filter(
        UploadedDocument.id == doc_id, UploadedDocument.user_id == current_user.id
    ).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    raw_bytes = await file.read()
    orig_name = file.filename or doc.original_filename
    try:
        file_type = validate_file(orig_name, len(raw_bytes))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    delete_stored_file(doc.storage_path, doc.storage_backend)
    stored_name, storage_path, backend = await save_uploaded_file(current_user.id, orig_name, raw_bytes)
    extraction = await extract_document_text(file_type, raw_bytes)

    doc.filename = stored_name
    doc.original_filename = orig_name
    doc.file_type = file_type
    doc.file_size_bytes = len(raw_bytes)
    doc.storage_path = storage_path
    doc.storage_backend = backend
    doc.page_count = extraction.page_count
    doc.extracted_text = extraction.full_text
    doc.extraction_status = extraction.status
    doc.extraction_error = extraction.error
    db.commit()

    await index_document_chunks(db, doc, extraction.pages)
    db.refresh(doc)
    return _to_doc_out(db, doc)


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    doc_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(UploadedDocument).filter(
        UploadedDocument.id == doc_id, UploadedDocument.user_id == current_user.id
    ).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    delete_stored_file(doc.storage_path, doc.storage_backend)
    db.delete(doc)
    db.commit()
