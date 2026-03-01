import io
import json
import os
import re
from pathlib import Path

import anthropic
import pdfplumber
from dotenv import load_dotenv

load_dotenv()

# Helper for robust JSON extraction
def _extract_json_block(text: str) -> dict:
    """Find and parse the first JSON object or array in a string, ignoring everything else."""
    text = text.strip()
    # Try simple strip first
    if text.startswith("```"):
        text = re.sub(r'^```[a-z]*\n', '', text)
        text = re.sub(r'\n```$', '', text)
    
    # Use regex to find the outermost curly braces or brackets
    match = re.search(r'(\{.*\}|\[.*\])', text, re.DOTALL)
    if not match:
        # Fallback to original if regex fails but maybe it's a bare JSON string
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            # If still fails, try to find ANY curly brace match
            raise
    
    return json.loads(match.group(1))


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


def _fmt_ctx(user_context: dict) -> str:
    """Format user context cleanly, replacing None/missing values with 'Not provided'."""
    budget = user_context.get("monthly_budget")
    credit = user_context.get("credit_score")
    savings = user_context.get("savings")
    return (
        f"- Address: {user_context.get('address') or 'Not provided'}\n"
        f"- Monthly Budget: {f'${budget:,}' if budget else 'Not provided'}\n"
        f"- Credit Score: {credit if credit else 'Not provided'}\n"
        f"- Savings: {f'${savings:,}' if savings else 'Not provided'}"
    )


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
    return _extract_json_block(raw)


async def analyze_document(pdf_bytes: bytes, user_context: dict) -> dict:
    """Run the full property analysis pipeline and return structured results."""
    doc_text = _extract_pdf_text(pdf_bytes)
    rag_context = _build_rag_context()

    user_message = f"""DOCUMENT TEXT:
{doc_text}

USER CONTEXT:
{_fmt_ctx(user_context)}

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
    result = _extract_json_block(raw_text)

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
{_fmt_ctx(user_context)}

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
    analysis = _extract_json_block(raw)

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


async def chat_reply(
    document_text: str,
    analysis_result: dict,
    message: str,
    history: list[dict],
) -> str:
    """Answer a follow-up question grounded in the document and analysis."""
    # Build system context
    flagged_ids = [c["id"] for c in analysis_result.get("flagged_comments", [])]
    system_ctx = f"""You are an Expert Title Officer and property advisor for Orange County, CA.

You previously analyzed a property document and produced this assessment:
- Overall Score: {analysis_result.get("score", "N/A")} / 1.0
- Summary: {analysis_result.get("summary", "")}
- Flagged Issues: {json.dumps(analysis_result.get("flagged_comments", []), indent=2)}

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
