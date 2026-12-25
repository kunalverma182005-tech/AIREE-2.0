import { useState, type FormEvent } from 'react';
import {
  Send,
  ArrowUpRight,
  Database,
  BrainCircuit,
  Wrench,
  Clock,
  CheckCircle2,
  AlertCircle,
  Radio,
  Sparkles,
} from 'lucide-react';
import { useAiree } from '../context/AireeContext';
import { NeuralCore, CORE_STATE_META } from '../components/core/NeuralCore';
import { GlassPanel } from '../components/ui/GlassPanel';
import { BACKEND_ARCHITECTURE, CALLABLE_TOOLS } from '../data/backendSpec';
import type { CoreState } from '../types/airee';

const PREVIEW_STATES: CoreState[] = ['idle', 'processing', 'executing', 'success', 'error'];

const QUICK_COMMANDS = [
  'What is on my schedule today?',
  'Show all my pending reminders',
  'Search the web for latest FastAPI updates',
  'What is the current date and time?',
];

export function CommandCenterPage() {
  const {
    health,
    coreState,
    coreStateOverride,
    setCoreStateOverride,
    settings,
    messages,
    traces,
    isSending,
    sendMessage,
    setActivePage,
  } = useAiree();

  const [commandInput, setCommandInput] = useState('');

  const handleDispatch = (e: FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim() || isSending) return;
    const text = commandInput;
    setCommandInput('');
    void sendMessage(text, { navigateToChat: true });
  };

  const chatTurns = messages.filter((m) => m.role === 'user').length;
  const successfulChats = traces.filter(
    (t) => t.endpoint === 'POST /chat' && t.status === 'success'
  ).length;
  const stateMeta = CORE_STATE_META[coreState];

  return (
    <div className="space-y-6">
      {/* Hero Grid: 3D Neural Core + Command Telemetry */}
      <div className="grid gap-6 xl:grid-cols-12">
        <GlassPanel className="relative overflow-hidden p-5 sm:p-7 xl:col-span-7">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/45 to-transparent" />

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-sky-500/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-sky-300">
                <Radio className="h-3 w-3" />
                Neural Core Interface
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                AIREE 2.0 Command Center
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-slate-400">
                Agentic personal assistant backed by Groq GPT-OSS 20B, LangGraph ReAct orchestration,
                SQLite persistence, and ChromaDB semantic memory.
              </p>
            </div>

            <div className="text-right">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Core State
              </div>
              <div
                className="mt-1 font-display text-sm font-medium"
                style={{ color: stateMeta.accent }}
              >
                {stateMeta.label}
              </div>
            </div>
          </div>

          {/* Central 3D Energy Sphere */}
          <div className="my-2">
            <NeuralCore
              state={coreState}
              size="hero"
              performanceMode={settings.performanceMode}
              reducedMotion={settings.reducedMotion}
            />
          </div>

          {/* Core state preview selector */}
          <div className="flex flex-col gap-3 border-t border-slate-400/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Preview State:
              </span>
              {PREVIEW_STATES.map((s) => {
                const active = coreStateOverride === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setCoreStateOverride(active ? null : s)}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
                      active
                        ? 'border-sky-400/50 bg-sky-500/20 text-sky-100'
                        : 'border-slate-400/15 bg-slate-900/50 text-slate-400 hover:border-slate-400/35 hover:text-slate-200'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
              {coreStateOverride && (
                <button
                  type="button"
                  onClick={() => setCoreStateOverride(null)}
                  className="ml-1 font-mono text-[10px] text-sky-300 underline underline-offset-2 hover:text-sky-200"
                >
                  Auto
                </button>
              )}
            </div>
            <span className="font-mono text-[10px] text-slate-500">
              {coreStateOverride ? 'Visual preview active' : 'Synced to live API lifecycle'}
            </span>
          </div>
        </GlassPanel>

        {/* Right column: Command Dispatch + Live Health Telemetry */}
        <div className="flex flex-col gap-6 xl:col-span-5">
          <GlassPanel className="p-5 sm:p-6" delay={0.05}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Quick Dispatch</h3>
              <span className="rounded-md border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                POST /chat
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Send a live request to the LangGraph agent in English, Hindi, or Hinglish.
            </p>

            <form onSubmit={handleDispatch} className="mt-4 space-y-3">
              <textarea
                rows={3}
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleDispatch(e);
                  }
                }}
                placeholder="Ask AIREE to schedule an event, manage reminders, search the web…"
                className="glass-input w-full resize-none rounded-xl px-3.5 py-3 text-sm text-slate-100 placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={!commandInput.trim() || isSending}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 px-4 py-2.5 text-sm font-medium text-white shadow-[0_8px_24px_-8px_rgba(56,189,248,0.55)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
                {isSending ? 'Dispatching to Agent…' : 'Execute in AI Chat'}
              </button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {QUICK_COMMANDS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setCommandInput(prompt)}
                  className="rounded-lg border border-slate-400/12 bg-slate-900/55 px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-sky-400/35 hover:text-sky-200"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </GlassPanel>

          {/* Real Backend Status Panel */}
          <GlassPanel className="flex-1 p-5 sm:p-6" delay={0.1}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Backend Connectivity
              </h3>
              <button
                type="button"
                onClick={() => setActivePage('settings')}
                className="inline-flex items-center gap-1 text-xs text-sky-300 transition hover:text-sky-200"
              >
                Configure
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-400/10 bg-slate-950/55 p-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  GET /status
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-slate-100">
                  {health.state === 'online' ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      <span>Online</span>
                    </>
                  ) : health.state === 'checking' ? (
                    <>
                      <Clock className="h-4 w-4 animate-pulse text-sky-400" />
                      <span>Checking</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 text-rose-400" />
                      <span>Offline</span>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-400/10 bg-slate-950/55 p-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Latency
                </div>
                <div className="mt-1.5 font-mono text-sm font-semibold text-slate-100">
                  {health.latencyMs !== null ? `${health.latencyMs} ms` : '—'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-400/10 bg-slate-950/55 p-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Session Turns
                </div>
                <div className="mt-1.5 font-mono text-sm font-semibold text-slate-100">
                  {chatTurns}
                  <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                    ({successfulChats} ok)
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-400/10 bg-slate-950/55 p-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Callable Tools
                </div>
                <div className="mt-1.5 font-mono text-sm font-semibold text-slate-100">
                  {CALLABLE_TOOLS.length}
                </div>
              </div>
            </div>

            {health.statusData ? (
              <div className="mt-3 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] px-3.5 py-2.5 font-mono text-[11px] text-emerald-200">
                {health.statusData.name} v{health.statusData.version} · status:{' '}
                {health.statusData.status}
              </div>
            ) : health.error ? (
              <div className="mt-3 rounded-xl border border-rose-400/20 bg-rose-500/[0.06] px-3.5 py-2.5 text-xs leading-relaxed text-rose-200">
                {health.error}
              </div>
            ) : null}

            <div className="mt-3 truncate font-mono text-[11px] text-slate-500">
              Endpoint: {health.resolvedUrl}
            </div>
          </GlassPanel>
        </div>
      </div>

      {/* Backend Architecture Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <GlassPanel subtle className="p-5" delay={0.12}>
          <div className="flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Reasoning Engine
            </span>
          </div>
          <h3 className="mt-4 font-display text-base font-semibold text-white">
            {BACKEND_ARCHITECTURE.llmModel}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {BACKEND_ARCHITECTURE.llmProvider} orchestrated via {BACKEND_ARCHITECTURE.orchestrator}.
            Multilingual support: {BACKEND_ARCHITECTURE.languages.join(', ')}.
          </p>
        </GlassPanel>

        <GlassPanel subtle className="p-5" delay={0.15}>
          <div className="flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-400/25 bg-indigo-500/10 text-indigo-300">
              <BrainCircuit className="h-4 w-4" />
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Vector Memory
            </span>
          </div>
          <h3 className="mt-4 font-display text-base font-semibold text-white">
            {BACKEND_ARCHITECTURE.vectorDb.engine}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Collection <code className="text-indigo-200">{BACKEND_ARCHITECTURE.vectorDb.collection}</code>{' '}
            ({BACKEND_ARCHITECTURE.vectorDb.metric} distance ≤{' '}
            {BACKEND_ARCHITECTURE.vectorDb.distanceThreshold}, top-{BACKEND_ARCHITECTURE.vectorDb.topK}).
          </p>
        </GlassPanel>

        <GlassPanel subtle className="p-5 sm:col-span-2 lg:col-span-1" delay={0.18}>
          <div className="flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/10 text-violet-300">
              <Database className="h-4 w-4" />
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Persistent Store
            </span>
          </div>
          <h3 className="mt-4 font-display text-base font-semibold text-white">
            {BACKEND_ARCHITECTURE.relationalDb.engine}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Tables: {BACKEND_ARCHITECTURE.relationalDb.tables.join(', ')}. Last{' '}
            {BACKEND_ARCHITECTURE.relationalDb.historyWindow} turns injected per agent call.
          </p>
        </GlassPanel>
      </div>

      {/* Bottom Split: Recent Real HTTP Trace & Callable Tools Snapshot */}
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel className="p-5 sm:p-6 lg:col-span-7" delay={0.2}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Recent Backend Requests
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Real HTTP requests executed during this browser session.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('agent-activity')}
              className="inline-flex items-center gap-1 text-xs text-sky-300 hover:text-sky-200"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {traces.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-400/15 bg-slate-950/35 p-6 text-center text-xs text-slate-400">
              No backend requests recorded yet.
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {traces.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-1.5 rounded-xl border border-slate-400/10 bg-slate-950/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                          entry.endpoint === 'POST /chat'
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-indigo-500/15 text-indigo-300'
                        }`}
                      >
                        {entry.endpoint}
                      </span>
                      <span className="truncate text-xs text-slate-200">
                        {entry.requestPreview}
                      </span>
                    </div>
                    {entry.errorMessage && (
                      <p className="mt-1 truncate text-[11px] text-rose-300">
                        {entry.errorMessage}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-3 font-mono text-[11px]">
                    {entry.durationMs !== undefined && (
                      <span className="text-slate-400">{entry.durationMs}ms</span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${
                        entry.status === 'success'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : entry.status === 'pending'
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {entry.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassPanel>

        <GlassPanel className="p-5 sm:p-6 lg:col-span-5" delay={0.22}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-sky-300" />
              <h3 className="font-display text-base font-semibold text-white">
                Registered Tools ({CALLABLE_TOOLS.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('agent-activity')}
              className="inline-flex items-center gap-1 text-xs text-sky-300 hover:text-sky-200"
            >
              Inspect specs
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Static registry verified from <code className="text-slate-300">backend/tools.py</code>.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {CALLABLE_TOOLS.map((tool) => (
              <span
                key={tool.name}
                className="rounded-lg border border-slate-400/12 bg-slate-950/60 px-2.5 py-1.5 font-mono text-[11px] text-slate-200"
              >
                {tool.name}
              </span>
            ))}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
