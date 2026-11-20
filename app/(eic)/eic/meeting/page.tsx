import { requireEIC } from "@/lib/eic/auth";
import Link from "next/link";

export default async function MeetingRoomPage() {
  await requireEIC();

  return (
    <div>
      <div className="mb-6">
        <Link href="/eic" className="text-gray-600 hover:text-gray-400 text-sm mb-4 inline-block">
          ← Command Center
        </Link>
        <div className="text-[10px] font-bold text-red-500 tracking-widest uppercase mb-2">
          ⬡ REBEL RELAY — MEETING ROOM
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">Meeting Room</h1>
        <p className="text-gray-500 text-sm mt-1">
          Cinematic intelligence briefing — cinematic agent roundtable coming in EIC Phase 3
        </p>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
        <div className="text-6xl mb-4">◈</div>
        <div className="text-white font-bold text-xl mb-2">Intelligence Briefing Room</div>
        <div className="text-gray-500 text-sm max-w-md mx-auto">
          The cinematic hexagonal agent layout with status rings, active speaker glow, and
          multi-agent roundtable orchestration is coming in EIC Phase 3.
        </div>
        <div className="mt-6 flex justify-center gap-3">
          {["TERRA", "GHOST", "ROOT", "ECHO", "ORACLE", "NYX"].map((name) => (
            <div
              key={name}
              className="w-12 h-12 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-xs font-bold text-gray-500"
            >
              {name.slice(0, 2)}
            </div>
          ))}
        </div>
        <div className="mt-4 text-[10px] text-gray-700 uppercase tracking-widest">
          Agents standing by
        </div>
      </div>
    </div>
  );
}
