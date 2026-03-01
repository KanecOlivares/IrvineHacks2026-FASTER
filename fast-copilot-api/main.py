from __future__ import annotations

import hashlib
import json
from pathlib import Path

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from gemini_client import parse_poa, parse_deed, validate_transaction
from schemas import ValidationResult

app = FastAPI(title="FAST Co-Pilot Validation API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CACHE_DIR = Path(__file__).parent / "cached_responses"
CACHE_DIR.mkdir(exist_ok=True)


def _cache_key(poa_bytes: bytes, deed_bytes: bytes) -> str:
    """SHA-256 hash of both files combined, used as cache filename."""
    h = hashlib.sha256(poa_bytes + deed_bytes).hexdigest()[:16]
    return h


def _load_cache(key: str) -> ValidationResult | None:
    path = CACHE_DIR / f"{key}.json"
    if path.exists():
        data = json.loads(path.read_text())
        return ValidationResult(**data)
    return None


def _save_cache(key: str, result: ValidationResult) -> None:
    path = CACHE_DIR / f"{key}.json"
    path.write_text(result.model_dump_json(indent=2))


@app.get("/health")
async def health():
    return {"status": "ok", "service": "fast-copilot-api"}


@app.get("/validate/demo/{scenario_id}")
async def validate_demo(scenario_id: int):
    """
    Return a pre-computed cached response for a demo scenario (1-6).
    No Gemini API calls — instant response for demos and frontend development.
    """
    path = CACHE_DIR / f"scenario{scenario_id}.json"
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"No cached response for scenario {scenario_id}")
    data = json.loads(path.read_text())
    return data


@app.post("/validate", response_model=ValidationResult)
async def validate(
    poa_file: UploadFile = File(...),
    deed_file: UploadFile = File(...),
):
    """
    Upload a POA PDF and a Deed PDF. The AI agent will:
    1. Parse the POA to extract legal entities and powers.
    2. Parse the Deed to extract transaction details.
    3. Cross-reference both documents against 5 underwriting rules.
    4. Return a structured verdict (PASS / WARNING / FAIL).

    Results are cached by file content hash — re-uploading the same
    pair of PDFs returns the cached result instantly without calling Gemini.
    """
    if not poa_file.filename or not poa_file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="poa_file must be a PDF")
    if not deed_file.filename or not deed_file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="deed_file must be a PDF")

    poa_bytes = await poa_file.read()
    deed_bytes = await deed_file.read()

    # Check cache first
    key = _cache_key(poa_bytes, deed_bytes)
    cached = _load_cache(key)
    if cached:
        return cached

    # Cache miss — call Gemini
    try:
        poa_data = await parse_poa(poa_bytes)
        deed_data = await parse_deed(deed_bytes)
        result = await validate_transaction(poa_data, deed_data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Validation failed: {e}")

    # Attach the raw parsed data to the response
    result.poa_data = poa_data
    result.deed_data = deed_data

    # Save to cache for future requests
    _save_cache(key, result)

    return result
