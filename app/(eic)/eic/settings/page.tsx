import { requireEIC } from "@/lib/eic/auth";
import Link from "next/link";
import { VoiceTester } from "@/components/eic/VoiceTester";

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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">Organization</div>
          <div className="text-gray-700 text-sm italic">Settings panel coming in a future phase</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">AI Models</div>
          <div className="text-gray-700 text-sm italic">Model routing config coming in a future phase</div>
        </div>
      </div>

      {/* Voice Testing Panel */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1">
          Voice & TTS — ElevenLabs
        </div>
        <p className="text-gray-600 text-xs mb-4">
          Browse voices, test samples, approve. Then assign a voice ID per agent in{" "}
          <code className="text-gray-500">lib/ai/agentConfig.ts</code>.
        </p>
        <VoiceTester />
      </div>
    </div>
  );
}
