
import json

from engine.workflow import run_workflow


print("=" * 50)
print("AIREE 2.0 - ADVANCED AGENTIC ENGINE")
print("LangGraph Workflow Initialized")
print("=" * 50)


while True:

    request = input("\nEnter your task: ").strip()

    if request.lower() == "exit":
        break

    if not request:
        continue

    try:

        result = run_workflow(request)

        print("\n===== TASK GOAL =====")

        print(result.get("goal", ""))

        print("\n===== TASK PLAN =====")

        print(json.dumps(
            result.get("plan", []),
            indent=2,
            ensure_ascii=False
        ))

        print("\n===== EXECUTION RESULTS =====")

        print(json.dumps(
            result.get("execution_results", []),
            indent=2,
            ensure_ascii=False,
            default=str
        ))

        print("\n===== TASK STATUS =====")

        print(result.get("status"))

        print(
            "Retries:",
            result.get("retry_count", 0)
        )

        print("\n===== AIREE RESPONSE =====")

        print(result.get("final_response", ""))

        if result.get("errors"):

            print("\n===== ERROR HISTORY =====")

            print(result["errors"])

    except Exception as error:

        print("\nWorkflow failed:", str(error))
