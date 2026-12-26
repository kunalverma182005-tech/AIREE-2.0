import os

PUBLIC_DEMO = (
    os.getenv("AIREE_PUBLIC_DEMO", "false")
    .strip()
    .lower() == "true"
)

PUBLIC_TOOLS = frozenset({
    "add_numbers",
    "calculate",
    "get_current_date",
    "get_current_time",
    "web_search",
    "demo_reminder",
    "respond"
})


def is_tool_allowed(tool_name: str) -> bool:

    if not PUBLIC_DEMO:
        return True

    return tool_name in PUBLIC_TOOLS