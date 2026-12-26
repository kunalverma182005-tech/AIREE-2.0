
import json
import hashlib

from langgraph.types import interrupt

from engine.permissions import requires_approval


def action_fingerprint(step: dict) -> str:

    action = {
        "step_id": step["id"],
        "tool": step["tool"],
        "arguments": step.get("arguments", {})
    }

    payload = json.dumps(
        action,
        sort_keys=True,
        ensure_ascii=False,
        separators=(",", ":")
    )

    return hashlib.sha256(
        payload.encode("utf-8")
    ).hexdigest()


def request_approval(step: dict) -> dict:

    if not requires_approval(step):

        return {
            "approved": True,
            "reason": "Approval not required."
        }

    fingerprint = action_fingerprint(step)

    approval_request = {
        "type": "human_approval",
        "step_id": step["id"],
        "action": step["tool"],
        "description": step["description"],
        "arguments": step.get("arguments", {}),
        "fingerprint": fingerprint
    }

    decision = interrupt(approval_request)

    if not isinstance(decision, dict):

        return {
            "approved": False,
            "reason": "Invalid approval response."
        }

    if decision.get("fingerprint") != fingerprint:

        return {
            "approved": False,
            "reason": "Approval does not match action."
        }

    if decision.get("approved") is not True:

        return {
            "approved": False,
            "reason": "Action rejected by user."
        }

    return {
        "approved": True,
        "fingerprint": fingerprint,
        "reason": "Action approved by user."
    }
