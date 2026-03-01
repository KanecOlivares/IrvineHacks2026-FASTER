from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.models import UploadResponse
from app.core.state import SessionState
from app.storage.db import session_db
from app.storage.file_storage import file_storage

router = APIRouter(prefix="/sessions", tags=["uploads"])


@router.post("/{session_id}/upload", response_model=UploadResponse)
async def upload_document(session_id: str, file: UploadFile = File(...)) -> UploadResponse:
    session = session_db.get_session(session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Session not found")

    saved = await file_storage.save_upload(file)
    session.uploaded_files.append(saved)

    # Bind deed slot when relevant intent has been selected.
    if session.intent == "ANALYZE_DEED_TITLE_RISK":
        session.slots["deed_document"] = saved.file_id

    if session.intent is None:
        session.state = SessionState.WAITING_FOR_QUERY
    elif not session.slots.get("deed_document"):
        session.state = SessionState.WAITING_FOR_DOCS
    else:
        session.state = SessionState.PROCESSING

    session_db.save_session(session)

    return UploadResponse(file_id=saved.file_id, state=session.state)
