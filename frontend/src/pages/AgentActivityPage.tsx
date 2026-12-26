import { useState } from 'react';
import {
  Activity,
  Wrench,
  Trash2,
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertCircle,
  Brain,
  Zap,
  ShieldCheck,
  RefreshCw,
  ListChecks,
  XCircle,
} from 'lucide-react';

import { useAiree } from '../context/AireeContext';
import { CALLABLE_TOOLS } from '../data/backendSpec';
import { GlassPanel } from '../components/ui/GlassPanel';
import type { ToolSpec } from '../types/airee';

const CATEGORIES: Array<'All' | ToolSpec['category']> = [
  'All',
  'Reminders',
  'Calendar',
  'Web Search',
  'Utility',
];

function formatLabel(value: string) {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function statusStyle(status: string) {
  switch (status) {
    case 'success':
    case 'completed':
      return 'bg-emerald-500/15 text-emerald-300';

    case 'failed':
    case 'error':
    case 'rejected':
    case 'cancelled':
      return 'bg-rose-500/15 text-rose-300';

    case 'pending':
    case 'awaiting_approval':
      return 'bg-amber-500/15 text-amber-300';

    default:
      return 'bg-sky-500/15 text-sky-300';
  }
}

function EventIcon({ event }: { event: string }) {
  if (event.includes('failed')) {
    return <AlertCircle className="h-4 w-4 text-rose-400" />;
  }

  if (event.includes('rejected') || event.includes('cancelled')) {
    return <XCircle className="h-4 w-4 text-rose-400" />;
  }

  if (event.includes('approval')) {
    return <ShieldCheck className="h-4 w-4 text-amber-400" />;
  }

  if (event.includes('replanning')) {
    return <RefreshCw className="h-4 w-4 text-violet-400" />;
  }

  if (event.includes('planning')) {
    return <Brain className="h-4 w-4 text-violet-400" />;
  }

  if (event.includes('verification')) {
    return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
  }

  if (event.includes('completed')) {
    return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
  }

  if (event.includes('tool')) {
    return <Wrench className="h-4 w-4 text-cyan-400" />;
  }

  return <Activity className="h-4 w-4 text-sky-400" />;
}

export function AgentActivityPage() {
  const {
    traces,
    clearTraces,
    activeTask,
    activity,
    activityError,
  } = useAiree();

  const [selectedCategory, setSelectedCategory] =
    useState<'All' | ToolSpec['category']>('All');

  const [eventFilter, setEventFilter] = useState('all');

  const filteredTools =
    selectedCategory === 'All'
      ? CALLABLE_TOOLS
      : CALLABLE_TOOLS.filter(
          (tool) => tool.category === selectedCategory
        );

  const filteredActivity = activity.filter((entry) => {
    if (eventFilter === 'all') return true;

    if (eventFilter === 'errors') {
      return (
        entry.status === 'failed' ||
        entry.event.includes('failed')
      );
    }

    return entry.event.includes(eventFilter);
  });

  const completedTools = activity.filter(
    (entry) => entry.event === 'tool_completed'
  ).length;

  const verificationCount = activity.filter(
    (entry) => entry.event === 'verification_passed'
  ).length;

  const approvalCount = activity.filter(
    (entry) => entry.event === 'approval_requested'
  ).length;

  const isRunning =
    activeTask !== null &&
    [
      'planning',
      'executing',
      'verifying',
      'replanning',
    ].includes(activeTask.status);

  const metrics = [
    {
      label: 'Activity Events',
      value: activity.length,
      icon: Activity,
      color: 'text-sky-400',
    },
    {
      label: 'Completed Tool Calls',
      value: completedTools,
      icon: Zap,
      color: 'text-cyan-400',
    },
    {
      label: 'Verifications Passed',
      value: verificationCount,
      icon: ShieldCheck,
      color: 'text-emerald-400',
    },
    {
      label: 'Approval Requests',
      value: approvalCount,
      icon: ListChecks,
      color: 'text-amber-400',
    },
  ];

  return (
    <div className="space-y-6">

      {/* Header */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-6 w-6 text-cyan-400" />

              <h1 className="font-display text-2xl font-semibold text-white">
                Agent Activity
              </h1>
            </div>

            <p className="mt-2 text-sm text-slate-400">
              Monitor AIREE's planning, tool execution,
              verification and human approval events.
            </p>
          </div>

          <div
            className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
              isRunning
                ? 'border-cyan-400/30 bg-cyan-500/10 text-cyan-300'
                : 'border-slate-400/20 bg-slate-900/50 text-slate-300'
            }`}
          >
            {isRunning
              ? 'Agent Running'
              : activeTask
                ? formatLabel(activeTask.status)
                : 'Agent Idle'}
          </div>
        </div>
      </GlassPanel>

      {/* Real Activity Metrics */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <GlassPanel key={metric.label} className="p-4">
              <Icon className={`h-5 w-5 ${metric.color}`} />

              <div className="mt-3 text-3xl font-semibold text-white">
                {metric.value}
              </div>

              <p className="mt-1 text-xs text-slate-400">
                {metric.label}
              </p>
            </GlassPanel>
          );
        })}
      </div>

      {/* Current Task */}
      {activeTask && (
        <GlassPanel className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-white">
              Latest Task
            </h2>

            <span
              className={`rounded-full px-3 py-1 text-xs ${statusStyle(
                activeTask.status
              )}`}
            >
              {formatLabel(activeTask.status)}
            </span>
          </div>

          <p className="mt-3 text-sm text-slate-200">
            {activeTask.goal}
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-950/50 p-3">
              <p className="text-xs text-slate-400">Planned Steps</p>

              <p className="mt-1 text-xl font-semibold text-white">
                {activeTask.plan.length}
              </p>
            </div>

            <div className="rounded-xl bg-slate-950/50 p-3">
              <p className="text-xs text-slate-400">Completed Steps</p>

              <p className="mt-1 text-xl font-semibold text-white">
                {Math.min(
                  activeTask.current_step,
                  activeTask.plan.length
                )}
              </p>
            </div>

            <div className="rounded-xl bg-slate-950/50 p-3">
              <p className="text-xs text-slate-400">Retries</p>

              <p className="mt-1 text-xl font-semibold text-white">
                {activeTask.retry_count}
              </p>
            </div>
          </div>

          <p className="mt-4 break-all font-mono text-[11px] text-slate-500">
            Task ID: {activeTask.task_id}
          </p>
        </GlassPanel>
      )}

      {/* Real Agent Activity Timeline */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Agent Execution Timeline
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Backend activity events for the latest task in this session.
            </p>
          </div>

          <select
            value={eventFilter}
            onChange={(event) => setEventFilter(event.target.value)}
            className="rounded-xl border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-200 outline-none"
          >
            <option value="all">All Events</option>
            <option value="planning">Planning</option>
            <option value="tool">Tool Execution</option>
            <option value="verification">Verification</option>
            <option value="approval">Approvals</option>
            <option value="replanning">Replanning</option>
            <option value="errors">Errors</option>
          </select>
        </div>

        {activityError && (
          <div className="mt-4 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-300">
            {activityError}
          </div>
        )}

        {filteredActivity.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-400/20 bg-slate-950/40 p-8 text-center">
            <Activity className="mx-auto h-8 w-8 text-slate-500" />

            <p className="mt-3 text-sm text-slate-300">
              No matching activity events
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Send a task from AI Chat to generate execution events.
            </p>
          </div>
        ) : (
          <div className="mt-5 max-h-[650px] space-y-3 overflow-y-auto pr-1">
            {[...filteredActivity].reverse().map((entry, index) => (
              <div
                key={
                  entry.event_id ||
                  `${entry.timestamp}-${entry.event}-${index}`
                }
                className="rounded-xl border border-slate-400/10 bg-slate-950/55 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg border border-slate-400/10 bg-slate-900 p-2">
                      <EventIcon event={entry.event} />
                    </div>

                    <div>
                      <h3 className="text-sm font-medium text-slate-100">
                        {formatLabel(entry.event)}
                      </h3>

                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] uppercase ${statusStyle(
                      entry.status
                    )}`}
                  >
                    {entry.status}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {entry.tool && (
                    <span className="rounded-md bg-cyan-500/10 px-2 py-1 font-mono text-[11px] text-cyan-300">
                      {entry.tool}
                    </span>
                  )}

                  {entry.step_id != null && (
                    <span className="rounded-md bg-slate-800 px-2 py-1 text-[11px] text-slate-300">
                      Step {entry.step_id}
                    </span>
                  )}

                  {entry.duration_ms != null && (
                    <span className="rounded-md bg-slate-800 px-2 py-1 font-mono text-[11px] text-slate-300">
                      {entry.duration_ms >= 1000
                        ? `${(entry.duration_ms / 1000).toFixed(2)} s`
                        : `${entry.duration_ms.toFixed(2)} ms`}
                    </span>
                  )}

                  {entry.retry_count != null && (
                    <span className="rounded-md bg-violet-500/10 px-2 py-1 text-[11px] text-violet-300">
                      Retry {entry.retry_count}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>

      {/* HTTP Request Timeline */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              HTTP Request Timeline
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              {traces.length} recorded frontend request traces.
            </p>
          </div>

          <button
            type="button"
            onClick={clearTraces}
            disabled={traces.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-400/15 px-3 py-2 text-xs text-slate-300 hover:text-rose-300 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear HTTP Log
          </button>
        </div>

        {traces.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-slate-400/15 p-6 text-center text-xs text-slate-400">
            No HTTP requests recorded.
          </p>
        ) : (
          <div className="mt-5 max-h-[500px] space-y-3 overflow-y-auto">
            {traces.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-400/10 bg-slate-950/55 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {entry.status === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : entry.status === 'pending' ? (
                      <Clock className="h-4 w-4 text-sky-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-rose-400" />
                    )}

                    <span className="font-mono text-xs text-sky-300">
                      {entry.endpoint}
                    </span>

                    <span className="text-[11px] text-slate-500">
                      {new Date(entry.startedAt).toLocaleTimeString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {entry.durationMs !== undefined && (
                      <span className="font-mono text-xs text-slate-400">
                        {entry.durationMs} ms
                      </span>
                    )}

                    <span
                      className={`rounded-full px-2 py-1 text-[10px] uppercase ${statusStyle(
                        entry.status
                      )}`}
                    >
                      {entry.status}
                    </span>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg bg-black/30 p-3">
                    <p className="text-[10px] uppercase text-slate-500">
                      Request
                    </p>

                    <p className="mt-1 break-words text-xs text-slate-300">
                      {entry.requestPreview}
                    </p>
                  </div>

                  <div className="rounded-lg bg-black/30 p-3">
                    <p className="text-[10px] uppercase text-slate-500">
                      {entry.errorMessage ? 'Error' : 'Response'}
                    </p>

                    <p
                      className={`mt-1 break-words text-xs ${
                        entry.errorMessage
                          ? 'text-rose-300'
                          : 'text-slate-300'
                      }`}
                    >
                      {entry.errorMessage ??
                        entry.responsePreview ??
                        'Awaiting backend reply...'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>

      {/* Tool Registry */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-sky-300" />

              <h2 className="font-display text-lg font-semibold text-white">
                Tool Registry ({CALLABLE_TOOLS.length})
              </h2>
            </div>

            <p className="mt-1 text-xs text-slate-400">
              Documented tool capabilities, not live execution records.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                  selectedCategory === category
                    ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                    : 'border-slate-400/15 text-slate-400'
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
              className="rounded-xl border border-slate-400/10 bg-slate-950/55 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="break-all font-mono text-sm font-semibold text-sky-200">
                  {tool.name}
                </h3>

                <span className="rounded-md bg-indigo-500/10 px-2 py-1 text-[10px] text-indigo-300">
                  {tool.category}
                </span>
              </div>

              <code className="mt-3 block overflow-x-auto rounded-lg bg-black/40 p-2 font-mono text-[11px] text-slate-300">
                {tool.signature}
              </code>

              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                {tool.description}
              </p>

              {tool.parameters.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {tool.parameters.map((param) => (
                    <span
                      key={param.name}
                      title={param.note}
                      className="rounded-md bg-slate-800 px-2 py-1 font-mono text-[10px] text-slate-300"
                    >
                      {param.name}: {param.type}
                      {param.required ? '*' : ''}
                    </span>
                  ))}
                </div>
              )}

              {tool.safetyNote && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/15 bg-amber-500/5 p-3 text-[11px] text-amber-200">
                  <ShieldAlert className="h-4 w-4 shrink-0" />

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