/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { db } from "@/lib/db";
import { AGENTS } from "@/lib/ai/agentConfig";
import { AgentAvatar } from "@/components/agents/AgentAvatar";
import { PublicHeader } from "@/components/public/PublicHeader";
import { categoryLabel, safeHttpUrl } from "@/components/public/ArticleCard";
import { RealityCheckPanel } from "@/components/public/RealityCheckPanel";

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
          select: { name: true, slug: true, feedUrl: true },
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

            <div className="mt-4"><RealityCheckPanel signals={feedItems.slice(0, 8).map((item) => ({ id: item.id, title: item.title, url: item.originalUrl, sourceName: item.source.name, category: item.source.category, retrievedAt: item.retrievedAt.toISOString() }))} checks={publicChecks} sourceCount={feedSources.length} /></div>
          </div>

          <aside className="flex min-w-0 flex-col gap-4">
            <section id="rebel-relay" className="rounded-xl border border-white/15 bg-[#101720] p-4 sm:p-5" aria-labelledby="relay-team-title">
              <div className="flex items-start justify-between gap-3">
                <div><p className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-red-300">REBEL RELAY · AI NEWSROOM TEAM</p><h2 id="relay-team-title" className="mt-1 text-xl font-black uppercase">Six agents. One signal.</h2><p className="mt-1 text-xs text-white/50">Specialists relay source leads for human review.</p></div>
                <span className="rounded border border-red-300/30 px-2 py-1 font-mono text-[9px] uppercase text-red-200">6 agents</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3">
                {AGENTS.map((agent) => <div key={agent.slug} className="flex min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-black/15 p-2">
                  <AgentAvatar slug={agent.slug} size="sm" />
                  <div className="min-w-0"><p className="text-[10px] font-black text-white">{agent.name}</p><p className="truncate text-[9px] text-white/45">{agent.division}</p></div>
                </div>)}
              </div>
              <div className="mt-4 overflow-hidden rounded-lg border border-cyan-200/15 bg-[#07131e]">
                <div className="p-4"><p className="font-mono text-[9px] font-bold uppercase tracking-[.18em] text-cyan-300">World Monitor · live intelligence</p><h3 className="mt-1 text-lg font-black uppercase">The world, in the crosshairs.</h3><p className="mt-1 text-xs leading-5 text-white/55">Live conflict, earthquake, and weather layers. Map data is provided by World Monitor.</p></div>
                <iframe title="World Monitor live map" src="https://www.worldmonitor.app/embed?layers=conflicts,earthquakes,weather&center=20,0&zoom=1&theme=dark&variant=full" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" className="h-[340px] w-full border-t border-cyan-200/15" />
                <a href="https://www.worldmonitor.app/" target="_blank" rel="noreferrer" className="block border-t border-white/10 px-4 py-2 font-mono text-[9px] uppercase tracking-wider text-cyan-200 hover:text-white">Explore World Monitor ↗</a>
              </div>
            </section>
          </aside>
        </div>

        <section className="mt-6" aria-labelledby="incoming-signals-title">
          <div className="mb-3 flex items-end justify-between gap-4 border-b border-red-500/60 pb-2">
            <div><p className="font-mono text-[9px] font-bold uppercase tracking-[.2em] text-cyan-300">Live publisher feeds · source-linked</p><h2 id="incoming-signals-title" className="text-xl font-black uppercase">Incoming signals</h2></div>
            <Link href="/sources" className="text-[10px] font-bold uppercase tracking-wide text-red-300 hover:underline">Manage feeds ↗</Link>
          </div>
          {feedItems.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {feedItems.slice(0, 6).map((item) => <article key={item.id} className="rounded-lg border border-white/10 bg-[#101720] p-4">
              <div className="flex items-center justify-between gap-2 font-mono text-[9px] font-bold uppercase tracking-wide"><span className="text-cyan-300">{categoryLabel(item.source.category)}</span><span className="text-amber-200">{item.verificationStatus ?? "UNVERIFIED"}</span></div>
              <h3 className="mt-2 text-sm font-bold leading-snug"><a href={item.originalUrl} target="_blank" rel="noreferrer" className="hover:text-cyan-200">{item.title}</a></h3>
              <p className="mt-2 text-[10px] text-white/50">{item.source.name} · {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(item.retrievedAt)}</p>
              <p className="mt-2 text-[9px] font-mono uppercase tracking-wider text-white/35">Lead only · not a verified conclusion</p>
            </article>)}
          </div> : <div className="rounded-lg border border-dashed border-white/15 bg-white/[.02] p-6 text-center text-sm text-white/50">No connected feeds are reporting yet. Connect publisher feeds in the newsroom to populate this desk.</div>}
        </section>

        <section className="mt-6 grid gap-4 rounded-xl border border-white/15 bg-[linear-gradient(105deg,#2b0f18,#121824_65%,#10141d)] p-5 sm:grid-cols-[180px_1fr_auto] sm:items-center sm:p-6">
          <div className="font-black uppercase leading-[.88] text-white"><span className="block text-sm tracking-[.2em] text-red-300">THE PEOPLE’S</span><span className="mt-1 block text-3xl italic">SIGNAL</span></div>
          <div><p className="font-mono text-[9px] font-black uppercase tracking-[.18em] text-red-300">Daily news briefing</p><h2 className="mt-1 text-lg font-black">Reporting with receipts.</h2><p className="mt-1 text-xs leading-5 text-white/60">Follow editor-published stories, source-linked leads, and the evidence behind each call.</p></div>
          <Link href="/multimedia" className="w-fit rounded border border-white/25 px-4 py-2 text-xs font-bold text-white hover:border-white/60">Explore multimedia ↗</Link>
        </section>

        <nav aria-label="Newsroom sections" className="mt-8 grid rounded-xl bg-[#eef0f4] text-[#111722] sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["NEWS", "Local and international coverage.", "/news", "▤", "paper"],
            ["INVESTIGATIONS", "In-depth, evidence-based reporting.", "/news?category=RESEARCH", "⌕", "paper"],
            ["MULTI MEDIA", "Documentaries across the screens.", "/multimedia", "▣ ▣", "screen"],
            ["R3ALITY CHECK", "Shared fact-checking and evidence workflow.", "/verification", "⌁", "tech"],
            ["REBEL RELAY", "Six AI specialists relay the signal.", "/#rebel-relay", "◉", "tech"],
          ].map(([title, description, href, icon, style]) => <Link key={title} href={href} className="flex items-start gap-3 border-b border-[#cfd3da] p-4 transition hover:bg-white sm:border-r sm:last:border-r-0 lg:border-b-0">
            <span aria-hidden className="text-2xl text-[#101722]">{icon}</span><span><strong className={`block text-xs font-black uppercase ${style === "paper" ? "font-serif tracking-tight" : style === "screen" ? "font-mono tracking-tight" : ""}`}>{title}</strong><span className="mt-1 block text-[10px] leading-4 text-[#495363]">{description}</span></span>
          </Link>)}
        </nav>
      </main>
    </div>
  );
}
