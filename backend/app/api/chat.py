from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sse_starlette.sse import EventSourceResponse

from app.core.rag import stream_answer
from app.db.database import SessionLocal, get_db
from app.db.models import Conversation, Message, utcnow
from app.schemas import ChatRequest

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("")
async def chat(payload: ChatRequest, db: AsyncSession = Depends(get_db)) -> EventSourceResponse:
    result = await db.execute(
        select(Conversation)
        .where(Conversation.id == payload.conversation_id)
        .options(selectinload(Conversation.messages))
    )
    convo = result.scalar_one_or_none()
    if not convo:
        raise HTTPException(status_code=404, detail="Conversation not found")

    history: list[tuple[str, str]] = [(m.role, m.content) for m in convo.messages]

    # Persist user message immediately.
    user_msg = Message(conversation_id=convo.id, role="user", content=payload.message)
    db.add(user_msg)
    # Auto-title from the first user message.
    if convo.title == "New chat":
        convo.title = payload.message.strip().splitlines()[0][:80] or "New chat"
    await db.commit()

    conversation_id = convo.id
    question = payload.message
    document_ids = payload.document_ids or None

    async def event_generator():
        collected: list[str] = []
        sources_payload = "[]"
        try:
            async for event_type, data in stream_answer(
                question, document_ids=document_ids, history=history
            ):
                if event_type == "sources":
                    sources_payload = data
                    yield {"event": "sources", "data": data}
                elif event_type == "token":
                    collected.append(data)
                    yield {"event": "token", "data": data}
                elif event_type == "error":
                    yield {"event": "error", "data": data}
                    return
                elif event_type == "done":
                    yield {"event": "done", "data": ""}
        finally:
            full = "".join(collected).strip()
            if full:
                async with SessionLocal() as db2:
                    assistant_msg = Message(
                        conversation_id=conversation_id,
                        role="assistant",
                        content=full,
                        sources_json=sources_payload,
                    )
                    db2.add(assistant_msg)
                    convo2 = await db2.get(Conversation, conversation_id)
                    if convo2 is not None:
                        convo2.updated_at = utcnow()
                    await db2.commit()

    return EventSourceResponse(event_generator())
