import Link from "next/link";
import { db } from "@/lib/db";
import { PublicHeader } from "@/components/public/PublicHeader";
import { ArticleCard } from "@/components/public/ArticleCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const organization = await db.organization.findUnique({
    where: { slug: "counter-culture-news" },
    select: { id: true },
  });
  const articles = organization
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
    : [];

  const lead = articles[0];
  const latest = articles.slice(1);

  return (
    <div className="min-h-screen bg-[#f4f1e9] text-[#1b1b19]">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <section className="border-b border-[#c9c4b8] py-8 sm:py-12">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#a13224]">Independent journalism · Los Angeles and beyond</p>
          <h1 className="mt-4 max-w-4xl font-serif text-5xl font-black leading-[0.98] tracking-[-0.045em] sm:text-7xl">
            News with context.<br /><span className="text-[#a13224]">Power under scrutiny.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-[#55534c] sm:text-lg">
            Counter Culture News reports on the forces shaping our communities, technology, and public life. We follow the evidence and show our work.
          </p>
          <Link href="/dashboard" className="mt-7 inline-flex items-center rounded-full bg-[#a13224] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#81251b]">
            Open the newsroom workspace <span aria-hidden="true" className="ml-2">→</span>
          </Link>
        </section>

        {lead ? (
          <section className="grid gap-8 border-b border-[#c9c4b8] py-8 lg:grid-cols-[1.5fr_1fr] lg:py-10">
            <ArticleCard article={lead} featured />
            <div className="flex flex-col justify-center border-t border-[#c9c4b8] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a13224]">The newsroom</p>
              <h2 className="mt-3 font-serif text-3xl font-bold leading-tight">Reporting first. Intelligence in the service of journalism.</h2>
              <p className="mt-4 leading-7 text-[#55534c]">REBEL RELAY supports our editors with research, source monitoring, and evidence review. Editorial decisions and published reporting remain accountable to people.</p>
              <Link href="/about" className="mt-6 w-fit border-b border-[#a13224] pb-1 text-sm font-bold text-[#a13224]">How we work →</Link>
            </div>
          </section>
        ) : (
          <section className="my-8 border-y border-[#c9c4b8] py-16 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a13224]">The newsroom is getting ready</p>
            <h2 className="mx-auto mt-3 max-w-2xl font-serif text-3xl font-bold sm:text-4xl">Our first stories will appear here.</h2>
            <p className="mx-auto mt-3 max-w-lg leading-7 text-[#55534c]">We publish stories after editorial review. Check back soon for reporting from Counter Culture News.</p>
          </section>
        )}

        {latest.length > 0 && (
          <section className="pt-8">
            <div className="mb-6 flex items-end justify-between border-b-2 border-[#1b1b19] pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a13224]">From our newsroom</p>
                <h2 className="mt-1 font-serif text-3xl font-bold">Latest reporting</h2>
              </div>
              <Link href="/news" className="text-sm font-bold text-[#a13224] hover:underline">All stories →</Link>
            </div>
            <div className="grid gap-x-7 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
              {latest.map((article) => <ArticleCard key={article.id} article={article} />)}
            </div>
          </section>
        )}

        <footer className="flex flex-col gap-3 py-8 text-xs text-[#68665e] sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Counter Culture News</span>
          <span>Independent reporting. Transparent methods. Human editorial judgment.</span>
        </footer>
      </main>
    </div>
  );
}
