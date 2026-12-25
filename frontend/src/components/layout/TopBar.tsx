import { Menu, RefreshCw } from 'lucide-react';
import { useAiree } from '../../context/AireeContext';
import { NAV_ITEMS } from './navigation';
import { ConnectionBadge, CoreStateBadge } from '../ui/StatusBadge';

export function TopBar({ onOpenMobile }: { onOpenMobile: () => void }) {
  const { activePage, health, checkStatus, coreState } = useAiree();
  const current = NAV_ITEMS.find((item) => item.id === activePage) ?? NAV_ITEMS[0];

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-400/10 bg-[#040814]/72 px-4 backdrop-blur-2xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-400/15 bg-slate-900/60 text-slate-300 transition hover:text-white lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate font-display text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
            {current.label}
          </h1>
          <p className="hidden truncate text-xs text-slate-400 sm:block">{current.shortDesc}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <div className="hidden md:block">
          <CoreStateBadge state={coreState} />
        </div>
        <ConnectionBadge state={health.state} latencyMs={health.latencyMs} />
        <button
          type="button"
          onClick={() => void checkStatus()}
          disabled={health.state === 'checking'}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-400/15 bg-slate-900/60 text-slate-300 transition hover:border-sky-400/35 hover:text-sky-200 disabled:opacity-50"
          title="Ping GET /status"
          aria-label="Refresh backend status"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${health.state === 'checking' ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </header>
  );
}
