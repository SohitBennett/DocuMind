from functools import lru_cache

from langchain_chroma import Chroma
from langchain_core.documents import Document as LCDocument

from app.config import get_settings
from app.core.embeddings import get_embeddings

COLLECTION_NAME = "documind"


@lru_cache
def get_vectorstore() -> Chroma:
    settings = get_settings()
    return Chroma(
        collection_name=COLLECTION_NAME,
        embedding_function=get_embeddings(),
        persist_directory=settings.chroma_dir,
    )


def add_chunks(chunks: list[LCDocument]) -> int:
    if not chunks:
        return 0
    vs = get_vectorstore()
    vs.add_documents(chunks)
    return len(chunks)


def delete_document(document_id: str) -> None:
    vs = get_vectorstore()
    vs.delete(where={"document_id": document_id})


def similarity_search(
    query: str, k: int, document_ids: list[str] | None = None
) -> list[LCDocument]:
    vs = get_vectorstore()
    where: dict | None = None
    if document_ids:
        where = (
            {"document_id": document_ids[0]}
            if len(document_ids) == 1
            else {"document_id": {"$in": document_ids}}
        )
    return vs.similarity_search(query, k=k, filter=where)
