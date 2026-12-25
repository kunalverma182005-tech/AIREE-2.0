import { useState } from 'react';
import { Wrench, Trash2, ShieldAlert, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { useAiree } from '../context/AireeContext';
import { CALLABLE_TOOLS } from '../data/backendSpec';
import { GlassPanel } from '../components/ui/GlassPanel';
import { PendingIntegrationBanner } from '../components/ui/PendingIntegrationBanner';
import type { ToolSpec } from '../types/airee';

const CATEGORIES: Array<'All' | ToolSpec['category']> = [
  'All',
  'Reminders',
  'Calendar',
  'Web Search',
  'Utility',
];

export function AgentActivityPage() {
  const { traces, clearTraces } = useAiree();
  const [selectedCategory, setSelectedCategory] = useState<'All' | ToolSpec['category']>('All');

  const filteredTools =
    selectedCategory === 'All'
      ? CALLABLE_TOOLS
      : CALLABLE_TOOLS.filter((tool) => tool.category === selectedCategory);

  return (
    <div className="space-y-6">
      <PendingIntegrationBanner
        title="Internal LangGraph Tool Call Trace"
        missingEndpoint="GET /agent/trace (or enriched POST /chat response)"
        backendSource="backend/agent.py (response['messages'])"
        description="Currently, AIREE prints tool calls and results to the FastAPI console via msg.pretty_print() and only returns the final reply string. Until an endpoint exposes intermediate LangGraph messages, this page displays real browser-session HTTP requests and the exact 11-tool static specification from backend/tools.py."
      />

      {/* Live Browser Session HTTP Timeline */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Live HTTP Request Timeline
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Verified requests dispatched from this frontend session ({traces.length} recorded).
            </p>
          </div>
          <button
            type="button"
            onClick={clearTraces}
            disabled={traces.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/15 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 transition hover:border-rose-400/35 hover:text-rose-200 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear log
          </button>
        </div>

        {traces.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-400/15 bg-slate-950/35 p-8 text-center text-xs text-slate-400">
            No live requests have been logged yet. Ping status or send a prompt in AI Chat.
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {traces.map((entry) => (
              <div
                key={entry.id}
                className="relative rounded-xl border border-slate-400/12 bg-slate-950/55 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {entry.status === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : entry.status === 'pending' ? (
                      <Clock className="h-4 w-4 animate-pulse text-sky-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-rose-400" />
                    )}
                    <span className="rounded-md border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-sky-200">
                      {entry.endpoint}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {new Date(entry.startedAt).toLocaleTimeString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    {entry.durationMs !== undefined && (
                      <span className="text-slate-300">{entry.durationMs} ms</span>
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

                <div className="mt-2.5 grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-400/10 bg-black/30 p-2.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      Request
                    </div>
                    <p className="mt-1 break-words text-slate-200">{entry.requestPreview}</p>
                  </div>
                  <div className="rounded-lg border border-slate-400/10 bg-black/30 p-2.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      {entry.errorMessage ? 'Error' : 'Response'}
                    </div>
                    <p
                      className={`mt-1 break-words ${
                        entry.errorMessage ? 'text-rose-300' : 'text-slate-300'
                      }`}
                    >
                      {entry.errorMessage ?? entry.responsePreview ?? 'Awaiting backend reply…'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>

      {/* Static 11-Tool Registry */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-sky-300" />
              <h2 className="font-display text-lg font-semibold text-white">
                Callable Tool Registry ({CALLABLE_TOOLS.length})
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Exact tool definitions inspected from <code className="text-slate-300">backend/tools.py</code> and bound in{' '}
              <code className="text-slate-300">backend/agent.py</code>. These are capability specs, not execution logs.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  selectedCategory === category
                    ? 'border-sky-400/45 bg-sky-500/15 text-sky-100'
                    : 'border-slate-400/15 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {filteredTools.map((tool) => (
            <div
              key={tool.name}
              className="flex flex-col rounded-xl border border-slate-400/12 bg-slate-950/55 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-mono text-sm font-semibold text-sky-200">{tool.name}</h3>
                <span className="rounded-md border border-indigo-400/25 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] text-indigo-200">
                  {tool.category}
                </span>
              </div>

              <code className="mt-2 block overflow-x-auto rounded-lg border border-slate-400/10 bg-black/40 px-2.5 py-1.5 font-mono text-[10.5px] text-slate-300">
                {tool.signature}
              </code>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{tool.description}</p>

              {tool.parameters.length > 0 && (
                <div className="mt-3 space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Parameters
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tool.parameters.map((param) => (
                      <span
                        key={param.name}
                        className="rounded border border-slate-400/12 bg-slate-900/70 px-2 py-0.5 font-mono text-[10px] text-slate-300"
                        title={param.note}
                      >
                        {param.name}: {param.type}
                        {param.required ? '*' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {tool.safetyNote && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-500/[0.06] px-2.5 py-2 text-[11px] text-amber-200">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>{tool.safetyNote}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </GlassPanel>
    </div>
  );
}
