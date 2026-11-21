import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PublicHeader } from "@/components/public/PublicHeader";
import { categoryLabel, safeHttpUrl } from "@/components/public/ArticleCard";
import { AgentByline } from "@/components/agents/AgentByline";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

async function getPublishedArticle(slug: string) {
  const organization = await db.organization.findUnique({ where: { slug: "counter-culture-news" }, select: { id: true } });
  if (!organization) return null;
  return db.article.findFirst({
    where: { organizationId: organization.id, slug, status: "PUBLISHED" },
    select: {
      title: true, slug: true, subtitle: true, summary: true, body: true,
      category: true, tags: true, regions: true, isBreaking: true,
      imageUrl: true, imageCaption: true, sourceUrls: true,
      bylineAgentName: true, publishedAt: true, updatedAt: true,
      readingTimeMin: true, sections: { orderBy: { order: "asc" }, select: { id: true, heading: true, body: true } },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) return { title: "Story not found | Counter Culture News" };
  const imageUrl = safeHttpUrl(article.imageUrl);
  return {
    title: `${article.title} | Counter Culture News`,
    description: article.summary ?? article.subtitle ?? undefined,
    openGraph: { title: article.title, description: article.summary ?? article.subtitle ?? undefined, images: imageUrl ? [imageUrl] : undefined, type: "article" },
  };
}

function ArticleBody({ value }: { value: string }) {
  const blocks = value.trim().split(/\n\s*\n/).filter(Boolean);
  return <div className="space-y-6 font-serif text-lg leading-8 text-[#272621]">
    {blocks.map((block, index) => {
      const trimmed = block.trim();
      if (trimmed.startsWith("### ")) return <h3 key={index} className="pt-3 text-2xl font-bold leading-tight">{trimmed.slice(4)}</h3>;
      if (trimmed.startsWith("## ")) return <h2 key={index} className="pt-4 text-3xl font-bold leading-tight">{trimmed.slice(3)}</h2>;
      if (trimmed.startsWith("> ")) return <blockquote key={index} className="border-l-4 border-[#ef252c] pl-5 text-xl italic text-[#aab3c1]">{trimmed.slice(2)}</blockquote>;
      if (/^[-*] /.test(trimmed)) return <ul key={index} className="list-disc space-y-2 pl-7">{trimmed.split("\n").map((item, itemIndex) => <li key={itemIndex}>{item.replace(/^[-*] /, "")}</li>)}</ul>;
      return <p key={index} className="whitespace-pre-wrap">{trimmed}</p>;
    })}
  </div>;
}

export default async function StoryPage({ params }: Props) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();
  const imageUrl = safeHttpUrl(article.imageUrl);
  const paragraphs = article.sections.length ? article.sections : [{ id: "body", heading: null, body: article.body }];
  const dateText = article.publishedAt ? new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(article.publishedAt) : null;
  const updatedDateText = article.publishedAt && article.updatedAt.getTime() > article.publishedAt.getTime() + 60_000
    ? new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(article.updatedAt)
    : null;

  return (
    <div className="min-h-screen bg-[#080b11] text-[#e7e9ec]">
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-5 py-9 sm:px-8 sm:py-14">
        <Link href="/news" className="text-xs font-bold uppercase tracking-[0.15em] text-[#ef252c]">← All stories</Link>
        <article className="mt-8">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-[#ef252c]">
            {article.isBreaking && <span className="bg-[#ef252c] px-2 py-1 text-white">Breaking</span>}
            <Link href={`/news?category=${encodeURIComponent(article.category)}`}>{categoryLabel(article.category)}</Link>
          </div>
          <h1 className="mt-4 font-serif text-4xl font-black leading-[1.04] tracking-[-0.04em] sm:text-6xl">{article.title}</h1>
          {article.subtitle && <p className="mt-5 font-serif text-xl leading-8 text-[#aab3c1] sm:text-2xl">{article.subtitle}</p>}
          <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 border-y border-[#273247] py-3 text-sm text-[#7c8798]">
            {article.bylineAgentName ? <AgentByline name={article.bylineAgentName} /> : <span>Counter Culture News Staff</span>}
            {dateText && <time dateTime={article.publishedAt!.toISOString()}>Published {dateText}</time>}
            {updatedDateText && <time dateTime={article.updatedAt.toISOString()}>Updated {updatedDateText}</time>}
            {article.readingTimeMin && <span>{article.readingTimeMin} min read</span>}
          </div>
          {imageUrl && <figure className="my-8">
            {/* Article imagery is provided by the newsroom and may use external media hosts. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt={article.imageCaption || ""} className="max-h-[620px] w-full object-cover" />
            {article.imageCaption && <figcaption className="mt-2 text-xs leading-5 text-[#7c8798]">{article.imageCaption}</figcaption>}
          </figure>}
          {article.summary && <p className="mb-8 border-l-4 border-[#ef252c] pl-5 font-serif text-xl font-semibold leading-8">{article.summary}</p>}
          <div className="mx-auto max-w-3xl space-y-8">
            {paragraphs.map((section) => <section key={section.id}>
              {section.heading && <h2 className="mb-4 font-serif text-2xl font-bold">{section.heading}</h2>}
              <ArticleBody value={section.body} />
            </section>)}
          </div>
          {(article.sourceUrls.some((url) => safeHttpUrl(url)) || article.tags.length > 0 || article.regions.length > 0) && <aside className="mt-12 border-t border-[#273247] pt-6">
            <h2 className="font-serif text-xl font-bold">Reporting notes</h2>
            <p className="mt-1 text-xs text-[#7c8798]">Sources and context provided with this article.</p>
            {article.sourceUrls.some((url) => safeHttpUrl(url)) && <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
              {article.sourceUrls.map((url, index) => safeHttpUrl(url) ? <li key={`${url}-${index}`}><a href={safeHttpUrl(url)!} target="_blank" rel="noopener noreferrer" className="break-all text-[#8d2b20] underline">{url}</a></li> : null)}
            </ol>}
            {[...article.regions, ...article.tags].length > 0 && <div className="mt-4 flex flex-wrap gap-2">{[...article.regions, ...article.tags].map((tag, index) => <span key={`${tag}-${index}`} className="border border-[#273247] px-2 py-1 text-xs text-[#aab3c1]">{tag}</span>)}</div>}
          </aside>}
        </article>
      </main>
    </div>
  );
}
