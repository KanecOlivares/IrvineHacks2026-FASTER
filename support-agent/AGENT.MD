# AGENT.md — FAST AI Support Agent (Orchestrator Only)

## IMPORTANT
This AGENT.md defines ONLY the implementation of the **AI Support Agent Orchestrator**.

DO NOT modify:
- The Doc Scanner / Explainer service
- The UI/UX layer
- Any external microservices
- Infrastructure outside this service

Your task is to implement the **Support Agent Backend** only.

This service acts as a **middle-man orchestration layer** between:
- Frontend (chat + uploads)
- Doc Scanner AI Service (friend’s code)

It does NOT:
- Perform document analysis
- Perform title reasoning
- Generate independent legal conclusions
- Modify scanner logic

It ONLY:
- Manages session state
- Detects intent
- Fills required slots
- Calls downstream service
- Normalizes response
- Returns structured output to frontend

---

# SYSTEM OVERVIEW

Frontend
   ↓
AI Support Agent (THIS SERVICE)
   ↓
Doc Scanner / Explainer Service (external)

---

# PRIMARY FEATURE TO IMPLEMENT

## Feature: Explain Title / Insurance Risk from Deed

Example flow:

1. User: “Why is my insurance so high?”
2. Agent detects intent: `ANALYZE_DEED_TITLE_RISK`
3. Required slots:
   - user_question
   - deed_document
4. If deed missing → ask user to upload
5. Once present → call Doc Scanner endpoint
6. Normalize scanner JSON
7. Apply risk policy
8. Return structured response to frontend

---

# DO NOT IMPLEMENT

- No LLM-heavy reasoning engine
- No document parsing
- No business logic rewriting of scanner results
- No new AI models
- No modifications to scanner repo

---

# REQUIRED IMPLEMENTATION

## 1. PROJECT STRUCTURE
<!-- TODO: ask chat for structure  -->
support-agent/
│
├── app/
│   ├── main.py
│   │
│   ├── api/
│   │   ├── routes_sessions.py
│   │   ├── routes_chat.py
│   │   └── routes_uploads.py
│   │
│   ├── core/
│   │   ├── models.py
│   │   ├── state.py
│   │   ├── intents.py
│   │   ├── orchestrator.py
│   │   ├── normalization.py
│   │   └── risk_policy.py
│   │
│   ├── clients/
│   │   └── doc_scanner_client.py
│   │
│   ├── storage/
│   │   ├── db.py
│   │   └── file_storage.py
│   │
│   └── utils/
│       └── logging.py
│
├── requirements.txt
└── README.md


---

# 2. SESSION MODEL

Each session must store:

- session_id
- intent (string | null)
- state (enum)
- slots (dict)
- uploaded_files (list)
- messages (minimal history)

States:
- WAITING_FOR_QUERY
- WAITING_FOR_DOCS
- PROCESSING
- COMPLETE

---

# 3. REQUIRED ENDPOINTS

## POST /sessions
Creates session.

Returns:
{
  "session_id": "uuid"
}

---

## POST /sessions/{session_id}/message

Input:
{
  "message": "Why is my insurance so high?"
}

Returns:
{
  "reply_text": "...",
  "state": "...",
  "intent": "...",
  "missing_slots": [],
  "risk": null,
  "issues": []
}

---

## POST /sessions/{session_id}/upload

- Accept multipart file
- Store file
- Return file_id
- Bind to slot if applicable

Returns:
{
  "file_id": "file_123",
  "state": "PROCESSING | WAITING_FOR_DOCS"
}

---

# 4. INTENT IMPLEMENTATION

Only implement:

ANALYZE_DEED_TITLE_RISK

Trigger phrases:
- "insurance high"
- "title risk"
- "quitclaim"
- "is this safe"
- "why so expensive"

Required slots:
- user_question
- deed_document

---

# 5. DOWNSTREAM INTEGRATION

CODEX MUST:

1. Explore friend’s repository
2. Identify:
   - Framework used
   - Endpoint URLs
   - Expected request format
   - File handling method
   - Response schema

3. Implement client:

doc_scanner_client.py

Must:
- Send file reference or upload
- Send user question
- Handle timeout
- Handle HTTP errors
- Return JSON response

DO NOT modify friend’s repo.

---

# 6. NORMALIZATION LAYER

Create:

normalize_scanner_output(raw_json) -> NormalizedResult

Expected scanner JSON example:

{
  "score": 0.43,
  "is_fake_listing": false,
  "safety_warning": null,
  "summary": "...",
  "flagged_comments": [...],
  "answer": "..."
}

Normalize into:

{
  "risk": {
    "score": float,
    "level": "LOW | MEDIUM | HIGH"
  },
  "summary": str,
  "answer": str,
  "issues": list,
  "safety_warning": str | null
}

---

# 7. RISK POLICY

Implement risk_policy(normalized):

Rules:

IF safety_warning exists:
    level = HIGH
    status = ESCALATE

ELIF score <= 0.5:
    level = HIGH
    status = COMPLETE

ELIF score <= 0.75:
    level = MEDIUM
    status = COMPLETE

ELSE:
    level = LOW
    status = COMPLETE

Do NOT invent additional reasoning.

Do NOT override scanner conclusions.

---

# 8. ORCHESTRATOR FLOW

On /message:

1. Load session
2. Detect intent (if null)
3. Update slots
4. Check missing slots
5. If missing:
     respond with targeted request
     state = WAITING_FOR_DOCS
6. If complete:
     state = PROCESSING
     call doc_scanner_client
     normalize
     apply risk_policy
     state = COMPLETE
     return structured response

---

# 9. FRONTEND RESPONSE FORMAT

Return:

{
  "reply_text": "...",
  "state": "COMPLETE",
  "intent": "ANALYZE_DEED_TITLE_RISK",
  "risk": {
    "score": 0.43,
    "level": "HIGH"
  },
  "issues": [...],
  "safety_warning": null,
  "missing_slots": []
}

Frontend must never see raw scanner JSON.

---

# 10. LOGGING REQUIREMENTS

Log:
- session_id
- intent
- slot status
- downstream endpoint used
- latency
- success/failure

Do NOT log:
- full document contents
- sensitive personal data

---

# 11. ACCEPTANCE CRITERIA

Feature complete when:

1. User asks risk question
2. Agent asks for deed if missing
3. User uploads deed
4. Agent calls scanner
5. Agent returns normalized structured response
6. Risk level correctly computed
7. No modification to external services

---

# FINAL INSTRUCTION TO CODEX

You are implementing a deterministic orchestration layer.

You are NOT building an AI reasoning engine.

You are NOT modifying scanner logic.

You are NOT expanding scope.

Only implement:
- Session management
- Slot filling
- Downstream call
- Normalization
- Risk classification
- Structured response

Nothing else.

