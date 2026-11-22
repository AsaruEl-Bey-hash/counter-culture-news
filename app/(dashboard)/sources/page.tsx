"use client";

import { useState, useEffect, useCallback } from "react";
import { YOUTUBE_NEWS_PRESETS, youtubeChannelUrl, youtubeFeedUrl, type YouTubeNewsPreset } from "@/lib/youtube-news-presets";

type SourceStatus =
  | "LIVE"
  | "CONNECTED"
  | "DEGRADED"
  | "DISCONNECTED"
  | "DEMO"
  | "UNAVAILABLE";

type Source = {
  id: string;
  name: string;
  slug: string;
  url: string;
  feedUrl: string | null;
  connectionType: string;
  category: string;
  status: SourceStatus;
  isEnabled: boolean;
  priority: number;
  refreshIntervalMin: number;
  requiresAuth: boolean;
  rateLimit: string | null;
  notes: string | null;
  lastFetchedAt: string | null;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
  lastErrorMsg: string | null;
  consecutiveErrors: number;
  _count: { feedItems: number };
};

const STATUS_STYLES: Record<SourceStatus, string> = {
  LIVE: "bg-green-950 text-green-400 border-green-800",
  CONNECTED: "bg-blue-950 text-blue-400 border-blue-800",
  DEGRADED: "bg-orange-950 text-orange-400 border-orange-800",
  DISCONNECTED: "bg-gray-800 text-gray-400 border-gray-700",
  DEMO: "bg-yellow-950 text-yellow-400 border-yellow-800",
  UNAVAILABLE: "bg-red-950 text-red-400 border-red-900",
};

const STATUS_DOT: Record<SourceStatus, string> = {
  LIVE: "bg-green-400",
  CONNECTED: "bg-blue-400",
  DEGRADED: "bg-orange-400",
  DISCONNECTED: "bg-gray-500",
  DEMO: "bg-yellow-400",
  UNAVAILABLE: "bg-red-500",
};

const STARTER_FEEDS = [
  { name: "BBC World News", slug: "bbc-world", url: "https://www.bbc.com/news", feedUrl: "https://feeds.bbci.co.uk/news/world/rss.xml", category: "WORLD", priority: 8, regions: ["GLOBAL"] },
  { name: "NPR News", slug: "npr-news", url: "https://www.npr.org/sections/news/", feedUrl: "https://feeds.npr.org/1001/rss.xml", category: "NEWS", priority: 8, regions: ["UNITED STATES"] },
  { name: "Democracy Now!", slug: "democracy-now", url: "https://www.democracynow.org/", feedUrl: "https://www.democracynow.org/democracynow.rss", category: "INDEPENDENT_MEDIA", priority: 8, regions: ["UNITED STATES", "GLOBAL"] },
  { name: "ProPublica", slug: "propublica", url: "https://www.propublica.org/", feedUrl: "https://www.propublica.org/feeds/propublica/main", category: "RESEARCH", priority: 9, regions: ["UNITED STATES"] },
  { name: "The Guardian · World", slug: "guardian-world", url: "https://www.theguardian.com/world", feedUrl: "https://www.theguardian.com/world/rss", category: "WORLD", priority: 7, regions: ["GLOBAL"] },
  { name: "BleepingComputer", slug: "bleeping-computer", url: "https://www.bleepingcomputer.com/", feedUrl: "https://www.bleepingcomputer.com/feed/", category: "CYBERSECURITY", priority: 7, regions: ["GLOBAL"] },
] as const;

function StatusBadge({ status, label }: { status: SourceStatus; label?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${STATUS_STYLES[status]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${STATUS_DOT[status]}`} />
      {label ?? status}
    </span>
  );
}

function fmt(dt: string | null) {
  if (!dt) return "—";
  const d = new Date(dt);
  const now = Date.now();
  const diff = now - d.getTime();
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return d.toLocaleDateString();
}

export default function SourcesPage() {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; latencyMs: number; httpStatus?: number; error?: string; contentType?: string; byteSize?: number }>>({});
  const [ingestResults, setIngestResults] = useState<Record<string, { newItems: number; skipped: number; error?: string }>>({});
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);
  const [youtubeName, setYoutubeName] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeCategory, setYoutubeCategory] = useState("SOCIAL_MEDIA");
  const [youtubeMessage, setYoutubeMessage] = useState<string | null>(null);
  const [youtubeSaving, setYoutubeSaving] = useState(false);
  const [starterMessage, setStarterMessage] = useState<string | null>(null);
  const [installingStarters, setInstallingStarters] = useState(false);
  const [youtubePresetMessage, setYoutubePresetMessage] = useState<string | null>(null);
  const [installingYoutubeTier, setInstallingYoutubeTier] = useState<YouTubeNewsPreset["tier"] | null>(null);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url =
        categoryFilter !== "all"
          ? `/api/sources?category=${categoryFilter}`
          : "/api/sources";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to load sources");
      const data = await res.json();
      setSources(data.sources);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    // Initial load synchronizes this screen with the source API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSources();
  }, [loadSources]);

  async function toggleEnabled(source: Source) {
    const res = await fetch(`/api/sources/${source.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isEnabled: !source.isEnabled }),
    });
    if (res.ok) loadSources();
  }

  async function testConnection(source: Source) {
    setTesting(source.id);
    try {
      const res = await fetch(`/api/sources/${source.id}/test`, {
        method: "POST",
      });
      const data = await res.json();
      setTestResults((prev) => ({ ...prev, [source.id]: data }));
      loadSources();
    } finally {
      setTesting(null);
    }
  }

  async function ingestSource(source: Source) {
    setIngesting(source.id);
    try {
      const res = await fetch(`/api/sources/${source.id}/ingest`, {
        method: "POST",
      });
      const data = await res.json();
      setIngestResults((prev) => ({
        ...prev,
        [source.id]: data.result ?? { newItems: 0, skipped: 0, error: "Unknown error" },
      }));
      loadSources();
    } finally {
      setIngesting(null);
    }
  }

  async function addYouTubeChannel(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setYoutubeMessage(null);
    let parsedUrl: URL;
    try { parsedUrl = new URL(youtubeUrl.trim()); } catch { setYoutubeMessage("Enter a valid YouTube channel feed URL."); return; }
    const channelId = parsedUrl.searchParams.get("channel_id");
    if (parsedUrl.protocol !== "https:" || !["youtube.com", "www.youtube.com"].includes(parsedUrl.hostname) || parsedUrl.pathname !== "/feeds/videos.xml" || !channelId || !/^UC[a-zA-Z0-9_-]{22}$/.test(channelId)) {
      setYoutubeMessage("Use the channel RSS URL: https://www.youtube.com/feeds/videos.xml?channel_id=UC… (a 24-character channel ID). No channel is selected until you provide its real ID.");
      return;
    }
    const name = youtubeName.trim();
    if (!name) { setYoutubeMessage("Add a label so the source is recognizable in the feed tabs."); return; }
    const slug = `youtube-${channelId.slice(2).toLowerCase()}`;
    setYoutubeSaving(true);
    try {
      const response = await fetch("/api/sources", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: `${name} · YouTube`, slug, url: `https://www.youtube.com/channel/${channelId}`, feedUrl: parsedUrl.toString(), connectionType: "RSS", category: youtubeCategory, notes: "YouTube channel RSS feed. Added by newsroom staff; test before enabling." }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not add channel.");
      setYoutubeMessage("Channel saved as DISCONNECTED. Test the feed below, then enable it to add a YouTube tab to the home signal desk.");
      setYoutubeName(""); setYoutubeUrl(""); await loadSources();
    } catch (caught) {
      setYoutubeMessage(caught instanceof Error ? caught.message : "Could not add channel.");
    } finally { setYoutubeSaving(false); }
  }

  async function connectYouTubePresets(tier: YouTubeNewsPreset["tier"]) {
    const presets = YOUTUBE_NEWS_PRESETS.filter((preset) => preset.tier === tier);
    setInstallingYoutubeTier(tier);
    setYoutubePresetMessage(`Checking ${presets.length} ${tier.toLowerCase()} YouTube feeds. A feed is not marked LIVE unless the stream check confirms a current broadcast.`);
    const connected: string[] = [];
    const failed: string[] = [];
    let imported = 0;
    try {
      for (const preset of presets) {
        const existing = sources.find((source) => source.slug === preset.slug);
        let sourceId = existing?.id;
        if (!sourceId) {
          const createResponse = await fetch("/api/sources", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: `${preset.name} · YouTube`,
              slug: preset.slug,
              url: youtubeChannelUrl(preset),
              feedUrl: youtubeFeedUrl(preset),
              connectionType: "RSS",
              category: "WORLD",
              priority: tier === "ACTIVE" ? 9 : 6,
              refreshIntervalMin: 30,
              regions: [preset.region],
              keywords: ["breaking news", "live news"],
              notes: "Official YouTube channel RSS. Feed health and current live-video status are checked separately; items remain unverified leads.",
            }),
          });
          const createPayload = await createResponse.json();
          if (!createResponse.ok || !createPayload.source?.id) { failed.push(preset.name); continue; }
          sourceId = createPayload.source.id as string;
        }

        const testResponse = await fetch(`/api/sources/${sourceId}/test`, { method: "POST" });
        const testPayload = await testResponse.json();
        if (!testResponse.ok || !testPayload.success) { failed.push(preset.name); continue; }

        const enableResponse = await fetch(`/api/sources/${sourceId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isEnabled: true }),
        });
        if (!enableResponse.ok) { failed.push(preset.name); continue; }

        const ingestResponse = await fetch(`/api/sources/${sourceId}/ingest`, { method: "POST" });
        const ingestPayload = await ingestResponse.json();
        const ingestResult = ingestPayload.result as { success?: boolean; newItems?: number } | undefined;
        if (!ingestResponse.ok || !ingestResult?.success) {
          await fetch(`/api/sources/${sourceId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isEnabled: false }) });
          failed.push(preset.name);
          continue;
        }

        connected.push(preset.name);
        imported += ingestResult.newItems ?? 0;
      }
      await loadSources();
      setYoutubePresetMessage(`${connected.length} of ${presets.length} ${tier.toLowerCase()} feeds connected · ${imported} new items imported${failed.length ? ` · needs review: ${failed.join(", ")}` : ""}. YouTube LIVE badges are based on a separate current-stream check.`);
    } catch (caught) {
      setYoutubePresetMessage(caught instanceof Error ? caught.message : "Could not finish connecting the YouTube presets.");
      await loadSources();
    } finally {
      setInstallingYoutubeTier(null);
    }
  }

  async function addStarterFeeds() {
    setInstallingStarters(true);
    setStarterMessage("Adding and checking the six publisher feeds…");
    const added: string[] = [];
    const failed: string[] = [];
    let imported = 0;

    try {
      for (const feed of STARTER_FEEDS) {
        const alreadyAdded = sources.find((source) => source.slug === feed.slug);
        let sourceId = alreadyAdded?.id;
        if (!sourceId) {
          const createResponse = await fetch("/api/sources", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...feed, connectionType: "RSS", refreshIntervalMin: 30, notes: "Starter publisher feed. Original links are preserved; feed items remain unverified until reviewed." }),
          });
          const createPayload = await createResponse.json();
          if (!createResponse.ok || !createPayload.source?.id) {
            failed.push(feed.name);
            continue;
          }
          sourceId = createPayload.source.id as string;
        }

        const testResponse = await fetch(`/api/sources/${sourceId}/test`, { method: "POST" });
        const testPayload = await testResponse.json();
        if (!testResponse.ok || !testPayload.success) {
          failed.push(feed.name);
          continue;
        }

        const enableResponse = await fetch(`/api/sources/${sourceId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isEnabled: true }),
        });
        if (!enableResponse.ok) {
          failed.push(feed.name);
          continue;
        }

        const ingestResponse = await fetch(`/api/sources/${sourceId}/ingest`, { method: "POST" });
        const ingestPayload = await ingestResponse.json();
        const ingestResult = ingestPayload.result as { success?: boolean; newItems?: number } | undefined;
        if (!ingestResponse.ok || !ingestResult?.success) {
          await fetch(`/api/sources/${sourceId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isEnabled: false }),
          });
          failed.push(feed.name);
          continue;
        }

        added.push(feed.name);
        imported += ingestResult.newItems ?? 0;
      }

      await loadSources();
      setStarterMessage(`${added.length} of 6 feeds connected · ${imported} new headlines imported${failed.length ? ` · Needs review: ${failed.join(", ")}` : ""}.`);
    } catch (caught) {
      setStarterMessage(caught instanceof Error ? caught.message : "Could not finish connecting the starter feeds.");
      await loadSources();
    } finally {
      setInstallingStarters(false);
    }
  }

  const categories = ["all", ...Array.from(new Set(sources.map((s) => s.category))).sort()];

  const statusOrder: SourceStatus[] = ["LIVE", "CONNECTED", "DEGRADED", "DISCONNECTED", "DEMO", "UNAVAILABLE"];
  const sorted = [...sources].sort((a, b) => {
    const ai = statusOrder.indexOf(a.status);
    const bi = statusOrder.indexOf(b.status);
    if (ai !== bi) return ai - bi;
    return b.priority - a.priority;
  });

  const counts = {
    total: sources.length,
    live: sources.filter((s) => s.status === "LIVE").length,
    connected: sources.filter((s) => s.status === "CONNECTED").length,
    degraded: sources.filter((s) => s.status === "DEGRADED").length,
    disconnected: sources.filter((s) => s.status === "DISCONNECTED").length,
    unavailable: sources.filter((s) => s.status === "UNAVAILABLE").length,
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between gap-4 mb-1">
          <h1 className="text-2xl font-bold text-white">Source Manager</h1>
          <button
            onClick={loadSources}
            className="text-xs text-gray-500 hover:text-white transition-colors"
          >
            ⟳ Refresh
          </button>
        </div>
        <p className="text-gray-400 text-sm">
          Manage news and intelligence sources. All sources start{" "}
          <span className="text-gray-300 font-medium">DISCONNECTED</span> —
          test before enabling.
        </p>
      </div>

      <section className="mb-6 rounded-xl border border-red-900/70 bg-[#130c11] p-4 sm:p-5" aria-labelledby="youtube-feed-title">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono text-[10px] font-bold uppercase tracking-[.18em] text-red-300">REBEL RELAY · SOURCE CONNECTION</p><h2 id="youtube-feed-title" className="mt-1 text-lg font-black text-white">YouTube live news lineup</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-gray-400">Six active presets and four standby channels. Feed connection means RSS is working; a LIVE badge appears only after the current stream check confirms a broadcast.</p></div><span className="border border-white/15 px-2 py-1 font-mono text-[9px] uppercase text-white/45">6 active · 4 standby</span></div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {YOUTUBE_NEWS_PRESETS.map((preset, index) => <a key={preset.slug} href={youtubeChannelUrl(preset)} target="_blank" rel="noreferrer" className={`rounded-lg border px-3 py-2 ${preset.tier === "ACTIVE" ? "border-red-300/25 bg-red-300/[.04]" : "border-white/10 bg-black/15"}`}>
            <span className="flex items-center justify-between gap-2"><strong className="truncate text-[11px] text-white">{preset.name}</strong><span className={`shrink-0 font-mono text-[7px] font-bold uppercase ${preset.tier === "ACTIVE" ? "text-red-200" : "text-white/40"}`}>{preset.tier === "ACTIVE" ? `ACTIVE ${String(index + 1).padStart(2, "0")}` : `BACKUP ${String(index + 1).padStart(2, "0")}`}</span></span>
            <span className="mt-1 block font-mono text-[8px] text-white/35">@{preset.handle}</span>
          </a>)}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => void connectYouTubePresets("ACTIVE")} disabled={installingYoutubeTier !== null} className="border border-red-400/70 bg-red-600 px-4 py-2 text-xs font-black uppercase text-white hover:bg-red-500 disabled:cursor-wait disabled:opacity-50">{installingYoutubeTier === "ACTIVE" ? "Testing active feeds…" : "Connect 6 active presets"}</button>
          <button type="button" onClick={() => void connectYouTubePresets("STANDBY")} disabled={installingYoutubeTier !== null} className="border border-white/20 bg-white/[.04] px-4 py-2 text-xs font-bold uppercase text-white/75 hover:bg-white/[.08] disabled:cursor-wait disabled:opacity-50">{installingYoutubeTier === "STANDBY" ? "Testing backup feeds…" : "Connect 4 standby feeds"}</button>
        </div>
        {youtubePresetMessage && <p role="status" className="mt-3 border-l-2 border-cyan-400 pl-3 text-xs leading-5 text-cyan-100">{youtubePresetMessage}</p>}
        <div className="mt-5 border-t border-white/10 pt-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono text-[10px] font-bold uppercase tracking-[.18em] text-red-300">ADD A CHANNEL</p><p className="mt-1 max-w-2xl text-xs leading-5 text-gray-400">Paste a real channel RSS URL. New feeds stay disconnected until tested and enabled. Enabled channel items appear under the YouTube tab on the public signal desk.</p></div></div>
        <form onSubmit={addYouTubeChannel} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.7fr_180px_auto]">
          <label className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Channel label<input value={youtubeName} onChange={(event) => setYoutubeName(event.target.value)} placeholder="e.g. channel name" maxLength={150} className="mt-1 block w-full border border-gray-700 bg-black/40 px-3 py-2 text-sm normal-case text-white outline-none focus:border-cyan-400" /></label>
          <label className="text-[10px] font-bold uppercase tracking-wide text-gray-400">YouTube RSS URL<input value={youtubeUrl} onChange={(event) => setYoutubeUrl(event.target.value)} placeholder="https://www.youtube.com/feeds/videos.xml?channel_id=UC…" className="mt-1 block w-full border border-gray-700 bg-black/40 px-3 py-2 text-xs normal-case text-white outline-none focus:border-cyan-400" /></label>
          <label className="text-[10px] font-bold uppercase tracking-wide text-gray-400">Feed category<select value={youtubeCategory} onChange={(event) => setYoutubeCategory(event.target.value)} className="mt-1 block w-full border border-gray-700 bg-[#080b11] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400"><option value="SOCIAL_MEDIA">Social media</option><option value="NEWS">News</option><option value="WORLD">World</option><option value="TECHNOLOGY">Technology</option><option value="RESEARCH">Research</option><option value="ENTERTAINMENT">Entertainment</option></select></label>
          <button disabled={youtubeSaving} className="self-end border border-red-500 bg-red-600 px-4 py-2 text-xs font-black uppercase text-white hover:bg-red-500 disabled:opacity-50">{youtubeSaving ? "Saving…" : "Add channel"}</button>
        </form>
        {youtubeMessage && <p role="status" className="mt-3 border-l-2 border-cyan-400 pl-3 text-xs leading-5 text-cyan-100">{youtubeMessage}</p>}
        </div>
      </section>

      <section className="mb-6 rounded-xl border border-cyan-900/70 bg-[#07131a] p-4 sm:p-5" aria-labelledby="starter-feeds-title">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[.18em] text-cyan-300">SIGNAL DESK · STARTER SOURCES</p>
            <h2 id="starter-feeds-title" className="mt-1 text-lg font-black text-white">Connect six news feeds</h2>
            <p className="mt-1 max-w-3xl text-xs leading-5 text-gray-400">BBC World, NPR, Democracy Now!, ProPublica, The Guardian World, and BleepingComputer. Each feed is tested before it is enabled; headlines keep their publisher links and stay marked unverified until reviewed.</p>
          </div>
          <button type="button" onClick={addStarterFeeds} disabled={installingStarters} className="border border-cyan-400/60 bg-cyan-300 px-4 py-2 text-xs font-black uppercase text-[#07131a] hover:bg-cyan-200 disabled:cursor-wait disabled:opacity-50">
            {installingStarters ? "Connecting feeds…" : "Add 6 news feeds"}
          </button>
        </div>
        {starterMessage && <p role="status" className="mt-3 border-l-2 border-cyan-400 pl-3 text-xs leading-5 text-cyan-100">{starterMessage}</p>}
      </section>

      {/* Stats row */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
        {[
          { label: "Total", value: counts.total, color: "text-white" },
          { label: "Live", value: counts.live, color: "text-green-400" },
          { label: "Connected", value: counts.connected, color: "text-blue-400" },
          { label: "Degraded", value: counts.degraded, color: "text-orange-400" },
          { label: "Disconnected", value: counts.disconnected, color: "text-gray-400" },
          { label: "Unavailable", value: counts.unavailable, color: "text-red-400" },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-gray-900 border border-gray-800 rounded-lg px-4 py-3"
          >
            <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-1">
              {s.label}
            </div>
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2 mb-5">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
              categoryFilter === cat
                ? "bg-blue-600 text-white"
                : "bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700"
            }`}
          >
            {cat === "all" ? "All Categories" : cat.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {/* Alert banner */}
      <div className="bg-yellow-950/40 border border-yellow-800/50 rounded-lg px-4 py-3 mb-5 text-xs text-yellow-400">
        <strong>⚠ All sources require testing before enabling.</strong> Use
        &quot;Test Connection&quot; to verify the feed URL is reachable. Sources will not
        fetch data while disabled.
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-950 border border-red-800 text-red-300 text-sm rounded-lg px-4 py-3 mb-4">
          {error}
        </div>
      )}

      {/* Sources table */}
      {loading ? (
        <div className="text-gray-500 text-sm py-8 text-center">
          Loading sources…
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          {sorted.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">
              No sources found.
            </div>
          ) : (
            <div className="divide-y divide-gray-800">
              {sorted.map((source) => {
                const result = testResults[source.id];
                const ingestResult = ingestResults[source.id];
                const isTesting = testing === source.id;
                const isIngesting = ingesting === source.id;

                return (
                  <div key={source.id} className="p-4">
                    <div className="flex items-start gap-4 flex-wrap">
                      {/* Main info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-sm font-semibold text-white">
                            {source.name}
                          </span>
                          <StatusBadge status={source.status} label={source.status === "LIVE" && source.feedUrl?.includes("youtube.com/feeds/videos.xml") ? "RSS LIVE" : undefined} />
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 bg-gray-800 px-2 py-0.5 rounded border border-gray-700">
                            {source.connectionType}
                          </span>
                          <span className="text-[10px] text-gray-600">
                            {source.category.replace(/_/g, " ")}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 mb-2">
                          <a
                            href={source.feedUrl ?? source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:text-blue-400 truncate max-w-xs"
                          >
                            {source.feedUrl ?? source.url}
                          </a>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-gray-600">
                          <span>
                            Priority:{" "}
                            <span className="text-gray-400">{source.priority}</span>
                          </span>
                          <span>
                            Refresh:{" "}
                            <span className="text-gray-400">
                              {source.refreshIntervalMin}m
                            </span>
                          </span>
                          <span>
                            Feed items:{" "}
                            <span className="text-gray-400">
                              {source._count.feedItems}
                            </span>
                          </span>
                          {source.lastSuccessAt && (
                            <span>
                              Last success:{" "}
                              <span className="text-gray-400">
                                {fmt(source.lastSuccessAt)}
                              </span>
                            </span>
                          )}
                          {source.consecutiveErrors > 0 && (
                            <span className="text-orange-500">
                              {source.consecutiveErrors} consecutive error
                              {source.consecutiveErrors !== 1 ? "s" : ""}
                            </span>
                          )}
                        </div>

                        {source.lastErrorMsg && (
                          <div className="mt-1 text-[11px] text-red-400">
                            Last error: {source.lastErrorMsg}
                          </div>
                        )}

                        {source.notes && (
                          <div className="mt-1 text-[11px] text-gray-600 italic">
                            {source.notes}
                          </div>
                        )}

                        {/* Test result inline */}
                        {result && (
                          <div
                            className={`mt-2 text-[11px] px-3 py-1.5 rounded border ${
                              result.success
                                ? "bg-green-950/40 border-green-800/50 text-green-400"
                                : "bg-red-950/40 border-red-800/50 text-red-400"
                            }`}
                          >
                            {result.success ? (
                              <>
                                ✓ Reachable · {result.latencyMs}ms · HTTP{" "}
                                {result.httpStatus} ·{" "}
                                {result.contentType?.split(";")[0]} ·{" "}
                                {result.byteSize
                                  ? `${(result.byteSize / 1024).toFixed(1)} KB`
                                  : ""}
                              </>
                            ) : (
                              <>✗ Failed · {result.error}</>
                            )}
                          </div>
                        )}

                        {/* Ingest result inline */}
                        {ingestResult && (
                          <div
                            className={`mt-2 text-[11px] px-3 py-1.5 rounded border ${
                              !ingestResult.error
                                ? "bg-green-950/40 border-green-800/50 text-green-400"
                                : "bg-red-950/40 border-red-800/50 text-red-400"
                            }`}
                          >
                            {ingestResult.error
                              ? `✗ Ingest failed · ${ingestResult.error}`
                              : `✓ Ingested ${ingestResult.newItems} new · ${ingestResult.skipped} skipped`}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        {/* Enable/Disable toggle */}
                        {source.status !== "UNAVAILABLE" && (
                          <button
                            onClick={() => toggleEnabled(source)}
                            className={`text-[11px] font-semibold px-3 py-1.5 rounded-lg border transition-colors ${
                              source.isEnabled
                                ? "bg-green-950 border-green-800 text-green-400 hover:bg-green-900"
                                : "bg-gray-800 border-gray-700 text-gray-400 hover:text-white hover:bg-gray-700"
                            }`}
                          >
                            {source.isEnabled ? "Enabled" : "Disabled"}
                          </button>
                        )}

                        <div className="flex gap-2">
                          {/* Test button */}
                          {source.feedUrl && source.status !== "UNAVAILABLE" && (
                            <button
                              onClick={() => testConnection(source)}
                              disabled={isTesting || isIngesting}
                              className="text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-blue-950 border border-blue-800 text-blue-400 hover:bg-blue-900 transition-colors disabled:opacity-50"
                            >
                              {isTesting ? "Testing…" : "Test"}
                            </button>
                          )}

                          {/* Ingest button — only for enabled sources with feedUrl */}
                          {source.feedUrl && source.isEnabled && source.status !== "UNAVAILABLE" && (
                            <button
                              onClick={() => ingestSource(source)}
                              disabled={isIngesting || isTesting}
                              className="text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-green-950 border border-green-800 text-green-400 hover:bg-green-900 transition-colors disabled:opacity-50"
                            >
                              {isIngesting ? "Fetching…" : "Fetch Now"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
