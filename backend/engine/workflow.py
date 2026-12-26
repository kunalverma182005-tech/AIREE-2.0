
from uuid import uuid4

from langgraph.graph import StateGraph, START, END
from langgraph.types import Command
from langgraph.checkpoint.memory import InMemorySaver

from engine.state import AgentState
from engine.planner import plan_task
from engine.executor import execute_step
from engine.approval import request_approval
from engine.permissions import requires_approval


def planner_node(state: AgentState):

    print("\n[WORKFLOW] Planning task...")

    return plan_task(state)


def executor_node(state: AgentState):

    print("\n[WORKFLOW] Executing step...")

    plan = state.get("plan", [])
    index = state.get("current_step", 0)

    if index >= len(plan):

        return {"status": "completed"}

    step = plan[index]

    approval = None

    if requires_approval(step):

        approval = request_approval(step)

        if not approval["approved"]:

            return {
                "status": "failed",
                "final_response": (
                    "Action cancelled: "
                    + approval["reason"]
                )
            }

    return execute_step(
        state,
        approval=approval
    )


def route_after_planning(state: AgentState):

    if state.get("status") == "planning":
        return "executor"

    return END


def route_after_execution(state: AgentState):

    if state.get("status") == "executing":
        return "executor"

    return END


def build_workflow():

    graph = StateGraph(AgentState)

    graph.add_node("planner", planner_node)

    graph.add_node("executor", executor_node)

    graph.add_edge(START, "planner")

    graph.add_conditional_edges(
        "planner",
        route_after_planning,
        {
            "executor": "executor",
            END: END
        }
    )

    graph.add_conditional_edges(
        "executor",
        route_after_execution,
        {
            "executor": "executor",
            END: END
        }
    )

    return graph.compile(
        checkpointer=InMemorySaver()
    )


workflow = build_workflow()


def run_workflow(user_request: str):

    config = {
        "configurable": {
            "thread_id": str(uuid4())
        },
        "recursion_limit": 30
    }

    initial_state = {
        "user_request": user_request,
        "status": "planning",
        "retry_count": 0,
        "max_retries": 2
    }

    result = workflow.invoke(
        initial_state,
        config=config
    )

    while result.get("__interrupt__"):

        pending = result["__interrupt__"][0].value

        print("\n===== AIREE ACTION APPROVAL =====")

        print("Action:", pending["action"])

        print("Description:", pending["description"])

        print("\nArguments:")

        for key, value in pending["arguments"].items():

            print(f"  {key}: {value!r}")

        answer = input(
            "\nApprove this action? (yes/no): "
        ).strip().lower()

        decision = {
            "approved": answer == "yes",
            "fingerprint": pending["fingerprint"]
        }

        result = workflow.invoke(
            Command(resume=decision),
            config=config
        )

    return result
