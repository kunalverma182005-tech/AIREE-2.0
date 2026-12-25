import {
  Workflow,
  Database,
  BrainCircuit,
  Cpu,
  Wrench,
  Save,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Circle,
} from 'lucide-react';
import { useAiree } from '../context/AireeContext';
import { GlassPanel } from '../components/ui/GlassPanel';
import { PendingIntegrationBanner } from '../components/ui/PendingIntegrationBanner';

const PIPELINE_STAGES = [
  {
    id: 'history',
    title: '1. SQLite History Retrieval',
    source: 'database.get_conversation_history(limit=20)',
    description: 'Loads up to 20 most recent persisted user/assistant turns from airee.db.',
    icon: Database,
    observable: 'server-internal',
  },
  {
    id: 'memory',
    title: '2. ChromaDB Semantic Search',
    source: 'memory.search_memory(message, limit=3)',
    description: 'Encodes the query with MiniLM-L12-v2 and injects memories with cosine distance ≤ 0.5.',
    icon: BrainCircuit,
    observable: 'server-internal',
  },
  {
    id: 'llm',
    title: '3. Groq GPT-OSS 20B Planning',
    source: 'ChatGroq("openai/gpt-oss-20b", temperature=0)',
    description: 'Evaluates system prompt, context, and available 11 tools to plan next actions.',
    icon: Cpu,
    observable: 'server-internal',
  },
  {
    id: 'tools',
    title: '4. Multi-Step Tool Execution Loop',
    source: 'LangGraph create_react_agent',
    description: 'Invokes calendar, reminder, web search, date/time, or calculator tools iteratively until done.',
    icon: Wrench,
    observable: 'server-internal',
  },
  {
    id: 'persist',
    title: '5. Persistence & Reply Return',
    source: 'save_message() + save_memory() → {"reply": "..."}',
    description: 'Writes both turns to SQLite, embeds the user message in ChromaDB, and returns the reply JSON.',
    icon: Save,
    observable: 'http-boundary',
  },
] as const;

export function TaskExecutionPage() {
  const { isSending, traces, dispatchQuickPrompt } = useAiree();

  const latestChatTrace = traces.find((t) => t.endpoint === 'POST /chat');
  const activeRunState = isSending
    ? 'running'
    : latestChatTrace?.status === 'success'
      ? 'completed'
      : latestChatTrace?.status === 'error'
        ? 'failed'
        : 'idle';

  return (
    <div className="space-y-6">
      <PendingIntegrationBanner
        title="Granular Multi-Step Progress Streaming"
        missingEndpoint="GET /agent/trace or SSE /chat/stream"
        backendSource="backend/agent.py (run_agent)"
        description="The backend runs LangGraph synchronously inside POST /chat and does not emit intermediate node events. The pipeline below documents the exact execution graph verified in backend/agent.py and reflects the live HTTP request boundary (idle, running, completed, failed) without faking internal step timings."
        suggestedPrompt="Check my reminders and my calendar events, then tell me the current date."
        suggestedPromptLabel="Run multi-tool prompt"
      />

      {/* Live Execution Boundary Summary */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300">
              <Workflow className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                LangGraph Execution Pipeline
              </h2>
              <p className="text-xs text-slate-400">
                Real HTTP boundary state:{' '}
                <span className="font-mono uppercase text-sky-300">{activeRunState}</span>
                {latestChatTrace?.durationMs !== undefined && !isSending && (
                  <span className="ml-2 font-mono text-slate-400">
                    (last run: {latestChatTrace.durationMs}ms total)
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              dispatchQuickPrompt(
                'Check my reminders and calendar events, and add 42 and 58.'
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/15 px-4 py-2 text-xs font-medium text-sky-100 transition hover:bg-sky-500/25"
          >
            Draft Multi-Step Prompt
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Visual Pipeline Steps */}
        <div className="mt-6 space-y-3">
          {PIPELINE_STAGES.map((stage) => {
            const Icon = stage.icon;
            const isBoundary = stage.observable === 'http-boundary';

            return (
              <div
                key={stage.id}
                className={`flex flex-col gap-3 rounded-xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${
                  isSending
                    ? 'border-sky-400/30 bg-sky-500/[0.06]'
                    : activeRunState === 'completed' && isBoundary
                      ? 'border-emerald-400/25 bg-emerald-500/[0.05]'
                      : activeRunState === 'failed' && isBoundary
                        ? 'border-rose-400/25 bg-rose-500/[0.05]'
                        : 'border-slate-400/12 bg-slate-950/50'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-400/15 bg-slate-900/70 text-sky-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      {stage.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">{stage.description}</p>
                    <code className="mt-1.5 inline-block font-mono text-[10.5px] text-indigo-300">
                      {stage.source}
                    </code>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 font-mono text-[10.5px] uppercase tracking-wider">
                  {isSending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-300" />
                      <span className="text-sky-200">In Flight</span>
                    </>
                  ) : isBoundary && activeRunState === 'completed' ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Returned</span>
                    </>
                  ) : isBoundary && activeRunState === 'failed' ? (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
                      <span className="text-rose-300">Failed</span>
                    </>
                  ) : (
                    <>
                      <Circle className="h-3 w-3 text-slate-500" />
                      <span className="text-slate-400">
                        {isBoundary ? 'Ready' : 'Server-side'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GlassPanel>
    </div>
  );
}
