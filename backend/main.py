
from contextlib import asynccontextmanager

from dotenv import load_dotenv

from fastapi import FastAPI

from pydantic import BaseModel, Field

from database import initialize_database


load_dotenv()


from agent import run_agent

from engine.task_api import router as task_router


@asynccontextmanager
async def lifespan(app: FastAPI):

    initialize_database()

    print("AIREE database initialized successfully")

    print("AIREE Agentic Task Engine initialized")

    yield


app = FastAPI(
    title="AIREE 2.0",
    description="Intelligent Agentic AI Assistant",
    version="2.0",
    lifespan=lifespan
)


app.include_router(task_router)


class ChatRequest(BaseModel):

    message: str = Field(
        min_length=1,
        max_length=10000
    )


@app.get("/")
def home():

    return {
        "message": "Welcome to AIREE 2.0"
    }


@app.get("/status")
def status():

    return {
        "name": "AIREE",
        "version": "2.0",
        "status": "online"
    }


@app.post("/chat")
def chat(request: ChatRequest):

    reply = run_agent(request.message)

    return {
        "reply": reply
    }
