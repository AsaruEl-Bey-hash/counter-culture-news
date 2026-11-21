"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "▦",
  },
  {
    label: "Stories",
    href: "/stories",
    icon: "◉",
  },
  {
    label: "News Streams",
    href: "/streams",
    icon: "◈",
  },
  {
    label: "Agents",
    href: "/agents",
    icon: "⬡",
  },
  {
    label: "Teams",
    href: "/teams",
    icon: "◎",
  },
  {
    label: "Tasks",
    href: "/tasks",
    icon: "◫",
  },
  {
    label: "Reality Check",
    href: "/reality-check",
    icon: "⟁",
  },
  {
    label: "Tech & AI",
    href: "/tech",
    icon: "◎",
  },
];

const secondaryNavItems = [
  {
    label: "Public Site",
    href: "/",
    icon: "↗",
  },
  {
    label: "Source Manager",
    href: "/sources",
    icon: "⊕",
  },
  {
    label: "Demo",
    href: "/demo",
    icon: "◆",
  },
];

// EIC entry — shown at bottom, visually distinct
const eicEntry = {
  label: "EIC",
  href: "/eic",
  icon: "⬡",
};

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-800">
        <div className="text-white font-bold text-base tracking-tight">
          Rebel Relay
        </div>
        <div className="text-gray-500 text-xs mt-0.5">Counter Culture News</div>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-gray-800 text-white font-medium"
                  : "text-gray-400 hover:text-white hover:bg-gray-800/50"
              }`}
            >
              <span className="text-base w-5 text-center">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}

        {/* Secondary nav — config/tools */}
        <div className="pt-3 mt-2 border-t border-gray-800/60">
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-gray-600">
            Tools
          </div>
          {secondaryNavItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? "bg-gray-800 text-white font-medium"
                    : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                }`}
              >
                <span className="text-base w-5 text-center">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* EIC entry — secure access */}
      <div className="px-3 pb-3 border-t border-gray-800 pt-3">
        <Link
          href={eicEntry.href}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
            pathname === eicEntry.href || pathname.startsWith(eicEntry.href + "/")
              ? "bg-red-950/40 text-red-300 border border-red-800/40 font-medium"
              : "text-red-800 hover:text-red-400 hover:bg-red-950/20"
          }`}
        >
          <span className="text-base w-5 text-center">{eicEntry.icon}</span>
          {eicEntry.label}
          <span className="ml-auto text-[9px] font-bold uppercase tracking-widest text-red-900">
            EIC
          </span>
        </Link>
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-gray-800">
        <div className="text-xs text-gray-600">v0.2.0 — EIC Phase 1</div>
      </div>
    </aside>
  );
}
