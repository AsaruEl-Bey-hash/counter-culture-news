import Link from "next/link";
import { Suspense } from "react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { AgentChat } from "@/components/agents/AgentChat";
import { AGENTS } from "@/lib/ai/agentConfig";

const colors: Record<string, { accent: string; bg: string; border: string; accentHex: string }> = {
  terra: { accent: "text-emerald-300", bg: "bg-emerald-950/30", border: "border-emerald-700/50", accentHex: "#6ed5a2" },
  ghost: { accent: "text-orange-300", bg: "bg-orange-950/30", border: "border-orange-700/50", accentHex: "#e99b74" },
  root: { accent: "text-sky-300", bg: "bg-sky-950/30", border: "border-sky-700/50", accentHex: "#72c9ed" },
  echo: { accent: "text-cyan-300", bg: "bg-cyan-950/30", border: "border-cyan-700/50", accentHex: "#67d8d1" },
  oracle: { accent: "text-violet-300", bg: "bg-violet-950/30", border: "border-violet-700/50", accentHex: "#c09bef" },
  nyx: { accent: "text-amber-200", bg: "bg-amber-950/30", border: "border-amber-700/50", accentHex: "#ddc47b" },
};

export default function AgentInterfacePreview() {
  const agents = AGENTS.map((agent) => ({
    id: agent.slug,
    name: agent.name,
    slug: agent.slug,
    role: agent.role,
    element: null,
    codename: agent.codename,
    specialty: agent.specialty,
    voiceName: agent.voiceName,
    voiceCharacter: agent.voiceCharacter,
    voiceId: agent.voiceId,
    description: agent.description,
    skills: [agent.specialty],
    isActive: true,
    icon: "◈",
    colors: colors[agent.slug],
    _count: { runs: 0 },
  }));

  return (
    <div className="min-h-screen bg-[#0b0e10] text-white">
      <PublicHeader />
      <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-8 sm:py-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" /> Product design preview
            </div>
            <h1 className="font-serif text-3xl font-bold tracking-tight sm:text-4xl">The Agent Desk</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">A first look at the refreshed six-agent workspace, visual identities, and voice personalities.</p>
          </div>
          <Link href="/demo" className="text-xs font-semibold text-gray-400 hover:text-white">Back to prototype →</Link>
        </div>
        <section className="min-h-[650px] rounded-[2rem] border border-white/[0.08] bg-[#0e1214] p-4 sm:p-6">
          <Suspense fallback={<div className="min-h-96 animate-pulse rounded-2xl bg-white/[0.03]" />}>
            <AgentChat agents={agents} hasOpenAI hasElevenLabs={false} previewMode />
          </Suspense>
        </section>
        <p className="mx-1 mt-3 text-[10px] leading-5 text-gray-600">Voice labels show the current configured profile names and character descriptions. This screen is a visual preview; sample messages are illustrative, and voice playback still depends on the newsroom’s ElevenLabs configuration.</p>
      </main>
    </div>
  );
}
