from __future__ import annotations

import asyncio
import json
import os
import re

from google import genai
from google.genai import types

from prompts import POA_EXTRACTION_PROMPT, DEED_EXTRACTION_PROMPT, VALIDATION_PROMPT
from schemas import POAData, DeedData, ValidationResult


def _get_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY2")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY environment variable is not set")
    return genai.Client(api_key=api_key)


MODEL = "gemini-2.5-flash"
MAX_RETRIES = 1


async def _call_gemini(contents, config=None):
    """Call Gemini with automatic retry on rate-limit (429) errors."""
    client = _get_client()
    cfg = config or types.GenerateContentConfig(response_mime_type="application/json")
    for attempt in range(MAX_RETRIES):
        try:
            return client.models.generate_content(model=MODEL, contents=contents, config=cfg)
        except Exception as e:
            err_str = str(e)
            if "429" in err_str or "RESOURCE_EXHAUSTED" in err_str:
                wait = 6 * (attempt + 1)
                # Try to parse retry delay from error message
                match = re.search(r"retry in ([\d.]+)s", err_str, re.IGNORECASE)
                if match:
                    wait = float(match.group(1)) + 1
                await asyncio.sleep(wait)
            else:
                raise
    # Final attempt — let it raise
    return client.models.generate_content(model=MODEL, contents=contents, config=cfg)


async def parse_poa(pdf_bytes: bytes) -> POAData:
    """Send a POA PDF to Gemini and get back structured POA data."""
    response = await _call_gemini([
        types.Content(parts=[
            types.Part.from_bytes(data=pdf_bytes, mime_type="application/pdf"),
            types.Part.from_text(text=POA_EXTRACTION_PROMPT),
        ])
    ])
    data = json.loads(response.text)
    return POAData(**data)


async def parse_deed(pdf_bytes: bytes) -> DeedData:
    """Send a Deed PDF to Gemini and get back structured Deed data."""
    response = await _call_gemini([
        types.Content(parts=[
            types.Part.from_bytes(data=pdf_bytes, mime_type="application/pdf"),
            types.Part.from_text(text=DEED_EXTRACTION_PROMPT),
        ])
    ])
    data = json.loads(response.text)
    return DeedData(**data)


async def validate_transaction(poa_data: POAData, deed_data: DeedData) -> ValidationResult:
    """Cross-reference POA and Deed data and return a validation verdict."""
    prompt = VALIDATION_PROMPT.format(
        poa_json=poa_data.model_dump_json(indent=2),
        deed_json=deed_data.model_dump_json(indent=2),
    )
    response = await _call_gemini([prompt])
    data = json.loads(response.text)
    return ValidationResult(**data)
