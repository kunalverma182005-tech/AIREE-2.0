import {
  Workflow,
  BrainCircuit,
  Wrench,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Circle,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Clock,
  Target,
  ListChecks,
  XCircle,
  Activity,
} from 'lucide-react';

import { useAiree } from '../context/AireeContext';
import { GlassPanel } from '../components/ui/GlassPanel';
import { MarkdownRenderer } from '../components/ui/MarkdownRenderer';

function formatLabel(value: string) {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function statusColor(status: string) {
  switch (status) {
    case 'completed':
    case 'success':
      return 'text-emerald-300 bg-emerald-500/10 border-emerald-400/25';

    case 'failed':
    case 'cancelled':
    case 'error':
      return 'text-rose-300 bg-rose-500/10 border-rose-400/25';

    case 'awaiting_approval':
    case 'awaiting_clarification':
      return 'text-amber-300 bg-amber-500/10 border-amber-400/25';

    default:
      return 'text-sky-300 bg-sky-500/10 border-sky-400/25';
  }
}

export function TaskExecutionPage() {
  const {
    isSending,
    traces,
    dispatchQuickPrompt,
    activeTask,
    activity,
    activityError,
    approvalBusy,
    submitApproval,
  } = useAiree();

  const latestTaskTrace = traces.find(
    (trace) => trace.endpoint === 'POST /tasks'
  );

  const status =
    activeTask?.status ??
    (isSending
      ? 'planning'
      : latestTaskTrace?.status === 'error'
        ? 'error'
        : 'idle');

  const totalSteps = activeTask?.plan.length ?? 0;

  const completedSteps = Math.max(
    0,
    Math.min(activeTask?.current_step ?? 0, totalSteps)
  );

  const progress =
    totalSteps > 0
      ? Math.round((completedSteps / totalSteps) * 100)
      : 0;

  const retries = activeTask?.retry_count ?? 0;

  const approval = activeTask?.approval;

  const waitingForApproval =
    status === 'awaiting_approval' && Boolean(approval);

  const isTerminal = [
    'completed',
    'failed',
    'cancelled',
    'awaiting_clarification',
    'error',
  ].includes(status);

  const isRunning =
    isSending && !waitingForApproval && !isTerminal;

  const planningCompleted = activity.some(
    (event) => event.event === 'planning_completed'
  );

  const executionStarted = activity.some(
    (event) => event.event === 'tool_started'
  );

  const verificationPassed = activity.filter(
    (event) => event.event === 'verification_passed'
  ).length;

  const approvalRequests = activity.filter(
    (event) => event.event === 'approval_requested'
  ).length;

  const latestEvent = activity[activity.length - 1];

  const metrics = [
    {
      label: 'Planned Steps',
      value: totalSteps,
      icon: ListChecks,
      color: 'text-sky-400',
    },
    {
      label: 'Completed Steps',
      value: completedSteps,
      icon: CheckCircle2,
      color: 'text-emerald-400',
    },
    {
      label: 'Verification Events',
      value: verificationPassed,
      icon: ShieldCheck,
      color: 'text-cyan-400',
    },
    {
      label: 'Retries',
      value: retries,
      icon: RefreshCw,
      color: 'text-violet-400',
    },
  ];

  return (
    <div className="space-y-6">

      {/* Header */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/10">
              <Workflow className="h-6 w-6 text-cyan-300" />
            </div>

            <div>
              <h1 className="font-display text-2xl font-semibold text-white">
                Task Execution
              </h1>

              <p className="mt-1 text-xs text-slate-400">
                AIREE Agentic Engine — live planning and execution.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${statusColor(
              status
            )}`}
          >
            {isRunning && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            )}

            {formatLabel(status)}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isSending}
            onClick={() =>
              dispatchQuickPrompt(
                'Tell me the current date, calculate 42 plus 58, and list my reminders.'
              )
            }
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/15 px-4 py-2.5 text-xs font-medium text-sky-100 transition hover:bg-sky-500/25 disabled:opacity-40"
          >
            Draft Multi-Step Task
            <ArrowRight className="h-4 w-4" />
          </button>

          {latestTaskTrace?.durationMs != null && !isSending && (
            <span className="inline-flex items-center gap-2 font-mono text-xs text-slate-400">
              <Clock className="h-3.5 w-3.5" />

              Last run:{' '}
              {(latestTaskTrace.durationMs / 1000).toFixed(2)} s
            </span>
          )}
        </div>
      </GlassPanel>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <GlassPanel key={metric.label} className="p-4">
              <Icon className={`h-5 w-5 ${metric.color}`} />

              <p className="mt-3 text-3xl font-semibold text-white">
                {metric.value}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {metric.label}
              </p>
            </GlassPanel>
          );
        })}
      </div>

      {/* Task Goal and Progress */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-cyan-400" />

          <h2 className="font-display text-lg font-semibold text-white">
            Task Objective
          </h2>
        </div>

        {activeTask ? (
          <>
            <p className="mt-4 break-words text-sm leading-relaxed text-slate-200">
              {activeTask.goal}
            </p>

            <div className="mt-5 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Execution Progress
              </span>

              <span className="font-mono text-cyan-300">
                {completedSteps}/{totalSteps} steps
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Task execution progress"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-800"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Based on completed plan steps
              </span>

              <span className="font-mono text-sm text-cyan-300">
                {progress}%
              </span>
            </div>

            <p className="mt-4 break-all font-mono text-[10px] text-slate-500">
              Task ID: {activeTask.task_id}
            </p>
          </>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-400/15 bg-slate-950/40 p-8 text-center">
            <Workflow className="mx-auto h-8 w-8 text-slate-500" />

            <p className="mt-3 text-sm text-slate-300">
              {isSending
                ? 'Waiting for task information...'
                : 'No task loaded'}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Send a task from AI Chat to generate an execution plan.
            </p>
          </div>
        )}
      </GlassPanel>

      {/* Observed Workflow Milestones */}
      <GlassPanel className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-white">
          Workflow Milestones
        </h2>

        <p className="mt-1 text-xs text-slate-400">
          Milestones observed in backend activity events.
        </p>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">

          <div className="rounded-xl border border-slate-400/12 bg-slate-950/50 p-4">
            <BrainCircuit className="h-6 w-6 text-violet-400" />

            <h3 className="mt-3 text-sm font-semibold text-white">
              Planning
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              {planningCompleted
                ? 'Plan generated'
                : 'Not yet observed'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-400/12 bg-slate-950/50 p-4">
            <Wrench className="h-6 w-6 text-cyan-400" />

            <h3 className="mt-3 text-sm font-semibold text-white">
              Execution
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              {executionStarted
                ? 'Tool execution observed'
                : 'Not yet observed'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-400/12 bg-slate-950/50 p-4">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />

            <h3 className="mt-3 text-sm font-semibold text-white">
              Verification
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              {verificationPassed} checks passed
            </p>
          </div>

          <div className="rounded-xl border border-slate-400/12 bg-slate-950/50 p-4">
            <ShieldAlert className="h-6 w-6 text-amber-400" />

            <h3 className="mt-3 text-sm font-semibold text-white">
              Human Approval
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              {approvalRequests} approval requests
            </p>
          </div>

        </div>
      </GlassPanel>

      {/* Actual Execution Plan */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-sky-400" />

          <h2 className="font-display text-lg font-semibold text-white">
            Execution Plan
          </h2>
        </div>

        <p className="mt-1 text-xs text-slate-400">
          Actual steps returned by the agentic task API.
        </p>

        {!activeTask || totalSteps === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-slate-400/15 p-6 text-center text-xs text-slate-400">
            No execution plan available yet.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {activeTask.plan.map((step, index) => {
              const done = index < completedSteps;

              const stepEvents = activity.filter(
                (event) => event.step_id === step.id
              );

              const lastStepEvent =
                stepEvents[stepEvents.length - 1];

              const awaiting =
                waitingForApproval &&
                approval?.step_id === step.id;

              const failed =
                !done &&
                status === 'failed' &&
                index === completedSteps;

              const cancelled =
                !done &&
                status === 'cancelled' &&
                index === completedSteps;

              const running =
                !done &&
                !awaiting &&
                !failed &&
                !cancelled &&
                isRunning &&
                index === completedSteps &&
                stepEvents.some(
                  (event) => event.event === 'step_started'
                );

              const stepStatus = done
                ? 'Completed'
                : awaiting
                  ? 'Awaiting Approval'
                  : failed
                    ? 'Failed'
                    : cancelled
                      ? 'Cancelled'
                      : running
                        ? 'In Progress'
                        : isTerminal
                          ? 'Not Completed'
                          : 'Pending';

              return (
                <div
                  key={step.id}
                  className={`rounded-xl border p-4 transition ${
                    done
                      ? 'border-emerald-400/20 bg-emerald-500/[0.04]'
                      : awaiting
                        ? 'border-amber-400/25 bg-amber-500/[0.05]'
                        : failed || cancelled
                          ? 'border-rose-400/25 bg-rose-500/[0.04]'
                          : running
                            ? 'border-cyan-400/30 bg-cyan-500/[0.05]'
                            : 'border-slate-400/12 bg-slate-950/50'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900">
                        {done ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                        ) : awaiting ? (
                          <ShieldAlert className="h-5 w-5 text-amber-400" />
                        ) : failed || cancelled ? (
                          <XCircle className="h-5 w-5 text-rose-400" />
                        ) : running ? (
                          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-500" />
                        )}
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-white">
                          Step {index + 1}: {step.description}
                        </h3>

                        <code className="mt-1.5 inline-block rounded-md bg-slate-900 px-2 py-1 text-[11px] text-cyan-300">
                          {step.tool}
                        </code>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] uppercase ${
                        done
                          ? 'bg-emerald-500/10 text-emerald-300'
                          : awaiting
                            ? 'bg-amber-500/10 text-amber-300'
                            : failed || cancelled
                              ? 'bg-rose-500/10 text-rose-300'
                              : running
                                ? 'bg-cyan-500/10 text-cyan-300'
                                : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {stepStatus}
                    </span>
                  </div>

                  {lastStepEvent && (
                    <p className="mt-3 text-xs text-slate-500">
                      Latest event:{' '}
                      {formatLabel(lastStepEvent.event)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </GlassPanel>

      {/* Approval Controls */}
      {waitingForApproval && approval && (
        <GlassPanel className="border-amber-400/25 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-6 w-6 text-amber-400" />

            <h2 className="font-display text-lg font-semibold text-amber-200">
              Human Approval Required
            </h2>
          </div>

          <p className="mt-3 text-sm text-slate-300">
            AIREE requires your permission before performing this action.
          </p>

          <div className="mt-4 rounded-xl border border-amber-400/15 bg-slate-950/60 p-4">
            <p className="text-xs text-slate-400">
              Requested Action
            </p>

            <p className="mt-1 font-mono text-sm text-amber-200">
              {approval.action}
            </p>

            <p className="mt-3 text-sm text-slate-300">
              {approval.description}
            </p>

            <pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/40 p-3 text-xs text-slate-300">
              {JSON.stringify(approval.arguments, null, 2)}
            </pre>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={approvalBusy}
              onClick={() => void submitApproval(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-5 py-2.5 text-sm font-medium text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
            >
              {approvalBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}

              Approve Action
            </button>

            <button
              type="button"
              disabled={approvalBusy}
              onClick={() => void submitApproval(false)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-5 py-2.5 text-sm font-medium text-rose-200 hover:bg-rose-500/20 disabled:opacity-40"
            >
              <XCircle className="h-4 w-4" />

              Reject Action
            </button>
          </div>
        </GlassPanel>
      )}

      {/* Latest Backend Event */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-cyan-400" />

          <h2 className="font-display text-lg font-semibold text-white">
            Latest Agent Event
          </h2>
        </div>

        {activityError && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />

            {activityError}
          </div>
        )}

        {latestEvent ? (
          <div className="mt-4 rounded-xl border border-slate-400/10 bg-slate-950/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-white">
                {formatLabel(latestEvent.event)}
              </p>

              <span
                className={`rounded-full border px-2.5 py-1 text-[10px] uppercase ${statusColor(
                  latestEvent.status
                )}`}
              >
                {latestEvent.status}
              </span>
            </div>

            <p className="mt-2 font-mono text-xs text-slate-500">
              {new Date(latestEvent.timestamp).toLocaleTimeString()}
            </p>

            {latestEvent.tool && (
              <p className="mt-2 font-mono text-xs text-cyan-300">
                Tool: {latestEvent.tool}
              </p>
            )}

            {latestEvent.duration_ms != null && (
              <p className="mt-2 text-xs text-slate-400">
                Duration: {latestEvent.duration_ms.toFixed(2)} ms
              </p>
            )}
          </div>
        ) : (
          <p className="mt-4 text-xs text-slate-400">
            No backend activity received yet.
          </p>
        )}
      </GlassPanel>

      {/* Final Result */}
      {isTerminal && (
        <GlassPanel className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            {status === 'completed' ? (
              <CheckCircle2 className="h-6 w-6 text-emerald-400" />
            ) : status === 'awaiting_clarification' ? (
              <AlertCircle className="h-6 w-6 text-amber-400" />
            ) : (
              <AlertCircle className="h-6 w-6 text-rose-400" />
            )}

            <h2 className="font-display text-lg font-semibold text-white">
              Final Result
            </h2>
          </div>

          <div className="mt-4 rounded-xl border border-slate-400/12 bg-slate-950/55 p-4">
            <MarkdownRenderer
              content={
                activeTask?.final_response ||
                latestTaskTrace?.errorMessage ||
                (status === 'cancelled'
                  ? 'Task cancelled.'
                  : 'No final response returned.')
              }
            />
          </div>
        </GlassPanel>
      )}

    </div>
  );
}