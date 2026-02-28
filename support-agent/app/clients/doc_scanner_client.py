from __future__ import annotations

import asyncio
import json
import os
import time
from typing import Any

import httpx


class DocScannerError(RuntimeError):
    pass


class DocScannerClient:
    def __init__(
        self,
        base_url: str,
        timeout_seconds: int = 45,
        poll_interval_seconds: float = 1.0,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout_seconds = timeout_seconds
        self.poll_interval_seconds = poll_interval_seconds

    async def analyze_deed(self, file_path: str, user_question: str) -> dict[str, Any]:
        timeout = httpx.Timeout(self.timeout_seconds)

        async with httpx.AsyncClient(base_url=self.base_url, timeout=timeout) as client:
            with open(file_path, "rb") as doc_file:
                files = {"document": (os.path.basename(file_path), doc_file, "application/pdf")}
                data = {"user_context": json.dumps({"address": "Unknown"})}
                analyze_resp = await client.post("/analyze", files=files, data=data)

            if analyze_resp.status_code >= 400:
                raise DocScannerError(
                    f"/analyze failed: {analyze_resp.status_code} {analyze_resp.text}",
                )

            job_id = analyze_resp.json().get("job_id")
            if not job_id:
                raise DocScannerError("/analyze response missing job_id")

            status_payload = await self._poll_until_complete(client, job_id)

            chat_resp = await client.post(
                "/chat",
                json={"job_id": job_id, "message": user_question, "history": []},
            )
            if chat_resp.status_code >= 400:
                raise DocScannerError(
                    f"/chat failed: {chat_resp.status_code} {chat_resp.text}",
                )

            answer = (chat_resp.json() or {}).get("reply", "")
            return {
                "score": status_payload.get("score"),
                "is_fake_listing": status_payload.get("is_fake_listing"),
                "safety_warning": status_payload.get("safety_warning"),
                "summary": status_payload.get("summary"),
                "flagged_comments": status_payload.get("flagged_comments", []),
                "answer": answer,
            }

    async def _poll_until_complete(
        self,
        client: httpx.AsyncClient,
        job_id: str,
    ) -> dict[str, Any]:
        started = time.monotonic()

        while True:
            status_resp = await client.get(f"/status/{job_id}")
            if status_resp.status_code >= 400:
                raise DocScannerError(
                    f"/status failed: {status_resp.status_code} {status_resp.text}",
                )

            payload = status_resp.json()
            status = payload.get("status")

            if status == "complete":
                return payload
            if status == "error":
                raise DocScannerError(payload.get("message") or "downstream analysis failed")

            if time.monotonic() - started > self.timeout_seconds:
                raise DocScannerError("Timeout waiting for scanner analysis completion")

            await asyncio.sleep(self.poll_interval_seconds)
