
import json
import logging

from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4
from threading import Lock
from logging.handlers import RotatingFileHandler


BASE_DIR = Path(__file__).resolve().parent.parent

LOG_DIR = BASE_DIR / "logs"

LOG_DIR.mkdir(parents=True, exist_ok=True)

LOG_FILE = LOG_DIR / "agent_activity.log"

LOCK = Lock()


logger = logging.getLogger("airee.activity")

logger.setLevel(logging.INFO)

logger.propagate = False


if not logger.handlers:

    handler = RotatingFileHandler(
        LOG_FILE,
        maxBytes=5 * 1024 * 1024,
        backupCount=3,
        encoding="utf-8"
    )

    handler.setFormatter(
        logging.Formatter("%(message)s")
    )

    logger.addHandler(handler)


ALLOWED_EVENTS = {
    "task_started",
    "planning_started",
    "planning_completed",
    "planning_failed",
    "step_started",
    "tool_started",
    "tool_completed",
    "tool_failed",
    "verification_passed",
    "verification_failed",
    "replanning_started",
    "approval_requested",
    "approval_granted",
    "approval_rejected",
    "task_completed",
    "task_failed",
    "task_cancelled"
}


ALLOWED_STATUSES = {
    "started",
    "running",
    "success",
    "failed",
    "pending",
    "rejected",
    "cancelled"
}


def create_task_id() -> str:

    return str(uuid4())


def log_activity(
    task_id: str,
    event: str,
    status: str,
    step_id: int | None = None,
    tool: str | None = None,
    duration_ms: float | None = None,
    retry_count: int | None = None
) -> dict:

    if event not in ALLOWED_EVENTS:

        raise ValueError("Unsupported activity event")

    if status not in ALLOWED_STATUSES:

        raise ValueError("Unsupported activity status")

    record = {
        "event_id": str(uuid4()),
        "task_id": task_id,
        "timestamp": datetime.now(
            timezone.utc
        ).isoformat(),
        "event": event,
        "status": status,
        "step_id": step_id,
        "tool": tool,
        "duration_ms": duration_ms,
        "retry_count": retry_count
    }

    with LOCK:

        logger.info(
            json.dumps(
                record,
                ensure_ascii=False
            )
        )

    return record


def get_activity(
    task_id: str,
    limit: int = 100
) -> list[dict]:

    limit = max(1, min(limit, 500))

    records = []

    files = [
        LOG_DIR / "agent_activity.log.3",
        LOG_DIR / "agent_activity.log.2",
        LOG_DIR / "agent_activity.log.1",
        LOG_FILE
    ]

    with LOCK:

        for file in files:

            if not file.exists():
                continue

            with file.open(
                "r",
                encoding="utf-8"
            ) as source:

                for line in source:

                    try:

                        record = json.loads(line)

                        if record.get("task_id") == task_id:

                            records.append(record)

                    except (ValueError, TypeError):

                        continue

    return records[-limit:]
