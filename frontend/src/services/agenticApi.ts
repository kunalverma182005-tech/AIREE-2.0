
import { normalizeBaseUrl } from './aireeApi';

export type TaskStatus =
  | 'planning'
  | 'executing'
  | 'verifying'
  | 'replanning'
  | 'awaiting_approval'
  | 'awaiting_clarification'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface TaskCreated {
  task_id: string;
  task_token: string;
  status: TaskStatus;
}

export interface TaskStep {
  id: number;
  tool: string;
  description: string;
}

export interface TaskApproval {
  approval_id: string;
  step_id: number;
  action: string;
  description: string;
  arguments: Record<string, unknown>;
}

export interface AgentTask {
  task_id: string;
  status: TaskStatus;
  goal: string;
  plan: TaskStep[];
  current_step: number;
  retry_count: number;
  final_response: string;
  approval: TaskApproval | null;
}

export interface ActivityEvent {
  event_id: string;
  task_id: string;
  timestamp: string;
  event: string;
  status: string;
  step_id?: number | null;
  tool?: string | null;
  duration_ms?: number | null;
  retry_count?: number | null;
}

export interface TaskActivity {
  task_id: string;
  activity: ActivityEvent[];
}

interface ApprovalResponse {
  task_id: string;
  status: TaskStatus;
}

async function request<T>(
  baseUrl: string,
  path: string,
  method: 'GET' | 'POST' = 'GET',
  body?: unknown,
  token?: string
): Promise<T> {
  const controller = new AbortController();

  const timeout = window.setTimeout(
    () => controller.abort(),
    15000
  );

  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers['x-task-token'] = token;
    }

    const response = await fetch(
      `${normalizeBaseUrl(baseUrl)}${path}`,
      {
        method,
        headers,
        body:
          body !== undefined
            ? JSON.stringify(body)
            : undefined,
        signal: controller.signal,
        redirect: 'error',
        cache: 'no-store',
      }
    );

    if (!response.ok) {
      throw new Error(
        `AIREE API request failed: HTTP ${response.status}`
      );
    }

    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timeout);
  }
}

export const agenticApi = {
  createTask(
    baseUrl: string,
    message: string
  ): Promise<TaskCreated> {
    return request<TaskCreated>(
      baseUrl,
      '/tasks',
      'POST',
      { message }
    );
  },

  getTask(
    baseUrl: string,
    taskId: string,
    token: string
  ): Promise<AgentTask> {
    return request<AgentTask>(
      baseUrl,
      `/tasks/${encodeURIComponent(taskId)}`,
      'GET',
      undefined,
      token
    );
  },

  getActivity(
    baseUrl: string,
    taskId: string,
    token: string
  ): Promise<TaskActivity> {
    return request<TaskActivity>(
      baseUrl,
      `/tasks/${encodeURIComponent(taskId)}/activity`,
      'GET',
      undefined,
      token
    );
  },

  submitApproval(
    baseUrl: string,
    taskId: string,
    token: string,
    approvalId: string,
    approved: boolean
  ): Promise<ApprovalResponse> {
    return request<ApprovalResponse>(
      baseUrl,
      `/tasks/${encodeURIComponent(taskId)}/approval`,
      'POST',
      {
        approval_id: approvalId,
        approved,
      },
      token
    );
  },
};

