"use client";

import { signOut } from "next-auth/react";
import type { Session } from "next-auth";

export function TopBar({
  user,
  demoMode = false,
}: {
  user: Session["user"];
  demoMode?: boolean;
}) {
  return (
    <header className="h-14 flex-shrink-0 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6">
      <div>
        {demoMode && (
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500 border border-amber-800 bg-amber-950/40 rounded px-2 py-1">
            Demo mode — auth disabled
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-400">{user?.email}</span>
        {!demoMode && (
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="text-sm text-gray-500 hover:text-white transition-colors"
          >
            Sign out
          </button>
        )}
      </div>
    </header>
  );
}
