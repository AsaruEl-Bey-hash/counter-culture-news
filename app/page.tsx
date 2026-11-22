/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { db } from "@/lib/db";
import { AGENTS } from "@/lib/ai/agentConfig";
import { AgentAvatar } from "@/components/agents/AgentAvatar";
import { PublicHeader } from "@/components/public/PublicHeader";
import { categoryLabel, safeHttpUrl } from "@/components/public/ArticleCard";
import { RealityCheckPanel } from "@/components/public/RealityCheckPanel";
import { SignalTimeline } from "@/components/public/SignalTimeline";
import { YouTubeFeedTray } from "@/components/public/YouTubeFeedTray";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const organization = await db.organization.findUnique({
    where: { slug: "counter-culture-news" },
    select: { id: true },
  });

  const [articles, feedItems, feedSources, linkedArticles] = await Promise.all([
    organization
      ? db.article.findMany({
          where: { organizationId: organization.id, status: "PUBLISHED" },
          orderBy: [{ isBreaking: "desc" }, { isPinned: "desc" }, { publishedAt: "desc" }],
          take: 9,
          select: { id: true, title: true, slug: true, subtitle: true, summary: true, category: true, imageUrl: true, imageCaption: true, isBreaking: true, publishedAt: true, bylineAgentName: true, readingTimeMin: true },
        })
      : [],
    organization
      ? db.feedItem.findMany({
          where: { source: { organizationId: organization.id, isEnabled: true, status: { in: ["LIVE", "CONNECTED"] } } },
          orderBy: [{ publishedAt: "desc" }, { retrievedAt: "desc" }],
          take: 30,
          select: { id: true, title: true, excerpt: true, imageUrl: true, originalUrl: true, publishedAt: true, retrievedAt: true, verificationStatus: true, source: { select: { name: true, slug: true, category: true, regions: true } } },
        })
      : [],
    organization
      ? db.source.findMany({
          where: { organizationId: organization.id, isEnabled: true, status: { in: ["LIVE", "CONNECTED"] } },
          orderBy: [{ priority: "desc" }, { name: "asc" }],
          select: { name: true, slug: true, url: true, feedUrl: true },
        })
      : [],
    organization ? db.article.findMany({
      where: { organizationId: organization.id, status: "PUBLISHED", evidenceItemId: { not: null } },
      orderBy: { publishedAt: "desc" }, take: 10,
      select: { title: true, slug: true, publishedAt: true, evidenceItemId: true },
    }) : [],
  ]);

  const publishedChecks = organization && linkedArticles.length ? await db.evidenceItem.findMany({
    where: { organizationId: organization.id, humanReviewedAt: { not: null }, id: { in: linkedArticles.flatMap((article) => article.evidenceItemId ? [article.evidenceItemId] : []) } },
    orderBy: { humanReviewedAt: "desc" }, take: 10,
    select: { id: true, claimText: true, verificationStatus: true, sources: { orderBy: { createdAt: "asc" }, select: { url: true, title: true, sourceRole: true } } },
  }) : [];
  const publicChecks = publishedChecks.flatMap((check) => {
    const article = linkedArticles.find((item) => item.evidenceItemId === check.id);
    return article ? [{ id: check.id, claimText: check.claimText, status: check.verificationStatus, articleTitle: article.title, articleHref: `/news/${article.slug}`, publishedAt: article.publishedAt?.toISOString() ?? null, sources: check.sources }] : [];
  });

  const leadArticle = articles[0] ?? null;
  const leadSignal = !leadArticle ? feedItems[0] ?? null : null;
  const youtubeSources = feedSources.filter((source) => {
    try { return ["youtube.com", "www.youtube.com"].includes(new URL(source.feedUrl ?? "").hostname); } catch { return false; }
  });
  const youtubeSlugs = new Set(youtubeSources.map((source) => source.slug));
  const youtubeItems = feedItems.filter((item) => youtubeSlugs.has(item.source.slug));
  const relayLead = leadArticle
    ? { title: leadArticle.title, sourceName: leadArticle.bylineAgentName ?? "Counter Culture News", sourceUrl: "" }
    : feedItems[0]
      ? { title: feedItems[0].title, sourceName: feedItems[0].source.name, sourceUrl: feedItems[0].originalUrl }
      : { title: "No current story lead", sourceName: "Signal desk", sourceUrl: "" };
  const heroTitle = leadArticle?.title ?? leadSignal?.title ?? "The people’s signal. From the ground up.";
  const heroSummary = leadArticle?.summary ?? leadArticle?.subtitle ?? leadSignal?.excerpt ?? "Independent reporting, source-linked leads, and evidence-first context from the Counter Culture News desk.";
  const heroImage = safeHttpUrl(leadArticle?.imageUrl ?? leadSignal?.imageUrl);
  const heroHref = leadArticle ? `/news/${leadArticle.slug}` : leadSignal?.originalUrl ?? "/news";
  const heroExternal = !leadArticle && Boolean(leadSignal);

  const newsTiles = [
    ...articles.slice(leadArticle ? 1 : 0).map((article) => ({
      id: `article-${article.id}`,
      title: article.title,
      category: article.category,
      href: `/news/${article.slug}`,
      image: safeHttpUrl(article.imageUrl),
      meta: article.publishedAt ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(article.publishedAt) : "CCN reporting",
      external: false,
    })),
    ...feedItems.slice(leadSignal ? 1 : 0).map((item) => ({
      id: `signal-${item.id}`,
      title: item.title,
      category: item.source.category,
      href: item.originalUrl,
      image: safeHttpUrl(item.imageUrl),
      meta: item.source.name,
      external: true,
    })),
  ].slice(0, 4);

  return (
    <div className="min-h-screen bg-[#070b12] text-[#f5f5f2]">
      <PublicHeader />
      <main className="mx-auto max-w-[1600px] px-3 pb-10 sm:px-5 lg:px-7">
        <div className="grid gap-4 pt-4 xl:grid-cols-[minmax(0,2fr)_minmax(360px,1fr)]">
          <div className="min-w-0">
            <section className="relative isolate flex min-h-[360px] overflow-hidden rounded-xl border border-white/10 bg-[#111a25] sm:min-h-[410px]" aria-labelledby="top-story-title">
              {heroImage ? (
                <img src={heroImage} alt={leadArticle?.imageCaption ?? ""} className="absolute inset-0 -z-20 h-full w-full object-cover" />
              ) : (
                <div aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_75%_45%,rgba(0,207,233,.22),transparent_45%),linear-gradient(115deg,#10202b,#111722_52%,#2a1018)]" />
              )}
              <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#05080d]/95 via-[#05080d]/75 to-[#05080d]/15" />
              <div className="flex max-w-3xl flex-col justify-end p-5 sm:p-8 lg:p-10">
                <span className={`mb-4 w-fit rounded px-3 py-1 text-[10px] font-black uppercase tracking-[.16em] ${leadArticle ? "bg-[#ed2932] text-white" : leadSignal ? "border border-amber-300/60 bg-amber-300/10 text-amber-200" : "border border-cyan-300/50 bg-cyan-300/10 text-cyan-200"}`}>
                  {leadArticle ? (leadArticle.isBreaking ? "Breaking · Editor published" : "Top story · CCN reporting") : leadSignal ? "Incoming signal · unverified" : "Independent signal · newsroom desk"}
                </span>
                <h1 id="top-story-title" className="max-w-3xl text-3xl font-black leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">{heroTitle}</h1>
                <p className="mt-4 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">{heroSummary}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-white/65">
                  {leadArticle?.bylineAgentName ? <span>Counter Culture News · {leadArticle.bylineAgentName}</span> : leadSignal ? <span>{leadSignal.source.name}</span> : <span>Counter Culture News · Independent, investigative, global</span>}
                  {leadSignal && <span className="border border-amber-300/35 px-2 py-1 font-mono text-[9px] font-bold uppercase text-amber-200">Unverified source lead</span>}
                  {leadArticle?.publishedAt && <time dateTime={leadArticle.publishedAt.toISOString()}>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(leadArticle.publishedAt)}</time>}
                </div>
                <Link href={heroHref} target={heroExternal ? "_blank" : undefined} rel={heroExternal ? "noreferrer" : undefined} className="mt-5 w-fit rounded bg-[#e82831] px-5 py-3 text-sm font-black uppercase tracking-wide text-white transition hover:bg-[#c91f28]">
                  {leadArticle ? "Read full report" : leadSignal ? "Open original source" : "Explore the newsroom"} <span aria-hidden>→</span>
                </Link>
              </div>
              {leadSignal && <span className="absolute right-4 top-4 rounded border border-amber-200/50 bg-black/60 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-amber-100">Source-linked lead</span>}
            </section>

            <section className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-4" aria-label="More headlines">
              {newsTiles.length ? newsTiles.map((tile) => (
                <article key={tile.id} className="overflow-hidden rounded-lg border border-white/10 bg-[#111824] transition hover:border-cyan-200/40">
                  <Link href={tile.href} target={tile.external ? "_blank" : undefined} rel={tile.external ? "noreferrer" : undefined} className="block h-full">
                    <div className="relative h-28 bg-[radial-gradient(ellipse_at_70%_40%,rgba(0,211,233,.2),transparent_55%),linear-gradient(135deg,#15212c,#141722)]">
                      {tile.image && <img src={tile.image} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="p-3">
                      <p className="font-mono text-[9px] font-black uppercase tracking-[.15em] text-cyan-300">{categoryLabel(tile.category)}</p>
                      <h2 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-white">{tile.title}</h2>
                      <p className="mt-2 truncate text-[10px] text-white/45">{tile.meta}{tile.external ? " · Unverified lead" : ""}</p>
                    </div>
                  </Link>
                </article>
              )) : ["WORLD", "INVESTIGATIONS", "TECH + AI", "COMMUNITY"].map((label) => (
                <div key={label} className="flex min-h-48 flex-col justify-end rounded-lg border border-white/10 bg-[linear-gradient(145deg,#14202a,#0e121b)] p-4">
                  <p className="font-mono text-[9px] font-black uppercase tracking-[.15em] text-cyan-300">{label}</p>
                  <p className="mt-2 text-xs leading-5 text-white/45">Headlines will appear here as the newsroom connects and reviews its sources.</p>
                </div>
              ))}
            </section>

            <YouTubeFeedTray channels={youtubeSources} videos={youtubeItems.map((item) => ({ id: item.id, title: item.title, url: item.originalUrl, imageUrl: item.imageUrl, publishedAt: item.publishedAt, retrievedAt: item.retrievedAt, source: { name: item.source.name, slug: item.source.slug } }))} />
            <div className="mt-4"><RealityCheckPanel signals={feedItems.slice(0, 8).map((item) => ({ id: item.id, title: item.title, url: item.originalUrl, sourceName: item.source.name, category: item.source.category, retrievedAt: item.retrievedAt.toISOString() }))} checks={publicChecks} sourceCount={feedSources.length} /></div>
          </div>

          <aside className="flex min-w-0 flex-col gap-4">
            <section id="rebel-relay" className="relative overflow-hidden rounded-xl border border-red-400/30 bg-[radial-gradient(ellipse_at_top,rgba(220,38,38,.12),transparent_48%),linear-gradient(145deg,#101720,#0b1018)] p-4 sm:p-5" aria-labelledby="relay-team-title">
              <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.12] [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:24px_24px]" />
              <div className="relative mb-4 flex flex-col items-center border-b border-red-300/15 pb-4 text-center">
                <span aria-hidden className="absolute inset-x-1/4 top-0 h-px bg-gradient-to-r from-transparent via-red-500/70 to-transparent" />
                <p className="font-mono text-[9px] font-black uppercase tracking-[.3em] text-red-300">REBEL RELAY · FORWARD RECON DESK</p><h2 id="relay-team-title" className="relay-display-title mt-2 text-3xl font-black uppercase text-white sm:text-4xl">Six agents. One signal.</h2><p className="mt-1 max-w-sm text-xs text-white/55">Specialist eyes on the lead. Source first. Human editors make the call.</p>
                <span className="absolute right-0 top-0 rounded border border-red-300/30 bg-black/25 px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-wider text-red-200">6 specialists</span>
              </div>
              <div className="relative grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
                {AGENTS.map((agent) => <div key={agent.slug} className="flex min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-[#0b111a]/90 p-2">
                  <AgentAvatar slug={agent.slug} size="sm" />
                  <div className="min-w-0"><p className="text-[10px] font-black text-white">{agent.name}</p><p className="truncate text-[9px] text-white/45">{agent.division}</p></div>
                </div>)}
              </div>
              <div className="relative mt-3 rounded-lg border border-red-300/15 bg-black/20 p-3">
                <div className="mb-2 flex items-center justify-between gap-2"><p className="font-mono text-[9px] font-bold uppercase tracking-[.16em] text-red-200">Current target · source lead</p><span className="font-mono text-[8px] uppercase text-amber-200">Unverified</span></div>
                <h3 className="line-clamp-2 text-xs font-bold leading-5 text-white">{relayLead.title}</h3><p className="mt-1 font-mono text-[9px] uppercase text-white/45">{relayLead.sourceName}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[
                    ["terra", "TERRA", "Field reporting", "Who is directly affected? Seek first-hand community voices and place-based confirmation."],
                    ["ghost", "GHOST", "Records & accountability", "Trace the named actors and decisions to primary records; mark unsupported connections as open leads."],
                    ["root", "ROOT", "Digital & threat analysis", "Check the original technical source, advisory, and timeline before repeating technical claims."],
                    ["echo", "ECHO", "Evidence & media verification", "Trace the original material, compare independent sources, and log contradictions before any classification."],
                    ["oracle", "ORACLE", "Context & timeline", "Build a sourced timeline and historical context; treat patterns as context, not predictions."],
                    ["nyx", "NYX", "Editorial review", "Check attribution, evidence gaps, and right of reply; a human editor owns the final call."],
                  ].map(([slug, name, discipline, angle]) => {
                    const params = new URLSearchParams({ agent: slug, story: relayLead.title, source: relayLead.sourceName });
                    if (relayLead.sourceUrl) params.set("url", relayLead.sourceUrl);
                    const palette = {
                      terra: { panel: "border-emerald-950/80", background: "radial-gradient(ellipse at 0% 0%,rgba(84,91,48,.24),transparent 58%),linear-gradient(135deg,rgba(59,39,26,.62),rgba(13,28,22,.96) 64%,rgba(8,13,18,.98))", accent: "text-emerald-200" },
                      ghost: { panel: "border-red-950/70", background: "radial-gradient(ellipse at 0% 0%,rgba(156,20,43,.26),transparent 60%),linear-gradient(135deg,#1b0e16,#11131b 70%)", accent: "text-red-200" },
                      root: { panel: "border-lime-500/35", background: "linear-gradient(135deg,rgba(3,30,20,.98),rgba(4,23,23,.98) 58%,rgba(6,12,19,.98))", accent: "text-lime-300" },
                      echo: { panel: "border-sky-500/30", background: "radial-gradient(ellipse at 100% 0%,rgba(22,96,171,.25),transparent 60%),linear-gradient(135deg,#0b1828,#0c1521 75%)", accent: "text-sky-300" },
                      oracle: { panel: "border-amber-400/30", background: "radial-gradient(ellipse at 100% 0%,rgba(111,86,171,.23),transparent 58%),linear-gradient(135deg,#171329,#211c26 70%,#151514)", accent: "text-amber-200" },
                      nyx: { panel: "border-violet-500/30", background: "radial-gradient(ellipse at 100% 0%,rgba(112,40,165,.23),transparent 60%),linear-gradient(135deg,#15111f,#111421 75%)", accent: "text-violet-200" },
                    }[slug as "terra" | "ghost" | "root" | "echo" | "oracle" | "nyx"];
                    return <article key={slug} className={`relative overflow-hidden rounded-md border ${palette.panel} bg-[#111a24]/90 p-2.5`} style={{ backgroundImage: palette.background }}>
                      {slug === "root" && <span aria-hidden className="pointer-events-none absolute inset-0 opacity-[.12] [background-image:linear-gradient(rgba(163,230,53,.22)_1px,transparent_1px),linear-gradient(90deg,rgba(163,230,53,.22)_1px,transparent_1px)] [background-size:18px_18px]" />}
                      <div className="relative flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2"><AgentAvatar slug={slug} size="xs" /><span className={`truncate font-mono text-[9px] font-black uppercase tracking-wide ${palette.accent}`}>{name}</span><span className="truncate font-mono text-[8px] uppercase text-white/45">· {discipline}</span></span><Link href={`/agents?${params.toString()}`} className="shrink-0 font-mono text-[8px] font-bold uppercase tracking-wide text-cyan-200 hover:text-white">Ask ↗</Link></div>
                      <p className="relative mt-2 text-[10px] leading-4 text-white/65">{angle}</p>
                    </article>;
                  })}
                </div>
                <p className="mt-2 font-mono text-[8px] uppercase tracking-wider text-white/35">Recon prompts are assignments. Ask an agent for a live response in the newsroom desk.</p>
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-cyan-200/15 bg-[#07131e]">
                <div className="p-4 text-center"><p className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-cyan-300">World Monitor · live intelligence</p><h3 className="mt-1 text-lg font-black uppercase">The world, in the crosshairs.</h3><p className="mx-auto mt-1 max-w-xl text-xs leading-5 text-white/55">Live conflict, earthquake, and weather layers. Map data is provided by World Monitor.</p></div>
                <iframe title="World Monitor live map" src="https://www.worldmonitor.app/embed?layers=conflicts,earthquakes,weather&center=20,0&zoom=1&theme=dark&variant=full" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" className="h-[340px] w-full border-t border-cyan-200/15" />
                <a href="https://www.worldmonitor.app/dashboard?lat=21.5601&lon=-3.3374&zoom=1.68&view=global&timeRange=7d&layers=iranAttacks%2Chotspots%2Cconflicts%2Cbases%2Cnuclear%2Cmilitary%2Cweather%2CcanadaAlerts%2Coutages%2Cnatural%2Cwaterways%2Ceconomic%2Csanctions" target="_blank" rel="noreferrer" className="block border-t border-white/10 px-4 py-2 font-mono text-[9px] uppercase tracking-wider text-cyan-200 hover:text-white">Open full World Monitor dashboard ↗</a>
              </div>
            </section>
          </aside>
        </div>

        <section className="mt-6 overflow-hidden rounded-xl border border-white/15 bg-[#0c121a]" aria-labelledby="incoming-signals-title">
          <div className="flex flex-col items-center gap-2 border-b border-white/10 bg-[#101720] px-4 py-4 text-center sm:px-5">
            <div><p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-cyan-300">REBEL RELAY · signal command board</p><h2 id="incoming-signals-title" className="relay-display-title text-2xl font-black uppercase text-white">Live intelligence desk</h2></div>
            <div className="flex flex-wrap items-center justify-center gap-3"><span className="font-mono text-[9px] uppercase tracking-wider text-emerald-300">{feedSources.length} connected sources</span><Link href="/sources" className="text-[10px] font-bold uppercase tracking-wide text-red-300 hover:underline">Manage feeds ↗</Link></div>
          </div>
          <div className="grid gap-px bg-white/10 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,.8fr)]">
            <section className="bg-[#0e151e] p-4 sm:p-5" aria-labelledby="live-news-title">
              <div className="mb-3 flex items-center justify-between gap-2"><h3 id="live-news-title" className="font-mono text-sm font-black uppercase tracking-[.12em] text-white">⇅ Live news</h3><span className="rounded border border-emerald-300/20 bg-emerald-300/[.06] px-2 py-1 font-mono text-[8px] uppercase text-emerald-200">{feedItems.length ? "Source feed · fresh" : "Waiting for feeds"}</span></div>
              <div className="mb-3 flex flex-wrap gap-1.5">{feedSources.filter((source) => source.feedUrl).map((source) => <a key={source.slug} href={source.feedUrl!} target="_blank" rel="noreferrer" className="rounded border border-white/10 bg-black/20 px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-wide text-white/60 hover:border-cyan-200/30 hover:text-cyan-100">{source.name}</a>)}</div>
              {feedItems.length ? <div className="divide-y divide-white/10">
                {feedItems.slice(0, 8).map((item) => <article key={item.id} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[8px] font-bold uppercase tracking-wide"><span className="text-cyan-200">{item.source.name}</span><span className="text-amber-200">{item.verificationStatus ?? "UNVERIFIED"}</span><time className="text-white/35" dateTime={item.retrievedAt.toISOString()}>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(item.retrievedAt)}</time></div>
                  <a href={item.originalUrl} target="_blank" rel="noreferrer" className="mt-1 block text-xs font-bold leading-5 text-white hover:text-cyan-100">{item.title}</a><p className="mt-1 font-mono text-[8px] uppercase tracking-wider text-white/35">Lead only · not a verified conclusion</p>
                </article>)}
              </div> : <div className="rounded-lg border border-dashed border-white/15 bg-white/[.02] p-6 text-center text-sm text-white/50">No connected feeds are reporting yet. Connect publisher feeds in the newsroom to populate this desk.</div>}
            </section>
            <div className="grid gap-px bg-white/10 sm:grid-cols-2 xl:grid-cols-1">
              <section className="bg-[#101720] p-4 sm:p-5" aria-labelledby="agent-insights-title">
                <div className="mb-3 flex items-center justify-between gap-2"><h3 id="agent-insights-title" className="font-mono text-sm font-black uppercase tracking-[.12em] text-white">◎ AI insights</h3><span className="text-[8px] font-mono uppercase text-cyan-200">agent context</span></div>
                <div className="space-y-2">
                  {[
                    ["terra", "Field reality", "Check who is affected, what can be confirmed on the ground, and whose first-hand account is missing."],
                    ["ghost", "Accountability", "Trace decisions, named actors, and financial records. Keep unsupported connections labeled as leads."],
                    ["root", "Cyber & tech", "Check primary advisories, infrastructure evidence, and timelines before repeating a technical claim."],
                    ["echo", "Media verification", "Trace the original media, compare independent evidence, and note contradictions before classification."],
                    ["oracle", "History & context", "Build the sourced timeline and compare patterns without treating context as a prediction."],
                    ["nyx", "Editorial review", "Review attribution, framing, missing voices, and sourcing. A human editor owns the final call."],
                  ].map(([slug, context, note]) => <article key={slug} className="flex gap-2.5 rounded border border-white/10 bg-black/15 p-2.5"><AgentAvatar slug={slug} size="sm" /><div className="min-w-0"><p className="font-mono text-[8px] font-black uppercase tracking-wider text-cyan-200">{AGENTS.find((agent) => agent.slug === slug)?.name} · {context}</p><p className="mt-1 text-[10px] leading-4 text-white/55">{note}</p></div></article>)}
                </div>
                <p className="mt-2 text-[8px] font-mono uppercase tracking-wide text-white/35">Specialist context · live agent findings appear only after a prompt is run.</p>
              </section>
              <SignalTimeline items={feedItems.map((item) => ({ id: item.id, title: item.title, url: item.originalUrl, retrievedAt: item.retrievedAt.toISOString(), publishedAt: item.publishedAt?.toISOString() ?? null }))} />
            </div>
          </div>
        </section>

        <section className="mt-6 overflow-hidden rounded-xl border border-red-300/20 bg-[#0d131d] shadow-[0_20px_70px_rgba(0,0,0,.22)]" aria-labelledby="briefing-title">
          <div className="grid gap-4 border-b border-white/10 bg-[radial-gradient(ellipse_at_left,rgba(211,31,47,.18),transparent_48%),linear-gradient(105deg,#15121a,#0d131d_70%)] p-5 sm:grid-cols-[180px_1fr_auto] sm:items-center sm:p-6">
            <div className="font-black uppercase leading-[.88] text-white"><span className="block text-[10px] tracking-[.22em] text-red-300">THE PEOPLE’S SIGNAL</span><span className="mt-2 block text-3xl italic">BRIEFING</span></div>
            <div><p className="font-mono text-[9px] font-black uppercase tracking-[.18em] text-cyan-300">Daily news briefing · culture radar</p><h2 id="briefing-title" className="mt-1 text-lg font-black">Reporting with receipts. Reading the room.</h2><p className="mt-1 text-xs leading-5 text-white/60">Jump to live trend and creator destinations. Social posts and search trends are leads; editors check claims before publication.</p></div>
            <Link href="/multimedia" className="w-fit rounded border border-white/20 bg-white/[.03] px-4 py-2 text-xs font-bold text-white transition hover:border-red-300/50 hover:bg-white/[.06]">Watch the newsroom ↗</Link>
          </div>
          <div className="grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-3" aria-label="Culture and trend links">
            {[
              ["TIKTOK · EXPLORE", "Sounds, tags, and clips gaining attention.", "https://www.tiktok.com/explore", "♪", "text-pink-300"],
              ["STREAMERS · LIVE", "Browse live creators and categories on Twitch.", "https://www.twitch.tv/directory/all", "◉", "text-violet-300"],
              ["YOUTUBE · TRENDING", "Creator videos and culture conversations.", "https://www.youtube.com/feed/trending", "▶", "text-red-300"],
              ["GOOGLE TRENDS", "Explore searches gaining momentum in the U.S.", "https://trends.google.com/trending?geo=US", "↗", "text-cyan-300"],
              ["META NEWSROOM", "Official Meta updates across its platforms.", "https://about.fb.com/news/", "◈", "text-blue-300"],
              ["THREADS · CONVERSATION", "Open public conversations on Threads.", "https://www.threads.net/", "＠", "text-white/80"],
            ].map(([title, description, href, icon, accent]) => <a key={title} href={href} target="_blank" rel="noreferrer" className="group flex min-h-[94px] items-start gap-3 bg-[#101823] p-4 transition hover:bg-[#172331]">
              <span aria-hidden className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/10 bg-black/15 font-mono text-lg ${accent}`}>{icon}</span>
              <span><strong className="block font-mono text-[10px] font-black uppercase tracking-[.12em] text-white group-hover:text-cyan-100">{title}<span className="ml-2 text-[9px] text-white/35">↗</span></strong><span className="mt-1 block text-[11px] leading-4 text-white/55">{description}</span></span>
            </a>)}
          </div>
        </section>

        <section className="mt-8" aria-labelledby="newsroom-sections-title">
          <div className="mb-3 flex flex-col items-center border-b border-white/10 pb-2 text-center"><p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-red-300">Pick your lane</p><h2 id="newsroom-sections-title" className="text-lg font-black uppercase">Explore the newsroom</h2><span className="mt-1 font-mono text-[9px] uppercase tracking-wider text-white/35">Counter Culture News · Everywhere</span></div>
          <nav aria-label="Newsroom sections" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {[
            ["NEWS", "Local and international coverage.", "/news", "▤", "paper", "border-red-300/20", "text-red-300"],
            ["INVESTIGATIONS", "In-depth, evidence-based reporting.", "/news?category=RESEARCH", "⌕", "paper", "border-amber-200/20", "text-amber-200"],
            ["MULTI MEDIA", "Documentaries across the screens.", "/multimedia", "▣ ▣", "screen", "border-cyan-200/20", "text-cyan-200"],
            ["R3ALITY CHECK", "Shared fact-checking and evidence workflow.", "/verification", "⌁", "tech", "border-cyan-200/25", "text-cyan-200"],
            ["REBEL RELAY", "Six AI specialists relay the signal.", "/#rebel-relay", "◉", "tech", "border-red-300/25", "text-red-300"],
          ].map(([title, description, href, icon, style, border, accent]) => <Link key={title} href={href} className={`group flex min-h-[112px] items-start gap-3 rounded-lg border ${border} bg-[#101720] p-4 transition hover:-translate-y-0.5 hover:bg-[#151f2b]`}>
            <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded border border-white/10 bg-black/20 font-mono text-xl ${accent}`}>{icon}</span><span><strong className={`block text-xs font-black uppercase tracking-wide text-white group-hover:text-cyan-100 ${style === "paper" ? "font-serif tracking-tight" : style === "screen" ? "font-mono tracking-tight" : "font-sans"}`}>{title}</strong><span className="mt-1 block text-[10px] leading-4 text-white/50">{description}</span><span className={`mt-3 block font-mono text-[8px] font-bold uppercase tracking-[.15em] ${accent}`}>Open section ↗</span></span>
          </Link>)}
          </nav>
        </section>
      </main>
    </div>
  );
}
