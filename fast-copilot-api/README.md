# FAST Co-Pilot Validation API

Backend validation service for the First American FAST Co-Pilot. Accepts a Power of Attorney PDF and a Deed PDF, uses Gemini AI to parse and cross-reference them, and returns a structured validation verdict (PASS / WARNING / FAIL).

## Setup

```bash
cd fast-copilot-api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Configuration

```bash
cp .env.example .env
# Edit .env and add your Gemini API key
```

## Run

```bash
uvicorn main:app --reload --port 8000
```

## Test

Health check:
```bash
curl http://localhost:8000/health
```

Validate a document pair:
```bash
curl -X POST http://localhost:8000/validate \
  -F "poa_file=@../mock_fast_data/Scenario1_POA.pdf" \
  -F "deed_file=@../mock_fast_data/Scenario1_GrantDeed.pdf"
```

## API

### `GET /health`
Returns `{"status": "ok"}`.

### `POST /validate`
- **Body:** multipart form with `poa_file` (PDF) and `deed_file` (PDF)
- **Response:** JSON with `status`, `error_type`, `title`, `message`, `checklist`, `auto_fix`, `event_log`, `poa_data`, `deed_data`
