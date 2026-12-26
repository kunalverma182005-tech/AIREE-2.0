
import re
import math


NUMBER = r"(-?\d+(?:\.\d+)?)"


def build_plan(message, tool, arguments, description, expected_result):

    return {
        "goal": message,

        "plan": [
            {
                "id": 1,
                "description": description,
                "tool": tool,
                "arguments": arguments,
                "expected_result": expected_result,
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


def create_direct_plan(message: str):

    text = message.strip().lower()

    text = re.sub(r"\s+", " ", text)

    conversation = text.rstrip("?!.,").strip()

    # ======================================
    # CONVERSATIONAL FAST PATH
    # ======================================

    conversational_requests = {
        "hi",
        "hii",
        "hiii",
        "hello",
        "hey",
        "heyy",
        "hy",
        "hyy",
        "hyyy",
        "hi airee",
        "hello airee",
        "hey airee",
        "good morning",
        "good afternoon",
        "good evening",
        "good night",
        "how are you",
        "how are u",
        "how r u",
        "how r you",
        "how are you doing",
        "what's up",
        "whats up",
        "who are you",
        "what is your name",
        "what's your name",
        "thank you",
        "thanks",
        "bye",
        "goodbye",
        "namaste",
        "namaskar",
        "kaise ho",
        "kaisa hai",
        "kya haal hai",
        "bhai kaise ho",
        "talk to me in english",
        "speak in english",
        "reply in english",
        "talk to me in hindi",
        "speak in hindi",
        "reply in hindi",
        "talk to me in hinglish"
    }

    if conversation in conversational_requests:

        return build_plan(
            message=message,
            tool="respond",
            arguments={},
            description="Respond to the user",
            expected_result="A natural conversational response"
        )

    # ======================================
    # CALCULATOR FAST PATH
    # ======================================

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

        return build_plan(
            message=message,
            tool="calculate",
            arguments={
                "a": a,
                "b": b,
                "operation": operation
            },
            description=f"Calculate {a} {operation} {b}",
            expected_result="A valid arithmetic result"
        )

    # ======================================
    # DATE AND TIME FAST PATH
    # ======================================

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

    if text in date_requests:

        return build_plan(
            message=message,
            tool="get_current_date",
            arguments={},
            description=message,
            expected_result="Current date"
        )

    if text in time_requests:

        return build_plan(
            message=message,
            tool="get_current_time",
            arguments={},
            description=message,
            expected_result="Current time"
        )

    # ======================================
    # COMPLEX TASKS USE AGENTIC PLANNER
    # ======================================

    return None
