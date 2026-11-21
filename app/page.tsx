import Link from "next/link";
import { db } from "@/lib/db";
import { PublicHeader } from "@/components/public/PublicHeader";
import { ArticleCard } from "@/components/public/ArticleCard";
import { SignalDesk } from "@/components/public/SignalDesk";
import { WorldSignalMap } from "@/components/public/WorldSignalMap";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const organization = await db.organization.findUnique({
    where: { slug: "counter-culture-news" },
    select: { id: true },
  });
  const [articles, feedItems, feedSources] = await Promise.all([
  organization
    ? await db.article.findMany({
        where: { organizationId: organization.id, status: "PUBLISHED" },
        orderBy: [{ isBreaking: "desc" }, { isPinned: "desc" }, { publishedAt: "desc" }],
        take: 9,
        select: {
          id: true, title: true, slug: true, subtitle: true, summary: true,
          category: true, imageUrl: true, imageCaption: true, isBreaking: true,
          publishedAt: true, bylineAgentName: true, readingTimeMin: true,
        },
      })
    : [],
  organization ? await db.feedItem.findMany({ where: { source: { organizationId: organization.id, isEnabled: true, status: { in: ["LIVE", "CONNECTED"] } } }, orderBy: [{ publishedAt: "desc" }, { retrievedAt: "desc" }], take: 30, select: { id: true, title: true, originalUrl: true, retrievedAt: true, verificationStatus: true, source: { select: { name: true, slug: true, category: true, regions: true } } } }) : [],
  organization ? await db.source.findMany({ where: { organizationId: organization.id, isEnabled: true, status: { in: ["LIVE", "CONNECTED"] } }, orderBy: [{ priority: "desc" }, { name: "asc" }], select: { name: true, slug: true, feedUrl: true } }) : [],
  ]);

  const lead = articles[0];
  const latest = articles.slice(1);

  return (
    <div className="min-h-screen bg-[#060a10] text-[#f5f3eb]">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <section className="relative isolate overflow-hidden border-b border-white/10 py-12 sm:py-20">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-35 [background-image:radial-gradient(#08d9f5_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_right,black,transparent_80%)]" />
          <p className="mb-5 inline-flex border border-cyan-300/30 bg-cyan-300/5 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200">Independent signal · unfiltered reporting</p>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#ff343a]">Independent journalism · Los Angeles and beyond</p>
          <h1 className="mt-4 max-w-4xl font-black uppercase text-5xl leading-[0.9] tracking-[-0.06em] sm:text-7xl">
            News with context.<br /><span className="text-[#ff343a]">Power under scrutiny.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-white/65 sm:text-lg">
            Counter Culture News reports on the forces shaping our communities, technology, and public life. We follow the evidence and show our work.
          </p>
          <Link href="/dashboard" className="mt-7 inline-flex items-center border border-[#ef343a] bg-[#ef343a] px-5 py-3 text-sm font-black uppercase tracking-wide text-white transition hover:bg-transparent">
            Open the newsroom workspace <span aria-hidden="true" className="ml-2">→</span>
          </Link>
        </section>

        <section className="my-6 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <WorldSignalMap sourceCount={new Set(feedItems.map((item) => item.source.slug)).size} />
          <Link href="/verification" className="group flex flex-col justify-between border border-[#ef343a]/40 bg-[#140d12] p-5 transition hover:border-[#ef343a] sm:p-6">
            <div><p className="font-mono text-[10px] font-bold uppercase tracking-[.2em] text-[#ff5960]">Claim check · evidence first</p><h2 className="mt-2 text-2xl font-black uppercase">R3ALITY CHECK</h2><p className="mt-2 text-sm leading-6 text-white/60">A shared mentor workflow for all six agents. Follow the evidence, contradictions, and unresolved questions.</p></div>
            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4"><span className="font-mono text-[9px] uppercase tracking-wide text-white/45">Human editors decide · evidence open to readers</span><span className="text-lg text-[#ff5960] transition group-hover:translate-x-1">↗</span></div>
          </Link>
        </section>
        <SignalDesk sources={feedSources} items={feedItems.map((item) => ({ id: item.id, title: item.title, url: item.originalUrl, retrievedAt: item.retrievedAt.toISOString(), verificationStatus: item.verificationStatus, sourceName: item.source.name, sourceSlug: item.source.slug, category: item.source.category, regions: item.source.regions }))} />

        {lead ? (
          <section className="grid gap-8 border-b border-white/10 py-8 lg:grid-cols-[1.5fr_1fr] lg:py-10">
            <ArticleCard article={lead} featured />
            <div className="flex flex-col justify-center border-t border-white/10 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ff343a]">The newsroom</p>
              <h2 className="mt-3 font-serif text-3xl font-bold leading-tight">Reporting first. Intelligence in the service of journalism.</h2>
              <p className="mt-4 leading-7 text-white/65">REBEL RELAY is our six-agent AI team: each agent relays findings from its specialty. R3ALITY CHECK is their shared mentor and evidence guide. Human editors decide; readers can inspect published evidence and reasoning.</p>
              <Link href="/about" className="mt-6 w-fit border-b border-[#ef343a] pb-1 text-sm font-bold text-[#ff343a]">How we work →</Link>
            </div>
          </section>
        ) : (
          <section className="my-8 border-y border-white/10 bg-white/[0.025] py-16 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ff343a]">The newsroom is getting ready</p>
            <h2 className="mx-auto mt-3 max-w-2xl font-black uppercase text-3xl sm:text-4xl">Our first stories will appear here.</h2>
            <p className="mx-auto mt-3 max-w-lg leading-7 text-white/65">We publish stories after editorial review. Check back soon for reporting from Counter Culture News.</p>
          </section>
        )}

        {latest.length > 0 && (
          <section className="pt-8">
            <div className="mb-6 flex items-end justify-between border-b-2 border-[#ef252c] pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ff343a]">From our newsroom</p>
                <h2 className="mt-1 font-black uppercase text-3xl">Latest reporting</h2>
              </div>
              <Link href="/news" className="text-sm font-bold text-[#ff343a] hover:underline">All stories →</Link>
            </div>
            <div className="grid gap-x-7 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
              {latest.map((article) => <ArticleCard key={article.id} article={article} />)}
            </div>
          </section>
        )}

        <footer className="flex flex-col gap-3 py-8 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Counter Culture News</span>
          <span>Independent reporting. Transparent methods. Human editorial judgment.</span>
        </footer>
      </main>
    </div>
  );
}
