from __future__ import annotations

from typing import Any


def normalize_scanner_output(raw_json: dict[str, Any]) -> dict[str, Any]:
    score = float(raw_json.get("score", 0.0) or 0.0)
    flagged_comments = raw_json.get("flagged_comments") or []

    return {
        "risk": {
            "score": score,
            "level": "LOW",
        },
        "summary": str(raw_json.get("summary") or ""),
        "answer": str(raw_json.get("answer") or ""),
        "issues": flagged_comments,
        "safety_warning": raw_json.get("safety_warning"),
    }
