import sqlite3
from pathlib import Path
from datetime import datetime

DB_PATH = Path(__file__).parent / "airee.db"


def initialize_database():

    connection = sqlite3.connect(DB_PATH)

    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS reminders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task TEXT NOT NULL,
            due_date TEXT NOT NULL,
            due_time TEXT,
            status TEXT DEFAULT 'pending'
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            event_date TEXT NOT NULL,
            start_time TEXT NOT NULL,
            end_time TEXT NOT NULL,
            description TEXT
        )
    """)

    connection.commit()
    connection.close()
def add_reminder(task, due_date, due_time=None):

    connection = sqlite3.connect(DB_PATH)
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO reminders (task, due_date, due_time)
        VALUES (?, ?, ?)
    """, (task, due_date, due_time))

    reminder_id = cursor.lastrowid

    connection.commit()
    connection.close()

    return reminder_id


def get_reminders():

    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row

    cursor = connection.cursor()

    cursor.execute("SELECT * FROM reminders")

    reminders = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return reminders
def complete_reminder(reminder_id):

    connection = sqlite3.connect(DB_PATH)
    cursor = connection.cursor()

    cursor.execute("""
        UPDATE reminders
        SET status = 'completed'
        WHERE id = ?
    """, (reminder_id,))

    updated = cursor.rowcount

    connection.commit()
    connection.close()

    return updated > 0


def delete_reminder(reminder_id):

    connection = sqlite3.connect(DB_PATH)
    cursor = connection.cursor()

    cursor.execute("""
        DELETE FROM reminders
        WHERE id = ?
    """, (reminder_id,))

    deleted = cursor.rowcount

    connection.commit()
    connection.close()

    return deleted > 0

def save_message(role, message):

    connection = sqlite3.connect(DB_PATH)
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO conversations (role, message)
        VALUES (?, ?)
    """, (role, message))

    connection.commit()
    connection.close()


def get_conversation_history(limit=20):

    connection = sqlite3.connect(DB_PATH)
    cursor = connection.cursor()

    cursor.execute("""
        SELECT role, message
        FROM conversations
        ORDER BY id DESC
        LIMIT ?
    """, (limit,))

    messages = cursor.fetchall()

    connection.close()

    return list(reversed(messages))

def add_event(title, event_date, start_time, end_time, description=""):

    try:
        datetime.strptime(event_date, "%Y-%m-%d")
        datetime.strptime(start_time, "%H:%M")
        datetime.strptime(end_time, "%H:%M")
    except ValueError:
        return "Invalid date or time format."

    if start_time >= end_time:
        return "End time must be after start time."

    connection = sqlite3.connect(DB_PATH)
    cursor = connection.cursor()

    cursor.execute("BEGIN IMMEDIATE")

    cursor.execute("""
        SELECT title, start_time, end_time
        FROM events
        WHERE event_date = ?
        AND start_time < ?
        AND end_time > ?
    """, (event_date, end_time, start_time))

    conflict = cursor.fetchone()

    if conflict:
        connection.close()
        return f"Scheduling conflict with {conflict[0]} from {conflict[1]} to {conflict[2]}."

    cursor.execute("""
        INSERT INTO events
        (title, event_date, start_time, end_time, description)
        VALUES (?, ?, ?, ?, ?)
    """, (title, event_date, start_time, end_time, description))

    event_id = cursor.lastrowid

    connection.commit()
    connection.close()

    return f"Event scheduled successfully. ID: {event_id}"


def get_events():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    cursor = connection.cursor()

    cursor.execute("""
        SELECT * FROM events
        ORDER BY event_date, start_time
    """)

    events = [dict(row) for row in cursor.fetchall()]

    connection.close()

    return events

def delete_event(event_id):
    connection = sqlite3.connect(DB_PATH)
    cursor = connection.cursor()

    cursor.execute(
        "DELETE FROM events WHERE id = ?",
        (event_id,)
    )

    deleted = cursor.rowcount

    connection.commit()
    connection.close()

    return deleted > 0

if __name__ == "__main__":
    initialize_database()
    print("AIREE database initialized successfully")