
from engine.tool_registry import MUTATING_TOOLS


def requires_approval(step: dict) -> bool:

    return (
        step.get("requires_approval", False)
        or step.get("tool") in MUTATING_TOOLS
    )


def check_permission(
    step: dict,
    approval: dict | None = None
) -> dict:

    if not requires_approval(step):

        return {
            "allowed": True,
            "reason": "Read-only action permitted."
        }

    if approval:

        from engine.approval import action_fingerprint

        if (
            approval.get("approved") is True
            and approval.get("fingerprint")
            == action_fingerprint(step)
        ):

            return {
                "allowed": True,
                "reason": "Human approval verified."
            }

    return {
        "allowed": False,
        "reason": "Human approval required."
    }
