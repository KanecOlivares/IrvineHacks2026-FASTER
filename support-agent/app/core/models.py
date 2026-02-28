from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, Field

from app.core.state import SessionState


class MessageIn(BaseModel):
    message: str


class SessionCreateResponse(BaseModel):
    session_id: str


class FileRecord(BaseModel):
    file_id: str
    filename: str
    path: str
    content_type: str | None = None
    uploaded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SessionRecord(BaseModel):
    session_id: str = Field(default_factory=lambda: str(uuid4()))
    intent: str | None = None
    state: SessionState = SessionState.WAITING_FOR_QUERY
    slots: dict[str, Any] = Field(default_factory=dict)
    uploaded_files: list[FileRecord] = Field(default_factory=list)
    messages: list[dict[str, str]] = Field(default_factory=list)
    last_response: dict[str, Any] | None = None


class MessageResponse(BaseModel):
    reply_text: str
    state: SessionState
    intent: str | None
    missing_slots: list[str] = Field(default_factory=list)
    risk: dict[str, Any] | None = None
    issues: list[dict[str, Any]] = Field(default_factory=list)
    safety_warning: str | None = None


class UploadResponse(BaseModel):
    file_id: str
    state: SessionState
