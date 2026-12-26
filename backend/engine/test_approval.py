
import json

from typing import TypedDict
from uuid import uuid4

from langgraph.graph import StateGraph, START, END
from langgraph.types import Command
from langgraph.checkpoint.memory import InMemorySaver

from engine.approval import request_approval


class ApprovalState(TypedDict, total=False):

    step: dict
    decision: dict
    status: str


def approval_node(state: ApprovalState):

    decision = request_approval(state["step"])

    return {
        "decision": decision,
        "status": (
            "approved"
            if decision["approved"]
            else "rejected"
        )
    }


builder = StateGraph(ApprovalState)

builder.add_node("approval", approval_node)

builder.add_edge(START, "approval")

builder.add_edge("approval", END)

graph = builder.compile(
    checkpointer=InMemorySaver()
)


config = {
    "configurable": {
        "thread_id": str(uuid4())
    }
}


initial_state = {

    "step": {
        "id": 1,
        "tool": "create_reminder",
        "description": "Create a Python study reminder",
        "arguments": {
            "task": "Study Python",
            "due_date": "2026-12-27",
            "due_time": "09:00"
        },
        "requires_approval": True
    },

    "status": "awaiting_approval"
}


result = graph.invoke(
    initial_state,
    config=config
)


interrupts = result.get("__interrupt__", ())

if not interrupts:

    print("No approval request received.")

else:

    approval = interrupts[0].value

    print("\n===== AIREE ACTION APPROVAL =====")

    print(json.dumps(
        approval,
        indent=2,
        ensure_ascii=False
    ))

    print("\nAIREE is waiting for your permission.")

    answer = input(
        "Approve this action? (yes/no): "
    ).strip().lower()

    decision = {
        "approved": answer == "yes",
        "fingerprint": approval["fingerprint"]
    }

    result = graph.invoke(
        Command(resume=decision),
        config=config
    )

    print("\n===== APPROVAL RESULT =====")

    print(json.dumps(
        result.get("decision", {}),
        indent=2
    ))

    print("\nFinal status:", result.get("status"))
