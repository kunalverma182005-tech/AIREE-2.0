import re
import math


NUMBER = r"(-?\d+(?:\.\d+)?)"


def create_direct_plan(message: str):

    text = message.strip().lower()

    text = re.sub(
        r"^(please\s+)?(calculate|compute|what is|what's)\s+",
        "",
        text
    )

    text = text.rstrip("?").strip()

    patterns = [
        (
            rf"{NUMBER}\s*(?:\+|plus)\s*{NUMBER}",
            "add"
        ),
        (
            rf"{NUMBER}\s*(?:-|minus)\s*{NUMBER}",
            "subtract"
        ),
        (
            rf"{NUMBER}\s*(?:\*|×|x|times|multiplied by)\s*{NUMBER}",
            "multiply"
        ),
        (
            rf"{NUMBER}\s*(?:/|÷|divided by)\s*{NUMBER}",
            "divide"
        ),
        (
            rf"{NUMBER}\s*(?:%|percent)\s*of\s*{NUMBER}",
            "percentage"
        )
    ]

    for pattern, operation in patterns:

        match = re.fullmatch(pattern, text)

        if not match:
            continue

        a = float(match.group(1))
        b = float(match.group(2))

        if not math.isfinite(a) or not math.isfinite(b):
            return None

        return {
            "goal": message,

            "plan": [
                {
                    "id": 1,

                    "description":
                        f"Calculate {a} {operation} {b}",

                    "tool": "calculate",

                    "arguments": {
                        "a": a,
                        "b": b,
                        "operation": operation
                    },

                    "expected_result":
                        "A valid arithmetic result",

                    "requires_approval": False
                }
            ],

            "current_step": 0,

            "completed_steps": [],

            "execution_results": [],

            "failed_steps": [],

            "errors": [],

            "approval_required": False,

            "approved": False,

            "retry_count": 0,

            "max_retries": 2,

            "status": "planning"
        }

    date_requests = {
        "current date",
        "today's date",
        "today date",
        "tell me the current date",
        "aaj ki date",
        "aaj ki date kya hai"
    }

    time_requests = {
        "current time",
        "time",
        "tell me the current time",
        "abhi time kya hai",
        "abhi kitne baje hain"
    }

    tool_name = None

    if text in date_requests:
        tool_name = "get_current_date"

    elif text in time_requests:
        tool_name = "get_current_time"

    if tool_name:

        return {
            "goal": message,

            "plan": [
                {
                    "id": 1,
                    "description": message,
                    "tool": tool_name,
                    "arguments": {},
                    "expected_result": "Current date or time",
                    "requires_approval": False
                }
            ],

            "current_step": 0,

            "completed_steps": [],

            "execution_results": [],

            "failed_steps": [],

            "errors": [],

            "approval_required": False,

            "approved": False,

            "retry_count": 0,

            "max_retries": 2,

            "status": "planning"
        }

    # Complex or unmatched requests use the LLM planner.

    return None