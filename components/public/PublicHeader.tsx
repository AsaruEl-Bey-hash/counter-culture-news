import Link from "next/link";

const links = [
  ["Home", "/"],
  ["News", "/news"],
  ["Investigations", "/news?category=RESEARCH"],
  ["Documentaries", "/multimedia"],
  ["R3ALITY CHECK", "/verification"],
  ["REBEL RELAY", "/#rebel-relay"],
  ["About", "/about"],
];

export function PublicHeader() {
  return (
    <header className="border-b border-white/10 bg-[#070a10] text-white">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-3 sm:px-6 lg:flex-nowrap lg:px-7">
        <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5" aria-label="Counter Culture News home">
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-[15px] font-black italic leading-tight tracking-[-.04em] sm:text-lg">COUNTERCULTURE <span className="bg-[#e32630] px-1 text-white">NEWS</span></span>
            <span className="mt-0.5 block whitespace-nowrap text-[9px] tracking-wide text-white/60 sm:text-[10px]">Independent · Investigative · Global</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="order-3 flex w-full items-center gap-5 overflow-x-auto whitespace-nowrap border-t border-white/10 pt-2 text-[10px] font-semibold text-white/80 sm:gap-6 sm:text-xs lg:order-none lg:w-auto lg:border-0 lg:pt-0 lg:text-[11px] xl:text-xs">
          {links.map(([label, href], index) => <Link key={label} href={href} className={`border-b-2 border-transparent py-1 transition hover:border-[#ef343a] hover:text-white ${index === 0 ? "border-[#ef343a] text-[#ff5960]" : ""}`}>{label}</Link>)}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3 lg:ml-0">
          <form action="/news" role="search" className="hidden items-center border-b border-white/25 focus-within:border-cyan-300 sm:flex">
            <label htmlFor="site-search" className="sr-only">Search reporting</label>
            <input id="site-search" name="q" maxLength={100} placeholder="Search" className="w-20 bg-transparent px-1 py-1.5 text-xs outline-none placeholder:text-white/45 lg:w-24" />
            <button aria-label="Search" className="px-1 text-base text-white/75">⌕</button>
          </form>
          <Link href="/multimedia" className="rounded bg-[#d91e29] px-3 py-2 text-[10px] font-black uppercase tracking-wide text-white transition hover:bg-[#f02d37] sm:px-4 sm:text-xs">Watch ↗</Link>
        </div>
      </div>
    </header>
  );
}
