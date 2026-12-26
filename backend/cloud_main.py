import os
import time

from collections import deque
from pathlib import Path
from threading import Lock

from dotenv import load_dotenv

load_dotenv()

os.environ["AIREE_PUBLIC_DEMO"] = "true"

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

from engine.task_api import router as task_router
from engine.tool_registry import TOOL_REGISTRY
from cloud_config import PUBLIC_DEMO


ALLOWED_TOOLS = {
    "add_numbers",
    "calculate",
    "get_current_date",
    "get_current_time",
    "web_search",
    "demo_reminder"
}

if not PUBLIC_DEMO or set(TOOL_REGISTRY) != ALLOWED_TOOLS:
    raise RuntimeError("Public demo security configuration failed")


app = FastAPI(
    title="AIREE 2.0 Cloud",
    description="Public Agentic AI Demonstration",
    version="2.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None
)


# PUBLIC DEMO RATE LIMITING

request_history = deque()
rate_lock = Lock()

MAX_TASKS_PER_MINUTE = 10
MAX_TASKS_PER_HOUR = 60


@app.middleware("http")
async def protect_public_api(request: Request, call_next):

    token = request.headers.get("x-task-token")

    if token is not None:
        if not token.isascii() or len(token) > 128:
            return JSONResponse(
                status_code=404,
                content={"detail": "Task not found"}
            )

    if request.method == "POST":

        if request.url.path.startswith("/api/"):

            length = request.headers.get("content-length")

            if length is None:
                return JSONResponse(
                    status_code=411,
                    content={"detail": "Content-Length required"}
                )

            try:
                size = int(length)
            except ValueError:
                size = -1

            if size < 0 or size > 20000:
                return JSONResponse(
                    status_code=413,
                    content={"detail": "Invalid request size"}
                )

        if request.url.path.rstrip("/") == "/api/tasks":

            now = time.monotonic()

            with rate_lock:

                while (
                    request_history
                    and now - request_history[0] >= 3600
                ):
                    request_history.popleft()

                recent = sum(
                    now - timestamp < 60
                    for timestamp in request_history
                )

                if (
                    recent >= MAX_TASKS_PER_MINUTE
                    or len(request_history) >= MAX_TASKS_PER_HOUR
                ):
                    return JSONResponse(
                        status_code=429,
                        content={
                            "detail": "Demo usage limit reached. Try again later."
                        }
                    )

                request_history.append(now)

    response = await call_next(request)

    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"

    return response


# AGENTIC API

app.include_router(task_router, prefix="/api")


@app.get("/api/status")
def status():

    return {
        "name": "AIREE",
        "version": "2.0",
        "status": "online",
        "mode": "public_demo"
    }


# PRODUCTION FRONTEND

DIST_DIR = Path(__file__).parent / "dist"

if (DIST_DIR / "assets").is_dir():

    app.mount(
        "/assets",
        StaticFiles(directory=DIST_DIR / "assets"),
        name="assets"
    )


@app.get("/{full_path:path}")
def serve_frontend(full_path: str):

    if full_path == "api" or full_path.startswith("api/"):
        raise HTTPException(status_code=404)

    root = DIST_DIR.resolve()
    requested = (root / full_path).resolve()

    if not requested.is_relative_to(root):
        raise HTTPException(status_code=404)

    if requested.is_file():
        return FileResponse(requested)

    index = root / "index.html"

    if index.is_file():
        return FileResponse(index)

    return {
        "message": "AIREE 2.0 Cloud backend is running",
        "mode": "public_demo"
    }