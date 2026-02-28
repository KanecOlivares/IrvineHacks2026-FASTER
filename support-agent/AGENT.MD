# AGENT.md — FAST AI Support Agent (Orchestrator Only)

---

# IMPORTANT

This AGENT.md defines ONLY the implementation of the **AI Support Agent Orchestrator** inside:

IRVINEHACKS2026-FASTER/support-agent/

DO NOT modify:
- doc-scanner-service/
- frontend-app/
- infrastructure/
- Any external microservices
- Any shared schema outside this service

You are implementing the Support Agent Backend only.

---

# ROLE OF THIS SERVICE

This service acts as a deterministic orchestration layer between:

- Frontend (chat + uploads)
- Doc Scanner AI Service (external service maintained by teammate)

It does NOT:
- Perform document parsing
- Perform title reasoning
- Generate independent legal conclusions
- Call any LLM or generative AI
- Modify scanner logic

It ONLY:
- Manages session state
- Detects intent (rule-based)
- Fills required slots
- Calls downstream scanner service
- Normalizes scanner output
- Applies simple risk classification
- Returns structured response to frontend

---

# AI USAGE POLICY

This service MUST NOT call:
- OpenAI
- GPT
- Any LLM
- Any embeddings API
- Any generative AI

Intent detection MUST be rule-based (keyword matching only).

This is a deterministic orchestrator.

---

# SYSTEM OVERVIEW

frontend-app  
   ↓  
support-agent (THIS SERVICE)  
   ↓  
doc-scanner-service  
   ↓  
support-agent  
   ↓  
frontend-app  

support-agent is the orchestration boundary.

---

# PRIMARY FEATURE TO IMPLEMENT

## Feature: Explain Title / Insurance Risk from Deed

Example flow:

1. User: “Why is my insurance so high?”
2. Agent detects intent: ANALYZE_DEED_TITLE_RISK
3. Required slots:
   - user_question
   - deed_document
4. If deed missing → ask user to upload
5. Once present → call Doc Scanner endpoint
6. Normalize scanner JSON
7. Apply risk policy
8. Return structured response

---

# DO NOT IMPLEMENT

- No LLM-based classification
- No document parsing
- No rewriting scanner conclusions
- No modifying scanner repository
- No new AI models
- No business logic beyond defined risk rules

---

# PROJECT STRUCTURE (INSIDE support-agent/)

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

You ONLY work inside this directory.

---

# SESSION MODEL

Each session must store:

- session_id (UUID)
- intent (string | null)
- state (enum)
- slots (dict)
- uploaded_files (list of file metadata)
- messages (minimal history)

States:
- WAITING_FOR_QUERY
- WAITING_FOR_DOCS
- PROCESSING
- COMPLETE
- ERROR

---

# REQUIRED ENDPOINTS

## POST /sessions
Creates new session.

Response:
{
  "session_id": "uuid"
}

---

## POST /sessions/{session_id}/message

Input:
{
  "message": "Why is my insurance so high?"
}

Response:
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
- Generate file_id
- Attach to session
- Bind to slot if applicable

Response:
{
  "file_id": "file_123",
  "state": "PROCESSING | WAITING_FOR_DOCS"
}

---

# INTENT IMPLEMENTATION

Only implement:

ANALYZE_DEED_TITLE_RISK

## Trigger Rules (Rule-Based)

Convert message to lowercase.

If message contains:
- "insurance" AND "high"
- "title risk"
- "quitclaim"
- "is this safe"
- "why so expensive"

Then intent = ANALYZE_DEED_TITLE_RISK

No ML classification allowed.

---

# SLOT DEFINITIONS

For ANALYZE_DEED_TITLE_RISK:

Required slots:
- user_question
- deed_document

---

# FILE SLOT BINDING RULE

When a file is uploaded:

If:
- intent == ANALYZE_DEED_TITLE_RISK
- AND deed_document slot is missing

Then:
- Bind uploaded file to deed_document

If multiple files uploaded:
- Use first file unless frontend explicitly specifies otherwise.

---

# DOWNSTREAM INTEGRATION

CODEX MUST:

1. Explore doc-scanner-service/
2. Identify:
   - Framework
   - Endpoint(s)
   - Expected request payload
   - File handling format
   - Response schema

3. Implement doc_scanner_client.py

Client must:
- Use environment variable for base URL
- Send required file + user question
- Handle timeout
- Handle HTTP errors
- Return JSON

DO NOT modify scanner repo.

---

# ENVIRONMENT VARIABLES

Required:

DOC_SCANNER_BASE_URL  
DOC_SCANNER_TIMEOUT_SECONDS  

Never hardcode endpoints.

---

# NORMALIZATION LAYER

Create:

normalize_scanner_output(raw_json)

Expected scanner input:

{
  "score": 0.43,
  "is_fake_listing": false,
  "safety_warning": null,
  "summary": "...",
  "flagged_comments": [...],
  "answer": "..."
}

Normalized output:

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

Frontend must never see raw scanner JSON.

---

<<<<<<< Updated upstream
# RISK POLICY

Implement:

risk_policy(normalized)
=======
# 7. RISK POLICY
<!-- TODO: ASK ERIC ABOUT RISK POLICY -->
Implement risk_policy(normalized):
>>>>>>> Stashed changes

Rules:

IF safety_warning exists:
    level = HIGH

ELIF score <= 0.5:
    level = HIGH

ELIF score <= 0.75:
    level = MEDIUM

ELSE:
    level = LOW

Do NOT invent additional reasoning.
Do NOT override scanner conclusions.

---

# ORCHESTRATOR FLOW

On /message:

1. Load session
2. Detect intent (if null)
3. Update slots
4. Check missing slots
5. If missing:
     reply asking for specific slot
     state = WAITING_FOR_DOCS
6. If complete:
     state = PROCESSING
     call doc_scanner_client
     normalize
     apply risk_policy
     state = COMPLETE
     return structured response
7. Handle errors gracefully

---

# ERROR HANDLING

If doc-scanner-service:
- Returns non-200 → state = ERROR
- Times out → state = ERROR
- Returns invalid JSON → state = ERROR

Return safe user message:
"Something went wrong while analyzing your document. Please try again."

Do not crash service.

---

# LOGGING REQUIREMENTS

Log:
- session_id
- intent
- slot status
- downstream endpoint
- latency
- success/failure

Do NOT log:
- document contents
- personal sensitive data

---

# ACCEPTANCE CRITERIA

Feature complete when:

1. User asks risk question
2. Agent requests deed if missing
3. User uploads deed
4. Agent calls scanner
5. Agent normalizes response
6. Risk level correctly computed
7. Structured response returned
8. No modification to external services
9. No LLM usage

---

# FINAL INSTRUCTION TO CODEX

You are implementing a deterministic orchestration layer.

You are NOT:
- Building AI reasoning
- Calling LLMs
- Modifying scanner logic
- Expanding scope

Only implement:
- Session management
- Rule-based intent detection
- Slot filling
- Downstream call
- Normalization
- Risk classification
- Structured response

Nothing else.