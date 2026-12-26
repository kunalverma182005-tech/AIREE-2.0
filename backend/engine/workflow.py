
import time

from langgraph.graph import StateGraph, START, END
from langgraph.types import Command
from langgraph.checkpoint.memory import InMemorySaver

from engine.state import AgentState
from engine.planner import plan_task
from engine.executor import execute_step
from engine.approval import request_approval
from engine.permissions import requires_approval

from engine.activity_logger import (
    create_task_id,
    log_activity,
    get_activity
)


def planner_node(state: AgentState):

    task_id = state["task_id"]

    print("\n[WORKFLOW] Planning task...")

    log_activity(
        task_id,
        "planning_started",
        "running"
    )

    start = time.perf_counter()

    result = plan_task(state)

    duration = round(
        (time.perf_counter() - start) * 1000,
        2
    )

    if result.get("status") == "planning":

        log_activity(
            task_id,
            "planning_completed",
            "success",
            duration_ms=duration
        )

    elif result.get("status") == "failed":

        log_activity(
            task_id,
            "planning_failed",
            "failed",
            duration_ms=duration
        )

    return result


def executor_node(state: AgentState):

    task_id = state["task_id"]

    plan = state.get("plan", [])
    index = state.get("current_step", 0)

    if index >= len(plan):
        return {"status": "completed"}

    step = plan[index]

    step_id = step["id"]
    tool_name = step["tool"]

    approval = None

    if requires_approval(step):

        approval = request_approval(step)

        if not approval["approved"]:

            log_activity(
                task_id,
                "approval_rejected",
                "rejected",
                step_id=step_id,
                tool=tool_name
            )

            return {
                "status": "failed",
                "final_response": (
                    "Action cancelled: "
                    + approval["reason"]
                )
            }

        log_activity(
            task_id,
            "approval_granted",
            "success",
            step_id=step_id,
            tool=tool_name
        )

    print("\n[WORKFLOW] Executing step...")

    log_activity(
        task_id,
        "step_started",
        "running",
        step_id=step_id,
        tool=tool_name
    )

    log_activity(
        task_id,
        "tool_started",
        "running",
        step_id=step_id,
        tool=tool_name
    )

    start = time.perf_counter()

    result = execute_step(
        state,
        approval=approval
    )

    duration = round(
        (time.perf_counter() - start) * 1000,
        2
    )

    previous_count = len(
        state.get("execution_results", [])
    )

    execution_results = result.get(
        "execution_results", []
    )

    if len(execution_results) > previous_count:

        log_activity(
            task_id,
            "tool_completed",
            "success",
            step_id=step_id,
            tool=tool_name,
            duration_ms=duration
        )

        verification = execution_results[-1].get(
            "verification", {}
        )

        if verification.get("verified") is True:

            log_activity(
                task_id,
                "verification_passed",
                "success",
                step_id=step_id,
                tool=tool_name
            )

    else:

        log_activity(
            task_id,
            "tool_failed",
            "failed",
            step_id=step_id,
            tool=tool_name,
            duration_ms=duration
        )

        previous_failures = len(
            state.get("failed_steps", [])
        )

        failures = result.get(
            "failed_steps", []
        )

        if len(failures) > previous_failures:

            verification = failures[-1].get(
                "verification", {}
            )

            if verification.get("verified") is False:

                log_activity(
                    task_id,
                    "verification_failed",
                    "failed",
                    step_id=step_id,
                    tool=tool_name
                )

        if result.get("retry_count", 0) > state.get(
            "retry_count", 0
        ):

            log_activity(
                task_id,
                "replanning_started",
                "running",
                step_id=step_id,
                tool=tool_name,
                retry_count=result["retry_count"]
            )

    return result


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

    task_id = create_task_id()

    config = {
        "configurable": {
            "thread_id": task_id
        },
        "recursion_limit": 30
    }

    initial_state = {
        "task_id": task_id,
        "user_request": user_request,
        "status": "planning",
        "retry_count": 0,
        "max_retries": 2
    }

    log_activity(
        task_id,
        "task_started",
        "started"
    )

    print("\n[TASK ID]", task_id)

    try:

        result = workflow.invoke(
            initial_state,
            config=config
        )

        while result.get("__interrupt__"):

            pending = result["__interrupt__"][0].value

            log_activity(
                task_id,
                "approval_requested",
                "pending",
                step_id=pending["step_id"],
                tool=pending["action"]
            )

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

        if result.get("status") == "completed":

            log_activity(
                task_id,
                "task_completed",
                "success"
            )

        elif result.get("status") == "failed":

            activities = get_activity(task_id)

            rejected = any(
                item["event"] == "approval_rejected"
                for item in activities
            )

            log_activity(
                task_id,
                "task_cancelled" if rejected else "task_failed",
                "cancelled" if rejected else "failed"
            )

        result["activity"] = get_activity(task_id)

        return result

    except KeyboardInterrupt:

        log_activity(
            task_id,
            "task_cancelled",
            "cancelled"
        )

        raise

    except Exception:

        log_activity(
            task_id,
            "task_failed",
            "failed"
        )

        raise
