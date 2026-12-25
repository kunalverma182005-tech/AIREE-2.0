import { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Database,
  MessageSquarePlus,
  ShieldCheck,
} from 'lucide-react';
import { useAiree } from '../context/AireeContext';
import { GlassPanel } from '../components/ui/GlassPanel';
import { PendingIntegrationBanner } from '../components/ui/PendingIntegrationBanner';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPage() {
  const { dispatchQuickPrompt } = useAiree();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const today = new Date();
  const monthLabel = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const calendarCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ day: number | null; isToday: boolean }> = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, isToday: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday =
        d === today.getDate() &&
        month === today.getMonth() &&
        year === today.getFullYear();
      cells.push({ day: d, isToday });
    }
    return cells;
  }, [cursor, today]);

  const shiftMonth = (delta: number) => {
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="space-y-6">
      <PendingIntegrationBanner
        title="Direct Calendar Events API"
        missingEndpoint="GET /events · POST /events · DELETE /events/{id}"
        backendSource="backend/database.py (events table)"
        description="Calendar events are currently stored in SQLite (airee.db) and accessible only through the LangGraph tools schedule_event, view_events, and cancel_event inside POST /chat. No fabricated events are shown below."
        suggestedPrompt="Show all my scheduled calendar events."
        suggestedPromptLabel="View events via chat"
      />

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Clean Calendar Grid (Real date grid, zero fake events) */}
        <GlassPanel className="p-5 sm:p-6 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="h-5 w-5 text-sky-300" />
              <h2 className="font-display text-lg font-semibold text-white">{monthLabel}</h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-400/15 bg-slate-900/60 text-slate-300 transition hover:border-sky-400/35 hover:text-white"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
                className="rounded-lg border border-slate-400/15 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-400/35 hover:text-white"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-400/15 bg-slate-900/60 text-slate-300 transition hover:border-sky-400/35 hover:text-white"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-7 gap-2 text-center">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="pb-2 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-500"
              >
                {day}
              </div>
            ))}

            {calendarCells.map((cell, idx) => (
              <div
                key={idx}
                className={`flex min-h-[68px] flex-col rounded-xl border p-2 text-left sm:min-h-[82px] ${
                  cell.day === null
                    ? 'border-transparent bg-transparent'
                    : cell.isToday
                      ? 'border-sky-400/50 bg-sky-500/12 text-sky-100'
                      : 'border-slate-400/10 bg-slate-950/45 text-slate-300'
                }`}
              >
                {cell.day !== null && (
                  <>
                    <span className="font-mono text-xs font-medium">{cell.day}</span>
                    {cell.isToday && (
                      <span className="mt-auto font-mono text-[9px] uppercase tracking-wider text-sky-300">
                        Today
                      </span>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          <p className="mt-4 text-center font-mono text-[11px] text-slate-500">
            No event records loaded — direct SQLite read API is pending integration.
          </p>
        </GlassPanel>

        {/* Right rail: Schema + Agent actions */}
        <div className="space-y-6 xl:col-span-4">
          <GlassPanel className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-sky-300" />
              <h3 className="font-display text-sm font-semibold text-white">
                Manage via Live Agent
              </h3>
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              Use AIREE&apos;s existing <code className="text-slate-300">POST /chat</code> tools to
              read or mutate the real SQLite calendar database:
            </p>
            <div className="mt-4 space-y-2">
              {[
                {
                  label: 'List scheduled events',
                  prompt: 'View all my scheduled calendar events.',
                },
                {
                  label: 'Schedule a new meeting',
                  prompt: 'Schedule a meeting titled "Project Review" tomorrow from 15:00 to 16:00.',
                },
                {
                  label: 'Check conflicts & cancel',
                  prompt: 'First show my calendar events so I can pick which event ID to cancel.',
                },
              ].map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => dispatchQuickPrompt(action.prompt)}
                  className="w-full rounded-xl border border-slate-400/14 bg-slate-950/60 px-3.5 py-2.5 text-left text-xs text-slate-200 transition hover:border-sky-400/40 hover:bg-sky-500/10"
                >
                  {action.label}
                </button>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel subtle className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-indigo-300" />
              <h3 className="font-display text-sm font-semibold text-white">SQLite Table Schema</h3>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-400/10 bg-black/45 p-3 font-mono text-[10.5px] leading-relaxed text-slate-300">{`CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  event_date TEXT NOT NULL,  -- YYYY-MM-DD
  start_time TEXT NOT NULL,  -- HH:MM
  end_time TEXT NOT NULL,    -- HH:MM
  description TEXT
);`}</pre>
            <div className="mt-3 flex items-start gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                Overlap prevention runs atomically inside a{' '}
                <code className="text-slate-300">BEGIN IMMEDIATE</code> SQLite transaction.
              </span>
            </div>
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
