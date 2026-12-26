
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  DEFAULT_BACKEND_URL,
  aireeApi,
  normalizeBaseUrl,
} from '../services/aireeApi';

import {
  agenticApi,
  type AgentTask,
  type ActivityEvent,
} from '../services/agenticApi';

import type {
  AppSettings,
  BackendHealth,
  CoreState,
  PageId,
  RequestTraceEntry,
  SessionMessage,
} from '../types/airee';

const SETTINGS_STORAGE_KEY = 'airee2.settings.v1';

const DEFAULT_SETTINGS: AppSettings = {
  backendUrl: DEFAULT_BACKEND_URL,
  pollIntervalSeconds: 20,
  performanceMode: 'balanced',
  reducedMotion: false,
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(
      SETTINGS_STORAGE_KEY
    );

    if (!raw) return DEFAULT_SETTINGS;

    const parsed = JSON.parse(raw) as Partial<AppSettings>;

    return {
      backendUrl:
        typeof parsed.backendUrl === 'string'
          ? normalizeBaseUrl(parsed.backendUrl)
          : DEFAULT_BACKEND_URL,

      pollIntervalSeconds:
        typeof parsed.pollIntervalSeconds === 'number' &&
        parsed.pollIntervalSeconds >= 0
          ? parsed.pollIntervalSeconds
          : 20,

      performanceMode:
        parsed.performanceMode === 'eco' ||
        parsed.performanceMode === 'quality' ||
        parsed.performanceMode === 'balanced'
          ? parsed.performanceMode
          : 'balanced',

      reducedMotion: Boolean(parsed.reducedMotion),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface SendMessageOptions {
  navigateToChat?: boolean;
}

interface TaskSession {
  taskId: string;
  token: string;
  baseUrl: string;
  traceId: string;
  startedAt: number;
}

interface AireeContextValue {
  activePage: PageId;
  setActivePage: (page: PageId) => void;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;

  health: BackendHealth;
  checkStatus: (overrideUrl?: string) => Promise<void>;

  coreState: CoreState;
  coreStateOverride: CoreState | null;
  setCoreStateOverride: (state: CoreState | null) => void;

  messages: SessionMessage[];
  isSending: boolean;
  lastError: string | null;

  sendMessage: (
    text: string,
    options?: SendMessageOptions
  ) => Promise<void>;

  clearSessionMessages: () => void;

  traces: RequestTraceEntry[];
  clearTraces: () => void;

  activePromptDraft: string;
  setActivePromptDraft: (draft: string) => void;
  dispatchQuickPrompt: (prompt: string) => void;

  activeTask: AgentTask | null;
  activity: ActivityEvent[];
  activityError: string | null;

  approvalBusy: boolean;
  submitApproval: (approved: boolean) => Promise<void>;
}

const AireeContext =
  createContext<AireeContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

const TERMINAL_STATUSES = new Set([
  'completed',
  'failed',
  'cancelled',
  'awaiting_clarification',
]);

export function AireeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [activePage, setActivePage] =
    useState<PageId>('command-center');

  const [settings, setSettings] =
    useState<AppSettings>(loadInitialSettings);

  const [health, setHealth] = useState<BackendHealth>({
    state: 'checking',
    latencyMs: null,
    lastCheckedAt: null,
    statusData: null,
    error: null,
    resolvedUrl: `${normalizeBaseUrl(
      settings.backendUrl
    )}/status`,
  });

  const [derivedCoreState, setDerivedCoreState] =
    useState<CoreState>('idle');

  const [coreStateOverride, setCoreStateOverride] =
    useState<CoreState | null>(null);

  const [messages, setMessages] =
    useState<SessionMessage[]>([]);

  const [isSending, setIsSending] = useState(false);

  const [lastError, setLastError] =
    useState<string | null>(null);

  const [traces, setTraces] =
    useState<RequestTraceEntry[]>([]);

  const [activePromptDraft, setActivePromptDraft] =
    useState('');

  const [activeTask, setActiveTask] =
    useState<AgentTask | null>(null);

  const [activity, setActivity] =
    useState<ActivityEvent[]>([]);

  const [activityError, setActivityError] =
    useState<string | null>(null);

  const [approvalBusy, setApprovalBusy] =
    useState(false);

  const [taskSession, setTaskSession] =
    useState<TaskSession | null>(null);

  const resetTimerRef = useRef<number | null>(null);
  const taskLockRef = useRef(false);
  const approvalLockRef = useRef(false);
  const mountedRef = useRef(true);

  const scheduleIdleReset = useCallback((ms = 3200) => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }

    resetTimerRef.current = window.setTimeout(() => {
      setDerivedCoreState('idle');
      resetTimerRef.current = null;
    }, ms);
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(settings)
      );
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const appendTrace = useCallback(
    (entry: RequestTraceEntry) => {
      setTraces((prev) => [entry, ...prev].slice(0, 60));
    },
    []
  );

  const updateTrace = useCallback(
    (id: string, patch: Partial<RequestTraceEntry>) => {
      setTraces((prev) =>
        prev.map((trace) =>
          trace.id === id
            ? { ...trace, ...patch }
            : trace
        )
      );
    },
    []
  );

  const checkStatus = useCallback(
    async (overrideUrl?: string) => {
      const targetBase = normalizeBaseUrl(
        overrideUrl ?? settings.backendUrl
      );

      const traceId = makeId('status');

      setHealth((prev) => ({
        ...prev,
        state: 'checking',
        resolvedUrl: `${targetBase}/status`,
      }));

      appendTrace({
        id: traceId,
        endpoint: 'GET /status',
        requestPreview: `Health check: ${targetBase}/status`,
        status: 'pending',
        startedAt: new Date().toISOString(),
      });

      try {
        const result = await aireeApi.getStatus(targetBase);

        setHealth({
          state: 'online',
          latencyMs: result.latencyMs,
          lastCheckedAt: new Date().toISOString(),
          statusData: result.data,
          error: null,
          resolvedUrl: result.url,
        });

        updateTrace(traceId, {
          status: 'success',
          completedAt: new Date().toISOString(),
          durationMs: result.latencyMs,
          responsePreview: JSON.stringify(result.data),
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Backend unavailable';

        setHealth({
          state: 'offline',
          latencyMs: null,
          lastCheckedAt: new Date().toISOString(),
          statusData: null,
          error: msg,
          resolvedUrl: `${targetBase}/status`,
        });

        updateTrace(traceId, {
          status: 'error',
          completedAt: new Date().toISOString(),
          errorMessage: msg,
        });
      }
    },
    [appendTrace, settings.backendUrl, updateTrace]
  );

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  useEffect(() => {
    if (settings.pollIntervalSeconds <= 0) return;

    const interval = window.setInterval(() => {
      void checkStatus();
    }, settings.pollIntervalSeconds * 1000);

    return () => window.clearInterval(interval);
  }, [checkStatus, settings.pollIntervalSeconds]);

  const finishTask = useCallback(
    (task: AgentTask, session: TaskSession) => {
      const failed = task.status === 'failed';
      const cancelled = task.status === 'cancelled';

      const content = cancelled
        ? 'Task cancelled. Approval was rejected.'
        : task.final_response ||
          `Task ended with status: ${task.status}`;

      setMessages((prev) => [
        ...prev,
        {
          id: makeId('assistant'),
          role: 'assistant',
          content,
          timestamp: new Date().toISOString(),
          durationMs: Math.round(
            performance.now() - session.startedAt
          ),
          source: 'live-api',
          error: failed,
        },
      ]);

      updateTrace(session.traceId, {
        status: failed || cancelled ? 'error' : 'success',
        completedAt: new Date().toISOString(),
        durationMs: Math.round(
          performance.now() - session.startedAt
        ),
        responsePreview: content.slice(0, 180),
      });

      setLastError(failed ? content : null);

      setDerivedCoreState(
        failed ? 'error' : cancelled ? 'idle' : 'success'
      );

      setIsSending(false);
      setTaskSession(null);

      taskLockRef.current = false;

      scheduleIdleReset();
    },
    [scheduleIdleReset, updateTrace]
  );

  // Poll actual task status and backend activity.
  useEffect(() => {
    if (!taskSession) return;

    let stopped = false;
    let timer: number | undefined;

    const session = taskSession;

    const poll = async () => {
      try {
        const task = await agenticApi.getTask(
          session.baseUrl,
          session.taskId,
          session.token
        );

        if (stopped) return;

        setActiveTask(task);
        setLastError(null);

        if (task.status === 'awaiting_approval') {
          setDerivedCoreState('idle');
        } else if (task.status === 'planning') {
          setDerivedCoreState('processing');
        } else if (!TERMINAL_STATUSES.has(task.status)) {
          setDerivedCoreState('executing');
        }

        try {
          const result = await agenticApi.getActivity(
            session.baseUrl,
            session.taskId,
            session.token
          );

          if (stopped) return;

          setActivity(result.activity);
          setActivityError(null);

          if (
            task.status === 'planning' &&
            result.activity.some(
              (event) => event.event === 'tool_started'
            )
          ) {
            setDerivedCoreState('executing');
          }
        } catch {
          if (stopped) return;

          setActivityError(
            'Activity timeline temporarily unavailable.'
          );
        }

        if (TERMINAL_STATUSES.has(task.status)) {
          finishTask(task, session);
          return;
        }
      } catch (err) {
        if (stopped) return;

        setLastError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve task status.'
        );

        // A missing task cannot be recovered after expiry
        // or a backend restart.
        if (
          err instanceof Error &&
          err.message.includes('HTTP 404')
        ) {
          setMessages((prev) => [
            ...prev,
            {
              id: makeId('error'),
              role: 'assistant',
              content:
                'Task is no longer available. Its final outcome could not be confirmed.',
              timestamp: new Date().toISOString(),
              source: 'live-api',
              error: true,
            },
          ]);

          updateTrace(session.traceId, {
            status: 'error',
            completedAt: new Date().toISOString(),
            errorMessage: 'Task no longer available',
          });

          setActiveTask(null);
          setTaskSession(null);
          setIsSending(false);
          setDerivedCoreState('error');

          taskLockRef.current = false;
          scheduleIdleReset();

          return;
        }
      }

      if (!stopped) {
        timer = window.setTimeout(poll, 1500);
      }
    };

    void poll();

    return () => {
      stopped = true;

      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [
    taskSession,
    finishTask,
    scheduleIdleReset,
    updateTrace,
  ]);

  const sendMessage = useCallback(
    async (
      rawText: string,
      options?: SendMessageOptions
    ) => {
      const text = rawText.trim();

      if (!text || taskLockRef.current) return;

      taskLockRef.current = true;

      if (options?.navigateToChat) {
        setActivePage('chat');
      }

      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }

      const traceId = makeId('task');
      const startedAt = performance.now();

      setMessages((prev) => [
        ...prev,
        {
          id: makeId('user'),
          role: 'user',
          content: text,
          timestamp: new Date().toISOString(),
          source: 'live-api',
        },
      ]);

      setIsSending(true);
      setLastError(null);
      setActivityError(null);
      setActiveTask(null);
      setActivity([]);
      setDerivedCoreState('processing');

      appendTrace({
        id: traceId,
        endpoint: 'POST /tasks',
        requestPreview: text.slice(0, 140),
        status: 'pending',
        startedAt: new Date().toISOString(),
      });

      try {
        const baseUrl = normalizeBaseUrl(
          settings.backendUrl
        );

        const result = await agenticApi.createTask(
          baseUrl,
          text
        );

        if (!mountedRef.current) return;

        setTaskSession({
          taskId: result.task_id,
          token: result.task_token,
          baseUrl,
          traceId,
          startedAt,
        });
      } catch (err) {
        if (!mountedRef.current) return;

        const message =
          err instanceof Error
            ? err.message
            : 'Unable to create task.';

        setLastError(message);
        setDerivedCoreState('error');
        setIsSending(false);

        taskLockRef.current = false;

        setMessages((prev) => [
          ...prev,
          {
            id: makeId('error'),
            role: 'assistant',
            content: `Task creation could not be confirmed.\n\n${message}`,
            timestamp: new Date().toISOString(),
            source: 'live-api',
            error: true,
          },
        ]);

        updateTrace(traceId, {
          status: 'error',
          completedAt: new Date().toISOString(),
          errorMessage: message,
        });

        scheduleIdleReset();
      }
    },
    [
      appendTrace,
      settings.backendUrl,
      scheduleIdleReset,
      updateTrace,
    ]
  );

  const submitApproval = useCallback(
    async (approved: boolean) => {
      if (
        !taskSession ||
        !activeTask?.approval ||
        activeTask.status !== 'awaiting_approval' ||
        approvalLockRef.current
      ) {
        return;
      }

      approvalLockRef.current = true;
      setApprovalBusy(true);
      setLastError(null);

      try {
        await agenticApi.submitApproval(
          taskSession.baseUrl,
          taskSession.taskId,
          taskSession.token,
          activeTask.approval.approval_id,
          approved
        );
setActiveTask((prev) => {
  if (
    !prev ||
    !prev.approval ||
    prev.approval.approval_id !==
      activeTask.approval?.approval_id
  ) {
    return prev;
  }

  return {
    ...prev,
    status: 'executing',
    approval: null,
  };
});
        setDerivedCoreState('executing');
      } catch (err) {
        setLastError(
          err instanceof Error
            ? err.message
            : 'Approval could not be confirmed.'
        );
      } finally {
        approvalLockRef.current = false;
        setApprovalBusy(false);
      }
    },
    [activeTask, taskSession]
  );

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => ({
        ...prev,
        ...patch,
        backendUrl:
          typeof patch.backendUrl === 'string'
            ? normalizeBaseUrl(patch.backendUrl)
            : prev.backendUrl,
      }));
    },
    []
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const clearSessionMessages = useCallback(() => {
    if (taskLockRef.current) return;

    setMessages([]);
    setLastError(null);
    setActiveTask(null);
    setActivity([]);
    setActivityError(null);
  }, []);

  const clearTraces = useCallback(() => {
    setTraces([]);
  }, []);

  const dispatchQuickPrompt = useCallback(
    (prompt: string) => {
      setActivePromptDraft(prompt);
      setActivePage('chat');
    },
    []
  );

  const coreState =
    coreStateOverride ?? derivedCoreState;

  const value = useMemo<AireeContextValue>(
    () => ({
      activePage,
      setActivePage,
      settings,
      updateSettings,
      resetSettings,
      health,
      checkStatus,
      coreState,
      coreStateOverride,
      setCoreStateOverride,
      messages,
      isSending,
      lastError,
      sendMessage,
      clearSessionMessages,
      traces,
      clearTraces,
      activePromptDraft,
      setActivePromptDraft,
      dispatchQuickPrompt,
      activeTask,
      activity,
      activityError,
      approvalBusy,
      submitApproval,
    }),
    [
      activePage,
      settings,
      updateSettings,
      resetSettings,
      health,
      checkStatus,
      coreState,
      coreStateOverride,
      messages,
      isSending,
      lastError,
      sendMessage,
      clearSessionMessages,
      traces,
      clearTraces,
      activePromptDraft,
      dispatchQuickPrompt,
      activeTask,
      activity,
      activityError,
      approvalBusy,
      submitApproval,
    ]
  );

  return (
    <AireeContext.Provider value={value}>
      {children}
    </AireeContext.Provider>
  );
}

export function useAiree(): AireeContextValue {
  const ctx = useContext(AireeContext);

  if (!ctx) {
    throw new Error(
      'useAiree must be used inside AireeProvider'
    );
  }

  return ctx;
}
