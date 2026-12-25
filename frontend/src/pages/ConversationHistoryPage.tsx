import { useMemo, useState } from 'react';
import { Search, Download, Trash2, Bot, User, History } from 'lucide-react';
import { useAiree } from '../context/AireeContext';
import { GlassPanel } from '../components/ui/GlassPanel';
import { PendingIntegrationBanner } from '../components/ui/PendingIntegrationBanner';
import { MarkdownRenderer } from '../components/ui/MarkdownRenderer';

export function ConversationHistoryPage() {
  const { messages, clearSessionMessages } = useAiree();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'assistant'>('all');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((msg) => {
      if (roleFilter !== 'all' && msg.role !== roleFilter) return false;
      if (q && !msg.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [messages, roleFilter, searchQuery]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(messages, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `airee-session-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PendingIntegrationBanner
        title="Persistent SQLite Conversation History API"
        missingEndpoint="GET /history?limit=..."
        backendSource="backend/database.py (conversations table)"
        description="The backend saves every turn to SQLite (airee.db) and loads the latest 20 turns during agent execution, but does not expose a REST endpoint to read past transcripts yet. Below you see only real messages sent during this current browser session."
      />

      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-sky-300" />
              <h2 className="font-display text-lg font-semibold text-white">
                Current Session Transcript
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {messages.length} live turn{messages.length === 1 ? '' : 's'} exchanged via{' '}
              <code className="text-slate-300">POST /chat</code> in this tab (resets on reload).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              disabled={messages.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/15 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-400/35 hover:text-sky-100 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={clearSessionMessages}
              disabled={messages.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/15 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 transition hover:border-rose-400/35 hover:text-rose-200 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear view
            </button>
          </div>
        </div>

        {/* Search & role filter */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter current session messages…"
              className="glass-input w-full rounded-xl py-2.5 pl-10 pr-4 text-xs text-slate-100 placeholder:text-slate-500"
            />
          </div>

          <div className="flex gap-1.5">
            {(['all', 'user', 'assistant'] as const).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`rounded-xl border px-3 py-2 text-xs font-medium capitalize transition ${
                  roleFilter === role
                    ? 'border-sky-400/45 bg-sky-500/15 text-sky-100'
                    : 'border-slate-400/15 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* Transcript list */}
        <div className="mt-5 space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-400/15 bg-slate-950/35 p-10 text-center text-xs text-slate-400">
              {messages.length === 0
                ? 'No session messages yet. Start a conversation in AI Chat.'
                : 'No messages match the current filter.'}
            </div>
          ) : (
            filtered.map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl border border-slate-400/12 bg-slate-950/55 p-4"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {msg.role === 'user' ? (
                      <User className="h-3.5 w-3.5 text-sky-300" />
                    ) : (
                      <Bot className="h-3.5 w-3.5 text-indigo-300" />
                    )}
                    <span className="font-mono text-[11px] font-medium uppercase text-slate-200">
                      {msg.role}
                    </span>
                    {msg.error && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] text-rose-300">
                        error
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[10px] text-slate-500">
                    {msg.durationMs !== undefined && <span>{msg.durationMs}ms</span>}
                    <span>{new Date(msg.timestamp).toLocaleString()}</span>
                  </div>
                </div>
                {msg.role === 'user' ? (
                  <p className="whitespace-pre-wrap text-sm text-slate-200">{msg.content}</p>
                ) : (
                  <MarkdownRenderer content={msg.content} />
                )}
              </div>
            ))
          )}
        </div>
      </GlassPanel>
    </div>
  );
}
