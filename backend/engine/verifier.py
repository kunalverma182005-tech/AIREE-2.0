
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

    if result is None:
        issues.append("Tool returned no result.")

    elif isinstance(result, str) and not result.strip():
        issues.append("Tool returned an empty response.")

    elif tool == "add_numbers":

        if (
            isinstance(result, bool)
            or not isinstance(result, (int, float))
            or not math.isfinite(result)
        ):
            issues.append("Invalid numerical result.")

    elif tool == "get_current_date":

        try:
            datetime.strptime(result, "%d %B %Y")

        except (ValueError, TypeError):
            issues.append("Invalid date format.")

    elif tool == "get_current_time":

        try:
            datetime.strptime(result, "%I:%M %p")

        except (ValueError, TypeError):
            issues.append("Invalid time format.")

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

                    if not item.get("title"):
                        issues.append(
                            f"Result {index}: Missing title."
                        )

                    if not is_valid_url(item.get("url")):
                        issues.append(
                            f"Result {index}: Invalid source URL."
                        )

        except (ValueError, TypeError):
            issues.append("Invalid search response.")

    return {
        "step_id": record.get("step_id"),
        "tool": tool,
        "verified": len(issues) == 0,
        "issues": issues
    }
