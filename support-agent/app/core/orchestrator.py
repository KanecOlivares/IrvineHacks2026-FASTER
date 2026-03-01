from __future__ import annotations

import os
import time
from typing import Any

from fastapi import HTTPException

from app.clients.doc_scanner_client import DocScannerClient, DocScannerError
from app.core.intents import Intent, detect_intent_detailed, required_slots
from app.core.models import MessageResponse, SessionRecord
from app.core.normalization import normalize_scanner_output
from app.core.risk_policy import apply_risk_policy
from app.core.state import SessionState
from app.utils.logging import get_logger

logger = get_logger("support-agent.orchestrator")


def _missing_slots(session: SessionRecord) -> list[str]:
    req = required_slots(Intent(session.intent) if session.intent else None)
    missing = []
    for slot in req:
        value = session.slots.get(slot)
        if value is None or value == "":
            missing.append(slot)
    return missing


def _reply_for_missing(missing_slots: list[str]) -> str:
    if "deed_document" in missing_slots:
        return "Please upload your deed document so I can analyze title and insurance risk."
    return "Please provide more details so I can continue."


def _resolve_uploaded_file(session: SessionRecord, file_id: str) -> str:
    for item in session.uploaded_files:
        if item.file_id == file_id:
            return item.path
    raise HTTPException(status_code=400, detail="Referenced deed document was not found")


class SupportOrchestrator:
    def __init__(self) -> None:
        self.scanner_client = DocScannerClient(
            base_url=os.getenv("DOC_SCANNER_BASE_URL", "http://localhost:8001"),
            timeout_seconds=int(os.getenv("DOC_SCANNER_TIMEOUT_SECONDS", "45")),
            poll_interval_seconds=float(os.getenv("DOC_SCANNER_POLL_SECONDS", "1")),
        )

    async def handle_message(self, session: SessionRecord, user_message: str) -> MessageResponse:
        session.messages.append({"role": "user", "content": user_message})

        if session.intent is None:
            detection = await detect_intent_detailed(user_message)
            if detection.intent is None:
                logger.info(
                    "intent_detection session_id=%s method=%s confidence=%.2f matched_terms=%s intent=None",
                    session.session_id,
                    detection.method,
                    detection.confidence,
                    detection.matched_terms,
                )
                session.state = SessionState.WAITING_FOR_QUERY
                return MessageResponse(
                    reply_text=(
                        "I can help with deed title and insurance risk review. "
                        "Ask about title risk or why insurance is expensive."
                    ),
                    state=session.state,
                    intent=session.intent,
                    missing_slots=[],
                )
            session.intent = detection.intent.value
            logger.info(
                "intent_detection session_id=%s method=%s confidence=%.2f matched_terms=%s intent=%s",
                session.session_id,
                detection.method,
                detection.confidence,
                detection.matched_terms,
                session.intent,
            )

        session.slots["user_question"] = user_message
        missing_slots = _missing_slots(session)

        if missing_slots:
            session.state = SessionState.WAITING_FOR_DOCS
            logger.info(
                "slot_status session_id=%s intent=%s missing=%s",
                session.session_id,
                session.intent,
                missing_slots,
            )
            return MessageResponse(
                reply_text=_reply_for_missing(missing_slots),
                state=session.state,
                intent=session.intent,
                missing_slots=missing_slots,
            )

        session.state = SessionState.PROCESSING
        start = time.monotonic()

        deed_file_id = str(session.slots["deed_document"])
        deed_path = _resolve_uploaded_file(session, deed_file_id)

        endpoint = f"{self.scanner_client.base_url}/analyze|status|chat"

        try:
            raw = await self.scanner_client.analyze_deed(
                file_path=deed_path,
                user_question=str(session.slots["user_question"]),
            )
            normalized = normalize_scanner_output(raw)
            normalized, policy_status = apply_risk_policy(normalized)

            session.state = SessionState.COMPLETE
            reply_text = normalized["answer"] or normalized["summary"]
            response = MessageResponse(
                reply_text=reply_text,
                state=session.state,
                intent=session.intent,
                missing_slots=[],
                risk=normalized["risk"],
                issues=normalized["issues"],
                safety_warning=normalized["safety_warning"],
            )
            session.last_response = response.model_dump()

            latency_ms = int((time.monotonic() - start) * 1000)
            logger.info(
                "downstream_success session_id=%s intent=%s endpoint=%s latency_ms=%s policy_status=%s",
                session.session_id,
                session.intent,
                endpoint,
                latency_ms,
                policy_status,
            )
            return response

        except DocScannerError as exc:
            latency_ms = int((time.monotonic() - start) * 1000)
            logger.error(
                "downstream_failure session_id=%s intent=%s endpoint=%s latency_ms=%s error=%s",
                session.session_id,
                session.intent,
                endpoint,
                latency_ms,
                str(exc),
            )
            session.state = SessionState.WAITING_FOR_DOCS
            return MessageResponse(
                reply_text=(
                    "I could not complete document analysis right now. "
                    "Please try again shortly."
                ),
                state=session.state,
                intent=session.intent,
                missing_slots=[],
                issues=[],
            )


orchestrator = SupportOrchestrator()
