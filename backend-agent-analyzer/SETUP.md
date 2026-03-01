# Backend Setup — Property & Title Triage Agent

## Requirements
- Python 3.10+
- An Anthropic API key

## 1. Install Dependencies

```bash
cd backend-agent-analyzer
pip install -r requirements.txt
uvicorn main:app --reload
```

## 2. Configure Environment

Create a `.env` file in this folder:

```
ANTHROPIC_API_KEY=your_api_key_here
```

## 3. Start the Server

```bash
cd GUI
```

The API will be running at **http://localhost:8000**

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/extract` | Upload a PDF to auto-extract address, budget, credit score, savings |
| POST | `/analyze` | Upload a PDF + user context JSON to start analysis. Returns `job_id` |
| GET | `/status/{job_id}` | Poll analysis status. Returns full results when complete |
| POST | `/chat` | Ask follow-up questions grounded in a completed analysis |
| POST | `/agent` | Sync chatbot-to-chatbot endpoint |

## Notes
- The `property_rag_database.json` file must be present in the root project folder
- Analysis runs asynchronously — poll `/status/{job_id}` every 2 seconds until `status: "complete"`

