import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";

export const metadata = { title: "R3ALITY CHECK | Counter Culture News", description: "How Counter Culture News reviews and verifies claims." };

export default function VerificationPage() {
  return <main className="min-h-screen bg-[#080b11] text-[#e7e9ec]"><PublicHeader /><article className="mx-auto max-w-3xl px-5 py-14 sm:px-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ef252c]">R3ALITY CHECK · verification standards</p><h1 className="mt-3 font-serif text-5xl font-black leading-tight">A signal is a lead. Evidence earns a conclusion.</h1><div className="mt-7 space-y-5 text-base leading-7 text-[#aab3c1]"><p>REBEL RELAY can organize sources and help examine claims. It does not decide what is true. Our verification workflow records what supports a claim, what contradicts it, and what remains unknown.</p><p>Automated analysis is labeled. Human review is required before a verification is treated as an editorial conclusion. Each source keeps its original link and attribution.</p><p>R3ALITY CHECK is the newsroom workspace for logged-in editors. Public verification reports appear with our published reporting after review.</p></div><Link href="/news" className="mt-8 inline-flex bg-[#ef252c] px-5 py-3 text-sm font-bold text-white hover:bg-[#bd1c24]">Browse published reporting →</Link></article></main>;
}
