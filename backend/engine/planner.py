
import json

from datetime import datetime
from dotenv import load_dotenv
from langchain_groq import ChatGroq

from engine.state import AgentState, TaskPlan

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

    schemas = get_tool_schemas()

    schemas["respond"] = {
        "description": "Respond using available results",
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

Convert the user's request into an executable plan.

RULES:

1. Use only the registered tools.

2. Follow the exact parameter names and types
   defined in the tool schemas.

3. Resolve relative dates such as tomorrow using
   the current local date.

4. Use YYYY-MM-DD for dates and HH:MM for times.

5. Never generate executable expressions,
   placeholders or invented IDs.

6. If required arguments cannot be determined,
   ask for clarification.

7. If a task requires an unavailable capability,
   clearly explain the limitation using clarification.
   Do not pretend that capability exists.

8. Computer control, application control and file
   editing are currently unavailable.

9. Use respond as the final step when results
   need to be presented to the user.

10. Database-changing tools require approval.

11. Use no more than 10 steps.

12. Never claim that planned actions are completed.

AVAILABLE TOOLS:

{json.dumps(schemas, indent=2)}
"""

    try:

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

        return {
            "plan": [],
            "status": "failed",
            "errors": [str(error)],
            "final_response":
                "AIREE could not generate a valid plan."
        }
