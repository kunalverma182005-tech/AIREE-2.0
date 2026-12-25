from datetime import datetime
from langchain_core.tools import tool
from database import add_reminder, get_reminders
import json
from database import complete_reminder, delete_reminder
from ddgs import DDGS

from database import add_event, get_events, delete_event

@tool
def add_numbers(a: float, b: float) -> float:
    """Add two numbers and return their sum."""
    return a + b


@tool
def get_current_date() -> str:
    """Return the current local date."""
    return datetime.now().strftime("%d %B %Y")


@tool
def get_current_time() -> str:
    """Return the current local time."""
    return datetime.now().strftime("%I:%M %p")
@tool
def create_reminder(
    task: str,
    due_date: str,
    due_time: str = ""
) -> str:
    """Save a reminder. Date format YYYY-MM-DD.
    Time format HH:MM in 24-hour format.
    Ask the user if the required date is unclear."""

    reminder_id = add_reminder(
        task, due_date, due_time or None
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
    """Delete a reminder using its ID when explicitly requested by the user."""

    if delete_reminder(reminder_id):
        return "Reminder deleted successfully."

    return "Reminder not found."

@tool
def web_search(query: str) -> str:
    """Search the internet for current information."""

    try:
        results = DDGS().text(query, max_results=5)

        if not results:
            return "No search results found."

        clean_results = []

        for result in results:
            clean_results.append({
                "title": result.get("title", ""),
                "url": result.get("href", ""),
                "description": result.get("body", "")[:500]
            })

        return json.dumps(
            clean_results,
            ensure_ascii=False
        )

    except Exception as e:
        return f"Web search failed: {str(e)}"
    
@tool
def schedule_event(
    title: str,
    event_date: str,
    start_time: str,
    end_time: str,
    description: str = ""
) -> str:
    """Schedule a calendar event and check scheduling conflicts.
    Date must be YYYY-MM-DD.
    Time must be HH:MM in 24-hour format.
    Ask the user if required details are missing.
    """
    return add_event(
        title, event_date,
        start_time, end_time,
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
def schedule_event(
    title: str,
    event_date: str,
    start_time: str,
    end_time: str,
    description: str = ""
) -> str:
    """Schedule a calendar event and check scheduling conflicts.
    Date must be YYYY-MM-DD.
    Time must be HH:MM in 24-hour format.
    Ask the user if required details are missing.
    """
    return add_event(
        title, event_date,
        start_time, end_time,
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