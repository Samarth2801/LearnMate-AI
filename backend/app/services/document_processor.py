import io
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional, Tuple
import httpx
from docx import Document as DocxDocument
from PIL import Image
from pptx import Presentation
from pypdf import PdfReader
from app.config import settings
from app.services.ai_provider import extract_text_from_image

ALLOWED_EXTENSIONS = {"pdf", "docx", "ppt", "pptx", "txt", "jpg", "jpeg", "png"}


@dataclass
class PageText:
    page_number: int
    text: str


@dataclass
class ExtractionResult:
    pages: List[PageText]
    full_text: str
    page_count: int
    status: str  # completed | partial | failed
    error: Optional[str] = None


def normalize_file_type(filename: str) -> str:
    ext = Path(filename).suffix.lower().lstrip(".")
    if ext == "jpeg":
        return "jpg"
    return ext


def validate_file(filename: str, size_bytes: int) -> str:
    ext = Path(filename).suffix.lower().lstrip(".")
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file type '.{ext}'. Allowed formats: PDF, DOCX, PPT, PPTX, TXT, JPG, PNG."
        )
    max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
    if size_bytes > max_bytes:
        raise ValueError(f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_MB} MB.")
    if size_bytes == 0:
        raise ValueError("Uploaded file is empty.")
    return "jpg" if ext == "jpeg" else ext


async def save_uploaded_file(user_id: str, original_filename: str, content: bytes) -> Tuple[str, str, str]:
    """Save file to Supabase Storage if configured, otherwise local uploads directory.
    Returns (stored_filename, storage_path, storage_backend).
    """
    ext = Path(original_filename).suffix.lower()
    stored_filename = f"{uuid.uuid4().hex}{ext}"

    if settings.SUPABASE_URL and settings.SUPABASE_SERVICE_KEY:
        object_path = f"{user_id}/{stored_filename}"
        upload_url = (
            f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/"
            f"{settings.SUPABASE_STORAGE_BUCKET}/{object_path}"
        )
        headers = {
            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_KEY}",
            "apikey": settings.SUPABASE_SERVICE_KEY,
            "Content-Type": "application/octet-stream",
            "x-upsert": "true",
        }
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(upload_url, headers=headers, content=content)
                resp.raise_for_status()
            return stored_filename, object_path, "supabase"
        except Exception:
            # Fall back to local disk only if Supabase storage request fails? No: also persist locally if local path needed,
            # or re-raise? Let's save locally as well if Supabase fails? Actually better to raise or log clearly.
            # Let's store locally only when Supabase isn't configured; if configured and fails, raise error transparently.
            raise RuntimeError("Failed to upload file to Supabase Storage. Check SUPABASE_URL, SUPABASE_SERVICE_KEY, and bucket permissions.")

    user_dir = settings.upload_path / user_id
    user_dir.mkdir(parents=True, exist_ok=True)
    dest = user_dir / stored_filename
    dest.write_bytes(content)
    return stored_filename, str(dest), "local"


def delete_stored_file(storage_path: str, storage_backend: str) -> None:
    if storage_backend == "local":
        try:
            Path(storage_path).unlink(missing_ok=True)
        except Exception:
            pass
    elif storage_backend == "supabase" and settings.SUPABASE_URL and settings.SUPABASE_SERVICE_KEY:
        try:
            url = (
                f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/"
                f"{settings.SUPABASE_STORAGE_BUCKET}/{storage_path}"
            )
            headers = {
                "Authorization": f"Bearer {settings.SUPABASE_SERVICE_KEY}",
                "apikey": settings.SUPABASE_SERVICE_KEY,
            }
            httpx.delete(url, headers=headers, timeout=15.0)
        except Exception:
            pass


async def extract_document_text(file_type: str, content: bytes) -> ExtractionResult:
    try:
        if file_type == "pdf":
            reader = PdfReader(io.BytesIO(content))
            pages: List[PageText] = []
            for idx, page in enumerate(reader.pages, start=1):
                txt = (page.extract_text() or "").strip()
                if txt:
                    pages.append(PageText(page_number=idx, text=txt))
            full_text = "\n\n".join(f"[Page {p.page_number}]\n{p.text}" for p in pages)
            page_count = max(len(reader.pages), 1)
            if not full_text:
                return ExtractionResult(
                    pages=[],
                    full_text="",
                    page_count=page_count,
                    status="partial",
                    error="PDF contains no selectable text (it may be scanned images).",
                )
            return ExtractionResult(pages=pages, full_text=full_text, page_count=page_count, status="completed")

        if file_type == "docx":
            doc = DocxDocument(io.BytesIO(content))
            parts: List[str] = []
            for para in doc.paragraphs:
                if para.text.strip():
                    parts.append(para.text.strip())
            for table in doc.tables:
                for row in table.rows:
                    row_vals = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                    if row_vals:
                        parts.append(" | ".join(row_vals))
            full_text = "\n".join(parts)
            # Estimate virtual pages (~45 lines per page)
            lines = full_text.splitlines()
            pages = []
            for i in range(0, max(len(lines), 1), 45):
                chunk = "\n".join(lines[i : i + 45]).strip()
                if chunk:
                    pages.append(PageText(page_number=(i // 45) + 1, text=chunk))
            return ExtractionResult(
                pages=pages,
                full_text=full_text,
                page_count=max(len(pages), 1),
                status="completed" if full_text else "partial",
                error=None if full_text else "DOCX file contained no readable text.",
            )

        if file_type in ("pptx", "ppt"):
            if file_type == "ppt":
                # Legacy binary .ppt isn't supported by python-pptx directly; try python-pptx first, else report clearly
                try:
                    prs = Presentation(io.BytesIO(content))
                except Exception:
                    return ExtractionResult(
                        pages=[],
                        full_text="",
                        page_count=1,
                        status="failed",
                        error="Legacy binary .ppt format cannot be parsed directly in Python. Please save/export as .pptx or .pdf.",
                    )
            else:
                prs = Presentation(io.BytesIO(content))
            pages = []
            for idx, slide in enumerate(prs.slides, start=1):
                slide_lines: List[str] = []
                for shape in slide.shapes:
                    if shape.has_text_frame:
                        for para in shape.text_frame.paragraphs:
                            t = para.text.strip()
                            if t:
                                slide_lines.append(t)
                    if shape.has_table:
                        for row in shape.table.rows:
                            vals = [c.text.strip() for c in row.cells if c.text.strip()]
                            if vals:
                                slide_lines.append(" | ".join(vals))
                if slide_lines:
                    pages.append(PageText(page_number=idx, text="\n".join(slide_lines)))
            full_text = "\n\n".join(f"[Slide {p.page_number}]\n{p.text}" for p in pages)
            return ExtractionResult(
                pages=pages,
                full_text=full_text,
                page_count=max(len(prs.slides), 1),
                status="completed" if full_text else "partial",
                error=None if full_text else "Presentation contained no readable slide text.",
            )

        if file_type == "txt":
            text = content.decode("utf-8", errors="replace").strip()
            lines = text.splitlines()
            pages = []
            for i in range(0, max(len(lines), 1), 50):
                chunk = "\n".join(lines[i : i + 50]).strip()
                if chunk:
                    pages.append(PageText(page_number=(i // 50) + 1, text=chunk))
            return ExtractionResult(
                pages=pages,
                full_text=text,
                page_count=max(len(pages), 1),
                status="completed" if text else "partial",
                error=None if text else "Text file is empty.",
            )

        if file_type in ("jpg", "png"):
            # Verify valid image first
            img = Image.open(io.BytesIO(content))
            img.verify()
            mime = "image/png" if file_type == "png" else "image/jpeg"
            text, err = await extract_text_from_image(content, mime)
            if text:
                return ExtractionResult(
                    pages=[PageText(page_number=1, text=text)],
                    full_text=text,
                    page_count=1,
                    status="completed",
                )
            return ExtractionResult(
                pages=[],
                full_text="",
                page_count=1,
                status="partial",
                error=err,
            )

        return ExtractionResult(pages=[], full_text="", page_count=1, status="failed", error="Unsupported file format.")
    except Exception as exc:
        return ExtractionResult(pages=[], full_text="", page_count=1, status="failed", error=str(exc))
