import type { EndpointSpec, ToolSpec } from '../types/airee';

/**
 * Accurate architecture metadata sourced directly from:
 * - backend/main.py
 * - backend/agent.py
 * - backend/tools.py
 * - backend/database.py
 * - backend/memory.py
 *
 * These specs describe backend capabilities only — they are NOT fake live records.
 */
export const BACKEND_ARCHITECTURE = {
  framework: 'Python FastAPI',
  llmModel: 'openai/gpt-oss-20b',
  llmProvider: 'Groq (ChatGroq, temperature=0)',
  orchestrator: 'LangGraph create_react_agent',
  languages: ['English', 'Hindi', 'Hinglish'],
  relationalDb: {
    engine: 'SQLite (airee.db)',
    tables: ['reminders', 'conversations', 'events'],
    historyWindow: 20,
  },
  vectorDb: {
    engine: 'ChromaDB (vector_db)',
    collection: 'airee_memory',
    metric: 'cosine',
    embeddingModel: 'paraphrase-multilingual-MiniLM-L12-v2',
    distanceThreshold: 0.5,
    topK: 3,
  },
} as const;

export const CALLABLE_TOOLS: ToolSpec[] = [
  {
    name: 'create_reminder',
    category: 'Reminders',
    signature: 'create_reminder(task: str, due_date: str, due_time: str = "") -> str',
    description: 'Persists a new reminder in SQLite with due date (YYYY-MM-DD) and optional 24-hour time.',
    parameters: [
      { name: 'task', type: 'str', required: true, note: 'Reminder description' },
      { name: 'due_date', type: 'str', required: true, note: 'Format: YYYY-MM-DD' },
      { name: 'due_time', type: 'str', required: false, note: 'Format: HH:MM (24h)' },
    ],
  },
  {
    name: 'view_reminders',
    category: 'Reminders',
    signature: 'view_reminders() -> str',
    description: 'Retrieves all saved reminders from SQLite as JSON.',
    parameters: [],
  },
  {
    name: 'mark_reminder_completed',
    category: 'Reminders',
    signature: 'mark_reminder_completed(reminder_id: int) -> str',
    description: 'Marks an existing reminder row as completed using its numeric ID.',
    parameters: [{ name: 'reminder_id', type: 'int', required: true }],
  },
  {
    name: 'remove_reminder',
    category: 'Reminders',
    signature: 'remove_reminder(reminder_id: int) -> str',
    description: 'Deletes a reminder by ID when explicitly requested by the user.',
    parameters: [{ name: 'reminder_id', type: 'int', required: true }],
    safetyNote: 'Destructive action — agent requires explicit user request.',
  },
  {
    name: 'schedule_event',
    category: 'Calendar',
    signature: 'schedule_event(title: str, event_date: str, start_time: str, end_time: str, description: str = "") -> str',
    description: 'Schedules a calendar event inside a BEGIN IMMEDIATE transaction with overlap conflict detection.',
    parameters: [
      { name: 'title', type: 'str', required: true },
      { name: 'event_date', type: 'str', required: true, note: 'Format: YYYY-MM-DD' },
      { name: 'start_time', type: 'str', required: true, note: 'Format: HH:MM (24h)' },
      { name: 'end_time', type: 'str', required: true, note: 'Format: HH:MM (24h)' },
      { name: 'description', type: 'str', required: false },
    ],
    safetyNote: 'Rejects overlapping events and reports conflicting title/time range.',
  },
  {
    name: 'view_events',
    category: 'Calendar',
    signature: 'view_events() -> str',
    description: 'Retrieves all scheduled events ordered by event_date and start_time as JSON.',
    parameters: [],
  },
  {
    name: 'cancel_event',
    category: 'Calendar',
    signature: 'cancel_event(event_id: int) -> str',
    description: 'Cancels and deletes a calendar event by ID when explicitly requested.',
    parameters: [{ name: 'event_id', type: 'int', required: true }],
    safetyNote: 'Destructive action — agent requires explicit user request.',
  },
  {
    name: 'web_search',
    category: 'Web Search',
    signature: 'web_search(query: str) -> str',
    description: 'Searches the web via DuckDuckGo (DDGS) returning up to 5 structured title/url/description results.',
    parameters: [{ name: 'query', type: 'str', required: true }],
    safetyNote: 'Treats search snippets as untrusted data; preserves source URLs verbatim.',
  },
  {
    name: 'get_current_date',
    category: 'Utility',
    signature: 'get_current_date() -> str',
    description: 'Returns the server local date formatted as "%d %B %Y".',
    parameters: [],
  },
  {
    name: 'get_current_time',
    category: 'Utility',
    signature: 'get_current_time() -> str',
    description: 'Returns the server local time formatted as "%I:%M %p".',
    parameters: [],
  },
  {
    name: 'add_numbers',
    category: 'Utility',
    signature: 'add_numbers(a: float, b: float) -> float',
    description: 'Adds two floating-point numbers and returns their sum.',
    parameters: [
      { name: 'a', type: 'float', required: true },
      { name: 'b', type: 'float', required: true },
    ],
  },
];

export const BACKEND_ENDPOINTS: EndpointSpec[] = [
  {
    method: 'GET',
    path: '/status',
    status: 'available',
    purpose: 'Health & Identity Check',
    detail: 'Returns { name: "AIREE", version: "2.0", status: "online" }.',
  },
  {
    method: 'POST',
    path: '/chat',
    status: 'available',
    purpose: 'Agent Invocation',
    detail: 'Accepts { message: string }, runs LangGraph agent with hybrid memory, returns { reply: string }.',
  },
  {
    method: 'GET',
    path: '/agent/trace',
    status: 'pending',
    purpose: 'Tool Execution Telemetry & Step Stream',
    detail: 'Required for live LangGraph intermediate tool calls, arguments, results, and multi-step progress.',
  },
  {
    method: 'GET',
    path: '/events',
    status: 'pending',
    purpose: 'Calendar Events Read API',
    detail: 'Required to populate the structured Calendar grid directly from SQLite events table.',
  },
  {
    method: 'GET',
    path: '/reminders',
    status: 'pending',
    purpose: 'Reminders Read/Toggle API',
    detail: 'Required to list, filter, complete, and remove reminders directly from SQLite reminders table.',
  },
  {
    method: 'GET',
    path: '/memory',
    status: 'pending',
    purpose: 'ChromaDB Semantic Memory Explorer',
    detail: 'Required to inspect stored embeddings, cosine distances, and semantic search hits.',
  },
  {
    method: 'GET',
    path: '/history',
    status: 'pending',
    purpose: 'SQLite Conversation History API',
    detail: 'Required to paginate and search persisted user/assistant turns from SQLite conversations table.',
  },
];
