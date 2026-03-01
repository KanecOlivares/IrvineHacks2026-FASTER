from enum import Enum


class Intent(str, Enum):
    ANALYZE_DEED_TITLE_RISK = "ANALYZE_DEED_TITLE_RISK"
    # PULL UP TRANSACTION 



TRIGGER_PHRASES = (
    "insurance high",
    "title risk",
    "quitclaim",
    "is this safe",
    "why so expensive",
)


REQUIRED_SLOTS = {
    Intent.ANALYZE_DEED_TITLE_RISK: ("user_question", "deed_document"),
}


def detect_intent(message: str) -> Intent | None:
    text = (message or "").lower()
    if any(phrase in text for phrase in TRIGGER_PHRASES):
        return Intent.ANALYZE_DEED_TITLE_RISK
    return None


def required_slots(intent: Intent | None) -> tuple[str, ...]:
    if intent is None:
        return tuple()
    return REQUIRED_SLOTS.get(intent, tuple())
