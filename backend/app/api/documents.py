import asyncio
import uuid
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.core.loader import load_pdf_pages, split_documents
from app.core.vectorstore import add_chunks, delete_document
from app.db.database import SessionLocal, get_db
from app.db.models import Document, DocumentStatus
from app.schemas import DocumentOut

router = APIRouter(prefix="/api/documents", tags=["documents"])


@router.get("", response_model=list[DocumentOut])
async def list_documents(db: AsyncSession = Depends(get_db)) -> list[Document]:
    result = await db.execute(select(Document).order_by(Document.created_at.desc()))
    return list(result.scalars().all())


@router.post("", response_model=DocumentOut, status_code=status.HTTP_202_ACCEPTED)
async def upload_document(
    background: BackgroundTasks,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
) -> Document:
    settings = get_settings()

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only .pdf files are supported")

    doc_id = str(uuid.uuid4())
    safe_name = Path(file.filename).name
    dest = Path(settings.upload_dir) / f"{doc_id}__{safe_name}"

    # Stream upload to disk and enforce max size.
    max_bytes = settings.max_upload_mb * 1024 * 1024
    total = 0
    with dest.open("wb") as out:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > max_bytes:
                out.close()
                dest.unlink(missing_ok=True)
                raise HTTPException(
                    status_code=413,
                    detail=f"File exceeds max upload size ({settings.max_upload_mb} MB)",
                )
            out.write(chunk)

    doc = Document(
        id=doc_id,
        filename=safe_name,
        file_path=str(dest),
        size_bytes=total,
        status=DocumentStatus.PENDING.value,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)

    background.add_task(_ingest_document, doc_id)
    return doc


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document_route(document_id: str, db: AsyncSession = Depends(get_db)) -> None:
    doc = await db.get(Document, document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    try:
        delete_document(document_id)
    except Exception:
        pass

    try:
        Path(doc.file_path).unlink(missing_ok=True)
    except Exception:
        pass

    await db.delete(doc)
    await db.commit()


async def _ingest_document(document_id: str) -> None:
    """Background task: parse, chunk, embed, and store a PDF."""
    async with SessionLocal() as db:
        doc = await db.get(Document, document_id)
        if not doc:
            return
        doc.status = DocumentStatus.PROCESSING.value
        await db.commit()

        try:
            pages, page_count = await asyncio.to_thread(load_pdf_pages, doc.file_path)
            chunks = split_documents(pages, document_id=doc.id, filename=doc.filename)
            n = await asyncio.to_thread(add_chunks, chunks)

            doc.num_pages = page_count
            doc.num_chunks = n
            doc.status = DocumentStatus.READY.value
            doc.error = None
        except Exception as exc:
            doc.status = DocumentStatus.FAILED.value
            doc.error = str(exc)[:500]
        finally:
            await db.commit()
