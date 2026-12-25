import { useState, type FormEvent } from 'react';
import {
  Server,
  RefreshCw,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Sliders,
} from 'lucide-react';
import { useAiree } from '../context/AireeContext';
import { BACKEND_ENDPOINTS } from '../data/backendSpec';
import { DEFAULT_BACKEND_URL, normalizeBaseUrl } from '../services/aireeApi';
import { GlassPanel } from '../components/ui/GlassPanel';
import type { AppSettings } from '../types/airee';

export function SettingsPage() {
  const { settings, updateSettings, resetSettings, health, checkStatus } = useAiree();
  const [urlDraft, setUrlDraft] = useState(settings.backendUrl);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveUrl = (e: FormEvent) => {
    e.preventDefault();
    const normalized = normalizeBaseUrl(urlDraft);
    updateSettings({ backendUrl: normalized });
    setUrlDraft(normalized);
    setSavedNotice(true);
    void checkStatus(normalized);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleReset = () => {
    resetSettings();
    setUrlDraft(DEFAULT_BACKEND_URL);
    void checkStatus(DEFAULT_BACKEND_URL);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Backend URL Configuration */}
        <GlassPanel className="p-5 sm:p-6 xl:col-span-7">
          <div className="flex items-center gap-2.5">
            <Server className="h-5 w-5 text-sky-300" />
            <h2 className="font-display text-lg font-semibold text-white">Backend Connection</h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Configure the base URL for your Python FastAPI server. Use{' '}
            <code className="text-sky-300">/api</code> during local development to route through
            Vite&apos;s dev proxy to <code className="text-slate-300">http://127.0.0.1:8000</code>{' '}
            without needing CORS changes in <code className="text-slate-300">backend/main.py</code>.
          </p>

          <form onSubmit={handleSaveUrl} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="backend-url"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-400"
              >
                Backend Base URL
              </label>
              <input
                id="backend-url"
                type="text"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="/api or http://127.0.0.1:8000"
                className="glass-input w-full rounded-xl px-4 py-2.5 font-mono text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2 text-xs font-medium text-white transition hover:brightness-110"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Save & Test GET /status
              </button>
              <button
                type="button"
                onClick={() => setUrlDraft('/api')}
                className="rounded-xl border border-slate-400/15 bg-slate-900/60 px-3 py-2 font-mono text-[11px] text-slate-300 transition hover:border-sky-400/35"
              >
                Use Vite Proxy (/api)
              </button>
              <button
                type="button"
                onClick={() => setUrlDraft('http://127.0.0.1:8000')}
                className="rounded-xl border border-slate-400/15 bg-slate-900/60 px-3 py-2 font-mono text-[11px] text-slate-300 transition hover:border-sky-400/35"
              >
                Direct Localhost (:8000)
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/15 bg-slate-900/60 px-3 py-2 text-xs text-slate-400 transition hover:text-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            {savedNotice && (
              <div className="text-xs text-emerald-300">
                Settings saved to browser localStorage. Checking status…
              </div>
            )}
          </form>

          {/* Current status readout */}
          <div className="mt-5 rounded-xl border border-slate-400/12 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
              {health.state === 'online' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-400" />
              )}
              <span>
                Status: {health.state.toUpperCase()}
                {health.latencyMs !== null ? ` (${health.latencyMs}ms)` : ''}
              </span>
            </div>
            <div className="mt-1.5 break-all font-mono text-[11px] text-slate-400">
              Target: {health.resolvedUrl}
            </div>
            {health.statusData && (
              <pre className="mt-2.5 overflow-x-auto rounded-lg bg-black/40 p-2.5 font-mono text-[10.5px] text-emerald-200">
                {JSON.stringify(health.statusData, null, 2)}
              </pre>
            )}
            {health.error && (
              <p className="mt-2 text-xs leading-relaxed text-rose-300">{health.error}</p>
            )}
          </div>
        </GlassPanel>

        {/* Polling & 3D Rendering Preferences */}
        <GlassPanel className="p-5 sm:p-6 xl:col-span-5">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-indigo-300" />
            <h2 className="font-display text-lg font-semibold text-white">Interface & 3D Core</h2>
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <label className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Status Poll Interval
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[0, 10, 20, 60].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => updateSettings({ pollIntervalSeconds: sec })}
                    className={`rounded-xl border px-2 py-2 font-mono text-xs transition ${
                      settings.pollIntervalSeconds === sec
                        ? 'border-sky-400/45 bg-sky-500/15 text-sky-100'
                        : 'border-slate-400/14 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sec === 0 ? 'Off' : `${sec}s`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-slate-400">
                3D Core Rendering Quality
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['eco', 'balanced', 'quality'] as AppSettings['performanceMode'][]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateSettings({ performanceMode: mode })}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-medium capitalize transition ${
                      settings.performanceMode === mode
                        ? 'border-indigo-400/45 bg-indigo-500/18 text-indigo-100'
                        : 'border-slate-400/14 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Balanced mode caps pixel ratio at 1.5× and uses 460 particles for smooth rendering on
                mid-range laptops.
              </p>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-400/12 bg-slate-950/55 p-3.5">
              <div>
                <div className="text-xs font-medium text-slate-100">Reduced Motion</div>
                <div className="text-[11px] text-slate-400">
                  Slows orbital rings and lowers sphere displacement.
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
                className="h-4 w-4 accent-sky-500"
              />
            </label>
          </div>
        </GlassPanel>
      </div>

      {/* API Integration Matrix */}
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <Cpu className="h-5 w-5 text-sky-300" />
          <h2 className="font-display text-lg font-semibold text-white">
            Backend Endpoint Contract Matrix
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          This frontend strictly calls only available endpoints and marks missing endpoints as
          pending integration.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-400/12 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                <th className="pb-3 pr-4">Endpoint</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3 pr-4">Purpose</th>
                <th className="pb-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/10">
              {BACKEND_ENDPOINTS.map((ep) => (
                <tr key={ep.path}>
                  <td className="py-3 pr-4 font-mono text-[11px] text-sky-200">
                    <span className="mr-1.5 text-slate-400">{ep.method}</span>
                    {ep.path}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                        ep.status === 'available'
                          ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                          : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                      }`}
                    >
                      {ep.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-medium text-slate-200">{ep.purpose}</td>
                  <td className="py-3 text-slate-400">{ep.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassPanel>
    </div>
  );
}
