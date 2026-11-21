import { db } from "@/lib/db";
import { PublicHeader } from "@/components/public/PublicHeader";
import { ArticleCard } from "@/components/public/ArticleCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Multimedia | Counter Culture News" };

export default async function MultimediaPage() {
  const organization = await db.organization.findUnique({ where: { slug: "counter-culture-news" }, select: { id: true } });
  const stories = organization ? await db.article.findMany({ where: { organizationId: organization.id, status: "PUBLISHED", imageUrl: { not: null } }, orderBy: { publishedAt: "desc" }, take: 30, select: { id: true, title: true, slug: true, subtitle: true, summary: true, category: true, imageUrl: true, imageCaption: true, isBreaking: true, publishedAt: true, bylineAgentName: true, readingTimeMin: true } }) : [];
  return <main className="min-h-screen bg-[#080b11] text-[#e7e9ec]"><PublicHeader /><section className="mx-auto max-w-7xl px-5 py-10 sm:px-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ef252c]">Visual reporting</p><h1 className="mt-2 border-b-2 border-[#e7e9ec] pb-5 font-serif text-4xl font-black">Multimedia</h1>{stories.length ? <div className="mt-8 grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{stories.map((story) => <ArticleCard key={story.id} article={story} />)}</div> : <p className="py-16 text-center text-[#7c8798]">No published stories with media are available yet.</p>}</section></main>;
}
