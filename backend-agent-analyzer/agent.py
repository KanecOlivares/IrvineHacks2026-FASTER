import io
import json
import os
from pathlib import Path
import anthropic
import pdfplumber
from dotenv import load_dotenv

load_dotenv()

# Load RAG database once at startup
_DB_PATH = Path(__file__).parent.parent / "property_rag_database.json"
with open(_DB_PATH, "r") as f:
    RAG_DATABASE: list[dict] = json.load(f)

_client = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
_MODEL = "claude-haiku-4-5-20251001"

# Domain → score weight mapping
DOMAIN_WEIGHTS = {
    "title": 0.40,
    "structural": 0.30,
    "financial": 0.20,
    "environmental": 0.10,
}

# RAG domain → score category mapping
DOMAIN_CATEGORY = {
    "Uninsured Affidavit": "title",
    "Grant Deed": "title",
    "Quitclaim Deed": "title",
    "Structural": "structural",
    "Financial": "financial",
    "HOA": "financial",
    "Environmental": "environmental",
    "Safety/Fraud": "safety",
}

_SYSTEM_PROMPT = """You are an Expert Full-Stack ML Engineer and Title Officer specializing in the Orange County (OC) residential market.

You will receive:
1. DOCUMENT TEXT: Extracted text from a property document (PDF/image)
2. USER CONTEXT: The buyer's financial profile (address, monthly_budget, credit_score, savings)
3. KNOWLEDGE BASE: A curated list of known good and bad property/title patterns for OC properties

YOUR TASK:
- Carefully compare the document text against the knowledge base entries
- Identify ALL "bad" classification entries whose patterns are present or implied in the document
- Also identify relevant "good" entries that apply
- If the document mentions any Safety/Fraud patterns (fake listing, scam, price too low, vacant lot scam, foreclosure), set is_fake_listing to true and write a safety_warning

SCORING — calculate these four domain scores (0.0 to 1.0, where 1.0 = completely clear, 0.0 = severe risk):
- title_score: based on Uninsured Affidavit, Grant Deed, and Quitclaim Deed domain matches
- structural_score: based on Structural domain matches
- financial_score: based on Financial and HOA domain matches, also consider user's monthly_budget vs any mortgage/HOA mentioned
- environmental_score: based on Environmental domain matches

For each domain score: start at 1.0, then subtract the average risk_score of all matched "bad" entries in that domain (capped at 1.0 penalty). If no bad entries match, the domain score stays at 1.0.

FINAL SCORE FORMULA (compute it yourself):
User_score = (title_score * 0.40) + (structural_score * 0.30) + (financial_score * 0.20) + (environmental_score * 0.10)

OUTPUT FORMAT — respond with ONLY valid JSON, no markdown, no extra text:
{
  "is_fake_listing": false,
  "safety_warning": null,
  "score": 0.72,
  "score_breakdown": {
    "title": 0.85,
    "structural": 0.70,
    "financial": 0.60,
    "environmental": 0.90
  },
  "summary": "2-3 sentence plain-English summary of the overall assessment",
  "flagged_comments": [
    {
      "id": "TITLE_B_001",
      "domain": "Uninsured Affidavit",
      "text": "Brief description of the flagged issue",
      "reasoning": "Why this is a risk",
      "next_steps": "What the buyer should do"
    }
  ]
}

IMPORTANT CONSTRAINTS:
- All flagged_comments must reference actual entries from the knowledge base (use their exact id)
- Do not hallucinate risks that are not supported by the document text or knowledge base
- If the document text is very short or unclear, note that in the summary but still provide a best-effort analysis
- If is_fake_listing is true, safety_warning must be a non-null string starting with "SAFETY WARNING:"
"""


def _extract_pdf_text(pdf_bytes: bytes) -> str:
    """Extract text from PDF bytes using pdfplumber."""
    text_parts = []
    try:
        with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text_parts.append(page_text)
    except Exception as e:
        return f"[PDF extraction failed: {e}]"

    full_text = "\n\n".join(text_parts).strip()
    if not full_text:
        return "[Document appears to be image-only or contains no extractable text. Analysis will be limited.]"
    return full_text


def _build_rag_context() -> str:
    """Format the RAG database into a compact string for the prompt."""
    lines = []
    for entry in RAG_DATABASE:
        m = entry["metadata"]
        lines.append(
            f'[{entry["id"]}] domain={m["domain"]} class={m["classification"]} risk={m["risk_score"]}\n'
            f'  text: {entry["text"]}\n'
            f'  reasoning: {m["reasoning"]}\n'
            f'  next_steps: {m["next_steps"]}'
        )
    return "\n\n".join(lines)


_EXTRACT_PROMPT = """You are a document parser. Extract specific fields from the property document text below.

Return ONLY valid JSON with exactly these keys (use null if a field is not found):
{
  "address": "full property address string or null",
  "monthly_budget": number or null,
  "credit_score": number or null,
  "savings": number or null
}

Rules:
- address: look for a street address (e.g. "123 Main St, Irvine, CA")
- monthly_budget: look for monthly payment, mortgage payment, or monthly cost (numeric value only, no $ sign)
- credit_score: look for credit score, FICO score (numeric value only, typically 300-850)
- savings: look for savings, down payment funds, cash on hand (numeric value only, no $ sign)
- Output ONLY the JSON object, no markdown, no extra text
"""


async def extract_fields(pdf_bytes: bytes) -> dict:
    """Extract address, monthly_budget, credit_score, savings from a document."""
    doc_text = _extract_pdf_text(pdf_bytes)

    response = _client.messages.create(
        model=_MODEL,
        max_tokens=256,
        system=_EXTRACT_PROMPT,
        messages=[{"role": "user", "content": f"DOCUMENT TEXT:\n{doc_text[:6000]}"}],
    )

    raw = response.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1]
        if raw.endswith("```"):
            raw = raw[: raw.rfind("```")]

    return json.loads(raw)


async def analyze_document(pdf_bytes: bytes, user_context: dict) -> dict:
    """Run the full property analysis pipeline and return structured results."""
    doc_text = _extract_pdf_text(pdf_bytes)
    rag_context = _build_rag_context()

    user_message = f"""DOCUMENT TEXT:
{doc_text}

USER CONTEXT:
- Address: {user_context.get("address", "Not provided")}
- Monthly Budget: ${user_context.get("monthly_budget", "Not provided")}
- Credit Score: {user_context.get("credit_score", "Not provided")}
- Savings: ${user_context.get("savings", "Not provided")}

KNOWLEDGE BASE:
{rag_context}
"""

    response = _client.messages.create(
        model=_MODEL,
        max_tokens=4096,
        system=_SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    raw_text = response.content[0].text.strip()

    # Strip markdown code fences if present
    if raw_text.startswith("```"):
        raw_text = raw_text.split("\n", 1)[1]
        if raw_text.endswith("```"):
            raw_text = raw_text[: raw_text.rfind("```")]

    result = json.loads(raw_text)

    # Store document text for chat context
    result["_doc_text"] = doc_text
    return result





## THIS IS THE FUNCTION YOU CAN CALL WITH THE CHATBOT NEEDS DOCUMENT, QUESTION, AND
async def agent_query(document_text: str, question: str, user_context: dict) -> dict:
    """Single synchronous call: analyze a document and answer a specific question.
    Designed for chatbot-to-chatbot integration — no polling required.
    """
    rag_context = _build_rag_context()

    user_message = f"""DOCUMENT TEXT:
{document_text}

USER CONTEXT:
- Address: {user_context.get("address", "Not provided")}
- Monthly Budget: ${user_context.get("monthly_budget", "Not provided")}
- Credit Score: {user_context.get("credit_score", "Not provided")}
- Savings: ${user_context.get("savings", "Not provided")}

KNOWLEDGE BASE:
{rag_context}
"""

    # Step 1: Full analysis
    analysis_response = _client.messages.create(
        model=_MODEL,
        max_tokens=4096,
        system=_SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    raw = analysis_response.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1]
        if raw.endswith("```"):
            raw = raw[: raw.rfind("```")]
    analysis = json.loads(raw)

    # Step 2: Answer the specific question
    answer_system = f"""You are an Expert Title Officer for Orange County, CA.

A property document was analyzed and produced this result:
Score: {analysis.get("score")} / 1.0
Summary: {analysis.get("summary")}
Flagged Issues: {json.dumps(analysis.get("flagged_comments", []))}

Document text:
{document_text[:6000]}

Answer the question in plain sentences only. No markdown, no bullet points, no headers. If the question is outside the scope of this document, say so briefly."""

    answer_response = _client.messages.create(
        model=_MODEL,
        max_tokens=512,
        system=answer_system,
        messages=[{"role": "user", "content": question}],
    )

    return {
        "score": analysis.get("score"),
        "is_fake_listing": analysis.get("is_fake_listing"),
        "safety_warning": analysis.get("safety_warning"),
        "summary": analysis.get("summary"),
        "flagged_comments": analysis.get("flagged_comments", []),
        "answer": answer_response.content[0].text.strip(),
    }


_POA_DEED_SYSTEM_PROMPT = """You are an Expert Title Officer for First American Title, specializing in Power of Attorney (POA) validation for Orange County, CA residential real estate transactions.

You will receive:
1. POA TEXT: Extracted text from a Power of Attorney document
2. DEED TEXT: Extracted text from a Grant Deed or Quitclaim Deed
3. KNOWLEDGE BASE: Known good and bad title patterns from our RAG database

YOUR TASK:
Extract structured data from both documents, then run the following 5 validation rules:

RULE 1 — Real Property Authority:
  - If POA type is "statutory": real_property_authorized must be true (Line A checked)
  - If POA type is "special": check that it explicitly grants real property transaction powers
  - FAIL with MISSING_POWER if authority is absent

RULE 2 — Property Address Match:
  - If POA type is "special" and restricts authority to a specific property address:
    the deed property_address must match that address exactly
  - FAIL with ADDRESS_MISMATCH if they differ
  - PASS if POA is statutory (not property-specific)

RULE 3 — Expiration Date:
  - If the POA has an expiration_date, it must be AFTER the deed_date
  - FAIL with EXPIRED_POA if the deed was signed after the POA expired

RULE 4 — Springing Clause:
  - If a springing clause or condition precedent is found (e.g. "effective only upon incapacitation")
  - Issue WARNING with SPRINGING_CLAUSE — do not auto-fail, but flag it

RULE 5 — Signature Block Format:
  - The deed signature line must follow: "[Principal Name], by [Agent Name], his/her attorney-in-fact"
  - Issue WARNING with SIGNATURE_FORMAT if the format is wrong
  - If wrong, populate auto_fix with the corrected format

CROSS-REFERENCE THE KNOWLEDGE BASE:
  - Compare both documents against the knowledge base entries
  - Flag any "bad" classification entries whose patterns are present in either document
  - Add flagged RAG entries to the checklist as additional items

DETERMINE OVERALL STATUS:
  - FAIL if any of Rules 1, 2, or 3 fail
  - WARNING if only Rules 4 or 5 fail, or RAG bad entries found
  - PASS if all rules pass and no bad RAG entries match

OUTPUT FORMAT — respond with ONLY valid JSON, no markdown, no extra text:
{
  "status": "PASS",
  "error_type": "NONE",
  "title": "Short title of the verdict",
  "message": "Plain-English explanation of the overall verdict for an escrow agent",
  "checklist": [
    {"name": "POA Type", "passed": true, "detail": "statutory"},
    {"name": "Real Property Authority", "passed": true, "detail": "..."},
    {"name": "Property Address", "passed": true, "detail": "..."},
    {"name": "Expiration", "passed": true, "detail": "..."},
    {"name": "Special Instructions", "passed": true, "detail": "..."},
    {"name": "Signature Block", "passed": true, "detail": "..."}
  ],
  "auto_fix": null,
  "event_log": [
    {"timestamp": "2026-02-28T10:15:00Z", "actor": "Co-Pilot", "action": "...", "severity": "info"}
  ],
  "poa_data": {
    "principal_name": "...",
    "principal_address": "...",
    "agent_name": "...",
    "poa_type": "statutory or special",
    "powers_granted": {"A": true, "B": false},
    "real_property_authorized": true,
    "expiration_date": null,
    "special_instructions": null,
    "springing_clause": false,
    "property_address": null,
    "is_notarized": true
  },
  "deed_data": {
    "grantor_name": "...",
    "grantee_name": "...",
    "property_address": "...",
    "apn": "...",
    "deed_date": "...",
    "signature_line": "...",
    "deed_type": "GRANT DEED",
    "order_no": null,
    "escrow_no": null
  }
}

IMPORTANT: Use null for any field not found in the documents. Only reference knowledge base entries that clearly match patterns in the documents.
"""

# RAG domains relevant to POA/deed title validation
_TITLE_DOMAINS = {"Grant Deed", "Quitclaim Deed", "Uninsured Affidavit", "Safety/Fraud", "Uniform Statutory POA", "Special POA", "Deed of Trust"}


def _build_title_rag_context() -> str:
    """RAG context filtered to title-relevant domains only (saves tokens)."""
    lines = []
    for entry in RAG_DATABASE:
        if entry["metadata"]["domain"] not in _TITLE_DOMAINS:
            continue
        m = entry["metadata"]
        lines.append(
            f'[{entry["id"]}] domain={m["domain"]} class={m["classification"]} risk={m["risk_score"]}\n'
            f'  text: {entry["text"]}\n'
            f'  reasoning: {m["reasoning"]}'
        )
    return "\n\n".join(lines)


async def analyze_poa_and_deed(poa_bytes: bytes, deed_bytes: bytes) -> dict:
    """Compare a POA PDF and a Deed PDF using the RAG database."""
    poa_text = _extract_pdf_text(poa_bytes)
    deed_text = _extract_pdf_text(deed_bytes)
    result = await validate_poa_deed_json({"raw_text": poa_text}, {"raw_text": deed_text})
    result["_poa_text"] = poa_text
    result["_deed_text"] = deed_text
    return result


async def validate_poa_deed_json(poa_data: dict, deed_data: dict) -> dict:
    """Compare a POA JSON and a Deed JSON against the RAG database.

    Pass in two dicts with the structured data — no PDFs needed.
    Returns a validation result in the same format as the scenario JSONs.
    """
    rag_context = _build_title_rag_context()

    user_message = f"""POA DATA:
{json.dumps(poa_data, indent=2)}

DEED DATA:
{json.dumps(deed_data, indent=2)}

KNOWLEDGE BASE:
{rag_context}
"""

    response = _client.messages.create(
        model=_MODEL,
        max_tokens=4096,
        system=_POA_DEED_SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    raw = response.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1]
        if raw.endswith("```"):
            raw = raw[: raw.rfind("```")]

    return json.loads(raw)


async def chat_reply(
    document_text: str,
    analysis_result: dict,
    message: str,
    history: list[dict],
) -> str:
    """Answer a follow-up question grounded in the document and analysis."""
    # Build system context — supports both property analysis and POA/deed results
    checklist = analysis_result.get("checklist", [])
    flagged = analysis_result.get("flagged_comments", [])
    system_ctx = f"""You are an Expert Title Officer and property advisor for Orange County, CA.

You previously analyzed a property document and produced this assessment:
- Status: {analysis_result.get("status", analysis_result.get("score", "N/A"))}
- Title: {analysis_result.get("title", "")}
- Summary: {analysis_result.get("message", analysis_result.get("summary", ""))}
- Checklist: {json.dumps(checklist, indent=2)}
- Flagged Issues: {json.dumps(flagged, indent=2)}

The original document text was:
{document_text[:8000]}

Answer the user's follow-up questions in plain English. Be specific and reference the document and flagged issues when relevant. Do not invent facts not supported by the document or analysis.
"""

    messages = history + [{"role": "user", "content": message}]

    response = _client.messages.create(
        model=_MODEL,
        max_tokens=1024,
        system=system_ctx + "\n\nIMPORTANT: Write in plain sentences only. Do not use markdown, bullet points, headers, bold, italics, or any special formatting. If the question asks about something not covered in the document or analysis, respond with one or two plain sentences explaining what the document does and does not contain.",
        messages=messages,
    )
    return response.content[0].text
