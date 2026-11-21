"use client";

import { signOut } from "next-auth/react";

interface Props {
  userName: string | null;
  userEmail: string;
  demoMode?: boolean;
}

export function EICTopBar({ userName, userEmail, demoMode = false }: Props) {
  return (
    <header className="flex-shrink-0 h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <span className="text-[10px] font-bold tracking-widest uppercase text-red-500">
          ⬡ SECURE — EIC ONLY
        </span>
        <span className="text-gray-700 text-xs">|</span>
        <span className="text-gray-500 text-xs">
          All actions logged
        </span>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <div className="text-xs text-gray-300 font-medium">
            {userName ?? "Editor-in-Chief"}
          </div>
          <div className="text-[10px] text-gray-600">{userEmail}</div>
        </div>
        {demoMode ? (
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500 border border-amber-800 bg-amber-950/40 rounded px-2 py-1">
            Demo mode
          </span>
        ) : (
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="text-xs text-gray-600 hover:text-gray-400 transition-colors px-2 py-1 rounded border border-gray-800 hover:border-gray-700"
          >
            Sign out
          </button>
        )}
      </div>
    </header>
  );
}
