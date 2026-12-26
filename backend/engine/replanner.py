
from copy import deepcopy

from engine.permissions import requires_approval


def replan_task(state: dict, verification: dict) -> dict:

    retry_count = state.get("retry_count", 0)
    max_retries = state.get("max_retries", 2)

    issues = verification.get("issues", [])

    plan = deepcopy(state.get("plan", []))
    index = state.get("current_step", 0)

    if retry_count >= max_retries:

        return {
            "status": "failed",
            "final_response": (
                "AIREE could not obtain a valid result "
                "after multiple attempts."
            )
        }

    if not 0 <= index < len(plan):

        return {
            "status": "failed",
            "final_response": "Invalid execution step."
        }

    step = plan[index]

    if requires_approval(step):

        return {
            "status": "awaiting_approval",
            "final_response": (
                "This action requires human approval."
            )
        }

    if step["tool"] == "web_search":

        query = step["arguments"].get("query", "")

        if retry_count == 0:

            new_query = (
                query + " official company careers"
            )

        else:

            new_query = (
                state["user_request"]
                + " official sources"
            )

        step["arguments"]["query"] = new_query

    else:

        return {
            "status": "failed",
            "final_response": (
                "Result verification failed. "
                "No safe alternative strategy available."
            )
        }

    return {
        "plan": plan,

        "retry_count": retry_count + 1,

        "status": "executing",

        "errors": state.get("errors", []) + issues
    }
