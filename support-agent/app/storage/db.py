from __future__ import annotations

from threading import Lock

from app.core.models import SessionRecord


class SessionDB:
    def __init__(self) -> None:
        self._lock = Lock()
        self._sessions: dict[str, SessionRecord] = {}

    def create_session(self) -> SessionRecord:
        with self._lock:
            session = SessionRecord()
            self._sessions[session.session_id] = session
            return session

    def get_session(self, session_id: str) -> SessionRecord | None:
        with self._lock:
            return self._sessions.get(session_id)

    def save_session(self, session: SessionRecord) -> None:
        with self._lock:
            self._sessions[session.session_id] = session


session_db = SessionDB()
