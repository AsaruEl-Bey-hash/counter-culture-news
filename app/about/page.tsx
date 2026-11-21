import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";

export const metadata = {
  title: "About | Counter Culture News",
  description: "Our editorial approach and how REBEL RELAY supports Counter Culture News.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#f4f1e9] text-[#1b1b19]">
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a13224]">About the newsroom</p>
        <h1 className="mt-3 max-w-3xl font-serif text-5xl font-black leading-[1.02] tracking-[-0.04em] sm:text-6xl">Independent reporting, built around evidence.</h1>
        <div className="mt-8 max-w-3xl space-y-6 font-serif text-lg leading-8 text-[#373630]">
          <p>Counter Culture News is an independent media outlet focused on reporting, investigations, analysis, and the public issues shaping our communities.</p>
          <p>REBEL RELAY is the newsroom’s internal research and intelligence system. It helps staff monitor sources, organize leads, and examine claims. It supports editorial work; it does not replace reporting or make final decisions about what is true.</p>
          <p>Published stories are presented as the work of the newsroom. Automated assistance is not a substitute for human review, source attribution, and editorial accountability.</p>
        </div>
        <Link href="/news" className="mt-9 inline-block bg-[#a13224] px-5 py-3 text-sm font-bold text-white hover:bg-[#81271d]">Read our reporting →</Link>
      </main>
    </div>
  );
}
