import { BrainCircuit, Layers, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { useAiree } from '../context/AireeContext';
import { BACKEND_ARCHITECTURE } from '../data/backendSpec';
import { GlassPanel } from '../components/ui/GlassPanel';
import { PendingIntegrationBanner } from '../components/ui/PendingIntegrationBanner';

export function MemoryExplorerPage() {
  const { dispatchQuickPrompt } = useAiree();
  const vdb = BACKEND_ARCHITECTURE.vectorDb;

  const specs = [
    { label: 'Vector Store', value: vdb.engine },
    { label: 'Collection Name', value: vdb.collection },
    { label: 'Embedding Model', value: vdb.embeddingModel },
    { label: 'Distance Metric', value: `${vdb.metric} (hnsw:space)` },
    { label: 'Retrieval Threshold', value: `distance ≤ ${vdb.distanceThreshold}` },
    { label: 'Max Retrieved Hits', value: `top ${vdb.topK} documents` },
  ];

  return (
    <div className="space-y-6">
      <PendingIntegrationBanner
        title="ChromaDB Semantic Memory Read API"
        missingEndpoint="GET /memory · GET /memory/search?q=..."
        backendSource="backend/memory.py (airee_memory collection)"
        description="Semantic memories are embedded automatically on every POST /chat turn and queried internally before invoking Groq GPT-OSS 20B. No vector inspection API exists yet, so stored memory entries are not fabricated here."
        suggestedPrompt="What personal facts or preferences do you remember about me from earlier conversations?"
        suggestedPromptLabel="Test memory recall"
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Vector Store Configuration Summary */}
        <GlassPanel className="p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-4 w-4 text-indigo-300" />
            <h2 className="font-display text-base font-semibold text-white">
              Vector Index Configuration
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Verified directly from <code className="text-slate-300">backend/memory.py</code>.
          </p>

          <dl className="mt-5 space-y-2.5">
            {specs.map((spec) => (
              <div
                key={spec.label}
                className="flex flex-col gap-0.5 rounded-xl border border-slate-400/10 bg-slate-950/55 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <dt className="text-xs text-slate-400">{spec.label}</dt>
                <dd className="truncate font-mono text-[11px] font-medium text-indigo-200">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </GlassPanel>

        {/* Empty Honest Explorer */}
        <GlassPanel className="flex flex-col p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <BrainCircuit className="h-5 w-5 text-sky-300" />
            <h2 className="font-display text-base font-semibold text-white">
              Stored Semantic Memories
            </h2>
          </div>

          <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-400/18 bg-slate-950/40 px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/25 bg-indigo-500/10 text-indigo-300">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-white">
              Memory index inspection pending integration
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
              To browse ChromaDB documents, similarity scores, and retrieved context chunks directly,
              the backend needs a read-only <code className="text-amber-200">GET /memory</code>{' '}
              endpoint. You can still test live semantic recall through{' '}
              <code className="text-sky-300">POST /chat</code>.
            </p>
            <button
              type="button"
              onClick={() =>
                dispatchQuickPrompt(
                  'What do you remember about my studies, goals, or preferences?'
                )
              }
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-4 py-2 text-xs font-medium text-indigo-100 transition hover:bg-indigo-500/25"
            >
              Probe memory via AI Chat
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
