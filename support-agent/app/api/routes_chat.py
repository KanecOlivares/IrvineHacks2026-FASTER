from fastapi import APIRouter, HTTPException

from app.core.models import MessageIn, MessageResponse
from app.core.orchestrator import orchestrator
from app.storage.db import session_db

router = APIRouter(prefix="/sessions", tags=["chat"])


@router.post("/{session_id}/message", response_model=MessageResponse)
async def post_message(session_id: str, payload: MessageIn) -> MessageResponse:
    session = session_db.get_session(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    response = await orchestrator.handle_message(session, payload.message)
    session_db.save_session(session)
    return response
