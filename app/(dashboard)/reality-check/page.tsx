"use client";

/**
 * app/(dashboard)/reality-check/page.tsx
 *
 * Phase 4D — R3ALITY CHECK (enhanced Phase 5B)
 * 15-stage AI-assisted evidence verification pipeline.
 * Shared R3ALITY CHECK workflow used by all six agents; ECHO specializes in verification. Human editors own final classifications and publication.
 *
 * CRITICAL: humanReviewRequired is always true for AI-analyzed items.
 * Verification status and confidence score are always separate fields.
 * AI detection results are never presented as proof.
 */

import { useState, useEffect, useCallback, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type VerificationStatus =
  | "CONFIRMED" | "PARTIALLY_CONFIRMED" | "DISPUTED"
  | "CONTRADICTED" | "UNVERIFIED" | "UNKNOWN";

type SourceRole = "PRIMARY" | "SECONDARY" | "CORROBORATION" | "CONTRADICTION" | "DUPLICATE";

interface EvidenceSource {
  id: string;
  url: string | null;
  title: string | null;
  description: string | null;
  credibility: string | null;
  sourceRole: SourceRole;
  isAiGenerated: boolean;
  unlinkedSource: boolean;
  unlinkedReason: string | null;
}

interface EvidenceItem {
  id: string;
  claimText: string;
  context: string | null;
  verificationStatus: VerificationStatus;
  confidenceScore: number | null;
  analysisNotes: string | null;
  isAiAnalysis: boolean;
  humanReviewRequired: boolean;
  humanReviewedAt: string | null;
  humanReviewedBy: string | null;
  mediaUrl: string | null;
  mediaType: string | null;
  feedItemId: string | null;
  createdAt: string;
  sources: EvidenceSource[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PIPELINE_STAGES = [
  { n: 1,  name: "Claim Intake",           desc: "Parse and normalize the submitted claim" },
  { n: 2,  name: "Claim Parsing",          desc: "Extract entities, dates, locations, events" },
  { n: 3,  name: "Source Search",          desc: "Query intelligence feed via worldMonitor" },
  { n: 4,  name: "Feed Evidence Review",   desc: "Analyze relevant items found" },
  { n: 5,  name: "Source Credibility",     desc: "Assess reliability of sources" },
  { n: 6,  name: "Cross-Reference",        desc: "Check consistency across sources" },
  { n: 7,  name: "Timeline Coherence",     desc: "Verify dates and event sequences" },
  { n: 8,  name: "Geographic Verification",desc: "Assess location claims" },
  { n: 9,  name: "Entity Verification",    desc: "Verify named people and organizations" },
  { n: 10, name: "Contradiction Detection",desc: "Find contradicting claims and evidence" },
  { n: 11, name: "Supporting Evidence",    desc: "Gather corroborating evidence" },
  { n: 12, name: "Media Analysis",         desc: "Flag media for human review (not proof)" },
  { n: 13, name: "Confidence Scoring",     desc: "Assign 0.0–1.0 confidence score" },
  { n: 14, name: "Classification",         desc: "Apply verification status classification" },
  { n: 15, name: "Final Analysis",         desc: "Structured summary with citations" },
];

const STATUS_CONFIG: Record<VerificationStatus, { color: string; bg: string; label: string }> = {
  CONFIRMED:          { color: "text-emerald-400", bg: "bg-emerald-900/30 border-emerald-700/40", label: "Confirmed" },
  PARTIALLY_CONFIRMED:{ color: "text-lime-400",    bg: "bg-lime-900/20 border-lime-700/40",       label: "Partially Confirmed" },
  DISPUTED:           { color: "text-yellow-400",  bg: "bg-yellow-900/20 border-yellow-700/40",   label: "Disputed" },
  CONTRADICTED:       { color: "text-red-400",     bg: "bg-red-900/20 border-red-700/40",         label: "Contradicted by evidence" },
  UNVERIFIED:         { color: "text-gray-400",    bg: "bg-gray-800/60 border-gray-700/40",       label: "Unverified" },
  UNKNOWN:            { color: "text-gray-500",    bg: "bg-gray-800/40 border-gray-800",          label: "Unknown" },
};

const ROLE_COLORS: Record<SourceRole, string> = {
  PRIMARY:       "text-blue-400 border-blue-700/40",
  SECONDARY:     "text-gray-400 border-gray-700/40",
  CORROBORATION: "text-emerald-400 border-emerald-700/40",
  CONTRADICTION: "text-red-400 border-red-700/40",
  DUPLICATE:     "text-gray-600 border-gray-700/40",
};

// ── Source tier helpers (client-side, no server import) ───────────────────────

type SourceTier = 1 | 2 | 3 | 4;
const TIER_STYLE: Record<SourceTier, { label: string; color: string; bg: string; title: string }> = {
  1: { label: "T1", color: "text-green-400",  bg: "bg-green-950/50 border border-green-700/40",  title: "Tier 1 — Wire service or official body" },
  2: { label: "T2", color: "text-blue-400",   bg: "bg-blue-950/50 border border-blue-700/40",    title: "Tier 2 — Major established outlet" },
  3: { label: "T3", color: "text-yellow-400", bg: "bg-yellow-950/50 border border-yellow-700/40",title: "Tier 3 — Specialist or regional publication" },
  4: { label: "T4", color: "text-gray-500",   bg: "bg-gray-800 border border-gray-700/40",       title: "Tier 4 — Aggregator, blog, or unreviewed" },
};

function extractTierFromCredibility(credibility: string | null): SourceTier | null {
  if (!credibility) return null;
  const m = credibility.match(/\(T([1-4])/);
  if (m) return parseInt(m[1], 10) as SourceTier;
  // Fallback: scan known T1/T2 names
  const c = credibility.toLowerCase();
  if (c.includes("reuters") || c.includes("ap news") || c.includes("associated press") ||
      c.includes("afp") || c.includes("bloomberg") || c.includes("cisa") || c.includes("who") ||
      c.includes("nato") || c.includes("fbi") || c.includes("doj") || c.includes("cdc")) return 1;
  if (c.includes("bbc") || c.includes("new york times") || c.includes("washington post") ||
      c.includes("guardian") || c.includes("axios") || c.includes("al jazeera") ||
      c.includes("cnn") || c.includes("npr") || c.includes("wired") || c.includes("techcrunch") ||
      c.includes("the verge") || c.includes("ars technica")) return 2;
  if (c.includes("brookings") || c.includes("rand") || c.includes("bellingcat") ||
      c.includes("krebs") || c.includes("bleeping") || c.includes("crowdstrike") ||
      c.includes("mandiant") || c.includes("hugging face")) return 3;
  if (c.includes("reddit") || c.includes("hacker news") || c.includes("youtube") ||
      c.includes("twitter") || c.includes("telegram") || c.includes("medium") ||
      c.includes("substack") || c.includes("x.com")) return 4;
  return null;
}

type CorroborationState = "corroborated" | "single-publisher" | "tier4-only" | "not-found" | "insufficient";
interface CorroborationReport {
  state: CorroborationState;
  publisherCount: number;
  highestTier: SourceTier | null;
  tierBreakdown: Record<SourceTier, number>;
  warning: string | null;
}

function assessCorroboration(sources: EvidenceSource[]): CorroborationReport {
  if (sources.length === 0) {
    return { state: "not-found", publisherCount: 0, highestTier: null, tierBreakdown: { 1:0,2:0,3:0,4:0 }, warning: "No evidence sources found for this claim." };
  }
  const breakdown: Record<SourceTier, number> = { 1:0, 2:0, 3:0, 4:0 };
  const domains = new Set<string>();
  for (const src of sources) {
    if (src.url) {
      try { domains.add(new URL(src.url).hostname.replace(/^www\./, "")); }
      catch { if (src.title) domains.add(src.title.toLowerCase().slice(0, 40)); }
    } else if (src.title) {
      domains.add(src.title.toLowerCase().slice(0, 40));
    }
    const tier = extractTierFromCredibility(src.credibility ?? src.title);
    if (tier) breakdown[tier]++;
  }
  const publisherCount = Math.max(domains.size, 1);
  const tiers = ([1,2,3,4] as SourceTier[]).filter(t => breakdown[t] > 0);
  const highestTier = tiers.length > 0 ? Math.min(...tiers) as SourceTier : null;
  const hasHighQuality = breakdown[1] > 0 || breakdown[2] > 0;
  const onlyTier4 = tiers.length > 0 && tiers.every(t => t === 4);
  let state: CorroborationState;
  let warning: string | null = null;
  if (publisherCount >= 2 && hasHighQuality) {
    state = "corroborated";
  } else if (onlyTier4) {
    state = "tier4-only";
    warning = "All sources are aggregators or unreviewed outlets (T4). No wire service or major outlet has confirmed this claim.";
  } else if (publisherCount === 1) {
    state = "single-publisher";
    warning = "Only one publisher is reporting this. Await independent corroboration before drawing conclusions.";
  } else {
    state = "insufficient";
    warning = "Sources found but corroboration is limited — no T1/T2 outlet has confirmed this claim.";
  }
  return { state, publisherCount, highestTier, tierBreakdown: breakdown, warning };
}

function confidenceBar(score: number | null) {
  if (score === null) return null;
  const pct = Math.round(score * 100);
  const color =
    score >= 0.8 ? "bg-emerald-500" :
    score >= 0.6 ? "bg-lime-500" :
    score >= 0.4 ? "bg-yellow-500" :
    score >= 0.2 ? "bg-orange-500" :
    "bg-red-500";
  return { pct, color };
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
  } catch { return "—"; }
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type View = "list" | "submit" | "detail";

export default function RealityCheckPage() {
  const [view, setView] = useState<View>("list");
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<EvidenceItem | null>(null);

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

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/reality-check?${params}`);
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items ?? []);
      setPagination(data.pagination ?? { page: 1, limit: 20, total: 0, pages: 0 });
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    const loadItems = async () => {
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (statusFilter) params.set("status", statusFilter);
        const res = await fetch(`/api/reality-check?${params}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setItems(data.items ?? []);
          setPagination(data.pagination ?? { page: 1, limit: 20, total: 0, pages: 0 });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadItems();
    return () => { cancelled = true; };
  }, [page, debouncedSearch, statusFilter]);

  async function openItem(id: string) {
    const res = await fetch(`/api/reality-check/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    setSelectedItem(data.item);
    setView("detail");
  }

  function onSubmitted(item: EvidenceItem) {
    setSelectedItem(item);
    setView("detail");
    loadItems();
  }

  if (view === "submit") {
    return (
      <SubmitForm
        onCancel={() => setView("list")}
        onSubmitted={onSubmitted}
      />
    );
  }

  if (view === "detail" && selectedItem) {
    return (
      <DetailView
        item={selectedItem}
        onBack={() => { setView("list"); loadItems(); }}
        onUpdated={(updated) => setSelectedItem(updated)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">R3ALITY CHECK</h1>
          <p className="text-gray-400 text-sm mt-1">
            Verification guide · evidence, contradictions, and unknowns — {pagination.total} claim{pagination.total !== 1 ? "s" : ""} on record
          </p>
        </div>
        <button
          onClick={() => setView("submit")}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
        >
          + Submit Claim
        </button>
      </div>

      {/* Critical disclosure */}
      <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-lg px-4 py-3 text-xs text-yellow-400 space-y-1">
        <div className="font-semibold">⚠ HOW R3ALITY CHECK WORKS</div>
        <ul className="list-disc list-inside text-yellow-500 space-y-0.5">
          <li>All six agents use this workflow from their specialist desks; a human editor confirms the final classification</li>
          <li>AI detection results are never presented as proof</li>
          <li>Verification status and confidence score are separate measures</li>
          <li>Published classifications and evidence are visible to human readers after editor review; readers can inspect sources, reasoning, and unresolved questions</li>
        </ul>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">⌕</span>
          <input
            type="text" value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search claims…"
            className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-8 pr-4 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setLoading(true);
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-600 min-w-[160px]"
        >
          <option value="">All statuses</option>
          {(Object.keys(STATUS_CONFIG) as VerificationStatus[]).map((s) => (
            <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
          ))}
        </select>
        {(search || statusFilter) && (
          <button onClick={() => { setLoading(true); setSearch(""); setStatusFilter(""); }} className="text-gray-500 hover:text-gray-300 text-sm px-2">✕ Clear</button>
        )}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-5 animate-pulse">
              <div className="h-4 bg-gray-800 rounded w-2/3 mb-3" />
              <div className="h-3 bg-gray-800 rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
          <div className="text-gray-600 text-4xl mb-3">⟁</div>
          {debouncedSearch || statusFilter ? (
            <p className="text-gray-400 text-sm">No claims match the current filters.</p>
          ) : (
            <div>
              <p className="text-gray-400 text-sm mb-2">No claims submitted yet.</p>
              <p className="text-gray-600 text-xs">
                Click <strong className="text-gray-300">Submit Claim</strong> to begin a verification.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <ClaimCard key={item.id} item={item} onOpen={() => openItem(item.id)} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-gray-600 text-xs">Page {pagination.page} of {pagination.pages} · {pagination.total} total</span>
          <div className="flex gap-2">
            <button onClick={() => { setLoading(true); setPage((p) => Math.max(1, p - 1)); }} disabled={page <= 1}
              className="px-3 py-1.5 text-sm rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 disabled:opacity-40">← Prev</button>
            <button onClick={() => { setLoading(true); setPage((p) => Math.min(pagination.pages, p + 1)); }} disabled={page >= pagination.pages}
              className="px-3 py-1.5 text-sm rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 disabled:opacity-40">Next →</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Claim Card ───────────────────────────────────────────────────────────────

function ClaimCard({ item, onOpen }: { item: EvidenceItem; onOpen: () => void }) {
  const cfg = STATUS_CONFIG[item.verificationStatus];
  const bar = confidenceBar(item.confidenceScore);

  return (
    <div
      onClick={onOpen}
      className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl p-5 cursor-pointer transition-colors group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium leading-snug line-clamp-2 group-hover:line-clamp-none mb-2">
            {item.claimText}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={`text-xs px-2 py-0.5 rounded border ${cfg.bg} ${cfg.color}`}>
              {cfg.label}
            </span>
            {bar && (
              <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                  <div className={`h-full ${bar.color} rounded-full`} style={{ width: `${bar.pct}%` }} />
                </div>
                <span className="text-gray-500 text-xs">{bar.pct}%</span>
              </div>
            )}
            {item.isAiAnalysis && (
              <span className="text-purple-400 text-xs">AI-analyzed</span>
            )}
            {item.humanReviewRequired && !item.humanReviewedAt && (
              <span className="text-yellow-500 text-xs">⚠ awaiting human review</span>
            )}
            {item.humanReviewedAt && (
              <span className="text-emerald-400 text-xs">✓ human reviewed</span>
            )}
            <span className="text-gray-600 text-xs">{relTime(item.createdAt)}</span>
            {item.sources.length > 0 && (
              <span className="text-gray-600 text-xs">{item.sources.length} source{item.sources.length !== 1 ? "s" : ""}</span>
            )}
          </div>
        </div>
        <span className="text-gray-600 group-hover:text-gray-400 text-sm transition-colors">→</span>
      </div>
    </div>
  );
}

// ─── Submit Form ──────────────────────────────────────────────────────────────

function SubmitForm({
  onCancel,
  onSubmitted,
}: {
  onCancel: () => void;
  onSubmitted: (item: EvidenceItem) => void;
}) {
  const [claimText, setClaimText] = useState("");
  const [context, setContext] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<"" | "image" | "audio" | "video">("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!claimText.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/reality-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimText: claimText.trim(),
          context: context.trim() || null,
          mediaUrl: mediaUrl.trim() || null,
          mediaType: mediaType || null,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? `HTTP ${res.status}`);
      }
      const data = await res.json();
      onSubmitted(data.item);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onCancel} className="text-gray-500 hover:text-gray-300 text-sm">← Back</button>
        <h1 className="text-2xl font-bold text-white">Submit Claim</h1>
      </div>

      <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Claim to verify <span className="text-red-400">*</span>
            </label>
            <textarea
              value={claimText}
              onChange={(e) => setClaimText(e.target.value)}
              rows={4}
              maxLength={5000}
              placeholder="Enter the specific claim you want to verify…"
              required
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-600 resize-none"
            />
            <div className="text-right text-gray-600 text-xs mt-1">{claimText.length}/5000</div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Context / background</label>
            <textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              rows={3}
              maxLength={5000}
              placeholder="Provide any relevant context, source where you encountered the claim, etc."
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-600 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Media URL (optional)</label>
              <input
                type="url"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://…"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Media type</label>
              <select
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as typeof mediaType)}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-600"
              >
                <option value="">None</option>
                <option value="image">Image</option>
                <option value="audio">Audio</option>
                <option value="video">Video</option>
              </select>
            </div>
          </div>

          {mediaUrl && (
            <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-lg px-3 py-2 text-xs text-yellow-500">
              ⚠ Media analysis results require human review and are never presented as proof of authenticity.
            </div>
          )}

          {error && (
            <div className="bg-red-900/20 border border-red-700/40 rounded-lg px-3 py-2 text-xs text-red-400">{error}</div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting || !claimText.trim()}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium transition-colors flex items-center gap-2"
            >
              {submitting && <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              Submit Claim
            </button>
            <button type="button" onClick={onCancel} className="px-5 py-2.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Detail View ──────────────────────────────────────────────────────────────

function DetailView({
  item: initialItem,
  onBack,
  onUpdated,
}: {
  item: EvidenceItem;
  onBack: () => void;
  onUpdated: (item: EvidenceItem) => void;
}) {
  const [item, setItem] = useState(initialItem);
  const [running, setRunning] = useState(false);
  const [pipelineOutput, setPipelineOutput] = useState("");
  const [pipelineComplete, setPipelineComplete] = useState(false);
  const [pipelineError, setPipelineError] = useState<string | null>(null);
  const [noApiKey, setNoApiKey] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);

  // Scroll output to bottom as it streams
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [pipelineOutput]);

  const stageMatches = pipelineOutput.match(/## STAGE (\d+):/g);
  const currentStage = stageMatches
    ? parseInt(stageMatches[stageMatches.length - 1].match(/\d+/)?.[0] ?? "0", 10)
    : 0;

  async function runPipeline() {
    setRunning(true);
    setPipelineOutput("");
    setPipelineComplete(false);
    setPipelineError(null);
    setNoApiKey(false);

    try {
      const res = await fetch(`/api/reality-check/${item.id}/verify`, { method: "POST" });

      if (res.status === 503) {
        setNoApiKey(true);
        setRunning(false);
        return;
      }

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setPipelineOutput((prev) => prev + chunk);
      }

      setPipelineComplete(true);

      // Reload item to get updated status/confidence
      const updated = await fetch(`/api/reality-check/${item.id}`);
      if (updated.ok) {
        const data = await updated.json();
        setItem(data.item);
        onUpdated(data.item);
      }
    } catch (e) {
      setPipelineError(e instanceof Error ? e.message : "Pipeline failed");
    } finally {
      setRunning(false);
    }
  }

  const cfg = STATUS_CONFIG[item.verificationStatus];
  const bar = confidenceBar(item.confidenceScore);

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      {/* Back + header */}
      <div>
        <button onClick={onBack} className="text-gray-500 hover:text-gray-300 text-sm mb-4">← Back to list</button>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-xl font-bold text-white leading-snug flex-1">R3ALITY CHECK</h1>
          {!running && !pipelineComplete && (
            <button
              onClick={runPipeline}
              className="flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
            >
              ▶ Run R3ALITY CHECK
            </button>
          )}
          {running && (
            <div className="flex items-center gap-2 text-blue-400 text-sm">
              <span className="inline-block w-4 h-4 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
              Stage {currentStage}/15 running…
            </div>
          )}
          {pipelineComplete && (
            <button
              onClick={runPipeline}
              className="flex-shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm transition-colors"
            >
              ↺ Re-run R3ALITY CHECK
            </button>
          )}
        </div>
      </div>

      {/* No API key notice */}
      {noApiKey && (
        <div className="bg-orange-900/20 border border-orange-700/30 rounded-lg px-4 py-3 text-sm text-orange-400">
          <strong>OPENAI_API_KEY not configured.</strong> Add it to <code>.env.local</code> to run AI pipeline analysis.
          The claim has been saved — you can run analysis once the key is set.
        </div>
      )}

      {/* Claim block */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="text-gray-500 text-xs font-semibold uppercase tracking-widest mb-2">Claim R3ALITY CHECK is examining</div>
        <p className="text-white text-sm leading-relaxed mb-3">{item.claimText}</p>
        {item.context && (
          <div className="border-t border-gray-800 pt-3">
            <div className="text-gray-600 text-xs font-semibold uppercase tracking-wide mb-1">Context</div>
            <p className="text-gray-400 text-xs leading-relaxed">{item.context}</p>
          </div>
        )}
        {item.mediaUrl && (
          <div className="border-t border-gray-800 pt-3 mt-3">
            <div className="text-yellow-500 text-xs mb-1">⚠ Media attached — requires human review</div>
            <a href={item.mediaUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 text-xs">
              ↗ {item.mediaType ?? "media"}: {item.mediaUrl}
            </a>
          </div>
        )}
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-gray-500 text-xs mb-1">Status</div>
          <div className={`text-sm font-semibold ${cfg.color}`}>{cfg.label}</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-gray-500 text-xs mb-2">Confidence</div>
          {bar ? (
            <div>
              <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden mb-1">
                <div className={`h-full ${bar.color} rounded-full`} style={{ width: `${bar.pct}%` }} />
              </div>
              <div className="text-xs text-gray-400">{bar.pct}%</div>
            </div>
          ) : (
            <div className="text-gray-600 text-xs">Not scored</div>
          )}
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-gray-500 text-xs mb-1">Human Review</div>
          {item.humanReviewedAt ? (
            <div className="text-emerald-400 text-xs font-medium">✓ Reviewed {relTime(item.humanReviewedAt)}</div>
          ) : (
            <div className="text-yellow-500 text-xs font-medium">⚠ Required</div>
          )}
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <div className="text-gray-500 text-xs mb-1">Analysis</div>
          <div className={`text-xs font-medium ${item.isAiAnalysis ? "text-purple-400" : "text-gray-500"}`}>
            {item.isAiAnalysis ? "AI-analyzed" : "Pending"}
          </div>
        </div>
      </div>

      {/* Pipeline stage tracker */}
      {(running || pipelineComplete || pipelineOutput) && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-gray-400 text-sm font-semibold mb-4">15-Stage Pipeline</div>
          <div className="grid grid-cols-5 gap-2 mb-5">
            {PIPELINE_STAGES.map((stage) => (
              <div
                key={stage.n}
                className={`rounded-lg p-2 text-center transition-colors ${
                  stage.n < currentStage ? "bg-emerald-900/30 border border-emerald-700/40" :
                  stage.n === currentStage ? "bg-blue-900/30 border border-blue-600/60" :
                  pipelineComplete ? "bg-emerald-900/30 border border-emerald-700/40" :
                  "bg-gray-800/40 border border-gray-800"
                }`}
              >
                <div className={`text-xs font-bold mb-0.5 ${
                  stage.n < currentStage || pipelineComplete ? "text-emerald-400" :
                  stage.n === currentStage ? "text-blue-400" : "text-gray-600"
                }`}>{stage.n}</div>
                <div className="text-gray-600 text-[9px] leading-tight">{stage.name.split(" ")[0]}</div>
              </div>
            ))}
          </div>

          {/* Stream output */}
          <div
            ref={outputRef}
            className="bg-gray-950 border border-gray-800 rounded-lg p-4 max-h-96 overflow-y-auto font-mono text-xs text-gray-300 leading-relaxed whitespace-pre-wrap"
          >
            {pipelineOutput || <span className="text-gray-600">Waiting for pipeline output…</span>}
          </div>

          {pipelineComplete && (
            <div className="mt-3 text-emerald-400 text-xs font-medium">✓ Pipeline complete — results saved above</div>
          )}
          {pipelineError && (
            <div className="mt-3 text-red-400 text-xs">Error: {pipelineError}</div>
          )}
        </div>
      )}

      {/* Analysis notes */}
      {item.analysisNotes && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-gray-400 text-sm font-semibold mb-3">Analysis Notes</div>
          <div className="bg-purple-900/10 border border-purple-700/20 rounded-lg px-3 py-2 text-xs text-purple-400 mb-3">
            ◆ SIMULATED VERIFICATION — AI-generated analysis. Human review required before publishing.
          </div>
          <p className="text-gray-400 text-xs leading-relaxed whitespace-pre-wrap">{item.analysisNotes}</p>
        </div>
      )}

      {/* Corroboration Assessment */}
      {item.sources.length > 0 && (() => {
        const corr = assessCorroboration(item.sources);
        const corrStyle: Record<CorroborationState, { icon: string; color: string; bg: string }> = {
          "corroborated":     { icon: "✓", color: "text-emerald-400", bg: "bg-emerald-950/30 border-emerald-700/30" },
          "single-publisher": { icon: "⚠", color: "text-yellow-400",  bg: "bg-yellow-950/30 border-yellow-700/30" },
          "tier4-only":       { icon: "⚠", color: "text-orange-400",  bg: "bg-orange-950/30 border-orange-700/30" },
          "insufficient":     { icon: "○", color: "text-gray-400",    bg: "bg-gray-800/40 border-gray-700/30" },
          "not-found":        { icon: "—", color: "text-gray-600",    bg: "bg-gray-800/40 border-gray-700/30" },
        };
        const cs = corrStyle[corr.state];
        return (
          <div className={`border rounded-xl p-4 ${cs.bg}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Corroboration Assessment</div>
              <div className="flex items-center gap-3 text-[10px]">
                {([1,2,3,4] as SourceTier[]).map(t => corr.tierBreakdown[t] > 0 && (
                  <span key={t} className={`px-1.5 py-0.5 rounded ${TIER_STYLE[t].bg} ${TIER_STYLE[t].color} font-semibold`}>
                    {TIER_STYLE[t].label} ×{corr.tierBreakdown[t]}
                  </span>
                ))}
              </div>
            </div>
            <div className={`flex items-center gap-2 text-sm font-medium ${cs.color}`}>
              <span>{cs.icon}</span>
              <span>
                {corr.state === "corroborated" && `Corroborated — ${corr.publisherCount} independent publishers`}
                {corr.state === "single-publisher" && "Single-publisher — awaiting independent corroboration"}
                {corr.state === "tier4-only" && "Tier-4 sources only — no major outlet confirmed"}
                {corr.state === "insufficient" && "Insufficient corroboration"}
                {corr.state === "not-found" && "No sources found"}
              </span>
            </div>
            {corr.warning && (
              <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">{corr.warning}</p>
            )}
          </div>
        );
      })()}

      {/* Evidence sources */}
      {item.sources.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-gray-400 text-sm font-semibold mb-3">
            Evidence Sources ({item.sources.length})
          </div>
          <div className="space-y-3">
            {item.sources.map((src) => {
              const tier = extractTierFromCredibility(src.credibility ?? src.title);
              const ts = tier ? TIER_STYLE[tier] : null;
              return (
                <div key={src.id} className={`border rounded-lg p-3 ${src.sourceRole === "CONTRADICTION" ? "border-red-800/40 bg-red-950/10" : "border-gray-800"}`}>
                  {/* Row 1: role + tier + flags */}
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${ROLE_COLORS[src.sourceRole]}`}>
                      {src.sourceRole}
                    </span>
                    {ts && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${ts.bg} ${ts.color}`}
                        title={ts.title}
                      >
                        {ts.label}
                      </span>
                    )}
                    {!ts && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700/40 text-gray-600 font-semibold" title="Tier not reviewed">
                        T?
                      </span>
                    )}
                    {src.isAiGenerated && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950/40 border border-purple-700/30 text-purple-400">
                        ◆ AI-generated
                      </span>
                    )}
                    {src.unlinkedSource && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-950/40 border border-yellow-700/30 text-yellow-500 font-semibold">
                        ⚠ Source Unknown
                      </span>
                    )}
                  </div>
                  {/* Row 2: title */}
                  {src.title && (
                    <div className="text-white text-xs font-medium mb-0.5">{src.title}</div>
                  )}
                  {/* Row 3: description */}
                  {src.description && (
                    <p className="text-gray-500 text-xs leading-relaxed mb-1">{src.description}</p>
                  )}
                  {/* Row 4: credibility */}
                  {src.credibility && (
                    <div className="text-gray-600 text-[10px] mb-1">
                      {src.credibility}
                    </div>
                  )}
                  {/* Row 5: URL */}
                  {src.url ? (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 text-xs flex items-center gap-1 mt-1"
                    >
                      ↗ <span className="underline truncate max-w-xs">{src.url}</span>
                    </a>
                  ) : (
                    <span className="text-gray-700 text-xs italic">No URL available</span>
                  )}
                  {/* Row 6: unlinked reason */}
                  {src.unlinkedSource && src.unlinkedReason && (
                    <div className="text-yellow-600 text-[10px] mt-1">
                      Reason: {src.unlinkedReason}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Human review section */}
      <HumanReview item={item} onUpdated={(updated) => { setItem(updated); onUpdated(updated); }} />
    </div>
  );
}

// ─── Human Review ─────────────────────────────────────────────────────────────

function HumanReview({ item, onUpdated }: { item: EvidenceItem; onUpdated: (i: EvidenceItem) => void }) {
  const [status, setStatus] = useState<VerificationStatus>(item.verificationStatus);
  const [notes, setNotes] = useState(item.analysisNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch(`/api/reality-check/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verificationStatus: status,
          analysisNotes: notes || null,
          humanReviewedAt: new Date().toISOString(),
          humanReviewedBy: "admin",
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      onUpdated(data.item);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-yellow-400 text-sm">⚠</span>
        <div className="text-gray-300 text-sm font-semibold">Human Review Required</div>
        {item.humanReviewedAt && (
          <span className="text-emerald-400 text-xs ml-auto">✓ Previously reviewed {relTime(item.humanReviewedAt)}</span>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Override classification</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as VerificationStatus)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-600"
          >
            {(Object.keys(STATUS_CONFIG) as VerificationStatus[]).map((s) => (
              <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1.5">Review notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="Add human review notes, corrections, or additional context…"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-600 resize-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-medium transition-colors flex items-center gap-2"
          >
            {saving && <span className="inline-block w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            Mark as Reviewed
          </button>
          {saved && <span className="text-emerald-400 text-xs">✓ Saved</span>}
        </div>
      </div>
    </div>
  );
}
