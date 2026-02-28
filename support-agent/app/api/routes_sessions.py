from fastapi import APIRouter

from app.core.models import SessionCreateResponse
from app.storage.db import session_db

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.post("", response_model=SessionCreateResponse)
def create_session() -> SessionCreateResponse:
    session = session_db.create_session()
    return SessionCreateResponse(session_id=session.session_id)
