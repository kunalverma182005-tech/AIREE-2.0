
import time
import secrets

from threading import Lock
from concurrent.futures import ThreadPoolExecutor

from langgraph.types import Command

from engine.workflow import workflow

from engine.activity_logger import (
    create_task_id,
    log_activity,
    get_activity
)


TASKS = {}

TASK_LOCK = Lock()

POOL = ThreadPoolExecutor(max_workers=2)

MAX_TASKS = 100

TASK_TTL = 1800

TERMINAL_STATUSES = {
    "completed",
    "failed",
    "cancelled",
    "awaiting_clarification"
}


def cleanup_tasks():

    now = time.monotonic()

    expired = [
        task_id
        for task_id, task in TASKS.items()
        if not task["busy"]
        and now - task["updated_at"] > TASK_TTL
    ]

    for task_id in expired:

        workflow.checkpointer.delete_thread(task_id)

        TASKS.pop(task_id, None)


def authorize(task_id, token):

    task = TASKS.get(task_id)

    if task is None:

        raise KeyError("Task not found")

    if not secrets.compare_digest(
        task["token"], token
    ):

        raise KeyError("Task not found")

    return task


def execute_task(task_id, payload):

    config = {
        "configurable": {
            "thread_id": task_id
        },
        "recursion_limit": 30
    }

    try:

        result = workflow.invoke(
            payload,
            config=config
        )

        pending = None

        approval_id = None

        if result.get("__interrupt__"):

            pending = result["__interrupt__"][0].value

            approval_id = secrets.token_urlsafe(24)

            status = "awaiting_approval"

            log_activity(
                task_id,
                "approval_requested",
                "pending",
                step_id=pending["step_id"],
                tool=pending["action"]
            )

        else:

            status = result.get("status", "failed")

            if status == "completed":

                log_activity(
                    task_id,
                    "task_completed",
                    "success"
                )

            elif status == "failed":

                rejected = any(
                    item["event"] == "approval_rejected"
                    for item in get_activity(task_id)
                )

                if rejected:

                    status = "cancelled"

                    log_activity(
                        task_id,
                        "task_cancelled",
                        "cancelled"
                    )

                else:

                    log_activity(
                        task_id,
                        "task_failed",
                        "failed"
                    )

            elif status != "awaiting_clarification":

                status = "failed"

                log_activity(
                    task_id,
                    "task_failed",
                    "failed"
                )

        with TASK_LOCK:

            task = TASKS[task_id]

            task.update({
                "status": status,
                "result": result,
                "pending": pending,
                "approval_id": approval_id,
                "busy": False,
                "updated_at": time.monotonic()
            })

    except Exception:

        with TASK_LOCK:

            TASKS[task_id].update({
                "status": "failed",
                "result": {
                    "final_response": (
                        "AIREE could not complete this task."
                    )
                },
                "pending": None,
                "approval_id": None,
                "busy": False,
                "updated_at": time.monotonic()
            })

        log_activity(
            task_id,
            "task_failed",
            "failed"
        )


def start_task(message: str):

    task_id = create_task_id()

    token = secrets.token_urlsafe(32)

    with TASK_LOCK:

        cleanup_tasks()

        if len(TASKS) >= MAX_TASKS:

            raise RuntimeError(
                "Task capacity reached. Try again later."
            )

        TASKS[task_id] = {
            "token": token,
            "status": "planning",
            "result": {},
            "pending": None,
            "approval_id": None,
            "busy": True,
            "updated_at": time.monotonic()
        }

    initial_state = {
        "task_id": task_id,
        "user_request": message,
        "status": "planning",
        "retry_count": 0,
        "max_retries": 2
    }

    log_activity(
        task_id,
        "task_started",
        "started"
    )

    POOL.submit(
        execute_task,
        task_id,
        initial_state
    )

    return {
        "task_id": task_id,
        "task_token": token,
        "status": "planning"
    }


def get_task(task_id: str, token: str):

    with TASK_LOCK:

        cleanup_tasks()

        task = authorize(task_id, token)

        result = task["result"]

        pending = task["pending"]

        approval = None

        if pending:

            approval = {
                "approval_id": task["approval_id"],
                "step_id": pending["step_id"],
                "action": pending["action"],
                "description": pending["description"],
                "arguments": pending["arguments"]
            }

        return {
            "task_id": task_id,
            "status": task["status"],
            "goal": result.get("goal", ""),
            "plan": [
                {
                    "id": step["id"],
                    "tool": step["tool"],
                    "description": step["description"]
                }
                for step in result.get("plan", [])
            ],
            "current_step": result.get(
                "current_step", 0
            ),
            "retry_count": result.get(
                "retry_count", 0
            ),
            "final_response": result.get(
                "final_response", ""
            ),
            "approval": approval
        }


def get_task_activity(task_id: str, token: str):

    with TASK_LOCK:

        cleanup_tasks()

        authorize(task_id, token)

    return get_activity(task_id)


def approve_task(
    task_id: str,
    token: str,
    approval_id: str,
    approved: bool
):

    with TASK_LOCK:

        cleanup_tasks()

        task = authorize(task_id, token)

        if task["busy"]:

            raise RuntimeError(
                "Task is already running"
            )

        if task["status"] != "awaiting_approval":

            raise RuntimeError(
                "Task is not awaiting approval"
            )

        if not task["pending"]:

            raise RuntimeError(
                "No pending action"
            )

        if not secrets.compare_digest(
            task["approval_id"] or "",
            approval_id
        ):

            raise RuntimeError(
                "Invalid or expired approval"
            )

        decision = {
            "approved": approved,
            "fingerprint": task["pending"]["fingerprint"]
        }

        task.update({
            "busy": True,
            "status": "executing",
            "pending": None,
            "approval_id": None,
            "updated_at": time.monotonic()
        })

    POOL.submit(
        execute_task,
        task_id,
        Command(resume=decision)
    )

    return {
        "task_id": task_id,
        "status": "executing"
    }
