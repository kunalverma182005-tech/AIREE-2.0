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
  AireeApiError,
  DEFAULT_BACKEND_URL,
  aireeApi,
  normalizeBaseUrl,
} from '../services/aireeApi';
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
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      backendUrl: typeof parsed.backendUrl === 'string' ? normalizeBaseUrl(parsed.backendUrl) : DEFAULT_SETTINGS.backendUrl,
      pollIntervalSeconds:
        typeof parsed.pollIntervalSeconds === 'number' && parsed.pollIntervalSeconds >= 0
          ? parsed.pollIntervalSeconds
          : DEFAULT_SETTINGS.pollIntervalSeconds,
      performanceMode:
        parsed.performanceMode === 'eco' || parsed.performanceMode === 'quality' || parsed.performanceMode === 'balanced'
          ? parsed.performanceMode
          : DEFAULT_SETTINGS.performanceMode,
      reducedMotion: Boolean(parsed.reducedMotion),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface SendMessageOptions {
  /** Navigate to AI Chat after dispatching if desired */
  navigateToChat?: boolean;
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
  setCoreStateOverride: (state: CoreState | null) => void;
  coreStateOverride: CoreState | null;
  messages: SessionMessage[];
  isSending: boolean;
  lastError: string | null;
  sendMessage: (text: string, options?: SendMessageOptions) => Promise<void>;
  clearSessionMessages: () => void;
  traces: RequestTraceEntry[];
  clearTraces: () => void;
  activePromptDraft: string;
  setActivePromptDraft: (draft: string) => void;
  dispatchQuickPrompt: (prompt: string) => void;
}

const AireeContext = createContext<AireeContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AireeProvider({ children }: { children: ReactNode }) {
  const [activePage, setActivePage] = useState<PageId>('command-center');
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);
  const [health, setHealth] = useState<BackendHealth>({
    state: 'checking',
    latencyMs: null,
    lastCheckedAt: null,
    statusData: null,
    error: null,
    resolvedUrl: `${normalizeBaseUrl(settings.backendUrl)}/status`,
  });
  const [derivedCoreState, setDerivedCoreState] = useState<CoreState>('idle');
  const [coreStateOverride, setCoreStateOverride] = useState<CoreState | null>(null);
  const [messages, setMessages] = useState<SessionMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [traces, setTraces] = useState<RequestTraceEntry[]>([]);
  const [activePromptDraft, setActivePromptDraft] = useState('');

  const resetTimerRef = useRef<number | null>(null);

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
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  const appendTrace = useCallback((entry: RequestTraceEntry) => {
    setTraces((prev) => [entry, ...prev].slice(0, 60));
  }, []);

  const updateTrace = useCallback((id: string, patch: Partial<RequestTraceEntry>) => {
    setTraces((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const checkStatus = useCallback(
    async (overrideUrl?: string) => {
      const targetBase = normalizeBaseUrl(overrideUrl ?? settings.backendUrl);
      const traceId = makeId('status');
      const startedAt = new Date().toISOString();

      setHealth((prev) => ({
        ...prev,
        state: 'checking',
        resolvedUrl: `${targetBase}/status`,
      }));

      appendTrace({
        id: traceId,
        endpoint: 'GET /status',
        requestPreview: `Health check → ${targetBase}/status`,
        status: 'pending',
        startedAt,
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
        const msg = err instanceof Error ? err.message : 'Unable to verify backend status.';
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

  const sendMessage = useCallback(
    async (rawText: string, options?: SendMessageOptions) => {
      const text = rawText.trim();
      if (!text || isSending) return;

      if (options?.navigateToChat) {
        setActivePage('chat');
      }

      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }

      const userMsg: SessionMessage = {
        id: makeId('user'),
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
        source: 'live-api',
      };

      const traceId = makeId('chat');
      const startedAt = new Date().toISOString();

      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);
      setLastError(null);
      setDerivedCoreState('processing');

      // After a brief request-dispatch phase, transition visual state to executing
      const executingTimer = window.setTimeout(() => {
        setDerivedCoreState('executing');
      }, 650);

      appendTrace({
        id: traceId,
        endpoint: 'POST /chat',
        requestPreview: text.length > 140 ? `${text.slice(0, 140)}…` : text,
        status: 'pending',
        startedAt,
      });

      try {
        const result = await aireeApi.sendChat(settings.backendUrl, text);
        window.clearTimeout(executingTimer);

        const assistantMsg: SessionMessage = {
          id: makeId('assistant'),
          role: 'assistant',
          content: result.data.reply ?? '',
          timestamp: new Date().toISOString(),
          durationMs: result.latencyMs,
          source: 'live-api',
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setDerivedCoreState('success');
        setHealth((prev) => ({
          ...prev,
          state: 'online',
          latencyMs: result.latencyMs,
          lastCheckedAt: new Date().toISOString(),
          error: null,
        }));

        updateTrace(traceId, {
          status: 'success',
          completedAt: new Date().toISOString(),
          durationMs: result.latencyMs,
          responsePreview:
            assistantMsg.content.length > 180
              ? `${assistantMsg.content.slice(0, 180)}…`
              : assistantMsg.content,
        });

        scheduleIdleReset(3600);
      } catch (err) {
        window.clearTimeout(executingTimer);
        const errorText =
          err instanceof AireeApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'Unexpected error communicating with POST /chat.';

        setLastError(errorText);
        setDerivedCoreState('error');

        const errorMsg: SessionMessage = {
          id: makeId('error'),
          role: 'assistant',
          content: `**Request failed (` + '`POST /chat`' + `)**\n\n${errorText}`,
          timestamp: new Date().toISOString(),
          error: true,
          source: 'live-api',
        };

        setMessages((prev) => [...prev, errorMsg]);
        updateTrace(traceId, {
          status: 'error',
          completedAt: new Date().toISOString(),
          errorMessage: errorText,
        });

        scheduleIdleReset(5000);
      } finally {
        setIsSending(false);
      }
    },
    [appendTrace, isSending, scheduleIdleReset, settings.backendUrl, updateTrace]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
      backendUrl:
        typeof patch.backendUrl === 'string' ? normalizeBaseUrl(patch.backendUrl) : prev.backendUrl,
    }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const clearSessionMessages = useCallback(() => {
    setMessages([]);
    setLastError(null);
  }, []);

  const clearTraces = useCallback(() => {
    setTraces([]);
  }, []);

  const dispatchQuickPrompt = useCallback((prompt: string) => {
    setActivePromptDraft(prompt);
    setActivePage('chat');
  }, []);

  const coreState = coreStateOverride ?? derivedCoreState;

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
      setCoreStateOverride,
      coreStateOverride,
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
    }),
    [
      activePage,
      activePromptDraft,
      checkStatus,
      clearSessionMessages,
      clearTraces,
      coreState,
      coreStateOverride,
      dispatchQuickPrompt,
      health,
      isSending,
      lastError,
      messages,
      resetSettings,
      sendMessage,
      settings,
      traces,
      updateSettings,
    ]
  );

  return <AireeContext.Provider value={value}>{children}</AireeContext.Provider>;
}

export function useAiree(): AireeContextValue {
  const ctx = useContext(AireeContext);
  if (!ctx) throw new Error('useAiree must be used inside AireeProvider');
  return ctx;
}
