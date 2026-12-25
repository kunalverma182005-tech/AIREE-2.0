import type { ConnectionState, CoreState } from '../../types/airee';
import { CORE_STATE_META } from '../core/NeuralCore';

export function ConnectionBadge({
  state,
  latencyMs,
}: {
  state: ConnectionState;
  latencyMs?: number | null;
}) {
  const styles: Record<ConnectionState, { dot: string; text: string; bg: string; label: string }> = {
    online: {
      dot: 'bg-emerald-400 shadow-[0_0_8px_#34d399]',
      text: 'text-emerald-200',
      bg: 'border-emerald-400/25 bg-emerald-500/10',
      label: 'Backend Online',
    },
    checking: {
      dot: 'bg-sky-400 animate-pulse',
      text: 'text-sky-200',
      bg: 'border-sky-400/25 bg-sky-500/10',
      label: 'Checking Status',
    },
    offline: {
      dot: 'bg-rose-400 shadow-[0_0_8px_#fb7185]',
      text: 'text-rose-200',
      bg: 'border-rose-400/25 bg-rose-500/10',
      label: 'Backend Offline',
    },
  };

  const s = styles[state];
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${s.bg} ${s.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      <span>{s.label}</span>
      {state === 'online' && latencyMs !== null && latencyMs !== undefined && (
        <span className="font-mono text-[10px] text-emerald-300/80">{latencyMs}ms</span>
      )}
    </div>
  );
}

export function CoreStateBadge({ state }: { state: CoreState }) {
  const meta = CORE_STATE_META[state];
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider"
      style={{
        borderColor: `${meta.primary}44`,
        backgroundColor: `${meta.primary}14`,
        color: meta.accent,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{
          backgroundColor: meta.primary,
          boxShadow: `0 0 8px ${meta.primary}`,
        }}
      />
      {state}
    </span>
  );
}
