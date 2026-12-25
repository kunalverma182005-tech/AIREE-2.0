import { BellRing, Database, MessageSquarePlus, ArrowRight } from 'lucide-react';
import { useAiree } from '../context/AireeContext';
import { GlassPanel } from '../components/ui/GlassPanel';
import { PendingIntegrationBanner } from '../components/ui/PendingIntegrationBanner';

export function RemindersPage() {
  const { dispatchQuickPrompt } = useAiree();

  const actions = [
    {
      title: 'View all saved reminders',
      description: 'Invokes view_reminders() through the live agent.',
      prompt: 'Show all my saved reminders.',
    },
    {
      title: 'Create a new reminder',
      description: 'Invokes create_reminder(task, due_date, due_time).',
      prompt: 'Create a reminder to review AIREE project notes tomorrow at 10:00.',
    },
    {
      title: 'Complete a reminder by ID',
      description: 'Retrieves reminders first, then invokes mark_reminder_completed(id).',
      prompt: 'List my pending reminders so I can mark one as completed.',
    },
    {
      title: 'Delete a reminder explicitly',
      description: 'Safety-guarded remove_reminder(id) action.',
      prompt: 'List my reminders so I can choose which ID to remove.',
    },
  ];

  return (
    <div className="space-y-6">
      <PendingIntegrationBanner
        title="Direct Reminders Read & Mutation API"
        missingEndpoint="GET /reminders · PATCH /reminders/{id} · DELETE /reminders/{id}"
        backendSource="backend/database.py (reminders table)"
        description="Reminders are persisted in SQLite (airee.db) and currently only accessible via LangGraph tool calls inside POST /chat. No mock reminders are fabricated here."
        suggestedPrompt="Show all my saved reminders."
        suggestedPromptLabel="Query reminders via chat"
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel className="p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <BellRing className="h-5 w-5 text-sky-300" />
            <h2 className="font-display text-lg font-semibold text-white">Reminders Queue</h2>
          </div>

          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-400/18 bg-slate-950/40 px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-500/10 text-amber-300">
              <BellRing className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-slate-100">
              Live list pending backend endpoint
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
              Once FastAPI exposes <code className="text-amber-200">GET /reminders</code>, real rows
              from SQLite will render here with completion toggles and deletion controls.
            </p>
            <button
              type="button"
              onClick={() => dispatchQuickPrompt('Show all my saved reminders.')}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/15 px-4 py-2 text-xs font-medium text-sky-100 transition hover:bg-sky-500/25"
            >
              Ask AIREE to view reminders
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </GlassPanel>

        <div className="space-y-6 lg:col-span-5">
          <GlassPanel className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-sky-300" />
              <h3 className="font-display text-sm font-semibold text-white">
                Agent Tool Actions (POST /chat)
              </h3>
            </div>
            <div className="mt-4 space-y-2.5">
              {actions.map((action) => (
                <button
                  key={action.title}
                  type="button"
                  onClick={() => dispatchQuickPrompt(action.prompt)}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-400/12 bg-slate-950/60 p-3.5 text-left transition hover:border-sky-400/40 hover:bg-sky-500/10"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-100">{action.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{action.description}</div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-sky-300" />
                </button>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel subtle className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-indigo-300" />
              <h3 className="font-display text-sm font-semibold text-white">SQLite Table Schema</h3>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-400/10 bg-black/45 p-3 font-mono text-[10.5px] leading-relaxed text-slate-300">{`CREATE TABLE reminders (
  id INTEGER PRIMARY KEY,
  task TEXT NOT NULL,
  due_date TEXT NOT NULL,   -- YYYY-MM-DD
  due_time TEXT,            -- HH:MM optional
  status TEXT DEFAULT 'pending'
);`}</pre>
          </GlassPanel>
        </div>
      </div>
    </div>
  );
}
