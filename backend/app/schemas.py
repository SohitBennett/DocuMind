from datetime import datetime

from pydantic import BaseModel, Field


class DocumentOut(BaseModel):
    id: str
    filename: str
    size_bytes: int
    num_pages: int
    num_chunks: int
    status: str
    error: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationCreate(BaseModel):
    title: str | None = None


class ConversationOut(BaseModel):
    id: str
    title: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SourceChunk(BaseModel):
    document_id: str
    filename: str
    page: int | None = None
    snippet: str


class MessageOut(BaseModel):
    id: int
    role: str
    content: str
    sources: list[SourceChunk] = Field(default_factory=list)
    created_at: datetime


class ChatRequest(BaseModel):
    conversation_id: str
    message: str
    document_ids: list[str] = Field(
        default_factory=list,
        description="Restrict retrieval to these documents. Empty = all documents.",
    )
