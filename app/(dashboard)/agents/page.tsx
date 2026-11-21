import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getActiveMembership } from "@/lib/org";
import { getAgentConfig } from "@/lib/ai/agentConfig";
import { AgentChat } from "@/components/agents/AgentChat";

const ELEMENT_COLORS: Record<string, { accent: string; bg: string; border: string; accentHex: string }> = {
  Earth:        { accent: "text-green-400",  bg: "bg-green-950/30",  border: "border-green-800/40",  accentHex: "#22c55e" },
  Fire:         { accent: "text-red-400",    bg: "bg-red-950/30",    border: "border-red-800/40",    accentHex: "#f43f5e" },
  Life:         { accent: "text-blue-400",   bg: "bg-blue-950/30",   border: "border-blue-800/40",   accentHex: "#3b82f6" },
  Water:        { accent: "text-cyan-400",   bg: "bg-cyan-950/30",   border: "border-cyan-800/40",   accentHex: "#06b6d4" },
  Mind:         { accent: "text-purple-400", bg: "bg-purple-950/30", border: "border-purple-800/40", accentHex: "#a855f7" },
  "Air/Shadow": { accent: "text-yellow-400", bg: "bg-yellow-950/30", border: "border-yellow-800/40", accentHex: "#eab308" },
};

export default async function AgentsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const membership = await getActiveMembership(session.user.id);

  const agents = membership
    ? await db.agent.findMany({
        where: { organizationId: membership.organizationId, isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true, name: true, slug: true, role: true, element: true,
          description: true, skills: true, isActive: true,
          _count: { select: { runs: true } },
        },
      })
    : [];

  const hasOpenAI = !!process.env.OPENAI_API_KEY;

  return (
    <div className="flex h-full min-h-0 flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4 flex-shrink-0">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-400">REBEL RELAY / Intelligence Desk</p>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">Meet the newsroom</h1>
          <p className="mt-1 text-sm text-gray-400">Six distinct specialists. One evidence-first editorial standard.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-gray-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" />
          {agents.length} specialists available
        </div>
      </div>

      {agents.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
          <div className="text-gray-600 text-4xl mb-3">⬡</div>
          <p className="text-gray-400 text-sm">
            No agents found. Run{" "}
            <code className="text-xs bg-gray-800 px-2 py-0.5 rounded text-gray-300">
              npm run db:seed
            </code>{" "}
            to seed the 6 canonical agents.
          </p>
        </div>
      ) : (
        <AgentChat
          agents={agents.map((a) => ({
            ...a,
            icon: "◈",
            codename: getAgentConfig(a.slug)?.codename ?? "Newsroom specialist",
            specialty: getAgentConfig(a.slug)?.specialty ?? a.role ?? "Newsroom specialist",
            voiceName: getAgentConfig(a.slug)?.voiceName ?? null,
            voiceCharacter: getAgentConfig(a.slug)?.voiceCharacter ?? "Voice profile not configured",
            voiceId: getAgentConfig(a.slug)?.voiceId ?? null,
            colors: ELEMENT_COLORS[a.element ?? ""] ?? {
              accent: "text-gray-400", bg: "bg-gray-900",
              border: "border-gray-800", accentHex: "#6b7280",
            },
          }))}
          hasOpenAI={hasOpenAI}
          hasElevenLabs={!!process.env.ELEVENLABS_API_KEY}
          canManageVoices={membership?.role === "OWNER"}
        />
      )}
    </div>
  );
}
