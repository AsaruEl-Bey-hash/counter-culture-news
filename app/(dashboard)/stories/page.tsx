"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { AgentAvatar } from "@/components/agents/AgentAvatar";
import { getAgentConfig } from "@/lib/ai/agentConfig";

// ── Types ─────────────────────────────────────────────────────────────────────

type ArticleStatus =
  | "DRAFT" | "IN_REVIEW" | "VERIFIED" | "APPROVED"
  | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED";

type ArticlePriority = "LOW" | "NORMAL" | "HIGH" | "BREAKING";

interface ArticleSummary {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  summary: string | null;
  status: ArticleStatus;
  category: string;
  tags: string[];
  regions: string[];
  priority: ArticlePriority;
  isPinned: boolean;
  isBreaking: boolean;
  imageUrl: string | null;
  bylineAgentName: string | null;
  wordCount: number | null;
  readingTimeMin: number | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { revisions: number; sections: number };
}

interface Pagination {
  page: number; limit: number; total: number; pages: number;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<ArticleStatus, { label: string; color: string; bg: string }> = {
  DRAFT:       { label: "Draft",       color: "text-gray-400",    bg: "bg-gray-800 border-gray-700" },
  IN_REVIEW:   { label: "In Review",   color: "text-yellow-400",  bg: "bg-yellow-950/40 border-yellow-700/40" },
  VERIFIED:    { label: "Verified",    color: "text-cyan-400",    bg: "bg-cyan-950/40 border-cyan-700/40" },
  APPROVED:    { label: "Approved",    color: "text-blue-400",    bg: "bg-blue-950/40 border-blue-700/40" },
  PUBLISHED:   { label: "Published",   color: "text-emerald-400", bg: "bg-emerald-950/40 border-emerald-700/40" },
  UNPUBLISHED: { label: "Unpublished", color: "text-orange-400",  bg: "bg-orange-950/40 border-orange-700/40" },
  ARCHIVED:    { label: "Archived",    color: "text-gray-600",    bg: "bg-gray-900 border-gray-800" },
};

const PRIORITY_CONFIG: Record<ArticlePriority, { label: string; color: string }> = {
  LOW:      { label: "Low",      color: "text-gray-600" },
  NORMAL:   { label: "Normal",   color: "text-gray-500" },
  HIGH:     { label: "High",     color: "text-orange-400" },
  BREAKING: { label: "Breaking", color: "text-red-400" },
};

const STATUSES: ArticleStatus[] = [
  "DRAFT","IN_REVIEW","VERIFIED","APPROVED","PUBLISHED","UNPUBLISHED","ARCHIVED"
];

const CATEGORIES = [
  "NEWS","WORLD","US_POLITICS","BUSINESS","ECONOMY","TECHNOLOGY","AI",
  "CYBERSECURITY","SCIENCE","RESEARCH","INDEPENDENT_MEDIA","GOVERNMENT",
];

function relTime(iso: string | null): string {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function StoriesPage() {
  const [items, setItems]           = useState<ArticleSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 1 });
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);
  const [search, setSearch]         = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter]       = useState<ArticleStatus | "">("");
  const [categoryFilter, setCategoryFilter]   = useState("");
  const [page, setPage]             = useState(1);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setError(null);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (statusFilter) params.set("status", statusFilter);
        if (categoryFilter) params.set("category", categoryFilter);
        const res = await fetch(`/api/articles?${params}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setItems(data.items);
          setPagination(data.pagination);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load stories");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [page, debouncedSearch, statusFilter, categoryFilter]);

  const hasFilters = !!debouncedSearch || !!statusFilter || !!categoryFilter;

  // Count by status for the status bar
  const statusCounts = items.reduce((acc, it) => {
    acc[it.status] = (acc[it.status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Stories</h1>
          <p className="text-gray-400 text-sm mt-0.5">
            {pagination.total > 0
              ? `${pagination.total} article${pagination.total !== 1 ? "s" : ""} in the newsroom`
              : "No stories yet"}
          </p>
        </div>
        <Link
          href="/stories/new"
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
        >
          + New Story
        </Link>
      </div>

      {/* Status bar */}
      {pagination.total > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {STATUSES.map((s) => {
            const cfg = STATUS_CONFIG[s];
            const cnt = statusCounts[s] ?? 0;
            if (cnt === 0 && statusFilter !== s) return null;
            return (
              <button
                key={s}
                onClick={() => { setLoading(true); setStatusFilter(statusFilter === s ? "" : s); setPage(1); }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  statusFilter === s ? `${cfg.bg} ${cfg.color}` : "bg-gray-900 border-gray-800 text-gray-500 hover:border-gray-700"
                }`}
              >
                <span className={cnt > 0 ? cfg.color : "text-gray-700"}>{cfg.label}</span>
                {cnt > 0 && <span className="text-gray-600">{cnt}</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search stories…"
          className="flex-1 min-w-[200px] bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-100 placeholder-gray-600 focus:outline-none focus:border-gray-500"
        />
        <select
          value={categoryFilter}
          onChange={(e) => { setLoading(true); setCategoryFilter(e.target.value); setPage(1); }}
          className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-gray-500"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
          ))}
        </select>
        {hasFilters && (
          <button
            onClick={() => { setLoading(true); setSearch(""); setStatusFilter(""); setCategoryFilter(""); setPage(1); }}
            className="px-3 py-2 rounded-lg text-xs text-gray-500 hover:text-gray-300 border border-gray-800 hover:border-gray-700 transition-colors"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-5 animate-pulse h-28" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-950/30 border border-red-800/40 rounded-xl p-5 text-red-400 text-sm">{error}</div>
      ) : items.length === 0 ? (
        <EmptyState hasFilters={hasFilters} />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((item) => <StoryCard key={item.id} item={item} />)}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-5 border-t border-gray-800">
              <div className="text-xs text-gray-600">
                Page {pagination.page} of {pagination.pages} · {pagination.total} stories
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setLoading(true); setPage((p) => Math.max(1, p - 1)); }}
                  disabled={page <= 1}
                  className="px-3 py-1.5 rounded-lg text-sm border border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  ← Prev
                </button>
                <button
                  onClick={() => { setLoading(true); setPage((p) => Math.min(pagination.pages, p + 1)); }}
                  disabled={page >= pagination.pages}
                  className="px-3 py-1.5 rounded-lg text-sm border border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Story Card ────────────────────────────────────────────────────────────────

function StoryCard({ item }: { item: ArticleSummary }) {
  const sc  = STATUS_CONFIG[item.status];
  const pc  = PRIORITY_CONFIG[item.priority];
  const agentKey = item.bylineAgentName?.toLowerCase().split(" ")[0] ?? "";
  const hasKnownAgent = Boolean(getAgentConfig(agentKey));

  return (
    <Link
      href={`/stories/${item.id}`}
      className="block bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors group"
    >
      <div className="flex items-start gap-4">
        {/* Left: content */}
        <div className="flex-1 min-w-0">
          {/* Top row: breaking badge + priority */}
          <div className="flex items-center gap-2 mb-1.5">
            {item.isBreaking && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-600 text-white uppercase tracking-wider">
                Breaking
              </span>
            )}
            {item.isPinned && (
              <span className="text-[10px] text-yellow-500">📌</span>
            )}
            {item.priority !== "NORMAL" && (
              <span className={`text-[10px] font-semibold uppercase ${pc.color}`}>
                {pc.label}
              </span>
            )}
            <span className="text-[10px] text-gray-600 uppercase tracking-wider">
              {item.category.replace(/_/g, " ")}
            </span>
          </div>

          {/* Title */}
          <h2 className="text-white text-sm font-semibold leading-snug mb-1 group-hover:text-blue-300 transition-colors line-clamp-2">
            {item.title}
          </h2>

          {/* Subtitle */}
          {item.subtitle && (
            <p className="text-gray-500 text-xs mb-1.5 line-clamp-1">{item.subtitle}</p>
          )}

          {/* Summary */}
          {item.summary && (
            <p className="text-gray-400 text-xs leading-relaxed line-clamp-2 mb-2">{item.summary}</p>
          )}

          {/* Meta row */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Status badge */}
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${sc.bg} ${sc.color}`}>
              {sc.label}
            </span>
            {/* Byline */}
            {item.bylineAgentName && (
              <span className="text-[10px] text-gray-600 flex items-center gap-1">
                {hasKnownAgent && <AgentAvatar slug={agentKey} size="xs" />}
                <span>{item.bylineAgentName}</span>
              </span>
            )}
            {/* Word count */}
            {item.wordCount && (
              <span className="text-[10px] text-gray-700">
                {item.wordCount.toLocaleString()} words
                {item.readingTimeMin ? ` · ${item.readingTimeMin}m read` : ""}
              </span>
            )}
            {/* Revisions */}
            {item._count.revisions > 1 && (
              <span className="text-[10px] text-gray-700">
                {item._count.revisions} revisions
              </span>
            )}
            {/* Time */}
            <span className="text-[10px] text-gray-700 ml-auto">
              {item.publishedAt
                ? `Published ${relTime(item.publishedAt)}`
                : `Updated ${relTime(item.updatedAt)}`}
            </span>
          </div>

          {/* Tags */}
          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {item.tags.slice(0, 5).map((tag) => (
                <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-500 border border-gray-700/50">
                  {tag}
                </span>
              ))}
              {item.tags.length > 5 && (
                <span className="text-[10px] text-gray-700">+{item.tags.length - 5}</span>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
      <div className="text-gray-700 text-4xl mb-3">◈</div>
      {hasFilters ? (
        <p className="text-gray-500 text-sm">No stories match your filters.</p>
      ) : (
        <>
          <p className="text-gray-400 text-sm mb-4">No stories yet.</p>
          <p className="text-gray-600 text-xs mb-5">
            Run <code className="bg-gray-800 px-1.5 py-0.5 rounded text-gray-400">npm run db:seed</code> to seed sample stories,
            or create one manually.
          </p>
          <Link
            href="/stories/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
          >
            + Create First Story
          </Link>
        </>
      )}
    </div>
  );
}
