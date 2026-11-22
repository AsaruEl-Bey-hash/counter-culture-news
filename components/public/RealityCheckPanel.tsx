"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Signal = {
  id: string;
  title: string;
  url: string;
  sourceName: string;
  category: string;
  retrievedAt: string;
};

type PublicCheck = {
  id: string;
  claimText: string;
  status: string;
  articleTitle: string;
  articleHref: string;
  publishedAt: string | null;
  sources: { url: string | null; title: string | null; sourceRole: string }[];
};

const TABS = ["LIVE FEED", "FACT CHECK", "EVIDENCE", "TIMELINE"] as const;
type Tab = (typeof TABS)[number];

function label(value: string) {
  return value.replaceAll("_", " ");
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function RealityCheckPanel({ signals, checks, sourceCount }: { signals: Signal[]; checks: PublicCheck[]; sourceCount: number }) {
  const [active, setActive] = useState<Tab>("LIVE FEED");
  const [isRefreshing, startRefresh] = useTransition();
  const router = useRouter();
  const evidence = checks.flatMap((check) => check.sources.map((source, index) => ({ ...source, check, key: `${check.id}-${index}` })));
  const meters = [
    { label: "CONNECTED SOURCES", value: sourceCount, max: 6, note: "of 6 desk slots", fill: Math.min(100, (sourceCount / 6) * 100), tone: "bg-cyan-300" },
    { label: "INCOMING LEADS", value: signals.length, max: 8, note: "of 8 visible slots", fill: Math.min(100, (signals.length / 8) * 100), tone: "bg-amber-300" },
    { label: "HUMAN-REVIEWED", value: checks.length, max: 6, note: "published checks", fill: Math.min(100, (checks.length / 6) * 100), tone: "bg-emerald-300" },
    { label: "EVIDENCE LINKS", value: evidence.length, max: 12, note: "on reviewed checks", fill: Math.min(100, (evidence.length / 12) * 100), tone: "bg-violet-300" },
  ];

  return (
    <section className="rounded-xl border border-cyan-200/45 bg-[#101925] p-4 sm:p-5" aria-labelledby="reality-check-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3"><span aria-hidden className="text-3xl text-cyan-300">⌁</span><div><p className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-cyan-300">Shared evidence workflow</p><h2 id="reality-check-title" className="text-xl font-black uppercase">R3ALITY CHECK</h2><p className="text-xs text-white/55">Agents organize evidence · human editors make the call</p></div></div>
        <span className={`inline-flex items-center gap-2 rounded px-2 py-1 font-mono text-[9px] font-black uppercase tracking-wider ${sourceCount ? "bg-red-700/80 text-white" : "border border-white/15 text-white/50"}`}><span aria-hidden className={`h-1.5 w-1.5 rounded-full ${sourceCount ? "animate-pulse bg-emerald-300" : "bg-gray-500"}`} />{sourceCount ? "LIVE SIGNALS" : "FEEDS OFFLINE"}</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 xl:grid-cols-4" aria-label="R3ALITY CHECK activity meters">
        {meters.map((meter) => <div key={meter.label} className="rounded-lg border border-white/10 bg-[#0c131d] px-3 py-2.5" role="meter" aria-label={meter.label} aria-valuemin={0} aria-valuemax={meter.max} aria-valuenow={Math.min(meter.value, meter.max)}>
          <div className="flex items-baseline justify-between gap-2"><span className="font-mono text-[8px] font-bold uppercase tracking-wide text-white/50">{meter.label}</span><strong className="font-mono text-sm text-white">{meter.value}</strong></div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><span className={`block h-full rounded-full ${meter.tone} ${sourceCount && meter.label === "CONNECTED SOURCES" ? "animate-pulse" : ""}`} style={{ width: `${meter.fill}%` }} /></div>
          <p className="mt-1 font-mono text-[8px] uppercase tracking-wide text-white/35">{meter.note}</p>
        </div>)}
      </div>

      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-white/15" role="tablist" aria-label="R3ALITY CHECK information">
        {TABS.map((tab) => <button key={tab} type="button" role="tab" aria-selected={active === tab} onClick={() => setActive(tab)} className={`shrink-0 border-b-2 px-3 py-2 text-[10px] font-bold transition ${active === tab ? "border-[#ef343a] text-white" : "border-transparent text-white/50 hover:text-white"}`}>{tab}</button>)}
        <button type="button" onClick={() => startRefresh(() => router.refresh())} disabled={isRefreshing} className="ml-auto shrink-0 px-2 py-2 text-[9px] font-bold uppercase text-cyan-200/75 hover:text-cyan-100 disabled:opacity-40">{isRefreshing ? "Refreshing…" : "Refresh ↻"}</button>
      </div>

      <div className="min-h-[205px] py-3" role="tabpanel" aria-label={active}>
        {active === "LIVE FEED" && (signals.length ? <div className="space-y-2">
          {signals.slice(0, 4).map((signal) => <article key={signal.id} className="flex gap-3 border-b border-white/10 pb-2 last:border-0">
            <span aria-hidden className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-300" />
            <div className="min-w-0 flex-1"><a href={signal.url} target="_blank" rel="noreferrer" className="line-clamp-2 text-xs font-bold leading-5 text-white hover:text-cyan-200">{signal.title}</a><div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9px] uppercase text-white/45"><span>{signal.sourceName}</span><span className="text-amber-200">UNVERIFIED</span><time dateTime={signal.retrievedAt}>{dateLabel(signal.retrievedAt)}</time></div></div>
          </article>)}
        </div> : <p className="py-8 text-center text-xs leading-5 text-white/50">No publisher feeds are connected yet. Incoming items will appear here as source-linked leads.</p>)}

        {active === "FACT CHECK" && (checks.length ? <div className="space-y-3">
          {checks.slice(0, 4).map((check) => <article key={check.id} className="border-b border-white/10 pb-3 last:border-0"><p className="text-[9px] font-mono font-bold uppercase tracking-wide text-emerald-300">{label(check.status)} · HUMAN REVIEWED</p><h3 className="mt-1 text-xs font-bold leading-5 text-white">{check.claimText}</h3><Link href={check.articleHref} className="mt-1 inline-block text-[10px] text-cyan-200 underline decoration-cyan-200/30 underline-offset-2">{check.articleTitle}</Link></article>)}
        </div> : <p className="py-8 text-center text-xs leading-5 text-white/50">No human-reviewed fact checks have been published yet. Published classifications will appear here with their supporting report.</p>)}

        {active === "EVIDENCE" && (evidence.length ? <div className="space-y-2">
          {evidence.slice(0, 5).map((source) => <article key={source.key} className="border-b border-white/10 pb-2 last:border-0"><p className="font-mono text-[9px] uppercase tracking-wide text-cyan-200">{label(source.sourceRole)} · {source.check.articleTitle}</p>{source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="mt-1 block text-xs font-semibold text-white underline decoration-white/25 underline-offset-2 hover:text-cyan-100">{source.title ?? source.url}</a> : <p className="mt-1 text-xs text-white/60">{source.title ?? "Source title unavailable"}</p>}</article>)}
        </div> : <p className="py-8 text-center text-xs leading-5 text-white/50">Evidence links appear here after a human-reviewed check is published.</p>)}

        {active === "TIMELINE" && (checks.length ? <ol className="space-y-3">
          {checks.slice(0, 5).map((check) => <li key={check.id} className="relative border-l border-cyan-200/30 pl-4"><span aria-hidden className="absolute -left-[4px] top-1 h-2 w-2 rounded-full bg-cyan-200" /><time className="font-mono text-[9px] uppercase text-white/45">{check.publishedAt ? dateLabel(check.publishedAt) : "Published"}</time><Link href={check.articleHref} className="mt-1 block text-xs font-bold leading-5 text-white hover:text-cyan-200">{check.articleTitle}</Link><p className="mt-0.5 text-[10px] text-emerald-200">{label(check.status)} · editor reviewed</p></li>)}
        </ol> : <p className="py-8 text-center text-xs leading-5 text-white/50">No public check timeline yet. The timeline follows editor-published classifications, not raw feed activity.</p>)}
      </div>

      <div className="grid gap-2 border-t border-white/10 pt-3 sm:grid-cols-2">
        <Link href="/reality-check" className="flex items-center justify-center rounded-lg bg-[#192431] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#243346]">Open editor workflow →</Link>
        <Link href="/verification" className="flex items-center justify-center rounded-lg border border-white/15 px-3 py-2.5 text-xs font-bold text-white/75 transition hover:border-cyan-200/40 hover:text-white">How R3ALITY CHECK works</Link>
      </div>
      <p className="mt-2 text-[9px] leading-4 text-white/40">Meters show connected feeds and saved review records, not verification scores. Feed items are leads; human editors own every final classification and publication decision.</p>
    </section>
  );
}
