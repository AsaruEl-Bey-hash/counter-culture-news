"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { AGENTS } from "@/lib/ai/agentConfig";
import { AgentAvatar } from "@/components/agents/AgentAvatar";

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

interface ArticleListItem {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  summary: string | null;
  status: string;
  category: string;
  tags: string[];
  priority: string;
  isPinned: boolean;
  isBreaking: boolean;
  bylineAgentName: string | null;
  wordCount: number | null;
  readingTimeMin: number | null;
  updatedAt: string;
  _count: { revisions: number };
}

interface ArticleDetail extends ArticleListItem {
  body: string;
  subtitle: string | null;
  editorNotes: string | null;
  sourceUrls: string[];
  revisions: Revision[];
}

interface Revision {
  id: string;
  revisionNumber: number;
  title: string;
  body: string;
  summary: string | null;
  changeNote: string | null;
  isAiGenerated: boolean;
  createdByAgent: string | null;
  createdAt: string;
}

const STATUS_OPTIONS = [
  "DRAFT", "IN_REVIEW", "VERIFIED", "APPROVED", "PUBLISHED", "UNPUBLISHED", "ARCHIVED",
] as const;

const STATUS_COLORS: Record<string, string> = {
  DRAFT:       "text-gray-500 bg-gray-800/50 border-gray-700",
  IN_REVIEW:   "text-yellow-400 bg-yellow-900/20 border-yellow-800/40",
  VERIFIED:    "text-blue-400 bg-blue-900/20 border-blue-800/40",
  APPROVED:    "text-emerald-400 bg-emerald-900/20 border-emerald-800/40",
  PUBLISHED:   "text-green-400 bg-green-900/20 border-green-800/40",
  UNPUBLISHED: "text-orange-400 bg-orange-900/20 border-orange-800/40",
  ARCHIVED:    "text-gray-700 bg-gray-900 border-gray-800",
};

// ─────────────────────────────────────────────
// Revision History Panel
// ─────────────────────────────────────────────

function RevisionPanel({
  revisions,
  onRestore,
}: {
  revisions: Revision[];
  onRestore: (body: string, note: string) => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (revisions.length === 0) {
    return <div className="text-xs text-gray-700 italic py-2">No revisions yet.</div>;
  }

  return (
    <div className="space-y-1.5">
      {revisions.map((rev) => (
        <div
          key={rev.id}
          className="border border-gray-800 rounded-lg overflow-hidden"
        >
          <div
            className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-gray-800/30 transition-colors"
            onClick={() => setExpanded(expanded === rev.id ? null : rev.id)}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] font-mono text-gray-600 flex-shrink-0">
                r{rev.revisionNumber}
              </span>
              {rev.isAiGenerated && (
                <span className="text-[9px] font-bold text-violet-500 border border-violet-800/40 px-1 rounded">
                  AI
                </span>
              )}
              <span className="text-[10px] text-gray-500 truncate">
                {rev.changeNote ?? "Edit"}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 ml-2">
              <span className="text-[9px] text-gray-700">
                {new Date(rev.createdAt).toLocaleDateString("en-US", {
                  month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                })}
              </span>
              <span className="text-[9px] text-gray-700">{expanded === rev.id ? "▲" : "▼"}</span>
            </div>
          </div>
          {expanded === rev.id && (
            <div className="px-3 pb-3 border-t border-gray-800">
              <div className="mt-2 max-h-40 overflow-y-auto">
                <pre className="text-[10px] text-gray-500 whitespace-pre-wrap leading-relaxed font-mono">
                  {rev.body.slice(0, 600)}{rev.body.length > 600 ? "…" : ""}
                </pre>
              </div>
              <button
                onClick={() => onRestore(rev.body, `Restored from r${rev.revisionNumber}`)}
                className="mt-2 text-[10px] text-blue-400 hover:text-blue-300 border border-blue-900/40 hover:border-blue-800/60 px-2 py-1 rounded transition-colors"
              >
                ↩ Restore this revision
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// Article Editor
// ─────────────────────────────────────────────

function ArticleEditor({
  article,
  onSaved,
  onClose,
}: {
  article: ArticleDetail;
  onSaved: (updated: ArticleDetail) => void;
  onClose: () => void;
}) {
  const [title, setTitle]           = useState(article.title);
  const [subtitle, setSubtitle]     = useState(article.subtitle ?? "");
  const [summary, setSummary]       = useState(article.summary ?? "");
  const [body, setBody]             = useState(article.body);
  const [status, setStatus]         = useState(article.status);
  const [editorNotes, setEditorNotes] = useState(article.editorNotes ?? "");
  const [changeNote, setChangeNote] = useState("");
  const [revisions, setRevisions]   = useState<Revision[]>(article.revisions);
  const [saving, setSaving]         = useState(false);
  const [saveError, setSaveError]   = useState<string | null>(null);

  // AI draft state
  const [aiAgent, setAiAgent]       = useState("nyx");
  const [aiInstruction, setAiInstruction] = useState("");
  const [aiDrafting, setAiDrafting] = useState(false);
  const [aiDraftText, setAiDraftText] = useState<string | null>(null);
  const [aiError, setAiError]       = useState<string | null>(null);

  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
  const readingTime = Math.ceil(wordCount / 200);

  async function save(opts: { statusOverride?: string } = {}) {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/articles/${article.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subtitle: subtitle || null,
          summary: summary || null,
          body,
          status: opts.statusOverride ?? status,
          editorNotes: editorNotes || null,
          changeNote: changeNote || "Manual edit",
        }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({ error: "Save failed" }));
        throw new Error(e.error ?? "Save failed");
      }
      const data = await res.json();
      const updated = { ...data.article, revisions: data.article.revisions ?? revisions };
      setRevisions(updated.revisions ?? revisions);
      setStatus(updated.status);
      setChangeNote("");
      onSaved(updated);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function runAiDraft() {
    setAiDrafting(true);
    setAiDraftText(null);
    setAiError(null);
    let draft = "";

    try {
      const res = await fetch(`/api/eic/articles/${article.id}/ai-draft`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentSlug: aiAgent, instruction: aiInstruction }),
      });

      if (!res.ok || !res.body) {
        const e = await res.json().catch(() => ({ error: "AI draft failed" }));
        throw new Error(e.error ?? "AI draft failed");
      }

      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.type === "token") {
              draft += event.text;
              setAiDraftText(draft);
            } else if (event.type === "done") {
              draft = event.fullText ?? draft;
              setAiDraftText(draft);
              // Refresh revisions
              const r = await fetch(`/api/articles/${article.id}`);
              if (r.ok) {
                const d = await r.json();
                setRevisions(d.article.revisions ?? revisions);
              }
            } else if (event.type === "error") {
              throw new Error(event.message ?? "AI draft error");
            }
          } catch {
            // ignore malformed
          }
        }
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "AI draft failed");
    } finally {
      setAiDrafting(false);
    }
  }

  function acceptAiDraft() {
    if (aiDraftText) {
      setBody(aiDraftText);
      setChangeNote(`Accepted AI draft from ${aiAgent.toUpperCase()}`);
      setAiDraftText(null);
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Editor toolbar */}
      <div className="flex-shrink-0 flex items-center justify-between gap-3 mb-4 pb-4 border-b border-gray-800">
        <button
          onClick={onClose}
          className="text-xs text-gray-600 hover:text-gray-400 transition-colors flex-shrink-0"
        >
          ← All Stories
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-gray-700">{wordCount.toLocaleString()} words · {readingTime} min</span>
          {saveError && <span className="text-xs text-red-400">{saveError}</span>}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded text-xs text-white px-2 py-1 outline-none"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.replace("_", " ")}</option>
            ))}
          </select>
          <button
            onClick={() => save()}
            disabled={saving}
            className="text-xs px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white font-medium transition-colors"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {/* Main 2-panel layout */}
      <div className="flex-1 flex gap-5 min-h-0 overflow-hidden">
        {/* Left — editor */}
        <div className="flex-1 flex flex-col gap-3 min-h-0 overflow-y-auto pr-1">
          {/* Title */}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-transparent border-b border-gray-800 pb-2 text-xl font-bold text-white outline-none focus:border-gray-600 transition-colors placeholder-gray-700"
            placeholder="Article title…"
          />
          {/* Subtitle */}
          <input
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full bg-transparent border-b border-gray-800 pb-2 text-sm text-gray-400 outline-none focus:border-gray-600 transition-colors placeholder-gray-700"
            placeholder="Subtitle (optional)…"
          />
          {/* Summary / lede */}
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={3}
            className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2.5 text-sm text-gray-300 placeholder-gray-700 outline-none focus:border-gray-700 resize-none transition-colors"
            placeholder="Summary / lede…"
          />
          {/* Body */}
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={20}
            className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 text-sm text-gray-200 placeholder-gray-700 outline-none focus:border-gray-700 resize-none transition-colors font-mono leading-relaxed flex-1"
            placeholder="Article body (markdown supported)…"
          />
          {/* Change note */}
          <input
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            className="w-full bg-transparent border-b border-gray-800 pb-1.5 text-xs text-gray-600 outline-none focus:border-gray-700 transition-colors placeholder-gray-700"
            placeholder="Change note for this revision (optional)…"
          />
          {/* Editor notes */}
          <textarea
            value={editorNotes}
            onChange={(e) => setEditorNotes(e.target.value)}
            rows={3}
            className="w-full bg-gray-900/50 border border-gray-800 rounded-lg px-3 py-2 text-xs text-gray-600 placeholder-gray-700 outline-none focus:border-gray-700 resize-none transition-colors"
            placeholder="Editor notes (internal only — not published)…"
          />
        </div>

        {/* Right — sidebar */}
        <div className="w-72 flex-shrink-0 flex flex-col gap-5 overflow-y-auto">

          {/* AI Draft panel */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider mb-3">
              ⬡ AI Draft
            </div>
            <div className="space-y-2 mb-3">
              <select
                value={aiAgent}
                onChange={(e) => setAiAgent(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded text-xs text-white px-2 py-1.5 outline-none"
              >
                {AGENTS.filter((a) => ["nyx","ghost","echo","oracle"].includes(a.slug)).map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name} — {a.specialty}
                  </option>
                ))}
              </select>
              <input
                value={aiInstruction}
                onChange={(e) => setAiInstruction(e.target.value)}
                placeholder="Instruction (e.g. 'sharpen the lede')…"
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-xs text-white placeholder-gray-700 outline-none focus:border-gray-600"
              />
            </div>
            <button
              onClick={runAiDraft}
              disabled={aiDrafting}
              className="w-full text-xs py-2 rounded-lg bg-violet-800 hover:bg-violet-700 disabled:opacity-50 text-white font-medium transition-colors"
            >
              {aiDrafting ? "Drafting…" : "Generate AI Draft"}
            </button>

            {aiError && <div className="mt-2 text-xs text-red-400">{aiError}</div>}

            {aiDraftText && (
              <div className="mt-3">
                <div className="text-[10px] text-gray-600 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>AI Draft Preview</span>
                  <span className="text-gray-700">{aiDrafting ? "streaming…" : "complete"}</span>
                </div>
                <div className="max-h-48 overflow-y-auto bg-gray-800/50 rounded p-2.5 text-[10px] text-gray-400 leading-relaxed whitespace-pre-wrap border border-gray-700">
                  {aiDraftText.slice(0, 800)}{aiDraftText.length > 800 ? "…" : ""}
                </div>
                {!aiDrafting && (
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={acceptAiDraft}
                      className="flex-1 text-[10px] py-1.5 rounded bg-emerald-800 hover:bg-emerald-700 text-white font-medium transition-colors"
                    >
                      ✓ Accept draft
                    </button>
                    <button
                      onClick={() => setAiDraftText(null)}
                      className="text-[10px] py-1.5 px-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-400 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Status workflow */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider mb-3">
              Workflow
            </div>
            <div className="space-y-1.5">
              {[
                { label: "Send for Review", to: "IN_REVIEW",  from: ["DRAFT"],                color: "text-yellow-400 border-yellow-800/40 hover:bg-yellow-900/10" },
                { label: "Mark Verified",   to: "VERIFIED",   from: ["IN_REVIEW"],            color: "text-blue-400 border-blue-800/40 hover:bg-blue-900/10" },
                { label: "Approve",         to: "APPROVED",   from: ["VERIFIED","IN_REVIEW"], color: "text-emerald-400 border-emerald-800/40 hover:bg-emerald-900/10" },
                { label: "Publish",         to: "PUBLISHED",  from: ["APPROVED"],             color: "text-green-400 border-green-800/40 hover:bg-green-900/10" },
                { label: "Unpublish",       to: "UNPUBLISHED",from: ["PUBLISHED"],            color: "text-orange-400 border-orange-800/40 hover:bg-orange-900/10" },
                { label: "Archive",         to: "ARCHIVED",   from: ["DRAFT","UNPUBLISHED"],  color: "text-gray-500 border-gray-700 hover:bg-gray-800/30" },
              ]
                .filter((w) => w.from.includes(status))
                .map((w) => (
                  <button
                    key={w.to}
                    onClick={() => save({ statusOverride: w.to })}
                    disabled={saving}
                    className={`w-full text-xs py-1.5 px-3 rounded border text-left transition-colors disabled:opacity-50 ${w.color}`}
                  >
                    {w.label} →
                  </button>
                ))}
              {status === "PUBLISHED" && (
                <div className="text-[10px] text-green-500 font-medium pt-1">✓ Published</div>
              )}
            </div>
          </div>

          {/* Revision history */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider mb-3">
              Revision History ({revisions.length})
            </div>
            <RevisionPanel
              revisions={revisions}
              onRestore={(restoredBody, note) => {
                setBody(restoredBody);
                setChangeNote(note);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Story List
// ─────────────────────────────────────────────

function StoryList({
  articles,
  onSelect,
  onNewStory,
}: {
  articles: ArticleListItem[];
  onSelect: (id: string) => void;
  onNewStory: () => void;
}) {
  const [filter, setFilter] = useState<string>("ALL");

  const filtered = filter === "ALL"
    ? articles
    : articles.filter((a) => a.status === filter);

  return (
    <div>
      {/* Controls */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-1.5 flex-wrap">
          {["ALL", ...STATUS_OPTIONS].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`text-[10px] font-semibold px-2.5 py-1 rounded border uppercase tracking-wider transition-colors ${
                filter === s
                  ? "bg-gray-800 text-white border-gray-700"
                  : "text-gray-600 border-gray-800 hover:border-gray-700 hover:text-gray-400"
              }`}
            >
              {s.replace("_", " ")}
              {s !== "ALL" && (
                <span className="ml-1 text-gray-700">
                  ({articles.filter((a) => a.status === s).length})
                </span>
              )}
            </button>
          ))}
        </div>
        <button
          onClick={onNewStory}
          className="text-xs px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300 font-medium transition-colors"
        >
          + New Story
        </button>
      </div>

      {/* List */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-gray-700 text-sm">
            No stories with status &ldquo;{filter}&rdquo;
          </div>
        ) : (
          <div className="divide-y divide-gray-800">
            {filtered.map((a) => (
              <div
                key={a.id}
                onClick={() => onSelect(a.id)}
                className="flex items-center gap-4 px-5 py-4 hover:bg-gray-800/30 cursor-pointer transition-colors group"
              >
                {/* Status pill */}
                <span
                  className={`flex-shrink-0 text-[9px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${
                    STATUS_COLORS[a.status] ?? "text-gray-500 border-gray-700"
                  }`}
                >
                  {a.status.replace("_", " ")}
                </span>
                {/* Title + meta */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {a.isBreaking && (
                      <span className="text-[9px] font-bold text-red-400 border border-red-900/40 px-1 rounded">BREAKING</span>
                    )}
                    {a.isPinned && (
                      <span className="text-[9px] text-yellow-600">📌</span>
                    )}
                    <span className="text-sm text-white font-medium group-hover:text-white truncate">
                      {a.title}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-600 mt-0.5">
                    {a.bylineAgentName && AGENTS.some((agent) => a.bylineAgentName?.toLowerCase().startsWith(agent.slug)) && <AgentAvatar slug={a.bylineAgentName.toLowerCase().split(" ")[0]} size="xs" />}
                    {a.bylineAgentName ?? "No byline"}
                    {a.wordCount ? ` · ${a.wordCount.toLocaleString()} words` : ""}
                    {a._count.revisions > 0 ? ` · ${a._count.revisions} revision${a._count.revisions !== 1 ? "s" : ""}` : ""}
                    {" · "}
                    {new Date(a.updatedAt).toLocaleDateString("en-US", {
                      month: "short", day: "numeric",
                    })}
                  </div>
                </div>
                <span className="text-gray-700 text-xs group-hover:text-gray-500 flex-shrink-0">
                  Edit →
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// New Story Modal
// ─────────────────────────────────────────────

function NewStoryModal({
  onCreated,
  onClose,
}: {
  onCreated: (id: string) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("NEWS");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const CATEGORIES = [
    "NEWS","WORLD","US_POLITICS","BUSINESS","ECONOMY","TECHNOLOGY",
    "AI","CYBERSECURITY","SCIENCE","RESEARCH","INDEPENDENT_MEDIA",
  ];

  async function create() {
    if (!title.trim() || !body.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, category }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(e.error ?? "Failed");
      }
      const data = await res.json();
      onCreated(data.article.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create");
      setCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-6">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-white font-bold text-lg">New Story</h2>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-400 transition-colors">✕</button>
        </div>
        <div className="space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Story title…"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-600 outline-none focus:border-gray-600"
            autoFocus
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white outline-none"
          >
            {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace("_", " ")}</option>)}
          </select>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={6}
            placeholder="Initial draft content…"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-gray-300 placeholder-gray-600 outline-none focus:border-gray-600 resize-none font-mono"
          />
          {error && <div className="text-xs text-red-400">{error}</div>}
          <div className="flex gap-2 pt-1">
            <button
              onClick={onClose}
              className="flex-1 text-sm py-2 rounded-lg border border-gray-700 text-gray-500 hover:text-gray-300 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={create}
              disabled={creating || !title.trim() || !body.trim()}
              className="flex-1 text-sm py-2 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white font-medium transition-colors"
            >
              {creating ? "Creating…" : "Create Story"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main EIC Story Editor
// ─────────────────────────────────────────────

export function EICStoryEditor() {
  const [articles, setArticles] = useState<ArticleListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeArticle, setActiveArticle] = useState<ArticleDetail | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load article list
  useEffect(() => {
    fetch("/api/articles?limit=50")
      .then((r) => r.json())
      .then((d) => {
        setArticles(d.items ?? []);
        setLoading(false);
      })
      .catch(() => {
        setLoadError("Failed to load stories");
        setLoading(false);
      });
  }, []);

  async function openArticle(id: string) {
    const res = await fetch(`/api/articles/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    setActiveArticle(data.article);
  }

  function handleSaved(updated: ArticleDetail) {
    setActiveArticle(updated);
    setArticles((prev) =>
      prev.map((a) =>
        a.id === updated.id
          ? {
              ...a,
              title: updated.title,
              status: updated.status,
              updatedAt: updated.updatedAt,
              _count: { revisions: updated.revisions?.length ?? a._count.revisions },
            }
          : a
      )
    );
  }

  function handleNewCreated(id: string) {
    setShowNewModal(false);
    // Reload list then open
    fetch("/api/articles?limit=50")
      .then((r) => r.json())
      .then((d) => {
        setArticles(d.items ?? []);
        openArticle(id);
      });
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 mb-5">
        <div className="text-[10px] font-bold text-red-500 tracking-widest uppercase mb-1">
          ⬡ REBEL RELAY — EIC
        </div>
        <h1 className="text-2xl font-black text-white tracking-tight">Story Editor</h1>
        {!activeArticle && (
          <p className="text-gray-500 text-sm mt-0.5">
            {articles.length} stories — click to edit
          </p>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-32 text-gray-700 text-sm">
            Loading stories…
          </div>
        ) : loadError ? (
          <div className="text-red-400 text-sm">{loadError}</div>
        ) : activeArticle ? (
          <ArticleEditor
            article={activeArticle}
            onSaved={handleSaved}
            onClose={() => setActiveArticle(null)}
          />
        ) : (
          <StoryList
            articles={articles}
            onSelect={openArticle}
            onNewStory={() => setShowNewModal(true)}
          />
        )}
      </div>

      {showNewModal && (
        <NewStoryModal
          onCreated={handleNewCreated}
          onClose={() => setShowNewModal(false)}
        />
      )}
    </div>
  );
}
