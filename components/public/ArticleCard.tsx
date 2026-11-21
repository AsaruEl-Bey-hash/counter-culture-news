import Link from "next/link";
import { AgentByline } from "@/components/agents/AgentByline";

type ArticleCardData = {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  summary: string | null;
  category: string;
  imageUrl: string | null;
  imageCaption?: string | null;
  isBreaking: boolean;
  publishedAt: Date | null;
  bylineAgentName: string | null;
  readingTimeMin: number | null;
};

export function categoryLabel(category: string) {
  return category.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function safeHttpUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function ArticleCard({ article, featured = false }: { article: ArticleCardData; featured?: boolean }) {
  const imageUrl = safeHttpUrl(article.imageUrl);
  return (
    <article className="min-w-0">
      {imageUrl && (
        <Link href={`/news/${article.slug}`} className="mb-5 block overflow-hidden bg-[#ded9ce]">
          {/* Article imagery is provided by the newsroom and may use external media hosts. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt={article.imageCaption || ""} className={`w-full object-cover ${featured ? "aspect-[16/9]" : "aspect-[3/2]"}`} />
        </Link>
      )}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#ef252c]">
        {article.isBreaking && <span className="bg-[#ef252c] px-2 py-1 text-white">Breaking</span>}
        <span>{categoryLabel(article.category)}</span>
      </div>
      <h2 className={`mt-2 font-serif font-bold leading-[1.08] tracking-[-0.025em] ${featured ? "text-4xl sm:text-5xl" : "text-2xl"}`}>
        <Link href={`/news/${article.slug}`} className="hover:text-[#ef252c]">{article.title}</Link>
      </h2>
      {article.subtitle && <p className={`${featured ? "text-xl" : "text-base"} mt-3 font-medium leading-snug text-[#aab3c1]`}>{article.subtitle}</p>}
      {!article.subtitle && article.summary && <p className="mt-3 leading-6 text-[#aab3c1]">{article.summary}</p>}
      <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#7c8798]">
        {article.bylineAgentName ? <AgentByline name={article.bylineAgentName} /> : <span>Counter Culture News Staff</span>}
        {article.publishedAt && <time dateTime={article.publishedAt.toISOString()}>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(article.publishedAt)}</time>}
        {article.readingTimeMin && <span>{article.readingTimeMin} min read</span>}
      </div>
    </article>
  );
}
