from __future__ import annotations

import json
import os
import re
from dataclasses import dataclass
from difflib import SequenceMatcher
from enum import Enum
from typing import Any


class Intent(str, Enum):
    ANALYZE_DEED_TITLE_RISK = "ANALYZE_DEED_TITLE_RISK"
    # PULL UP TRANSACTION IVAN's features



TRIGGER_PHRASES = (
    "insurance high",
    "title risk",
    "quitclaim",
    "is this safe",
    "why so expensive",
)

INTENT_KEYWORDS = {
    Intent.ANALYZE_DEED_TITLE_RISK: {
        "insurance": 0.35,
        "title": 0.35,
        "risk": 0.30,
        "quitclaim": 0.40,
        "deed": 0.20,
        "safe": 0.20,
        "expensive": 0.20,
        "high": 0.15,
    },
}

INTENT_PHRASE_BOOSTS = {
    Intent.ANALYZE_DEED_TITLE_RISK: {
        ("insurance", "high"): 0.40,
        ("insurance", "expensive"): 0.40,
        ("title", "risk"): 0.45,
        ("is", "safe"): 0.25,
    },
}

RULE_MATCH_THRESHOLD = 0.55
RULE_HIGH_CONFIDENCE = 0.80

try:
    from openai import AsyncOpenAI
except Exception:  # pragma: no cover - optional dependency path
    AsyncOpenAI = None  # type: ignore[assignment]


@dataclass
class IntentDetection:
    intent: Intent | None
    confidence: float
    method: str
    matched_terms: list[str]


REQUIRED_SLOTS = {
    Intent.ANALYZE_DEED_TITLE_RISK: ("user_question", "deed_document"),
}


def _tokenize(text: str) -> list[str]:
    return re.findall(r"[a-z0-9']+", (text or "").lower())


def _stem(token: str) -> str:
    # Lightweight stemmer to reduce simple variants without external NLP deps.
    for suffix in ("ing", "edly", "edly", "ed", "ly", "es", "s"):
        if len(token) > 4 and token.endswith(suffix):
            return token[: -len(suffix)]
    return token


def _fuzzy_contains(target: str, tokens: set[str], threshold: float = 0.84) -> bool:
    if target in tokens:
        return True
    for tok in tokens:
        if SequenceMatcher(None, target, tok).ratio() >= threshold:
            return True
    return False


def _rule_based_detection(message: str) -> IntentDetection:
    text = (message or "").lower().strip()
    tokens = {_stem(t) for t in _tokenize(text)}

    if not tokens:
        return IntentDetection(intent=None, confidence=0.0, method="rules", matched_terms=[])

    if any(phrase in text for phrase in TRIGGER_PHRASES):
        return IntentDetection(
            intent=Intent.ANALYZE_DEED_TITLE_RISK,
            confidence=0.98,
            method="rules_phrase",
            matched_terms=["trigger_phrase"],
        )

    best_intent: Intent | None = None
    best_score = 0.0
    best_terms: list[str] = []

    for intent, weighted_keywords in INTENT_KEYWORDS.items():
        score = 0.0
        matched_terms: list[str] = []

        for keyword, weight in weighted_keywords.items():
            if _fuzzy_contains(_stem(keyword), tokens):
                score += weight
                matched_terms.append(keyword)

        phrase_boosts = INTENT_PHRASE_BOOSTS.get(intent, {})
        for pair, boost in phrase_boosts.items():
            left, right = _stem(pair[0]), _stem(pair[1])
            if left in tokens and right in tokens:
                score += boost
                matched_terms.append(f"{pair[0]}+{pair[1]}")

        score = min(score, 1.0)
        if score > best_score:
            best_score = score
            best_intent = intent
            best_terms = matched_terms

    if best_score >= RULE_MATCH_THRESHOLD and best_intent is not None:
        return IntentDetection(
            intent=best_intent,
            confidence=best_score,
            method="rules",
            matched_terms=best_terms,
        )

    return IntentDetection(intent=None, confidence=best_score, method="rules", matched_terms=best_terms)


async def _llm_fallback_detection(message: str) -> IntentDetection:
    enabled = os.getenv("INTENT_LLM_FALLBACK_ENABLED", "false").lower() == "true"
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    model = os.getenv("INTENT_LLM_MODEL", "gpt-4o-mini")

    if not enabled or not api_key or AsyncOpenAI is None:
        return IntentDetection(intent=None, confidence=0.0, method="llm_disabled", matched_terms=[])

    client = AsyncOpenAI(api_key=api_key)
    system = (
        "You are an intent classifier for a deterministic support orchestrator. "
        "Classify the user message into exactly one intent from: "
        "ANALYZE_DEED_TITLE_RISK or NONE. "
        "Return strict JSON only with keys: intent, confidence, matched_terms."
    )
    user = f"Message: {message}"

    try:
        response = await client.responses.create(
            model=model,
            temperature=0,
            input=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        )
        raw_text = response.output_text.strip()
        payload: dict[str, Any] = json.loads(raw_text)
        intent_raw = str(payload.get("intent", "NONE")).strip().upper()
        confidence = float(payload.get("confidence", 0.0) or 0.0)
        matched_terms = payload.get("matched_terms") or []

        if intent_raw == Intent.ANALYZE_DEED_TITLE_RISK.value:
            return IntentDetection(
                intent=Intent.ANALYZE_DEED_TITLE_RISK,
                confidence=max(0.0, min(confidence, 1.0)),
                method="llm",
                matched_terms=[str(x) for x in matched_terms][:8],
            )

        return IntentDetection(intent=None, confidence=max(0.0, min(confidence, 1.0)), method="llm", matched_terms=[])
    except Exception:
        return IntentDetection(intent=None, confidence=0.0, method="llm_error", matched_terms=[])


async def detect_intent_detailed(message: str) -> IntentDetection:
    rule = _rule_based_detection(message)
    if rule.intent is not None and rule.confidence >= RULE_HIGH_CONFIDENCE:
        return rule

    llm = await _llm_fallback_detection(message)
    if llm.intent is not None:
        return llm
    return rule


async def detect_intent(message: str) -> Intent | None:
    result = await detect_intent_detailed(message)
    return result.intent


def required_slots(intent: Intent | None) -> tuple[str, ...]:
    if intent is None:
        return tuple()
    return REQUIRED_SLOTS.get(intent, tuple())
