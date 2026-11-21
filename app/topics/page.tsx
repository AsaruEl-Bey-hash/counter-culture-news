import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";

const topics = ["WORLD", "US_POLITICS", "BUSINESS", "ECONOMY", "TECHNOLOGY", "AI", "CYBERSECURITY", "SCIENCE", "RESEARCH", "LOCAL", "INTERNATIONAL", "GOVERNMENT", "PUBLIC_RECORDS", "INDEPENDENT_MEDIA"];
export const metadata = { title: "Topics | Counter Culture News" };

export default function TopicsPage() {
  return <main className="min-h-screen bg-[#080b11] text-[#e7e9ec]"><PublicHeader /><section className="mx-auto max-w-6xl px-5 py-14 sm:px-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ef252c]">Coverage guide</p><h1 className="mt-3 font-serif text-5xl font-black">Topics</h1><p className="mt-3 max-w-xl leading-7 text-[#aab3c1]">Explore reporting by subject. A topic opens published stories only; empty sections stay empty until reporting is ready.</p><div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{topics.map((topic) => <Link key={topic} href={`/news?category=${topic}`} className="flex items-center justify-between border border-[#d8d4c9] bg-[#eeebe2] p-4 text-sm font-bold transition hover:border-[#ef252c]"><span>{topic.replaceAll("_", " ").toLowerCase().replace(/\b\w/g,(letter)=>letter.toUpperCase())}</span><span className="text-[#ef252c]">→</span></Link>)}</div></section></main>;
}
