import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  Send,
  Trash2,
  Bot,
  User,
  Activity,
  AlertTriangle,
  Loader2,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  XCircle,
  ListChecks,
  Clock,
} from 'lucide-react';

import { useAiree } from '../context/AireeContext';
import { GlassPanel } from '../components/ui/GlassPanel';
import { MarkdownRenderer } from '../components/ui/MarkdownRenderer';
import {
  NeuralCore,
  CORE_STATE_META,
} from '../components/core/NeuralCore';

const STARTER_PROMPTS = [
  'Show all my scheduled calendar events',
  'View all my saved reminders',
  'What is today’s date and current local time?',
  'Search the web for Python developer jobs',
  'Create a reminder for tomorrow at 9 AM to study Python',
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
    activePromptDraft,
    setActivePromptDraft,
    activeTask,
    activity,
    activityError,
    approvalBusy,
    submitApproval,
  } = useAiree();

  const [input, setInput] = useState('');
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const approval = activeTask?.approval;

  const waitingForApproval =
    activeTask?.status === 'awaiting_approval' &&
    Boolean(approval);

  const stateMeta = CORE_STATE_META[coreState];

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
  }, [messages, isSending, activeTask?.status, approval?.approval_id]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!input.trim() || isSending) return;

    const text = input.trim();

    setInput('');
    void sendMessage(text);
  };

  return (
    <div className="grid min-h-0 items-start gap-6 xl:grid-cols-12">

      {/* MAIN CHAT CONSOLE */}

      <GlassPanel className="flex h-[calc(100dvh-10.5rem)] min-h-0 min-w-0 flex-col overflow-hidden xl:col-span-8">

        {/* HEADER */}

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
                Agentic Task Engine · POST /tasks
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={clearSessionMessages}
            disabled={messages.length === 0 || isSending}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-400/15 bg-slate-900/60 px-3 py-2 text-xs text-slate-300 transition hover:border-rose-400/35 hover:text-rose-200 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear session
          </button>

        </div>

        {/* BACKEND STATUS */}

        {health.state === 'offline' && (
          <div className="mx-5 mt-4 flex shrink-0 items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 p-3 text-xs text-rose-200">

            <AlertTriangle className="h-4 w-4 shrink-0" />

            <div>
              <p className="font-medium">
                Backend unreachable
              </p>

              <p className="mt-1">
                {health.error ??
                  'Start FastAPI and check the Backend URL.'}
              </p>
            </div>

          </div>
        )}

        {/* CHAT MESSAGES */}

        <div
          ref={chatScrollRef}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden overscroll-contain px-5 py-6"
        >

          {messages.length === 0 ? (

            <div className="flex min-h-full flex-col items-center justify-center py-8 text-center">

              <Sparkles className="mb-5 h-10 w-10 text-sky-300" />

              <h3 className="font-display text-lg font-semibold text-white">
                Ready for autonomous task execution
              </h3>

              <p className="mt-2 max-w-md text-sm text-slate-400">
                AIREE plans tasks, executes tools, verifies
                results, and requests approval before
                protected actions.
              </p>

              <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">

                {STARTER_PROMPTS.map((prompt) => (

                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setInput(prompt)}
                    className="rounded-xl border border-slate-400/15 bg-slate-900/55 px-3.5 py-2 text-xs text-slate-300 transition hover:border-sky-400/40 hover:bg-sky-500/10"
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
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/10 text-sky-300">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`min-w-0 max-w-[85%] break-words rounded-2xl px-4 py-3 ${
                      isUser
                        ? 'border border-sky-400/30 bg-gradient-to-br from-sky-500/20 to-indigo-500/20 text-white'
                        : msg.error
                          ? 'border border-rose-400/30 bg-rose-500/10 text-rose-100'
                          : 'border border-slate-400/15 bg-slate-950/65 text-slate-100'
                    }`}
                  >

                    {isUser ? (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">
                        {msg.content}
                      </p>
                    ) : (
                      <MarkdownRenderer content={msg.content} />
                    )}

                    <div className="mt-2 flex flex-wrap gap-3 font-mono text-[10px] text-slate-400">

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
                            : 'agent response'}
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

          {/* HUMAN APPROVAL */}

          {waitingForApproval && approval && (

            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/[0.07] p-5">

              <div className="flex items-center gap-3">

                <ShieldCheck className="h-6 w-6 text-amber-300" />

                <div>

                  <h3 className="font-display text-sm font-semibold text-amber-200">
                    Your approval is required
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    AIREE is waiting for your permission.
                  </p>

                </div>

              </div>

              <div className="mt-4 rounded-xl border border-slate-400/10 bg-slate-950/60 p-4">

                <p className="font-mono text-xs text-amber-300">
                  {approval.action}
                </p>

                <p className="mt-2 text-sm text-slate-200">
                  {approval.description}
                </p>

                <div className="mt-3 space-y-2">

                  {Object.entries(approval.arguments ?? {}).map(
                    ([key, value]) => (

                      <div
                        key={key}
                        className="flex flex-wrap items-start justify-between gap-2 text-xs"
                      >

                        <span className="text-slate-400">
                          {key}
                        </span>

                        <span className="max-w-full break-all text-slate-100">
                          {typeof value === 'string'
                            ? value
                            : JSON.stringify(value)}
                        </span>

                      </div>

                    )
                  )}

                </div>

              </div>

              <div className="mt-4 flex flex-wrap gap-3">

                <button
                  type="button"
                  disabled={approvalBusy}
                  onClick={() => void submitApproval(true)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-40"
                >

                  {approvalBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}

                  Approve

                </button>

                <button
                  type="button"
                  disabled={approvalBusy}
                  onClick={() => void submitApproval(false)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-40"
                >

                  <XCircle className="h-4 w-4" />

                  Reject

                </button>

              </div>

            </div>

          )}

          {/* PROCESSING INDICATOR */}

          {isSending && !waitingForApproval && (

            <div className="flex items-start gap-3">

              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/10 text-sky-300">

                <Loader2 className="h-4 w-4 animate-spin" />

              </div>

              <div className="rounded-2xl border border-sky-400/20 bg-slate-950/65 px-4 py-3">

                <p className="text-xs font-medium text-sky-200">

                  {activeTask
                    ? activeTask.status.replace(/_/g, ' ')
                    : 'Initializing agentic task...'}

                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Planning, executing tools, and verifying results.
                </p>

              </div>

            </div>

          )}

        </div>

        {/* INPUT COMPOSER */}

        <form
          onSubmit={handleSubmit}
          className="shrink-0 border-t border-slate-400/10 bg-[#050914]/70 p-4"
        >

          <div className="flex items-end gap-3">

            <textarea
              rows={2}
              maxLength={4000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Give AIREE a goal or task..."
              className="glass-input min-w-0 flex-1 resize-none rounded-xl px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500"
            />

            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="flex h-[52px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 px-5 text-sm font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >

              <Send className="h-4 w-4" />

              Send

            </button>

          </div>

          <div className="mt-2 flex justify-between gap-2 font-mono text-[10px] text-slate-500">

            <span>POST {settings.backendUrl}/tasks</span>

            <span>{input.length}/4000</span>

          </div>

        </form>

      </GlassPanel>

      {/* RIGHT SIDE PANELS */}

      <div className="flex min-h-0 min-w-0 flex-col gap-5 xl:col-span-4 xl:h-[calc(100dvh-10.5rem)] xl:overflow-y-auto">

        {/* NEURAL CORE */}

        <GlassPanel className="shrink-0 overflow-hidden p-4">

          <div className="flex items-center justify-between px-1">

            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Active Core
            </span>

            <span
              className="font-mono text-[10px] uppercase"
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

        {/* EXECUTION PLAN */}

        <GlassPanel className="shrink-0 p-5">

          <div className="flex items-center gap-2">

            <ListChecks className="h-4 w-4 text-sky-300" />

            <h3 className="font-display text-sm font-semibold text-white">
              Execution Plan
            </h3>

          </div>

          {!activeTask ? (

            <p className="mt-4 text-xs text-slate-500">
              Submit a task to generate an execution plan.
            </p>

          ) : (

            <div className="mt-4 space-y-3">

              <div className="rounded-xl border border-sky-400/15 bg-sky-500/[0.05] p-3">

                <p className="text-[10px] uppercase text-slate-400">
                  Current goal
                </p>

                <p className="mt-1 break-words text-xs text-slate-100">
                  {activeTask.goal}
                </p>

                <p className="mt-2 font-mono text-[10px] text-sky-300">
                  {activeTask.status.replace(/_/g, ' ')}
                </p>

                <p className="mt-1 text-[10px] text-slate-500">
                  Retries: {activeTask.retry_count}
                </p>

              </div>

              {(activeTask.plan ?? []).map((step, index) => {

                const completed =
                  index < activeTask.current_step ||
                  activeTask.status === 'completed';

                const current =
                  !completed &&
                  index === activeTask.current_step;

                return (

                  <div
                    key={step.id}
                    className={`flex items-start gap-3 rounded-xl border p-3 ${
                      completed
                        ? 'border-emerald-400/20 bg-emerald-500/[0.05]'
                        : current
                          ? 'border-sky-400/30 bg-sky-500/[0.07]'
                          : 'border-slate-400/10 bg-slate-950/40'
                    }`}
                  >

                    {completed ? (

                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />

                    ) : (

                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />

                    )}

                    <div className="min-w-0">

                      <p className="text-xs font-medium text-slate-200">
                        {step.description}
                      </p>

                      <p className="mt-1 break-all font-mono text-[10px] text-sky-300">
                        {step.tool}
                      </p>

                    </div>

                  </div>

                );

              })}

            </div>

          )}

        </GlassPanel>

        {/* LIVE AGENT ACTIVITY */}

        <GlassPanel className="shrink-0 p-5">

          <div className="flex items-center justify-between gap-2">

            <div className="flex items-center gap-2">

              <Activity className="h-4 w-4 text-sky-300" />

              <h3 className="font-display text-sm font-semibold text-white">
                Live Agent Activity
              </h3>

            </div>

            <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2 py-1 font-mono text-[9px] text-emerald-300">
              TASK TRACE
            </span>

          </div>

          {activityError && (

            <p className="mt-3 text-xs text-rose-300">
              {activityError}
            </p>

          )}

          <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto">

            {activity.length === 0 ? (

              <p className="rounded-xl border border-dashed border-slate-400/15 p-4 text-center text-xs text-slate-500">
                No task activity yet.
              </p>

            ) : (

              [...activity].reverse().map((event) => (

                <div
                  key={event.event_id}
                  className="rounded-xl border border-slate-400/10 bg-slate-950/55 p-3"
                >

                  <div className="flex items-center justify-between gap-2">

                    <span className="break-all font-mono text-[10px] text-sky-300">
                      {event.event.replace(/_/g, ' ')}
                    </span>

                    <span
                      className={`text-[10px] ${
                        event.status === 'success'
                          ? 'text-emerald-300'
                          : event.status === 'failed'
                            ? 'text-rose-300'
                            : event.status === 'pending'
                              ? 'text-amber-300'
                              : 'text-slate-400'
                      }`}
                    >
                      {event.status}
                    </span>

                  </div>

                  {event.tool && (

                    <p className="mt-1 font-mono text-xs text-slate-200">
                      {event.tool}
                    </p>

                  )}

                  <div className="mt-2 flex flex-wrap justify-between gap-2 font-mono text-[10px] text-slate-500">

                    <span>
                      {new Date(event.timestamp).toLocaleTimeString()}
                    </span>

                    {event.duration_ms != null && (

                      <span>
                        {event.duration_ms.toFixed(2)} ms
                      </span>

                    )}

                  </div>

                </div>

              ))

            )}

          </div>

        </GlassPanel>

      </div>

    </div>
  );
}