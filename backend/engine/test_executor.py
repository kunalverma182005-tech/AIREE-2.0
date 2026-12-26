
import json

from engine.planner import plan_task
from engine.executor import execute_step


while True:

    request = input("\nEnter your task: ")

    if request.lower() == "exit":
        break

    if not request.strip():
        continue

    state = {
        "user_request": request
    }

    state.update(plan_task(state))

    print("\n===== GENERATED PLAN =====")

    print(json.dumps(
        state.get("plan", []),
        indent=2
    ))

    while state.get("status") in (
        "planning",
        "executing"
    ):

        state.update(execute_step(state))

        print(
            "\nCurrent status:",
            state["status"]
        )

    print("\n===== EXECUTION RESULTS =====")

    print(json.dumps(
        state.get("execution_results", []),
        indent=2,
        default=str
    ))

    print("\n===== AIREE RESPONSE =====")

    print(state.get("final_response", ""))

    if state.get("errors"):

        print("\nErrors:", state["errors"])
