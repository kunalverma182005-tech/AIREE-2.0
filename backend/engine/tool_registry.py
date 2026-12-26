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


def get_tool(tool_name: str):

    if tool_name not in TOOL_REGISTRY:

        raise ValueError(f"Unknown tool: {tool_name}")

    return TOOL_REGISTRY[tool_name]


def get_tool_schemas():

    schemas = {}

    for name, tool in TOOL_REGISTRY.items():

        schemas[name] = {

            "description": tool.description,

            "parameters": (
                tool.args_schema.model_json_schema()
            ),

            "requires_approval": name in MUTATING_TOOLS
        }

    return schemas