from __future__ import annotations

from typing import Any


def apply_risk_policy(normalized: dict[str, Any]) -> tuple[dict[str, Any], str]:
    score = float(normalized.get("risk", {}).get("score", 0.0) or 0.0)
    safety_warning = normalized.get("safety_warning")

    if safety_warning:
        normalized["risk"]["level"] = "HIGH"
        return normalized, "ESCALATE"

    if score <= 0.5:
        normalized["risk"]["level"] = "HIGH"
        return normalized, "COMPLETE"

    if score <= 0.75:
        normalized["risk"]["level"] = "MEDIUM"
        return normalized, "COMPLETE"

    normalized["risk"]["level"] = "LOW"
    return normalized, "COMPLETE"
