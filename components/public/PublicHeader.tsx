import Link from "next/link";

const links = [
  ["Latest", "/news"],
  ["Investigations", "/news?category=RESEARCH"],
  ["About", "/about"],
  ["Submit a tip", "/submit"],
  ["Newsroom", "/dashboard"],
];

export function PublicHeader() {
  return (
    <header className="border-b border-[#1b1b19] bg-[#f4f1e9]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-5 sm:px-8 md:flex-row md:items-center md:justify-between">
        <Link href="/" className="group w-fit" aria-label="Counter Culture News home">
          <span className="block font-serif text-2xl font-black leading-none tracking-[-0.05em] sm:text-3xl">COUNTER CULTURE</span>
          <span className="mt-1 block text-[10px] font-bold uppercase tracking-[0.32em] text-[#a13224]">News · Independent by design</span>
        </Link>
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-[#373630]">
          {links.map(([label, href]) => <Link key={label} href={href} className={href === "/dashboard" ? "rounded-full bg-[#a13224] px-4 py-2 text-white transition hover:bg-[#81251b]" : "hover:text-[#a13224]"}>{label}</Link>)}
        </nav>
      </div>
    </header>
  );
}
