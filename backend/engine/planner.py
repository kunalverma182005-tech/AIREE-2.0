import json

from datetime import datetime
from dotenv import load_dotenv
from langchain_groq import ChatGroq

from engine.state import AgentState, TaskPlan
from engine.router import create_direct_plan

from engine.tool_registry import (
    get_tool_schemas,
    MUTATING_TOOLS
)


load_dotenv()


llm = ChatGroq(
    model="openai/gpt-oss-20b",
    temperature=0
)


def plan_task(state: AgentState) -> dict:

    user_request = state["user_request"]

    try:

        # =====================================
        # FAST PATH
        # =====================================

        direct_plan = create_direct_plan(user_request)

        if direct_plan is not None:

            print("[ROUTER] Fast path selected")

            return direct_plan

        # =====================================
        # AGENTIC PATH
        # =====================================

        print("[ROUTER] Agentic path selected")

        schemas = get_tool_schemas()

        schemas["respond"] = {
            "description":
                "Generate a final response using execution results",

            "parameters": {
                "type": "object",
                "properties": {}
            },

            "requires_approval": False
        }

        now = datetime.now()

        prompt = f"""
You are AIREE's Intelligent Task Planner.

Current local date: {now.strftime('%Y-%m-%d')}
Current local time: {now.strftime('%H:%M')}

Convert the user's request into a minimal,
accurate and executable task plan.

GENERAL RULES:

1. Use only registered tools.

2. Follow the exact parameter names and types
   defined in the tool schemas.

3. Resolve relative dates such as tomorrow
   using the current local date.

4. Use YYYY-MM-DD for dates and HH:MM for times.

5. Never generate executable expressions,
   placeholders or invented IDs.

6. If required arguments cannot be determined,
   ask for clarification.

7. If a capability is unavailable, explain
   the limitation using clarification.

8. Computer control, application control
   and file editing are currently unavailable.

9. Database-changing tools require approval.

10. Never claim planned actions are completed.

11. Use no more than 10 steps.

12. Avoid redundant tool calls.

13. Include every independent objective
    explicitly requested by the user.

14. Do not perform actions that the user
    has not requested.

CALCULATOR RULES:

Use calculate for arithmetic operations.

Available operations:

- add: a + b
- subtract: a - b
- multiply: a * b
- divide: a / b
- percentage: a percent of b

Examples:

15 multiplied by 2500:

{{
    "a": 15,
    "b": 2500,
    "operation": "multiply"
}}

20 percent of 5000:

{{
    "a": 20,
    "b": 5000,
    "operation": "percentage"
}}

Never use add_numbers for multiplication,
subtraction, division or percentage.

WEB SEARCH RULES:

1. Use concise and relevant search queries.

2. Search only when external or current
   information is required.

3. Avoid repeated searches for the same query.

4. Never invent source URLs or claim that
   search results are independently verified.

RESPONSE RULES:

1. For greetings, general explanations and
   conversational questions, use respond.

2. For a single calculation, date, time or
   simple database operation, return the
   tool result directly when sufficient.

3. For research or web search, use respond
   as the final step to summarize the results.

4. For multi-step tasks, use respond as the
   final step to combine all execution results.

5. Respond accepts an empty arguments object.

6. Do not place any steps after respond.

AVAILABLE TOOLS:

{json.dumps(schemas, indent=2)}
"""

        structured_llm = llm.with_structured_output(
            TaskPlan
        )

        result = structured_llm.invoke([
            ("system", prompt),
            ("human", user_request)
        ])

        if result.clarification:

            return {
                "goal": result.goal,

                "plan": [],

                "status": "awaiting_clarification",

                "final_response": result.clarification
            }

        if not result.steps:

            raise ValueError("Empty plan")

        if len(result.steps) > 10:

            raise ValueError("Too many steps")

        validated_steps = []

        for index, step in enumerate(
            result.steps,
            start=1
        ):

            if step.tool not in schemas:

                raise ValueError(
                    f"Unknown tool: {step.tool}"
                )

            if (
                step.tool == "respond"
                and index != len(result.steps)
            ):

                raise ValueError(
                    "Respond must be the final step."
                )

            step.id = index

            step.requires_approval = (
                step.requires_approval
                or step.tool in MUTATING_TOOLS
            )

            validated_steps.append(
                step.model_dump()
            )

        return {
            "goal": result.goal,

            "plan": validated_steps,

            "current_step": 0,

            "completed_steps": [],

            "execution_results": [],

            "failed_steps": [],

            "errors": [],

            "approval_required": any(
                step["requires_approval"]
                for step in validated_steps
            ),

            "approved": False,

            "retry_count": 0,

            "max_retries": 2,

            "status": "planning"
        }

    except Exception as error:

        print(
            f"[PLANNER] Failed: {type(error).__name__}"
        )

        return {
            "plan": [],

            "status": "failed",

            "errors": [str(error)],

            "final_response":
                "AIREE could not generate a valid plan."
        }