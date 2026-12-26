
import json
import time

from engine.activity_logger import (
    create_task_id,
    log_activity,
    get_activity
)


task_id = create_task_id()

print("=" * 50)
print("AIREE 2.0 - ACTIVITY LOGGING TEST")
print("=" * 50)

print("\nTask ID:", task_id)


log_activity(
    task_id=task_id,
    event="task_started",
    status="started"
)


log_activity(
    task_id=task_id,
    event="planning_started",
    status="running"
)


start = time.perf_counter()

time.sleep(0.1)

duration = (
    time.perf_counter() - start
) * 1000


log_activity(
    task_id=task_id,
    event="planning_completed",
    status="success",
    duration_ms=round(duration, 2)
)


log_activity(
    task_id=task_id,
    event="tool_started",
    status="running",
    step_id=1,
    tool="add_numbers"
)


log_activity(
    task_id=task_id,
    event="tool_completed",
    status="success",
    step_id=1,
    tool="add_numbers"
)


log_activity(
    task_id=task_id,
    event="verification_passed",
    status="success",
    step_id=1,
    tool="add_numbers"
)


log_activity(
    task_id=task_id,
    event="task_completed",
    status="success"
)


activities = get_activity(task_id)

print("\n===== ACTIVITY HISTORY =====")

print(json.dumps(
    activities,
    indent=2,
    ensure_ascii=False
))

assert len(activities) == 7

assert all(
    item["task_id"] == task_id
    for item in activities
)

assert activities[-1]["event"] == "task_completed"

assert get_activity(create_task_id()) == []

print("\nTotal events:", len(activities))

print("\nACTIVITY LOGGING TEST PASSED")
