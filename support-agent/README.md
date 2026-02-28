# Support Agent Backend

Deterministic orchestration layer for deed title/insurance-risk support.

## Scope
- Session management
- Intent detection (`ANALYZE_DEED_TITLE_RISK`)
- Slot filling (`user_question`, `deed_document`)
- Downstream scanner calls
- Response normalization + risk policy

## Run
```bash
cd support-agent
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8010
```

## Environment Variables
- `DOC_SCANNER_BASE_URL` (default: `http://localhost:8001`)
- `DOC_SCANNER_TIMEOUT_SECONDS` (default: `45`)
- `DOC_SCANNER_POLL_SECONDS` (default: `1`)

## Endpoints
- `POST /sessions`
- `POST /sessions/{session_id}/message`
- `POST /sessions/{session_id}/upload`
- `GET /healthz`
