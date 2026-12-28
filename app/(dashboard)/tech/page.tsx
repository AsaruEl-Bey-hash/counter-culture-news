"use client";

/**
 * app/(dashboard)/tech/page.tsx
 *
 * Phase 4B — Tech & AI
 * AI Model Release Tracker — displays AIModel records from Neon
 * as a filterable timeline/table. All data sourced from announcementUrl only.
 * No benchmark claims are presented as fact without citing source.
 */

import { useState, useEffect, useCallback, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type ModelReleaseType =
  | "NEW_MODEL" | "MAJOR_RELEASE" | "MODEL_UPDATE" | "PREVIEW"
  | "EXPERIMENTAL" | "OPEN_WEIGHT_RELEASE" | "RESEARCH_MODEL"
  | "API_UPDATE" | "PRODUCT_LAUNCH" | "BENCHMARK_UPDATE";

interface AIModel {
  id: string;
  name: string;
  developer: string;
  family: string | null;
  version: string | null;
  previousVersion: string | null;
  releaseType: ModelReleaseType;
  announcedAt: string | null;
  releasedAt: string | null;
  announcementUrl: string;
  modelType: string | null;
  isOpenWeight: boolean | null;
  license: string | null;
  contextWindow: number | null;
  isMultimodal: boolean | null;
  hasCodeCapability: boolean | null;
  hasReasoningCapability: boolean | null;
  hasAgentCapability: boolean | null;
  apiAvailable: boolean | null;
  pricingUrl: string | null;
  newCapabilities: string | null;
  benchmarkClaims: string | null;
  officialSources: string[];
  independentReporting: string[];
  notes: string | null;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const RELEASE_TYPE_COLORS: Record<ModelReleaseType, string> = {
  NEW_MODEL:           "text-emerald-400 bg-emerald-900/30 border-emerald-700/40",
  MAJOR_RELEASE:       "text-blue-400 bg-blue-900/30 border-blue-700/40",
  MODEL_UPDATE:        "text-sky-400 bg-sky-900/20 border-sky-700/40",
  PREVIEW:             "text-purple-400 bg-purple-900/30 border-purple-700/40",
  EXPERIMENTAL:        "text-orange-400 bg-orange-900/20 border-orange-700/40",
  OPEN_WEIGHT_RELEASE: "text-lime-400 bg-lime-900/20 border-lime-700/40",
  RESEARCH_MODEL:      "text-cyan-400 bg-cyan-900/20 border-cyan-700/40",
  API_UPDATE:          "text-yellow-400 bg-yellow-900/20 border-yellow-700/40",
  PRODUCT_LAUNCH:      "text-pink-400 bg-pink-900/20 border-pink-700/40",
  BENCHMARK_UPDATE:    "text-gray-400 bg-gray-800/60 border-gray-700/40",
};

const DEVELOPER_ICONS: Record<string, string> = {
  OpenAI:    "⬡",
  Anthropic: "◎",
  Google:    "◇",
  Meta:      "◈",
  Mistral:   "◆",
  xAI:       "✕",
  Cohere:    "◉",
  Microsoft: "▦",
};

function devIcon(developer: string) {
  return DEVELOPER_ICONS[developer] ?? "◎";
}

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" }).format(new Date(iso));
  } catch { return iso; }
}

function fmtCtx(n: number | null): string {
  if (!n) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

const RELEASE_TYPES: ModelReleaseType[] = [
  "NEW_MODEL", "MAJOR_RELEASE", "MODEL_UPDATE", "PREVIEW",
  "EXPERIMENTAL", "OPEN_WEIGHT_RELEASE", "RESEARCH_MODEL",
  "API_UPDATE", "PRODUCT_LAUNCH", "BENCHMARK_UPDATE",
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function TechPage() {
  const [models, setModels] = useState<AIModel[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 50, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"timeline" | "table">("timeline");

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [developer, setDeveloper] = useState("");
  const [releaseType, setReleaseType] = useState("");
  const [modelType, setModelType] = useState("");
  const [page, setPage] = useState(1);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setLoading(true);
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current); };
  }, [search]);

  const loadModels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "50" });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (developer) params.set("developer", developer);
      if (releaseType) params.set("releaseType", releaseType);
      if (modelType) params.set("modelType", modelType);

      const res = await fetch(`/api/tech/models?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setModels(data.models ?? []);
      setPagination(data.pagination ?? { page: 1, limit: 50, total: 0, pages: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load models");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, developer, releaseType, modelType]);

  useEffect(() => {
    let cancelled = false;
    const loadModels = async () => {
      setError(null);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "50" });
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (developer) params.set("developer", developer);
        if (releaseType) params.set("releaseType", releaseType);
        if (modelType) params.set("modelType", modelType);

        const res = await fetch(`/api/tech/models?${params}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setModels(data.models ?? []);
          setPagination(data.pagination ?? { page: 1, limit: 50, total: 0, pages: 0 });
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load models");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadModels();
    return () => { cancelled = true; };
  }, [page, debouncedSearch, developer, releaseType, modelType]);

  // Unique developers from loaded models for filter
  const developers = Array.from(new Set(models.map((m) => m.developer))).sort();

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Tech & AI</h1>
          <p className="text-gray-400 text-sm mt-1">
            AI Model Release Tracker — {pagination.total} model release{pagination.total !== 1 ? "s" : ""} tracked
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView("timeline")}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              view === "timeline" ? "bg-gray-700 text-white" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            ◑ Timeline
          </button>
          <button
            onClick={() => setView("table")}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              view === "table" ? "bg-gray-700 text-white" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            ▦ Table
          </button>
        </div>
      </div>

      {/* Demo data notice */}
      <div className="bg-purple-900/20 border border-purple-700/30 rounded-lg px-4 py-2 text-xs text-purple-400 flex items-center gap-2">
        <span>◆ DEMO DATA</span>
        <span className="text-purple-600">|</span>
        <span>
          Seeded AI model records for reference. All entries link to official announcement sources.
          Benchmark claims are cited verbatim from source — not independently verified.
        </span>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">⌕</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search models…"
            className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-8 pr-4 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-600"
          />
        </div>

        <select
          value={developer}
          onChange={(e) => {
            setLoading(true);
            setDeveloper(e.target.value);
            setPage(1);
          }}
          className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-600 min-w-[140px]"
        >
          <option value="">All developers</option>
          {developers.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>

        <select
          value={releaseType}
          onChange={(e) => {
            setLoading(true);
            setReleaseType(e.target.value);
            setPage(1);
          }}
          className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-600 min-w-[160px]"
        >
          <option value="">All release types</option>
          {RELEASE_TYPES.map((r) => <option key={r} value={r}>{r.replace(/_/g, " ")}</option>)}
        </select>

        <select
          value={modelType}
          onChange={(e) => {
            setLoading(true);
            setModelType(e.target.value);
            setPage(1);
          }}
          className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-600 min-w-[130px]"
        >
          <option value="">All types</option>
          {["LLM", "multimodal", "image", "code", "reasoning", "audio"].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        {(search || developer || releaseType || modelType) && (
          <button
            onClick={() => { setLoading(true); setSearch(""); setDeveloper(""); setReleaseType(""); setModelType(""); setPage(1); }}
            className="text-gray-500 hover:text-gray-300 text-sm px-2"
          >
            ✕ Clear
          </button>
        )}
      </div>

      {/* Content */}
      {error ? (
        <div className="bg-red-900/20 border border-red-700/40 rounded-xl p-6 text-red-400 text-sm">
          Error: {error}
          <button onClick={loadModels} className="ml-4 underline">Retry</button>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-5 animate-pulse">
              <div className="h-4 bg-gray-800 rounded w-1/3 mb-3" />
              <div className="h-3 bg-gray-800 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : models.length === 0 ? (
        <EmptyState hasFilters={!!(search || developer || releaseType || modelType)} />
      ) : view === "timeline" ? (
        <TimelineView models={models} />
      ) : (
        <TableView models={models} />
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-gray-600 text-xs">
            Page {pagination.page} of {pagination.pages} · {pagination.total} total
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => { setLoading(true); setPage((p) => Math.max(1, p - 1)); }}
              disabled={page <= 1}
              className="px-3 py-1.5 text-sm rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 disabled:opacity-40"
            >← Prev</button>
            <button
              onClick={() => { setLoading(true); setPage((p) => Math.min(pagination.pages, p + 1)); }}
              disabled={page >= pagination.pages}
              className="px-3 py-1.5 text-sm rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 disabled:opacity-40"
            >Next →</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
      <div className="text-gray-600 text-4xl mb-3">◎</div>
      {hasFilters ? (
        <p className="text-gray-400 text-sm">No models match the current filters.</p>
      ) : (
        <div>
          <p className="text-gray-400 text-sm mb-2">No AI model records yet.</p>
          <p className="text-gray-600 text-xs">
            Run the seed script to populate initial model data, or add entries via the API.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Timeline View ───��────────────────────────────────────────────────────────

function TimelineView({ models }: { models: AIModel[] }) {
  return (
    <div className="relative pl-6 border-l border-gray-800">
      {models.map((model, i) => (
        <TimelineCard key={model.id} model={model} isLast={i === models.length - 1} />
      ))}
    </div>
  );
}

function TimelineCard({ model, isLast }: { model: AIModel; isLast: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const dateStr = fmtDate(model.releasedAt ?? model.announcedAt);

  return (
    <div className={`relative mb-6 ${isLast ? "" : ""}`}>
      {/* Timeline dot */}
      <div className="absolute -left-9 top-4 w-3 h-3 rounded-full bg-gray-700 border-2 border-gray-600 group-hover:border-blue-500" />

      <div className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl p-5 transition-colors">
        {/* Top row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <span className="text-xl text-gray-500">{devIcon(model.developer)}</span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-white font-semibold text-sm">{model.name}</h3>
                {model.version && (
                  <span className="text-gray-600 text-xs">{model.version}</span>
                )}
                <span className={`text-xs px-1.5 py-0.5 rounded border ${RELEASE_TYPE_COLORS[model.releaseType]}`}>
                  {model.releaseType.replace(/_/g, " ")}
                </span>
                {model.isOpenWeight && (
                  <span className="text-xs px-1.5 py-0.5 rounded border text-lime-400 bg-lime-900/20 border-lime-700/30">
                    open weight
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="text-gray-400 text-xs">{model.developer}</span>
                {model.family && <span className="text-gray-600 text-xs">{model.family}</span>}
                {model.modelType && <span className="text-gray-600 text-xs">{model.modelType}</span>}
              </div>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-gray-400 text-xs">{dateStr}</div>
            {model.releasedAt && model.announcedAt && model.releasedAt !== model.announcedAt && (
              <div className="text-gray-600 text-xs">announced {fmtDate(model.announcedAt)}</div>
            )}
          </div>
        </div>

        {/* Capability pills */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {model.contextWindow && (
            <span className="text-xs px-2 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700">
              {fmtCtx(model.contextWindow)} ctx
            </span>
          )}
          {model.isMultimodal && (
            <span className="text-xs px-2 py-0.5 rounded bg-gray-800 text-blue-400 border border-gray-700">multimodal</span>
          )}
          {model.hasReasoningCapability && (
            <span className="text-xs px-2 py-0.5 rounded bg-gray-800 text-purple-400 border border-gray-700">reasoning</span>
          )}
          {model.hasCodeCapability && (
            <span className="text-xs px-2 py-0.5 rounded bg-gray-800 text-cyan-400 border border-gray-700">code</span>
          )}
          {model.hasAgentCapability && (
            <span className="text-xs px-2 py-0.5 rounded bg-gray-800 text-yellow-400 border border-gray-700">agentic</span>
          )}
          {model.apiAvailable && (
            <span className="text-xs px-2 py-0.5 rounded bg-gray-800 text-emerald-400 border border-gray-700">API</span>
          )}
        </div>

        {/* New capabilities */}
        {model.newCapabilities && (
          <p className={`text-gray-400 text-xs leading-relaxed mb-2 ${expanded ? "" : "line-clamp-3"}`}>
            {model.newCapabilities}
          </p>
        )}

        {/* Benchmark claims — always cited */}
        {expanded && model.benchmarkClaims && (
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 mb-3">
            <div className="text-yellow-500 text-xs font-semibold mb-1">
              ⚠ Benchmark claims as stated in announcement — not independently verified
            </div>
            <p className="text-gray-400 text-xs leading-relaxed">{model.benchmarkClaims}</p>
          </div>
        )}

        {/* Sources */}
        {expanded && (
          <div className="space-y-1 mt-2">
            {model.officialSources.map((url, i) => (
              <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-blue-400 hover:text-blue-300 text-xs">
                ↗ <span className="underline">{url}</span>
              </a>
            ))}
            {model.independentReporting.map((url, i) => (
              <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-gray-500 hover:text-gray-300 text-xs">
                ↗ <span className="underline">{url}</span>
              </a>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-800">
          <a href={model.announcementUrl} target="_blank" rel="noopener noreferrer"
            className="text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1">
            ↗ Official announcement
          </a>
          <button
            onClick={() => setExpanded((e) => !e)}
            className="text-gray-600 hover:text-gray-400 text-xs"
          >
            {expanded ? "less ▲" : "more ▼"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Table View ───────────────────────────────────────────────────────────────

function TableView({ models }: { models: AIModel[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800 bg-gray-900/80">
            <th className="text-left text-gray-500 text-xs font-medium px-4 py-3">Model</th>
            <th className="text-left text-gray-500 text-xs font-medium px-4 py-3">Developer</th>
            <th className="text-left text-gray-500 text-xs font-medium px-4 py-3">Type</th>
            <th className="text-left text-gray-500 text-xs font-medium px-4 py-3">Release</th>
            <th className="text-left text-gray-500 text-xs font-medium px-4 py-3">Date</th>
            <th className="text-left text-gray-500 text-xs font-medium px-4 py-3">Context</th>
            <th className="text-left text-gray-500 text-xs font-medium px-4 py-3">Caps</th>
            <th className="text-left text-gray-500 text-xs font-medium px-4 py-3">Source</th>
          </tr>
        </thead>
        <tbody>
          {models.map((model) => (
            <tr key={model.id} className="border-b border-gray-800/60 hover:bg-gray-800/30 transition-colors">
              <td className="px-4 py-3">
                <div className="text-white font-medium">{model.name}</div>
                {model.version && <div className="text-gray-600 text-xs">{model.version}</div>}
              </td>
              <td className="px-4 py-3 text-gray-400">{model.developer}</td>
              <td className="px-4 py-3">
                <span className="text-gray-500 text-xs">{model.modelType ?? "—"}</span>
              </td>
              <td className="px-4 py-3">
                <span className={`text-xs px-1.5 py-0.5 rounded border ${RELEASE_TYPE_COLORS[model.releaseType]}`}>
                  {model.releaseType.replace(/_/g, " ")}
                </span>
              </td>
              <td className="px-4 py-3 text-gray-500 text-xs">
                {fmtDate(model.releasedAt ?? model.announcedAt)}
              </td>
              <td className="px-4 py-3 text-gray-500 text-xs">
                {fmtCtx(model.contextWindow)}
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-1 flex-wrap">
                  {model.isMultimodal && <span className="text-blue-400 text-xs">MM</span>}
                  {model.hasReasoningCapability && <span className="text-purple-400 text-xs">R</span>}
                  {model.hasCodeCapability && <span className="text-cyan-400 text-xs">C</span>}
                  {model.isOpenWeight && <span className="text-lime-400 text-xs">OW</span>}
                  {model.apiAvailable && <span className="text-emerald-400 text-xs">API</span>}
                </div>
              </td>
              <td className="px-4 py-3">
                <a href={model.announcementUrl} target="_blank" rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 text-xs">↗</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
