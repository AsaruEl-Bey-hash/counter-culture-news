import Link from "next/link";
import { db } from "@/lib/db";
import { PublicHeader } from "@/components/public/PublicHeader";
import { ArticleCard } from "@/components/public/ArticleCard";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ category?: string }> };
const categories = new Set([
  "NEWS", "WORLD", "US_POLITICS", "BUSINESS", "ECONOMY", "TECHNOLOGY", "AI",
  "CYBERSECURITY", "SCIENCE", "RESEARCH", "SOCIAL_MEDIA", "ENTERTAINMENT", "LOCAL",
  "INTERNATIONAL", "GOVERNMENT", "OFFICIAL_STATEMENTS", "PUBLIC_RECORDS", "INDEPENDENT_MEDIA",
]);

export default async function NewsPage({ searchParams }: Props) {
  const { category: requestedCategory } = await searchParams;
  const category = requestedCategory && categories.has(requestedCategory) ? requestedCategory : undefined;
  const organization = await db.organization.findUnique({ where: { slug: "counter-culture-news" }, select: { id: true } });
  const articles = organization ? await db.article.findMany({
    where: {
      organizationId: organization.id,
      status: "PUBLISHED",
      ...(category ? { category: category as never } : {}),
    },
    orderBy: [{ isBreaking: "desc" }, { publishedAt: "desc" }],
    take: 60,
    select: {
      id: true, title: true, slug: true, subtitle: true, summary: true,
      category: true, imageUrl: true, imageCaption: true, isBreaking: true,
      publishedAt: true, bylineAgentName: true, readingTimeMin: true,
    },
  }) : [];

  return (
    <div className="min-h-screen bg-[#f4f1e9] text-[#1b1b19]">
      <PublicHeader />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="mb-8 border-b-2 border-[#1b1b19] pb-5">
          <Link href="/" className="text-xs font-bold uppercase tracking-[0.16em] text-[#a13224]">Counter Culture News</Link>
          <h1 className="mt-2 font-serif text-4xl font-black">{category ? category.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : "Latest reporting"}</h1>
          <p className="mt-2 text-sm text-[#68665e]">Published stories from our newsroom</p>
        </div>
        {articles.length ? (
          <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => <ArticleCard key={article.id} article={article} />)}
          </div>
        ) : (
          <section className="py-16 text-center">
            <h2 className="font-serif text-2xl font-bold">No published stories in this section yet.</h2>
            <p className="mt-2 text-[#68665e]">Stories appear here after editorial approval and publication.</p>
            {category && <Link href="/news" className="mt-5 inline-block font-bold text-[#a13224]">Browse all stories →</Link>}
          </section>
        )}
      </main>
    </div>
  );
}
