"use client";

/**
 * app/(dashboard)/streams/page.tsx
 *
 * Phase 4C — News Streams
 * Live FeedItem feed with search, source/category filters, pagination,
 * and manual "Fetch Now" ingest trigger per source.
 */

import { useState, useEffect, useCallback, useRef } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

type SourceStatus = "LIVE" | "CONNECTED" | "DEGRADED" | "DISCONNECTED" | "DEMO" | "UNAVAILABLE";

interface FeedSource {
  id: string;
  name: string;
  slug: string;
  category: string;
  connectionType: string;
  status: SourceStatus;
}

interface FeedItem {
  id: string;
  title: string;
  excerpt: string | null;
  originalUrl: string;
  publisher: string;
  author: string | null;
  publishedAt: string | null;
  retrievedAt: string;
  imageUrl: string | null;
  categories: string[];
  isAiSummary: boolean;
  aiSummary: string | null;
  verificationStatus: string | null;
  verificationLink: string | null;
  unknownSource: boolean;
  source: FeedSource;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface SourceSummary {
  id: string;
  name: string;
  slug: string;
  category: string;
  status: SourceStatus;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const CATEGORIES = [
  "NEWS", "WORLD", "US_POLITICS", "BUSINESS", "ECONOMY", "TECHNOLOGY",
  "AI", "CYBERSECURITY", "SCIENCE", "RESEARCH", "SOCIAL_MEDIA",
  "ENTERTAINMENT", "LOCAL", "INTERNATIONAL", "GOVERNMENT",
  "OFFICIAL_STATEMENTS", "PUBLIC_RECORDS", "INDEPENDENT_MEDIA",
] as const;

const STATUS_COLORS: Record<SourceStatus, string> = {
  LIVE:         "text-emerald-400 bg-emerald-900/30 border-emerald-700/40",
  CONNECTED:    "text-blue-400 bg-blue-900/30 border-blue-700/40",
  DEGRADED:     "text-yellow-400 bg-yellow-900/30 border-yellow-700/40",
  DISCONNECTED: "text-gray-500 bg-gray-800/60 border-gray-700/40",
  DEMO:         "text-purple-400 bg-purple-900/30 border-purple-700/40",
  UNAVAILABLE:  "text-red-400 bg-red-900/30 border-red-700/40",
};

const VERIFICATION_COLORS: Record<string, string> = {
  CONFIRMED:          "text-emerald-400",
  PARTIALLY_CONFIRMED:"text-lime-400",
  DISPUTED:           "text-yellow-400",
  CONTRADICTED:       "text-red-400",
  UNVERIFIED:         "text-gray-500",
  UNKNOWN:            "text-gray-600",
};

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function relTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  } catch {
    return "—";
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function StreamsPage() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 25, total: 0, pages: 0 });
  const [sources, setSources] = useState<SourceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  // Ingest
  const [ingestingId, setIngestingId] = useState<string | null>(null);
  const [ingestResult, setIngestResult] = useState<{ slug: string; msg: string } | null>(null);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce search input
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setLoading(true);
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current); };
  }, [search]);

  // Load sources once for the filter dropdown
  useEffect(() => {
    fetch("/api/sources")
      .then((r) => r.json())
      .then((d) => {
        if (d.sources) setSources(d.sources);
      })
      .catch(() => {/* non-fatal */});
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (sourceId) params.set("sourceId", sourceId);
      if (category) params.set("category", category);

      const res = await fetch(`/api/feeds?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setItems(data.items ?? []);
      setPagination(data.pagination ?? { page: 1, limit: 25, total: 0, pages: 0 });
      setLastRefreshed(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load feed");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, sourceId, category]);

  useEffect(() => {
    let cancelled = false;
    const loadItems = async () => {
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "25",
        });
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (sourceId) params.set("sourceId", sourceId);
        if (category) params.set("category", category);

        const res = await fetch(`/api/feeds?${params}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setItems(data.items ?? []);
          setPagination(data.pagination ?? { page: 1, limit: 25, total: 0, pages: 0 });
          setLastRefreshed(new Date());
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load feed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadItems();
    return () => { cancelled = true; };
  }, [page, debouncedSearch, sourceId, category]);

  async function handleIngestAll() {
    setIngestResult(null);
    setIngestingId("__all__");
    try {
      const res = await fetch("/api/cron/ingest");
      const data = await res.json().catch(() => ({}));
      setIngestResult({
        slug: "__all__",
        msg: data.message ?? (res.ok ? "Ingest triggered" : "Failed"),
      });
      if (res.ok) loadItems();
    } finally {
      setIngestingId(null);
    }
  }

  async function handleIngestSource(slug: string, id: string) {
    setIngestResult(null);
    setIngestingId(id);
    try {
      const res = await fetch(`/api/sources/${id}/ingest`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setIngestResult({
        slug,
        msg: data.message ?? (res.ok ? `Fetched ${slug}` : "Failed"),
      });
      if (res.ok) loadItems();
    } finally {
      setIngestingId(null);
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────

  const enabledSources = sources.filter((s) => s.status !== "DISCONNECTED" && s.status !== "UNAVAILABLE");

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">News Streams</h1>
          <p className="text-gray-400 text-sm mt-1">
            Live multi-source intelligence feed — {pagination.total} item{pagination.total !== 1 ? "s" : ""} ingested
            {lastRefreshed && (
              <span className="text-gray-600 ml-2">· refreshed {relTime(lastRefreshed.toISOString())}</span>
            )}
          </p>
        </div>
        <button
          onClick={handleIngestAll}
          disabled={!!ingestingId}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
        >
          {ingestingId === "__all__" ? (
            <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <span>⟳</span>
          )}
          Fetch All Now
        </button>
      </div>

      {/* Ingest result banner */}
      {ingestResult && (
        <div className="bg-gray-800/60 border border-gray-700 rounded-lg px-4 py-2 text-sm text-gray-300 flex items-center justify-between">
          <span>◆ {ingestResult.msg}</span>
          <button onClick={() => setIngestResult(null)} className="text-gray-500 hover:text-gray-300 text-xs ml-4">dismiss</button>
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">⌕</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search headlines…"
            className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-8 pr-4 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-600"
          />
        </div>

        {/* Source filter */}
        <select
          value={sourceId}
          onChange={(e) => {
            setLoading(true);
            setSourceId(e.target.value);
            setPage(1);
          }}
          className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-600 min-w-[160px]"
        >
          <option value="">All sources</option>
          {sources.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        {/* Category filter */}
        <select
          value={category}
          onChange={(e) => {
            setLoading(true);
            setCategory(e.target.value);
            setPage(1);
          }}
          className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-600 min-w-[160px]"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
          ))}
        </select>

        {/* Clear filters */}
        {(search || sourceId || category) && (
          <button
            onClick={() => { setLoading(true); setSearch(""); setSourceId(""); setCategory(""); setPage(1); }}
            className="text-gray-500 hover:text-gray-300 text-sm px-2"
          >
            ✕ Clear
          </button>
        )}
      </div>

      {/* Quick-ingest per source */}
      {enabledSources.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {enabledSources.map((s) => (
            <button
              key={s.id}
              onClick={() => handleIngestSource(s.slug, s.id)}
              disabled={!!ingestingId}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border transition-colors disabled:opacity-50
                ${STATUS_COLORS[s.status as SourceStatus] ?? STATUS_COLORS.DISCONNECTED}`}
            >
              {ingestingId === s.id ? (
                <span className="inline-block w-2.5 h-2.5 border border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>⟳</span>
              )}
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Feed */}
      {error ? (
        <div className="bg-red-900/20 border border-red-700/40 rounded-xl p-6 text-red-400 text-sm">
          Error loading feed: {error}
          <button onClick={loadItems} className="ml-4 underline hover:no-underline">Retry</button>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-4 animate-pulse">
              <div className="h-3 bg-gray-800 rounded w-3/4 mb-2" />
              <div className="h-3 bg-gray-800 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
          <div className="text-gray-600 text-4xl mb-3">◈</div>
          {debouncedSearch || sourceId || category ? (
            <p className="text-gray-400 text-sm">No items match the current filters.</p>
          ) : (
            <div>
              <p className="text-gray-400 text-sm mb-2">No feed items yet.</p>
              <p className="text-gray-600 text-xs">
                Enable and test sources in{" "}
                <a href="/sources" className="text-blue-400 hover:text-blue-300">Source Manager</a>
                {" "}then click <strong className="text-gray-300">Fetch All Now</strong>.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <FeedCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-gray-600 text-xs">
            Page {pagination.page} of {pagination.pages} · {pagination.total} total items
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => { setLoading(true); setPage((p) => Math.max(1, p - 1)); }}
              disabled={page <= 1}
              className="px-3 py-1.5 text-sm rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 disabled:opacity-40"
            >
              ← Prev
            </button>
            <button
              onClick={() => { setLoading(true); setPage((p) => Math.min(pagination.pages, p + 1)); }}
              disabled={page >= pagination.pages}
              className="px-3 py-1.5 text-sm rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Feed Card ────────────────────────────────────────────────────────────────

function FeedCard({ item }: { item: FeedItem }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl p-4 transition-colors group">
      <div className="flex items-start gap-3">
        {/* Source status dot */}
        <div className="flex-shrink-0 mt-1">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              item.source.status === "LIVE" ? "bg-emerald-400" :
              item.source.status === "CONNECTED" ? "bg-blue-400" :
              item.source.status === "DEGRADED" ? "bg-yellow-400" :
              item.source.status === "DEMO" ? "bg-purple-400" :
              "bg-gray-600"
            }`}
            title={item.source.status}
          />
        </div>

        <div className="flex-1 min-w-0">
          {/* Title */}
          <div className="flex items-start justify-between gap-3">
            <a
              href={item.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white text-sm font-medium leading-snug hover:text-blue-300 transition-colors line-clamp-2 group-hover:line-clamp-none"
            >
              {item.title}
            </a>
            <div className="flex-shrink-0 flex items-center gap-2">
              {item.unknownSource && (
                <span className="text-xs text-yellow-500 border border-yellow-700/40 rounded px-1.5 py-0.5">
                  ? source
                </span>
              )}
              {item.isAiSummary && (
                <span className="text-xs text-purple-400 border border-purple-700/40 rounded px-1.5 py-0.5">
                  AI summary
                </span>
              )}
            </div>
          </div>

          {/* Excerpt */}
          {item.excerpt && (
            <p className={`text-gray-500 text-xs mt-1 leading-relaxed ${expanded ? "" : "line-clamp-2"}`}>
              {item.excerpt}
            </p>
          )}
          {item.excerpt && item.excerpt.length > 180 && (
            <button
              onClick={() => setExpanded((e) => !e)}
              className="text-gray-600 hover:text-gray-400 text-xs mt-0.5"
            >
              {expanded ? "less" : "more"}
            </button>
          )}

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
            {/* Source */}
            <span className={`text-xs px-1.5 py-0.5 rounded border ${STATUS_COLORS[item.source.status as SourceStatus] ?? STATUS_COLORS.DISCONNECTED}`}>
              {item.source.name}
            </span>

            {/* Category */}
            <span className="text-gray-600 text-xs">
              {item.source.category.replace(/_/g, " ")}
            </span>

            {/* Publisher */}
            {item.publisher && item.publisher !== item.source.name && (
              <span className="text-gray-600 text-xs">{item.publisher}</span>
            )}

            {/* Published date */}
            <span className="text-gray-600 text-xs" title={item.publishedAt ?? undefined}>
              {relTime(item.publishedAt)}
            </span>

            {/* Retrieved */}
            <span className="text-gray-700 text-xs" title={`Retrieved: ${fmtDate(item.retrievedAt)}`}>
              retrieved {relTime(item.retrievedAt)}
            </span>

            {/* Verification */}
            {item.verificationStatus && item.verificationStatus !== "UNVERIFIED" && (
              <span className={`text-xs font-medium ${VERIFICATION_COLORS[item.verificationStatus] ?? "text-gray-600"}`}>
                {item.verificationStatus.replace(/_/g, " ")}
              </span>
            )}

            {/* Categories */}
            {item.categories.slice(0, 3).map((c) => (
              <span key={c} className="text-gray-700 text-xs">#{c.toLowerCase()}</span>
            ))}
          </div>
        </div>

        {/* External link icon */}
        <a
          href={item.originalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0 text-gray-700 hover:text-blue-400 transition-colors mt-0.5"
          title="Open original article"
        >
          ↗
        </a>
      </div>
    </article>
  );
}
