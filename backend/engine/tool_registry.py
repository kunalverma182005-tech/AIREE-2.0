from langchain_core.tools import tool
from cloud_config import PUBLIC_DEMO, is_tool_allowed

from tools import (
    add_numbers,
    calculate,
    get_current_date,
    get_current_time,
    create_reminder,
    view_reminders,
    mark_reminder_completed,
    remove_reminder,
    web_search,
    schedule_event,
    view_events,
    cancel_event
)


@tool
def demo_reminder(task: str, due_date: str) -> str:
    """Simulate creating a reminder without saving personal data."""

    return (
        f"Demo reminder simulated successfully: "
        f"{task} on {due_date}. "
        f"No real reminder was saved."
    )


TOOL_REGISTRY = {
    "add_numbers": add_numbers,
    "calculate": calculate,
    "get_current_date": get_current_date,
    "get_current_time": get_current_time,
    "create_reminder": create_reminder,
    "view_reminders": view_reminders,
    "mark_reminder_completed": mark_reminder_completed,
    "remove_reminder": remove_reminder,
    "web_search": web_search,
    "schedule_event": schedule_event,
    "view_events": view_events,
    "cancel_event": cancel_event
}


MUTATING_TOOLS = {
    "create_reminder",
    "mark_reminder_completed",
    "remove_reminder",
    "schedule_event",
    "cancel_event"
}


if PUBLIC_DEMO:

    TOOL_REGISTRY["demo_reminder"] = demo_reminder

    MUTATING_TOOLS.add("demo_reminder")

    TOOL_REGISTRY = {
        name: registered_tool
        for name, registered_tool in TOOL_REGISTRY.items()
        if is_tool_allowed(name)
    }


def get_tool(tool_name: str):

    if not is_tool_allowed(tool_name):

        raise ValueError(
            f"Tool disabled in public demo: {tool_name}"
        )

    if tool_name not in TOOL_REGISTRY:

        raise ValueError(f"Unknown tool: {tool_name}")

    return TOOL_REGISTRY[tool_name]


def get_tool_schemas():

    schemas = {}

    for name, registered_tool in TOOL_REGISTRY.items():

        schemas[name] = {
            "description": registered_tool.description,
            "parameters": (
                registered_tool.args_schema.model_json_schema()
            ),
            "requires_approval": name in MUTATING_TOOLS
        }

    return schemas