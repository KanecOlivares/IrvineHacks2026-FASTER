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
    # Exact trigger phrase support from spec.
    if any(phrase in text for phrase in TRIGGER_PHRASES):
        return Intent.ANALYZE_DEED_TITLE_RISK

    # Minimal phrase-variant handling so common wording still maps
    # to the single supported intent.
    has_insurance = "insurance" in text
    has_high = "high" in text or "expensive" in text
    has_title_risk = "title" in text and "risk" in text
    has_safety = "safe" in text
    has_quitclaim = "quitclaim" in text

    if (has_insurance and has_high) or has_title_risk or has_safety or has_quitclaim:
        return Intent.ANALYZE_DEED_TITLE_RISK
    return None


def required_slots(intent: Intent | None) -> tuple[str, ...]:
    if intent is None:
        return tuple()
    return REQUIRED_SLOTS.get(intent, tuple())
