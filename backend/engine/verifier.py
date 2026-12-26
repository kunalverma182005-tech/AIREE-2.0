import json
import math

from datetime import datetime
from urllib.parse import urlparse


def is_valid_url(url):

    if not isinstance(url, str):
        return False

    try:

        parsed = urlparse(url)

        return (
            parsed.scheme in ("http", "https")
            and bool(parsed.hostname)
        )

    except ValueError:

        return False


def verify_result(record: dict) -> dict:

    tool = record.get("tool")
    result = record.get("result")

    issues = []

    # ======================================
    # GENERAL VALIDATION
    # ======================================

    if result is None:

        issues.append("Tool returned no result.")

    elif isinstance(result, str) and not result.strip():

        issues.append("Tool returned an empty response.")

    # ======================================
    # CALCULATOR VERIFICATION
    # ======================================

    elif tool in {"add_numbers", "calculate"}:

        if (
            isinstance(result, bool)
            or not isinstance(result, (int, float))
            or not math.isfinite(result)
        ):

            issues.append("Invalid numerical result.")

    # ======================================
    # DATE VERIFICATION
    # ======================================

    elif tool == "get_current_date":

        try:

            datetime.strptime(result, "%d %B %Y")

        except (ValueError, TypeError):

            issues.append("Invalid date format.")

    # ======================================
    # TIME VERIFICATION
    # ======================================

    elif tool == "get_current_time":

        try:

            datetime.strptime(result, "%I:%M %p")

        except (ValueError, TypeError):

            issues.append("Invalid time format.")

    # ======================================
    # WEB SEARCH VERIFICATION
    # ======================================

    elif tool == "web_search":

        try:

            results = json.loads(result)

            if not isinstance(results, list) or not results:

                issues.append("No usable search results.")

            else:

                for index, item in enumerate(results, 1):

                    if not isinstance(item, dict):

                        issues.append(
                            f"Result {index}: Invalid structure."
                        )

                        continue

                    title = item.get("title")

                    if (
                        not isinstance(title, str)
                        or not title.strip()
                    ):

                        issues.append(
                            f"Result {index}: Missing title."
                        )

                    if not is_valid_url(item.get("url")):

                        issues.append(
                            f"Result {index}: Invalid source URL."
                        )

        except (ValueError, TypeError):

            issues.append("Invalid search response.")

    # ======================================
    # REMINDER VERIFICATION
    # ======================================
    elif tool == "demo_reminder":

        if (
            not isinstance(result, str)
            or not result.startswith(
                "Demo reminder simulated successfully:"
            )
            or not result.endswith(
                "No real reminder was saved."
            )
        ):

            issues.append(
                "Demo reminder simulation could not be confirmed."
            )
    elif tool == "create_reminder":

        if (
            not isinstance(result, str)
            or not result.startswith(
                "Reminder saved successfully. ID:"
            )
        ):

            issues.append(
                "Reminder creation could not be confirmed."
            )

    elif tool == "mark_reminder_completed":

        if result != "Reminder marked as completed.":

            issues.append(
                "Reminder completion could not be confirmed."
            )

    elif tool == "remove_reminder":

        if result != "Reminder deleted successfully.":

            issues.append(
                "Reminder deletion could not be confirmed."
            )

    # ======================================
    # CALENDAR VERIFICATION
    # ======================================

    elif tool == "cancel_event":

        if result != "Event cancelled successfully.":

            issues.append(
                "Calendar cancellation could not be confirmed."
            )

    elif tool == "schedule_event":

        if not isinstance(result, str):

            issues.append("Invalid calendar response.")

        else:

            normalized = result.lower()

            failure_indicators = [
                "conflict",
                "failed",
                "invalid",
                "not found",
                "error",
                "cannot",
                "overlap"
            ]

            if any(
                word in normalized
                for word in failure_indicators
            ):

                issues.append(
                    "Calendar scheduling was unsuccessful."
                )

    # ======================================
    # RESPONSE VERIFICATION
    # ======================================

    elif tool == "respond":

        if not isinstance(result, str):

            issues.append("Invalid assistant response.")

    # ======================================
    # FINAL VERIFICATION REPORT
    # ======================================

    return {
        "step_id": record.get("step_id"),
        "tool": tool,
        "verified": len(issues) == 0,
        "issues": issues
    }