import { requireEIC } from "@/lib/eic/auth";
import Link from "next/link";

export default async function SystemSettingsPage() {
  await requireEIC();

  return (
    <div>
      <div className="mb-6">
        <Link href="/eic" className="text-gray-600 hover:text-gray-400 text-sm mb-4 inline-block">
          ← Command Center
        </Link>
        <h1 className="text-2xl font-bold text-white">System Settings</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          Newsroom-wide configuration and administrative settings
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">Organization</div>
          <div className="text-gray-700 text-sm italic">Settings panel coming in EIC Phase 10</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">Integrations</div>
          <div className="text-gray-700 text-sm italic">Settings panel coming in EIC Phase 10</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">AI Models</div>
          <div className="text-gray-700 text-sm italic">Settings panel coming in EIC Phase 10</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">Voice & TTS</div>
          <div className="text-gray-700 text-sm italic">ElevenLabs voice assignment coming in EIC Phase 6</div>
        </div>
      </div>
    </div>
  );
}
