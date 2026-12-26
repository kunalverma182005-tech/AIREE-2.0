
import json

from datetime import datetime
from langchain_core.tools import tool
from ddgs import DDGS

from database import (
    add_reminder,
    get_reminders,
    complete_reminder,
    delete_reminder,
    add_event,
    get_events,
    delete_event
)


@tool
def add_numbers(a: float, b: float) -> float:
    """Add two numbers and return their sum."""
    return a + b


@tool
def get_current_date() -> str:
    """Return the current local date in DD Month YYYY format."""
    return datetime.now().strftime("%d %B %Y")


@tool
def get_current_time() -> str:
    """Return the current local time in 12-hour format."""
    return datetime.now().strftime("%I:%M %p")


@tool
def create_reminder(
    task: str,
    due_date: str,
    due_time: str = ""
) -> str:
    """Save a reminder. Date format YYYY-MM-DD.
    Time format HH:MM in 24-hour format.
    Ask the user if the required date is unclear.
    """

    reminder_id = add_reminder(
        task,
        due_date,
        due_time or None
    )

    return f"Reminder saved successfully. ID: {reminder_id}"


@tool
def view_reminders() -> str:
    """Retrieve all saved reminders from the database."""

    reminders = get_reminders()

    if not reminders:
        return "No reminders found in the database."

    return json.dumps(reminders)


@tool
def mark_reminder_completed(reminder_id: int) -> str:
    """Mark a reminder as completed using its ID."""

    if complete_reminder(reminder_id):
        return "Reminder marked as completed."

    return "Reminder not found."


@tool
def remove_reminder(reminder_id: int) -> str:
    """Delete a reminder only when explicitly requested."""

    if delete_reminder(reminder_id):
        return "Reminder deleted successfully."

    return "Reminder not found."



@tool
def web_search(query: str) -> str:
    """Search the web for current information and source URLs."""

    import json
    from urllib.parse import urlparse
    from ddgs import DDGS

    backends = [
        "google",
        "duckduckgo",
        "brave",
        "bing"
    ]

    results = []
    seen_urls = set()
    errors = []

    for backend in backends:

        try:

            print(f"[SEARCH] Trying {backend}...")

            raw_results = DDGS(timeout=10).text(
                query,
                max_results=5,
                backend=backend
            )

            for item in raw_results:

                url = item.get("href", "")
                title = item.get("title", "")
                description = item.get("body", "")

                if not isinstance(url, str):
                    continue

                if not isinstance(title, str):
                    continue

                url = url.strip()
                title = title.strip()

                try:
                    parsed = urlparse(url)

                    valid_url = (
                        parsed.scheme in ("http", "https")
                        and bool(parsed.hostname)
                    )

                except ValueError:
                    valid_url = False

                if not valid_url:

                    print("[SEARCH] Invalid URL skipped")

                    continue

                if not title:
                    continue

                if url in seen_urls:
                    continue

                seen_urls.add(url)

                results.append({
                    "title": title,
                    "url": url,
                    "description": str(description)[:500],
                    "backend": backend
                })

                if len(results) >= 5:
                    break

            if results:

                print(
                    f"[SEARCH] {backend}: "
                    f"{len(results)} usable results"
                )

            if len(results) >= 5:
                break

        except Exception as error:

            errors.append(
                f"{backend}: {str(error)}"
            )

            print(f"[SEARCH] {backend} failed")

    if not results:

        print("[SEARCH] Provider errors:", errors)

        return "Web search failed: No usable search results."

    return json.dumps(
        results,
        ensure_ascii=False
    )



@tool
def schedule_event(
    title: str,
    event_date: str,
    start_time: str,
    end_time: str,
    description: str = ""
) -> str:
    """Schedule a calendar event and check conflicts.
    Date format YYYY-MM-DD.
    Time format HH:MM in 24-hour format.
    Ask if required details are missing.
    """

    return add_event(
        title,
        event_date,
        start_time,
        end_time,
        description
    )


@tool
def view_events() -> str:
    """Retrieve all scheduled calendar events."""

    events = get_events()

    if not events:
        return "No calendar events found."

    return json.dumps(events)


@tool
def cancel_event(event_id: int) -> str:
    """Cancel a calendar event only when explicitly requested."""

    if delete_event(event_id):
        return "Event cancelled successfully."

    return "Event not found."
