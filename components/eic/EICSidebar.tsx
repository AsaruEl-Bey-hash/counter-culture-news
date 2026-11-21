"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "Command Center", href: "/eic", icon: "▦", exact: true },
  { label: "Meeting Room", href: "/eic/meeting", icon: "◈" },
  { label: "Story Editor", href: "/eic/stories", icon: "◉" },
  { label: "Community Tips", href: "/eic/submissions", icon: "✳" },
  { label: "Investigations", href: "/eic/investigations", icon: "⟁" },
  { label: "Agent Management", href: "/eic/agents", icon: "⬡" },
  { label: "Editorial Direction", href: "/eic/editorial", icon: "◎" },
  { label: "Source Management", href: "/eic/sources", icon: "⊕" },
  { label: "Activity Log", href: "/eic/activity", icon: "◫" },
  { label: "Terminal", href: "/eic/terminal", icon: "▸" },
  { label: "System Settings", href: "/eic/settings", icon: "⚙" },
];

export function EICSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-60 flex-shrink-0 flex-col border-r border-[#1c2535] bg-[#0a0e15]/95 backdrop-blur">
      {/* Identity */}
      <div className="border-b border-[#1c2535] px-4 py-4">
        <Link href="/eic" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-red-800/60 bg-red-950/40 font-mono text-[10px] font-black text-red-400">
            RR
          </span>
          <span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-red-500">
              EIC · Secure
            </span>
            <span className="block text-sm font-bold tracking-tight text-white">
              Command Center
            </span>
          </span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3">
        <div className="px-2 pb-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-gray-700">
          Operations
        </div>
        <div className="space-y-0.5">
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + "/");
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

        <div className="mt-4 border-t border-[#1c2535] pt-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-gray-600 transition-colors hover:bg-white/[0.03] hover:text-gray-400"
          >
            <span className="w-4 text-center text-sm" aria-hidden>
              ←
            </span>
            Back to Newsroom
          </Link>
        </div>
      </nav>

      {/* Footer */}
      <div className="border-t border-[#1c2535] px-4 py-3">
        <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-gray-700">
          REBEL RELAY · AI AGENT TEAM
        </div>
        <div className="mt-1 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-amber-700">
          <span className="rr-live-dot h-1 w-1 rounded-full bg-amber-500" />
          Actions logged
        </div>
      </div>
    </aside>
  );
}
