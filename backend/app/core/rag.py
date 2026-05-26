from collections.abc import AsyncIterator
from dataclasses import dataclass

from langchain_core.documents import Document as LCDocument
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage

from app.config import get_settings
from app.core.llm import get_llm
from app.core.vectorstore import similarity_search

SYSTEM_PROMPT = """You are DocuMind, a precise document-grounded assistant.

Rules:
1. Answer ONLY using the information in the <context> block below.
2. If the answer is not present in the context, say exactly:
   "I couldn't find that in the provided documents."
3. Cite sources inline using the format [^N] where N is the 1-based index of the source chunk.
4. Do not invent facts, page numbers, or quotes.
5. Be concise and well-structured. Use markdown when helpful (lists, code blocks).
"""

USER_TEMPLATE = """<context>
{context}
</context>

Question: {question}
"""


@dataclass
class RetrievedSource:
    document_id: str
    filename: str
    page: int | None
    snippet: str


def _format_context(docs: list[LCDocument]) -> str:
    parts = []
    for i, d in enumerate(docs, start=1):
        page = d.metadata.get("page")
        fname = d.metadata.get("filename", d.metadata.get("source", "document"))
        header = f"[{i}] {fname}" + (f" (p.{page})" if page else "")
        parts.append(f"{header}\n{d.page_content}")
    return "\n\n---\n\n".join(parts) if parts else "(no context found)"


def _to_sources(docs: list[LCDocument]) -> list[RetrievedSource]:
    out: list[RetrievedSource] = []
    for d in docs:
        snippet = d.page_content.strip().replace("\n", " ")
        if len(snippet) > 280:
            snippet = snippet[:280].rstrip() + "…"
        out.append(
            RetrievedSource(
                document_id=d.metadata.get("document_id", ""),
                filename=d.metadata.get("filename", d.metadata.get("source", "document")),
                page=d.metadata.get("page"),
                snippet=snippet,
            )
        )
    return out


def retrieve(question: str, document_ids: list[str] | None = None) -> list[LCDocument]:
    settings = get_settings()
    return similarity_search(question, k=settings.top_k, document_ids=document_ids)


def build_messages(
    question: str,
    docs: list[LCDocument],
    history: list[tuple[str, str]] | None = None,
) -> list[BaseMessage]:
    messages: list[BaseMessage] = [SystemMessage(content=SYSTEM_PROMPT)]
    if history:
        for role, content in history[-8:]:  # keep last 4 turns
            if role == "user":
                messages.append(HumanMessage(content=content))
            elif role == "assistant":
                messages.append(AIMessage(content=content))
    messages.append(
        HumanMessage(content=USER_TEMPLATE.format(context=_format_context(docs), question=question))
    )
    return messages


async def stream_answer(
    question: str,
    document_ids: list[str] | None = None,
    history: list[tuple[str, str]] | None = None,
) -> AsyncIterator[tuple[str, str]]:
    """Yields (event_type, payload) tuples.

    event_type is one of: "sources", "token", "done", "error".
    """
    try:
        docs = retrieve(question, document_ids=document_ids)
    except Exception as exc:  # pragma: no cover
        yield ("error", f"retrieval failed: {exc}")
        return

    sources = _to_sources(docs)
    import json

    yield (
        "sources",
        json.dumps([s.__dict__ for s in sources]),
    )

    messages = build_messages(question, docs, history=history)
    llm = get_llm()

    try:
        async for chunk in llm.astream(messages):
            text = chunk.content if isinstance(chunk.content, str) else ""
            if text:
                yield ("token", text)
    except Exception as exc:
        yield ("error", f"generation failed: {exc}")
        return

    yield ("done", "")
