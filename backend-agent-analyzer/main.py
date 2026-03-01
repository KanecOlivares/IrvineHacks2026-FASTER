import asyncio
import json
import uuid
from typing import Optional

from fastapi import BackgroundTasks, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from agent import analyze_document, analyze_poa_and_deed, agent_query, chat_reply, extract_fields, validate_poa_deed_json

app = FastAPI(title="Property & Title Triage Agent")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory job store: job_id -> {"status": str, "result": dict | None, "error": str | None}
jobs: dict[str, dict] = {}


class AgentRequest(BaseModel):
    document_text: str
    question: str
    user_context: dict = {}


class ChatRequest(BaseModel):
    job_id: str
    message: str
    history: list[dict] = []


class ValidatePoaJsonRequest(BaseModel):
    poa_data: dict
    deed_data: dict


async def _run_poa_deed_analysis(job_id: str, poa_bytes: bytes, deed_bytes: bytes) -> None:
    try:
        result = await analyze_poa_and_deed(poa_bytes, deed_bytes)
        jobs[job_id] = {"status": "complete", "result": result, "error": None}
    except Exception as e:
        jobs[job_id] = {"status": "error", "result": None, "error": str(e)}


async def _run_analysis(job_id: str, pdf_bytes: bytes, user_context: dict) -> None:
    try:
        result = await analyze_document(pdf_bytes, user_context)
        jobs[job_id] = {"status": "complete", "result": result, "error": None}
    except Exception as e:
        jobs[job_id] = {"status": "error", "result": None, "error": str(e)}


@app.post("/extract")
async def extract(document: UploadFile = File(...)):
    """Extract address, budget, credit score, and savings from a document."""
    pdf_bytes = await document.read()
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    fields = await extract_fields(pdf_bytes)
    return fields


@app.post("/analyze")
async def analyze(
    background_tasks: BackgroundTasks,
    document: UploadFile = File(...),
    user_context: str = Form(...),
):
    """Accept a property document + user context, kick off background analysis."""
    try:
        ctx = json.loads(user_context)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="user_context must be valid JSON")

    if not ctx.get("address"):
        raise HTTPException(status_code=400, detail="address is required in user_context")

    pdf_bytes = await document.read()
    if not pdf_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    job_id = str(uuid.uuid4())
    jobs[job_id] = {"status": "processing", "result": None, "error": None}

    background_tasks.add_task(_run_analysis, job_id, pdf_bytes, ctx)

    return {"job_id": job_id}


@app.get("/status/{job_id}")
async def get_status(job_id: str):
    """Poll the status of an analysis job."""
    job = jobs.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")

    if job["status"] == "processing":
        return {"status": "processing"}

    if job["status"] == "error":
        return {"status": "error", "message": job["error"]}

    # Complete — return result (strip internal _doc_text from response)
    result = dict(job["result"])
    doc_text = result.pop("_doc_text", "")
    return {"status": "complete", **result}


@app.post("/validate-poa")
async def validate_poa(
    background_tasks: BackgroundTasks,
    poa: UploadFile = File(...),
    deed: UploadFile = File(...),
):
    """Upload a POA PDF and a Deed PDF. Compares them against the RAG database.
    Returns a job_id to poll via GET /status/{job_id}.
    """
    poa_bytes = await poa.read()
    deed_bytes = await deed.read()
    if not poa_bytes:
        raise HTTPException(status_code=400, detail="POA file is empty")
    if not deed_bytes:
        raise HTTPException(status_code=400, detail="Deed file is empty")

    job_id = str(uuid.uuid4())
    jobs[job_id] = {"status": "processing", "result": None, "error": None}
    background_tasks.add_task(_run_poa_deed_analysis, job_id, poa_bytes, deed_bytes)
    return {"job_id": job_id}


async def _run_poa_deed_json_analysis(job_id: str, poa_data: dict, deed_data: dict) -> None:
    try:
        result = await validate_poa_deed_json(poa_data, deed_data)
        checklist = result.get("checklist", [])
        total = len(checklist)
        passed = sum(1 for item in checklist if item.get("passed"))
        result["score"] = round(passed / total, 2) if total > 0 else 0.0
        result["_doc_text"] = json.dumps({"poa_data": poa_data, "deed_data": deed_data}, indent=2)
        jobs[job_id] = {"status": "complete", "result": result, "error": None}
    except Exception as e:
        jobs[job_id] = {"status": "error", "result": None, "error": str(e)}


@app.post("/validate-poa-json")
async def validate_poa_json(background_tasks: BackgroundTasks, req: ValidatePoaJsonRequest):
    """Accept pre-parsed POA and Deed JSON, validate them, and return a job_id to poll."""
    job_id = str(uuid.uuid4())
    jobs[job_id] = {"status": "processing", "result": None, "error": None}
    background_tasks.add_task(_run_poa_deed_json_analysis, job_id, req.poa_data, req.deed_data)
    return {"job_id": job_id}


@app.post("/chat-poa")
async def chat_poa(req: ChatRequest):
    """Answer follow-up questions about a completed POA/deed validation job."""
    job = jobs.get(req.job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["status"] != "complete":
        raise HTTPException(status_code=400, detail="Validation not yet complete")

    result = job["result"]
    # Combine both doc texts for chat context
    doc_text = f"POA TEXT:\n{result.get('_poa_text', '')}\n\nDEED TEXT:\n{result.get('_deed_text', '')}"

    reply = await chat_reply(
        document_text=doc_text,
        analysis_result=result,
        message=req.message,
        history=req.history,
    )
    return {"reply": reply}


@app.post("/agent")
async def agent(req: AgentRequest):
    """Single synchronous endpoint for chatbot-to-chatbot integration.
    Send document text + a question, get back a full analysis JSON with an answer.
    """
    if not req.document_text.strip():
        raise HTTPException(status_code=400, detail="document_text is required")
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="question is required")

    result = await agent_query(req.document_text, req.question, req.user_context)
    return result


@app.post("/chat")
async def chat(req: ChatRequest):
    """Answer a follow-up question grounded in the analysis context."""
    job = jobs.get(req.job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["status"] != "complete":
        raise HTTPException(status_code=400, detail="Analysis not yet complete")

    result = job["result"]
    doc_text = result.get("_doc_text", "")

    reply = await chat_reply(
        document_text=doc_text,
        analysis_result=result,
        message=req.message,
        history=req.history,
    )
    return {"reply": reply}
