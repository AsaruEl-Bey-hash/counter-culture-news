"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";

const SECTION_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  stories: "Stories",
  streams: "News Streams",
  agents: "Newsroom Operatives",
  teams: "Teams",
  tasks: "Tasks",
  "reality-check": "R3ALITY CHECK",
  tech: "Tech & AI",
  sources: "Source Manager",
  demo: "Demo",
};

function sectionFor(pathname: string) {
  const segment = pathname.split("/").filter(Boolean)[0] ?? "dashboard";
  return SECTION_LABELS[segment] ?? "Workspace";
}

export function TopBar({
  user,
  demoMode = false,
}: {
  user: Session["user"];
  demoMode?: boolean;
}) {
  const pathname = usePathname();
  const section = sectionFor(pathname);
  const displayName = user?.name ?? "Editor-in-Chief";
  const initial = (displayName || user?.email || "R").trim().charAt(0).toUpperCase();

  return (
    <header className="flex h-14 flex-shrink-0 items-center justify-between border-b border-[#1c2535] bg-[#0a0e15]/85 px-5 backdrop-blur">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          href="/dashboard"
          className="hidden font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-gray-700 transition-colors hover:text-gray-500 sm:block"
        >
          REBEL RELAY · AI AGENT TEAM
        </Link>
        <span className="hidden text-gray-800 sm:block" aria-hidden>
          /
        </span>
        <span className="truncate text-[13px] font-semibold text-gray-300">{section}</span>
        {demoMode && (
          <span className="rounded border border-amber-800/50 bg-amber-950/30 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-amber-500">
            Demo mode
          </span>
        )}
      </div>

      <div className="flex items-center gap-4">
        <span className="hidden items-center gap-1.5 rounded-full border border-[#22304a] bg-[#0d121b] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-gray-500 md:inline-flex">
          <span className="h-1 w-1 rounded-full bg-cyan-600" aria-hidden />
          Text + voice
        </span>

        <div className="flex items-center gap-2.5">
          <div className="hidden text-right sm:block">
            <div className="text-xs font-medium leading-tight text-gray-300">{displayName}</div>
            <div className="max-w-[180px] truncate font-mono text-[9px] text-gray-600">
              {user?.email}
            </div>
          </div>
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-700 bg-gray-800 text-[10px] font-bold text-gray-300">
            {initial}
          </span>
        </div>

        {!demoMode && (
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="rounded border border-gray-800 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-600 transition-colors hover:border-gray-700 hover:text-gray-300"
          >
            Sign out
          </button>
        )}
      </div>
    </header>
  );
}
