import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Send,
  Trash2,
  Bot,
  User,
  BrainCircuit,
  Activity,
  AlertTriangle,
  Loader2,
  Sparkles,
} from 'lucide-react';

import { useAiree } from '../context/AireeContext';
import { GlassPanel } from '../components/ui/GlassPanel';
import { MarkdownRenderer } from '../components/ui/MarkdownRenderer';
import { NeuralCore, CORE_STATE_META } from '../components/core/NeuralCore';

const STARTER_PROMPTS = [
  'Show all my scheduled calendar events',
  'View all my saved reminders',
  'What is today’s date and current local time?',
  'Search the web for the latest AI engineering news',
  'Add 125 and 375 using your calculator tool',
];

export function AiChatPage() {
  const {
    messages,
    isSending,
    sendMessage,
    clearSessionMessages,
    coreState,
    settings,
    health,
    traces,
    activePromptDraft,
    setActivePromptDraft,
  } = useAiree();

  const [input, setInput] = useState('');
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activePromptDraft) {
      setInput(activePromptDraft);
      setActivePromptDraft('');
    }
  }, [activePromptDraft, setActivePromptDraft]);

  useEffect(() => {
    const container = chatScrollRef.current;

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isSending]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!input.trim() || isSending) return;

    const text = input;
    setInput('');
    void sendMessage(text);
  };

  const chatTraces = traces
    .filter((t) => t.endpoint === 'POST /chat')
    .slice(0, 6);

  const stateMeta = CORE_STATE_META[coreState];

  return (
    <div className="grid min-h-0 items-start gap-6 xl:grid-cols-12">

      {/* Main Chat Console */}
      <GlassPanel className="flex h-[calc(100dvh-10.5rem)] min-h-0 min-w-0 flex-col overflow-hidden xl:col-span-8">

        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-400/10 px-5 py-4">

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300">
              <Sparkles className="h-4 w-4" />
            </div>

            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                AIREE 2.0 Agent Console
              </h2>

              <p className="font-mono text-[10px] text-slate-400">
                POST /chat · Current browser session ({messages.length} messages)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={clearSessionMessages}
            disabled={messages.length === 0 || isSending}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/15 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 transition hover:border-rose-400/35 hover:text-rose-200 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear session view
          </button>

        </div>

        {/* Backend Offline Notice */}
        {health.state === 'offline' && (
          <div className="mx-5 mt-4 flex shrink-0 items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">

            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />

            <div>
              <div className="font-medium text-rose-100">
                Backend unreachable
              </div>

              <p className="mt-0.5 text-rose-200/85">
                {health.error ??
                  'Start FastAPI and check the Backend URL in Settings.'}
              </p>
            </div>

          </div>
        )}

        {/* Scrollable Chat Messages */}
        <div
          ref={chatScrollRef}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden overscroll-contain px-5 py-6"
        >

          {messages.length === 0 ? (

            <div className="flex min-h-full flex-col items-center justify-center py-8 text-center">

              <div className="max-w-md">

                <h3 className="font-display text-lg font-semibold text-white">
                  Ready for multi-step execution
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  Every prompt invokes the live LangGraph agent via{' '}

                  <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-sky-300">
                    POST /chat
                  </code>

                  . AIREE communicates in English, Hindi, and Hinglish.
                </p>

              </div>

              <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">

                {STARTER_PROMPTS.map((prompt) => (

                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setInput(prompt)}
                    className="rounded-xl border border-slate-400/14 bg-slate-900/55 px-3.5 py-2 text-xs text-slate-300 transition hover:border-sky-400/40 hover:bg-sky-500/10 hover:text-sky-100"
                  >
                    {prompt}
                  </button>

                ))}

              </div>

            </div>

          ) : (

            messages.map((msg) => {

              const isUser = msg.role === 'user';

              return (

                <div
                  key={msg.id}
                  className={`flex min-w-0 gap-3 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >

                  {!isUser && (

                    <div
                      className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                        msg.error
                          ? 'border-rose-400/35 bg-rose-500/15 text-rose-300'
                          : 'border-sky-400/30 bg-gradient-to-br from-sky-500/20 to-indigo-500/20 text-sky-300'
                      }`}
                    >
                      <Bot className="h-4 w-4" />
                    </div>

                  )}

                  <div
                    className={`min-w-0 max-w-[85%] break-words rounded-2xl px-4 py-3 sm:max-w-[78%] ${
                      isUser
                        ? 'border border-sky-400/28 bg-gradient-to-br from-sky-500/22 via-blue-500/16 to-indigo-500/20 text-slate-50'
                        : msg.error
                          ? 'border border-rose-400/28 bg-rose-500/[0.08] text-rose-100'
                          : 'border border-slate-400/14 bg-slate-950/65 text-slate-100'
                    }`}
                  >

                    {isUser ? (

                      <p className="whitespace-pre-wrap text-sm leading-relaxed">
                        {msg.content}
                      </p>

                    ) : (

                      <MarkdownRenderer content={msg.content} />

                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-slate-400">

                      <span>
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </span>

                      {msg.durationMs !== undefined && (
                        <span>{msg.durationMs}ms</span>
                      )}

                      <span>
                        {isUser
                          ? 'user'
                          : msg.error
                            ? 'error'
                            : 'POST /chat reply'}
                      </span>

                    </div>

                  </div>

                  {isUser && (

                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-400/20 bg-slate-800/80 text-slate-300">
                      <User className="h-4 w-4" />
                    </div>

                  )}

                </div>

              );

            })

          )}

          {/* AI Processing Indicator */}
          {isSending && (

            <div className="flex items-start gap-3">

              <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>

              <div className="rounded-2xl border border-sky-400/20 bg-slate-950/65 px-4 py-3">

                <div className="flex items-center gap-2 text-xs font-medium text-sky-200">
                  <span>Invoking LangGraph agent…</span>
                </div>

                <p className="mt-1 text-[11px] text-slate-400">
                  Backend is retrieving SQLite history, querying ChromaDB
                  memory, and running any required tools before returning{' '}
                  <code className="text-slate-300">reply</code>.
                </p>

              </div>

            </div>

          )}

        </div>

        {/* Fixed Input Composer */}
        <form
          onSubmit={handleSubmit}
          className="shrink-0 border-t border-slate-400/10 bg-[#050914]/70 p-4 sm:px-5"
        >

          <div className="flex items-end gap-3">

            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Message AIREE 2.0… (Enter to send, Shift+Enter for new line)"
              className="glass-input min-w-0 max-h-36 flex-1 resize-none rounded-xl px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500"
            />

            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="flex h-[52px] shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 px-5 text-sm font-medium text-white shadow-[0_8px_24px_-8px_rgba(56,189,248,0.55)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
            >

              <Send className="h-4 w-4" />

              <span className="hidden sm:inline">
                Send
              </span>

            </button>

          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-500">

            <span>
              Payload: {'{"message": "..."}'} → {settings.backendUrl}/chat
            </span>

            <span>
              Session view does not alter SQLite storage
            </span>

          </div>

        </form>

      </GlassPanel>

      {/* Right Context Panel */}
      <div className="flex min-h-0 min-w-0 flex-col gap-5 xl:col-span-4 xl:h-[calc(100dvh-10.5rem)] xl:overflow-y-auto xl:overscroll-contain">

        {/* Neural Core */}
        <GlassPanel className="shrink-0 overflow-hidden p-4">

          <div className="flex items-center justify-between px-1">

            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Active Core
            </span>

            <span
              className="font-mono text-[10px] font-medium uppercase tracking-wider"
              style={{ color: stateMeta.accent }}
            >
              {stateMeta.label}
            </span>

          </div>

          <NeuralCore
            state={coreState}
            size="compact"
            performanceMode={settings.performanceMode}
            reducedMotion={settings.reducedMotion}
          />

        </GlassPanel>

        {/* Tool Execution Timeline */}
        <GlassPanel className="shrink-0 p-5">

          <div className="flex items-center justify-between">

            <div className="flex items-center gap-2">

              <Activity className="h-4 w-4 text-sky-300" />

              <h3 className="font-display text-sm font-semibold text-white">
                Request & Tool Timeline
              </h3>

            </div>

            <span className="rounded-full border border-amber-400/25 bg-amber-500/10 px-2 py-0.5 font-mono text-[9px] uppercase text-amber-200">
              Trace Pending
            </span>

          </div>

          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">

            <code className="text-slate-300">POST /chat</code>
            {' '}currently returns only{' '}

            <code className="text-slate-300">
              {`{"reply": "..."}`}
            </code>

            . Internal LangGraph tool calls are printed to the server
            console and are not yet exposed via API. Real HTTP dispatches
            appear below:

          </p>

          <div className="mt-4 space-y-2">

            {chatTraces.length === 0 ? (

              <div className="rounded-xl border border-dashed border-slate-400/15 bg-slate-950/40 p-4 text-center text-[11px] text-slate-500">
                Send a message to log live HTTP execution timing.
              </div>

            ) : (

              chatTraces.map((trace) => (

                <div
                  key={trace.id}
                  className="rounded-xl border border-slate-400/10 bg-slate-950/55 px-3 py-2.5"
                >

                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">

                    <span className="text-sky-300">
                      POST /chat
                    </span>

                    <span
                      className={
                        trace.status === 'success'
                          ? 'text-emerald-300'
                          : trace.status === 'pending'
                            ? 'text-sky-300'
                            : 'text-rose-300'
                      }
                    >

                      {trace.status}

                      {trace.durationMs !== undefined
                        ? ` · ${trace.durationMs}ms`
                        : ''}

                    </span>

                  </div>

                  <p className="mt-1 truncate text-[11px] text-slate-300">
                    {trace.requestPreview}
                  </p>

                </div>

              ))

            )}

          </div>

        </GlassPanel>

        {/* Memory Retrieval Panel */}
        <GlassPanel className="shrink-0 p-5">

          <div className="flex items-center justify-between">

            <div className="flex items-center gap-2">

              <BrainCircuit className="h-4 w-4 text-indigo-300" />

              <h3 className="font-display text-sm font-semibold text-white">
                Memory Retrieval Panel
              </h3>

            </div>

            <span className="rounded-full border border-amber-400/25 bg-amber-500/10 px-2 py-0.5 font-mono text-[9px] uppercase text-amber-200">
              API Pending
            </span>

          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">

            On every{' '}

            <code className="text-slate-300">
              POST /chat
            </code>

            , the backend queries{' '}

            <code className="text-indigo-200">
              airee_memory
            </code>

            {' '}in ChromaDB (top 3 hits, cosine distance ≤ 0.5) and
            injects matching context into the prompt. Exposing retrieved
            chunks in the UI requires a backend telemetry update.

          </p>

        </GlassPanel>

      </div>

    </div>
  );
}