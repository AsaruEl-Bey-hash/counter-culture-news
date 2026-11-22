"use client";

import { useEffect, useMemo, useState } from "react";
import { YOUTUBE_NEWS_PRESETS } from "@/lib/youtube-news-presets";

type TimelineItem = {
  id: string;
  title: string;
  url: string;
  retrievedAt: string;
  publishedAt: string | null;
};
type ChannelState = { status: "LIVE" | "OFFLINE" | "UNKNOWN"; videoId: string | null };
type StatusPayload = { checkedAt: string; channels: { slug: string; status: ChannelState["status"]; videoId: string | null }[] };

const ACTIVE_PRESETS = YOUTUBE_NEWS_PRESETS.filter((preset) => preset.tier === "ACTIVE");
const STANDBY_PRESETS = YOUTUBE_NEWS_PRESETS.filter((preset) => preset.tier === "STANDBY");

function statusLabel(state: ChannelState | undefined, checking: boolean) {
  if (state?.status === "LIVE" && state.videoId) return "LIVE · CONFIRMED";
  if (state?.status === "OFFLINE") return "OFFLINE";
  if (checking || !state) return "CHECKING";
  return "STATUS UNKNOWN";
}

export function SignalTimeline({ items }: { items: TimelineItem[] }) {
  const [channelStates, setChannelStates] = useState<Record<string, ChannelState>>({});
  const [selectedSlug, setSelectedSlug] = useState(ACTIVE_PRESETS[0]?.slug ?? "");
  const [checking, setChecking] = useState(true);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);

  async function refreshLiveStatus() {
    setChecking(true);
    setCheckFailed(false);
    try {
      const response = await fetch("/api/youtube/live-status", { cache: "no-store" });
      if (!response.ok) throw new Error("Live status could not be checked.");
      const payload = await response.json() as StatusPayload;
      setChannelStates(Object.fromEntries(payload.channels.map((channel) => [channel.slug, { status: channel.status, videoId: channel.videoId }])));
      setLastChecked(payload.checkedAt);
    } catch {
      setCheckFailed(true);
      setChannelStates(Object.fromEntries(YOUTUBE_NEWS_PRESETS.map((preset) => [preset.slug, { status: "UNKNOWN" as const, videoId: null }])));
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    const runCheck = async () => {
      try {
        const response = await fetch("/api/youtube/live-status", { cache: "no-store" });
        if (!response.ok) throw new Error("Live status could not be checked.");
        const payload = await response.json() as StatusPayload;
        if (cancelled) return;
        setChannelStates(Object.fromEntries(payload.channels.map((channel) => [channel.slug, { status: channel.status, videoId: channel.videoId }])));
        setLastChecked(payload.checkedAt);
        setCheckFailed(false);
      } catch {
        if (cancelled) return;
        setChannelStates(Object.fromEntries(YOUTUBE_NEWS_PRESETS.map((preset) => [preset.slug, { status: "UNKNOWN" as const, videoId: null }])));
        setCheckFailed(true);
      } finally {
        if (!cancelled) setChecking(false);
      }
    };
    void runCheck();
    const timer = window.setInterval(() => { void runCheck(); }, 180_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, []);

  const liveActive = useMemo(() => ACTIVE_PRESETS.filter((preset) => channelStates[preset.slug]?.status === "LIVE" && channelStates[preset.slug]?.videoId), [channelStates]);
  useEffect(() => {
    if (liveActive.length < 2) return;
    const timer = window.setInterval(() => {
      setSelectedSlug((current) => {
        const currentIndex = liveActive.findIndex((preset) => preset.slug === current);
        return liveActive[(currentIndex + 1 + liveActive.length) % liveActive.length].slug;
      });
    }, 45_000);
    return () => window.clearInterval(timer);
  }, [liveActive]);

  const selectedPreset = YOUTUBE_NEWS_PRESETS.find((preset) => preset.slug === selectedSlug) ?? ACTIVE_PRESETS[0];
  const selectedState = selectedPreset ? channelStates[selectedPreset.slug] : undefined;
  const liveVideoId = selectedState?.status === "LIVE" ? selectedState.videoId : null;
  const liveCount = Object.values(channelStates).filter((state) => state.status === "LIVE").length;

  const channelButton = (preset: typeof YOUTUBE_NEWS_PRESETS[number]) => {
    const state = channelStates[preset.slug];
    const isSelected = preset.slug === selectedSlug;
    return <button key={preset.slug} type="button" onClick={() => setSelectedSlug(preset.slug)} aria-pressed={isSelected} className={`flex min-w-[112px] items-center gap-2 rounded border px-2 py-1.5 text-left transition ${isSelected ? "border-cyan-200/50 bg-cyan-200/[.1]" : "border-white/10 bg-black/20 hover:border-white/25"}`}>
      <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${state?.status === "LIVE" ? "animate-pulse bg-red-400" : state?.status === "OFFLINE" ? "bg-white/20" : "bg-amber-300/70"}`} />
      <span className="min-w-0"><span className="block truncate font-mono text-[8px] font-bold uppercase text-white">{preset.name}</span><span className={`block truncate font-mono text-[7px] uppercase ${state?.status === "LIVE" ? "text-red-200" : "text-white/35"}`}>{statusLabel(state, checking)}</span></span>
    </button>;
  };

  return (
    <section className="relative min-h-[320px] overflow-hidden bg-[#0b111b] p-4 sm:p-5" aria-labelledby="threat-timeline-title">
      {liveVideoId && <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden"><iframe title="Confirmed live news background" src={`https://www.youtube-nocookie.com/embed/${liveVideoId}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&loop=1&playlist=${liveVideoId}`} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" className="absolute left-1/2 top-1/2 h-[170%] w-[170%] -translate-x-1/2 -translate-y-1/2 opacity-20" /><div className="absolute inset-0 bg-gradient-to-b from-[#0b111b]/65 via-[#0b111b]/80 to-[#0b111b]" /></div>}
      <div className="relative z-10">
        <div className="mb-3 flex items-center justify-between gap-2"><div><h3 id="threat-timeline-title" className="font-mono text-sm font-black uppercase tracking-[.12em] text-white">⌁ Signal timeline</h3><p className="mt-1 font-mono text-[8px] uppercase tracking-wide text-white/35">Publisher timestamps · not threat severity</p></div><button type="button" onClick={() => void refreshLiveStatus()} disabled={checking} className="shrink-0 font-mono text-[8px] font-bold uppercase text-cyan-200 hover:text-white disabled:opacity-50">{checking ? "Checking…" : "Check live ↻"}</button></div>

        <div className="mb-2 flex items-center justify-between gap-2"><span className="font-mono text-[8px] font-bold uppercase tracking-wide text-cyan-100">Active lineup · 6 channels</span><span className="font-mono text-[8px] uppercase text-white/50">{liveCount} confirmed live</span></div>
        <div className="flex gap-1.5 overflow-x-auto pb-2">{ACTIVE_PRESETS.map(channelButton)}</div>
        <details className="mb-3">
          <summary className="cursor-pointer font-mono text-[8px] font-bold uppercase tracking-wide text-white/55 hover:text-white">4 standby channels</summary>
          <div className="mt-2 flex gap-1.5 overflow-x-auto">{STANDBY_PRESETS.map(channelButton)}</div>
        </details>

        <div className="mb-3 flex items-center justify-between gap-2 border-y border-white/10 py-1.5 font-mono text-[8px] uppercase tracking-wide">
          <span className={liveVideoId ? "text-red-200" : "text-amber-200/75"}>{liveVideoId ? `LIVE · ${selectedPreset?.name} · rotates every 45s` : checking ? "Checking channel live state" : checkFailed ? "Live check unavailable · no LIVE label shown" : "No confirmed stream · waiting for next live broadcast"}</span>
          <span className="shrink-0 text-white/35">{lastChecked ? `Checked ${new Intl.DateTimeFormat("en-US", { timeStyle: "short" }).format(new Date(lastChecked))}` : "Status not confirmed"}</span>
        </div>

        {items.length ? <ol className="space-y-2.5">
          {items.slice(0, 4).map((item) => {
            const time = item.publishedAt ?? item.retrievedAt;
            return <li key={item.id} className="relative border-l border-red-300/35 pl-3"><span aria-hidden className="absolute -left-[3px] top-1 h-1.5 w-1.5 rounded-full bg-red-300" /><time className="font-mono text-[8px] uppercase text-white/50" dateTime={time}>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(time))}</time><a href={item.url} target="_blank" rel="noreferrer" className="mt-0.5 block line-clamp-2 text-[10px] font-semibold leading-4 text-white/90 hover:text-cyan-100">{item.title}</a><span className="font-mono text-[7px] uppercase text-amber-200/75">Unverified source lead</span></li>;
          })}
        </ol> : <p className="py-2 text-[10px] text-white/45">No publisher events are in the timeline yet.</p>}
      </div>
    </section>
  );
}
