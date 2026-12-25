import { X, Cpu } from 'lucide-react';
import { useAiree } from '../../context/AireeContext';
import { NAV_GROUPS, NAV_ITEMS } from './navigation';
import { CORE_STATE_META } from '../core/NeuralCore';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { activePage, setActivePage, health, coreState } = useAiree();
  const statePalette = CORE_STATE_META[coreState];

  const handleSelect = (id: typeof activePage) => {
    setActivePage(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="flex h-full w-[264px] flex-col border-r border-slate-400/12 bg-[#040814]/88 backdrop-blur-2xl">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-slate-400/10 px-5 py-5">
        <button
          type="button"
          onClick={() => handleSelect('command-center')}
          className="flex items-center gap-3 text-left"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/35 bg-gradient-to-br from-sky-500/20 via-indigo-500/15 to-violet-600/25 shadow-[0_0_24px_-6px_rgba(56,189,248,0.5)]">
            <Cpu className="h-4 w-4 text-sky-300" />
            <span
              className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-[#040814]"
              style={{ backgroundColor: statePalette.primary }}
            />
          </div>
          <div>
            <div className="font-display text-sm font-semibold tracking-wide text-slate-100">
              AIREE <span className="text-sky-400">2.0</span>
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              Agentic OS
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800/70 hover:text-slate-100 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => item.group === group);
          return (
            <div key={group}>
              <div className="mb-2 px-3 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
                {group}
              </div>
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        active
                          ? 'bg-gradient-to-r from-sky-500/18 via-indigo-500/12 to-transparent text-white shadow-[inset_0_0_0_1px_rgba(56,189,248,0.28)]'
                          : 'text-slate-400 hover:bg-slate-800/45 hover:text-slate-100'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-sky-400 shadow-[0_0_12px_#38bdf8]" />
                      )}
                      <Icon
                        className={`h-4 w-4 shrink-0 transition ${
                          active ? 'text-sky-300' : 'text-slate-500 group-hover:text-slate-300'
                        }`}
                      />
                      <span className="flex-1 truncate text-[13px] font-medium">{item.label}</span>
                      {item.integration === 'pending' && (
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400/70"
                          title="Read API pending integration"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom runtime summary */}
      <div className="border-t border-slate-400/10 p-4">
        <div className="rounded-xl border border-slate-400/10 bg-slate-900/45 p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Runtime Model</span>
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                health.state === 'online'
                  ? 'bg-emerald-400'
                  : health.state === 'checking'
                    ? 'bg-sky-400 animate-pulse'
                    : 'bg-rose-400'
              }`}
            />
          </div>
          <div className="mt-1 font-mono text-[11px] font-medium text-slate-200">
            openai/gpt-oss-20b
          </div>
          <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-slate-500">
            <span>Groq · LangGraph</span>
            <span>11 tools</span>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop rail */}
      <div className="hidden h-full shrink-0 lg:block">{sidebarContent}</div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss navigation"
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
