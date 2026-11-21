"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navGroups = [
  {
    label: "Newsroom",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: "▦" },
      { label: "Stories", href: "/stories", icon: "◉" },
      { label: "News Streams", href: "/streams", icon: "◈" },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Agents", href: "/agents", icon: "⬡" },
      { label: "Teams", href: "/teams", icon: "◎" },
      { label: "Tasks", href: "/tasks", icon: "◫" },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { label: "R3ALITY CHECK", href: "/reality-check", icon: "⟁" },
      { label: "Tech & AI", href: "/tech", icon: "⌁" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Source Manager", href: "/sources", icon: "⊕" },
      { label: "Demo", href: "/demo", icon: "◆" },
    ],
  },
  { label: "Publication", items: [{ label: "Public Site", href: "/", icon: "↗" }] },
];

const eicEntry = { label: "Command Center", href: "/eic", icon: "⬡" };

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-56 flex-shrink-0 flex-col border-r border-[#1c2535] bg-[#0a0e15]/95 backdrop-blur">
      {/* Identity */}
      <div className="border-b border-[#1c2535] px-4 py-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-red-800/60 bg-red-950/40 font-mono text-[11px] font-black tracking-tight text-red-400">
            RR
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-black tracking-[0.08em] text-white">
              REBEL RELAY
            </span>
            <span className="block whitespace-nowrap text-[8px] font-bold uppercase tracking-[0.08em] text-red-500/80">
              AI TEAM · RELAY THE SIGNAL
            </span>
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3">
        {navGroups.map((group, groupIndex) => (
          <div key={group.label} className={groupIndex > 0 ? "mt-4" : ""}>
            <div className="px-2 pb-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-gray-700">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`group flex items-center gap-2.5 rounded-md border-l-2 px-2.5 py-[7px] text-[13px] transition-colors ${
                      isActive
                        ? "border-red-500 bg-red-950/25 font-medium text-white"
                        : "border-transparent text-gray-500 hover:bg-white/[0.03] hover:text-gray-200"
                    }`}
                  >
                    <span
                      className={`w-4 text-center text-sm ${
                        isActive ? "text-red-400" : "text-gray-700 group-hover:text-gray-500"
                      }`}
                      aria-hidden
                    >
                      {item.icon}
                    </span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* EIC entry */}
      <div className="border-t border-[#1c2535] px-2.5 py-3">
        <Link
          href={eicEntry.href}
          className={`flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-[13px] transition-colors ${
            pathname === eicEntry.href || pathname.startsWith(eicEntry.href + "/")
              ? "border-red-800/60 bg-red-950/40 font-medium text-red-200"
              : "border-red-950 bg-red-950/10 text-red-500/80 hover:border-red-900 hover:text-red-300"
          }`}
        >
          <span className="w-4 text-center text-sm text-red-500" aria-hidden>
            {eicEntry.icon}
          </span>
          <span className="flex-1">{eicEntry.label}</span>
          <span className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-red-700">
            EIC
          </span>
        </Link>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[#1c2535] px-4 py-2.5">
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-gray-700">
          v0.3 · newsroom
        </span>
        <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.14em] text-emerald-700">
          <span className="rr-live-dot h-1 w-1 rounded-full bg-emerald-600" />
          ready
        </span>
      </div>
    </aside>
  );
}
