from pathlib import Path

import fitz  # PyMuPDF
from langchain_core.documents import Document as LCDocument
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.config import get_settings


def load_pdf_pages(file_path: str) -> tuple[list[LCDocument], int]:
    """Read a PDF and return one LangChain Document per page plus the page count."""
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(file_path)

    docs: list[LCDocument] = []
    with fitz.open(file_path) as pdf:
        for i, page in enumerate(pdf):
            text = page.get_text("text") or ""
            text = text.strip()
            if not text:
                continue
            docs.append(
                LCDocument(
                    page_content=text,
                    metadata={"source": path.name, "page": i + 1},
                )
            )
        page_count = pdf.page_count
    return docs, page_count


def split_documents(
    docs: list[LCDocument], document_id: str, filename: str
) -> list[LCDocument]:
    settings = get_settings()
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    chunks = splitter.split_documents(docs)
    for chunk in chunks:
        chunk.metadata["document_id"] = document_id
        chunk.metadata["filename"] = filename
    return chunks
