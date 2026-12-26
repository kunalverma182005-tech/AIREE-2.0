export type CoreState = 'idle' | 'processing' | 'executing' | 'success' | 'error';

export type PageId =
  | 'command-center'
  | 'chat'
  | 'agent-activity'
  | 'task-execution'
  | 'calendar'
  | 'reminders'
  | 'memory'
  | 'history'
  | 'settings';

export type ConnectionState = 'checking' | 'online' | 'offline';

export interface BackendStatusResponse {
  name: string;
  version: string;
  status: string;
}

export interface ChatRequest {
  message: string;
}

export interface ChatResponse {
  reply: string;
}

export interface BackendHealth {
  state: ConnectionState;
  latencyMs: number | null;
  lastCheckedAt: string | null;
  statusData: BackendStatusResponse | null;
  error: string | null;
  resolvedUrl: string;
}

export interface SessionMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  durationMs?: number;
  error?: boolean;
  source: 'live-api';
}

export interface RequestTraceEntry {
  id: string;
  endpoint:
  | 'GET /status'
  | 'POST /chat'
  | 'POST /tasks';
  requestPreview: string;
  status: 'pending' | 'success' | 'error';
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  responsePreview?: string;
  errorMessage?: string;
}

export interface ToolSpec {
  name: string;
  category: 'Reminders' | 'Calendar' | 'Web Search' | 'Utility';
  signature: string;
  description: string;
  parameters: Array<{
    name: string;
    type: string;
    required: boolean;
    note?: string;
  }>;
  safetyNote?: string;
}

export interface EndpointSpec {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  status: 'available' | 'pending';
  purpose: string;
  detail: string;
}

export interface AppSettings {
  /** Base URL for the FastAPI backend. Default "/api" uses the Vite dev proxy to http://127.0.0.1:8000 */
  backendUrl: string;
  /** Auto-poll GET /status interval in seconds (0 disables polling). */
  pollIntervalSeconds: number;
  /** Whether to reduce 3D particle count / pixel ratio for battery or older GPUs. */
  performanceMode: 'balanced' | 'quality' | 'eco';
  /** Allow ambient motion/animations. */
  reducedMotion: boolean;
}
