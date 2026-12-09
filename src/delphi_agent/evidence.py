"""Evidence payload helpers shared by the CLI client and tests.

The dashboard (js/dashboard.js) builds the same payload shape in the
browser; this module is the Python-side source of truth for validation.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

__all__ = ["build_evidence_payload", "validate_evidence_item"]


def validate_evidence_item(item: dict[str, Any]) -> dict[str, Any]:
    """Validate one evidence item and return a normalized copy."""
    source_url = str(item.get("source_url", "")).strip()
    parsed = urlparse(source_url)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError(f"证据来源链接无效: {source_url!r}")
    confidence = float(item.get("confidence", 0.5))
    if not 0.0 <= confidence <= 1.0:
        raise ValueError(f"置信度必须在 0 到 1 之间，收到: {confidence}")
    normalized: dict[str, Any] = {"source_url": source_url, "confidence": confidence}
    for key in ("source_name", "published_at", "quote"):
        value = str(item.get(key, "")).strip()
        if value:
            normalized[key] = value
    return normalized


def build_evidence_payload(
    *,
    market_id: str,
    conclusion: str,
    summary: str,
    evidence: list[dict[str, Any]],
    market_url: str = "",
    question: str = "",
    task_id: str = "",
) -> dict[str, Any]:
    """Build a structured evidence payload for a Delphi market."""
    if not market_id.strip():
        raise ValueError("market_id 不能为空")
    if not conclusion.strip() or not summary.strip():
        raise ValueError("conclusion 与 summary 不能为空")
    if not evidence:
        raise ValueError("至少需要提交一条证据")
    payload: dict[str, Any] = {
        "market_id": market_id,
        "conclusion": conclusion,
        "summary": summary,
        "evidence": [validate_evidence_item(item) for item in evidence],
        "created_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }
    if market_url:
        payload["market_url"] = market_url
    if question:
        payload["question"] = question
    if task_id:
        payload["task_id"] = task_id
    return payload
