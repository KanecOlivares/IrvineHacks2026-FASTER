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

This service expects the scanner backend (`backend-agent-analyzer`) to be running and reachable at `DOC_SCANNER_BASE_URL` (default `http://localhost:8001`).

## Environment Variables
- `DOC_SCANNER_BASE_URL` (default: `http://localhost:8001`)
- `DOC_SCANNER_TIMEOUT_SECONDS` (default: `45`)
- `DOC_SCANNER_POLL_SECONDS` (default: `1`)
- `INTENT_LLM_FALLBACK_ENABLED` (default: `false`)
- `INTENT_LLM_MODEL` (default: `gpt-4o-mini`)
- `OPENAI_API_KEY` (required only when LLM fallback enabled)

## Intent Detection Strategy
- Primary: deterministic token/stem/phrase scoring with typo-tolerant matching.
- Fallback (optional): LLM classifier only when rule confidence is low.
- Logging includes detection `method`, `confidence`, and `matched_terms`.

## Endpoints
- `POST /sessions`
- `POST /sessions/{session_id}/message`
- `POST /sessions/{session_id}/upload`
- `GET /healthz`

## Demo Script
Use [`demo.sh`](/Users/kanecolivares/Projects/hackathon-2026/IrvineHacks2026-FASTER/support-agent/demo.sh) to run the complete flow:
1. Create session
2. Send message
3. Upload deed
4. Send message again for normalized analysis response

### Prerequisites
- `curl`
- `python3`
- Support agent running on `http://localhost:8010` (or pass a custom URL)
- Scanner service running on `http://localhost:8001` (or configure `DOC_SCANNER_BASE_URL`)

### Usage
```bash
cd ../IrvineHacks2026-FASTER/support-agent
./demo.sh <deed_file_path> [question] [support_agent_base_url]
```

### Example
```bash
./demo.sh ../sample_data/sample_POA_DEED_PAIRS/Scenario1_GrantDeed.pdf \
  "Why is my insurance so high?" \
  http://localhost:8010
```

The script prints:
- initial slot-filling response
- upload response
- final normalized response (`risk`, `issues`, `safety_warning`, etc.)



Runing demo script
./demo.sh ../sample_data/sample_POA_DEED_PAIRS/Scenario1_GrantDeed.pdf "Why is my insurance so high" http://localhost:8010
