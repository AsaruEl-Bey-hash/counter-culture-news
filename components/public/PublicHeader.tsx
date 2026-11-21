import Image from "next/image";
import Link from "next/link";

const links = [
  ["News", "/news"],
  ["World", "/news?category=WORLD"],
  ["Investigations", "/news?category=RESEARCH"],
  ["R3ALITY CHECK", "/verification"],
  ["Topics", "/topics"],
  ["Multimedia", "/multimedia"],
];

export function PublicHeader() {
  return (
    <header className="border-b border-white/10 bg-[#05090f] text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 px-5 py-3 sm:px-8">
        <Link href="/" className="group flex items-center justify-center" aria-label="Counter Culture News home">
          <Image src="/counter-culture-news-logo.png" alt="Counter Culture News" width={1280} height={720} priority className="h-auto w-[min(82vw,440px)] object-contain" />
        </Link>
        <nav aria-label="Main navigation" className="flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-bold uppercase tracking-wide text-white/75 sm:gap-x-6 sm:text-sm">
          {links.map(([label, href]) => <Link key={label} href={href} className="whitespace-nowrap transition hover:text-cyan-300">{label}</Link>)}
          <form action="/news" role="search" className="flex items-center rounded border border-white/15 bg-white/5 focus-within:border-cyan-400/60 px-3 py-1">
            <label htmlFor="site-search" className="sr-only">Search reporting</label>
            <input id="site-search" name="q" maxLength={100} placeholder="Search" className="w-20 bg-transparent text-xs outline-none placeholder:text-white/35 sm:w-24" />
            <button aria-label="Search" className="text-base text-cyan-300">⌕</button>
          </form>
          <Link href="/dashboard" className="border border-[#ef252c] bg-[#ef252c] px-4 py-2 text-xs font-black text-white transition hover:bg-transparent">Newsroom ↗</Link>
        </nav>
      </div>
    </header>
  );
}
