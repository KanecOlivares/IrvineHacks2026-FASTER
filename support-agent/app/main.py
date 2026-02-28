from fastapi import FastAPI

from app.api.routes_chat import router as chat_router
from app.api.routes_sessions import router as sessions_router
from app.api.routes_uploads import router as uploads_router

app = FastAPI(title="FAST AI Support Agent")

app.include_router(sessions_router)
app.include_router(chat_router)
app.include_router(uploads_router)


@app.get("/healthz")
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}
