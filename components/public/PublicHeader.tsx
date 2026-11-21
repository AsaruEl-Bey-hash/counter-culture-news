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
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-3 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <Link href="/" className="group flex w-fit items-center gap-3" aria-label="Counter Culture News home">
          <Image src="/counter-culture-news-logo.png" alt="Counter Culture News" width={1280} height={720} priority className="h-[58px] w-[112px] object-cover object-[center_58%] sm:h-[68px] sm:w-[132px]" />
          <span className="hidden border-l border-white/15 pl-3 sm:block">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">Independent signal</span>
            <span className="mt-1 block text-[10px] text-white/45">LA · Everywhere</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold uppercase tracking-wide text-white/75 sm:text-sm">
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
