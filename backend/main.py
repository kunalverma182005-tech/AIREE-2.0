from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI
from pydantic import BaseModel
from database import initialize_database

load_dotenv()

from agent import run_agent


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    print("AIREE database initialized successfully")
    yield


app = FastAPI(
    title="AIREE 2.0",
    version="2.0",
    lifespan=lifespan
)


class ChatRequest(BaseModel):
    message: str


@app.get("/")
def home():
    return {"message": "Welcome to AIREE 2.0"}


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
    return {"reply": reply}