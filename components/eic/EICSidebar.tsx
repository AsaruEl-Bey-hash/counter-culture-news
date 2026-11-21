"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "Command Center", href: "/eic",             icon: "▦", exact: true },
  { label: "Meeting Room",   href: "/eic/meeting",     icon: "◈" },
  { label: "Story Editor",   href: "/eic/stories",     icon: "◉" },
  { label: "Community Tips", href: "/eic/submissions", icon: "✳" },
  { label: "Investigations", href: "/eic/investigations", icon: "⟁" },
  { label: "Agent Management", href: "/eic/agents",    icon: "⬡" },
  { label: "Editorial Direction", href: "/eic/editorial", icon: "◎" },
  { label: "Source Management", href: "/eic/sources",  icon: "⊕" },
  { label: "Activity Log",   href: "/eic/activity",    icon: "◫" },
  { label: "Terminal",       href: "/eic/terminal",    icon: "▸" },
  { label: "System Settings",href: "/eic/settings",    icon: "⚙" },
];

export function EICSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-800">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-red-500 text-xs font-bold tracking-widest uppercase">⬡ EIC</span>
        </div>
        <div className="text-white font-bold text-sm tracking-tight">
          Editor-in-Chief
        </div>
        <div className="text-gray-500 text-xs mt-0.5">Command Center</div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-red-950/40 text-red-300 border border-red-800/40 font-medium"
                  : "text-gray-400 hover:text-white hover:bg-gray-800/50"
              }`}
            >
              <span className="text-base w-5 text-center">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}

        {/* Back to newsroom */}
        <div className="pt-3 mt-2 border-t border-gray-800/60">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-600 hover:text-gray-400 transition-colors"
          >
            <span className="text-base w-5 text-center">←</span>
            Back to Newsroom
          </Link>
        </div>
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-gray-800">
        <div className="text-[10px] text-gray-700 uppercase tracking-widest">
          REBEL RELAY · EIC ACCESS
        </div>
      </div>
    </aside>
  );
}
