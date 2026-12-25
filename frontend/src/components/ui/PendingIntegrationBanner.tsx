import { Clock, TerminalSquare, ArrowRight } from 'lucide-react';
import { useAiree } from '../../context/AireeContext';

interface PendingIntegrationBannerProps {
  title: string;
  missingEndpoint: string;
  backendSource: string;
  description: string;
  suggestedPrompt?: string;
  suggestedPromptLabel?: string;
}

export function PendingIntegrationBanner({
  title,
  missingEndpoint,
  backendSource,
  description,
  suggestedPrompt,
  suggestedPromptLabel,
}: PendingIntegrationBannerProps) {
  const { dispatchQuickPrompt } = useAiree();

  return (
    <div className="rounded-2xl border border-amber-400/20 bg-amber-500/[0.06] p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-500/10 text-amber-300">
            <Clock className="h-4 w-4" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm font-semibold text-amber-100">{title}</h3>
              <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-amber-200">
                Pending Integration
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">{description}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 font-mono text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <TerminalSquare className="h-3 w-3 text-amber-300/80" />
                Required API: <code className="text-amber-200">{missingEndpoint}</code>
              </span>
              <span>Backend source: {backendSource}</span>
            </div>
          </div>
        </div>

        {suggestedPrompt && (
          <button
            type="button"
            onClick={() => dispatchQuickPrompt(suggestedPrompt)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-sky-400/25 bg-sky-500/10 px-3.5 py-2 text-xs font-medium text-sky-200 transition hover:border-sky-400/45 hover:bg-sky-500/20"
          >
            {suggestedPromptLabel ?? 'Ask via POST /chat'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
