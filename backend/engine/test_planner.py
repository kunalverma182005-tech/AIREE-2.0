import json
from engine.planner import plan_task

while True:
    request = input("\nEnter your task: ")

    if request.lower() == "exit":
        break

    if not request.strip():
        continue

    state = {
        "user_request": request,
        "status": "planning"
    }

    result = plan_task(state)

    print(json.dumps(
        result,
        indent=4,
        ensure_ascii=False
    ))