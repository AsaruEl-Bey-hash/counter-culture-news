import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { AgentChat } from "./AgentChat";

const ELEMENT_COLORS: Record<string, { accent: string; bg: string; border: string; accentHex: string }> = {
  Earth:        { accent: "text-green-400",  bg: "bg-green-950/30",  border: "border-green-800/40",  accentHex: "#22c55e" },
  Fire:         { accent: "text-red-400",    bg: "bg-red-950/30",    border: "border-red-800/40",    accentHex: "#f43f5e" },
  Life:         { accent: "text-blue-400",   bg: "bg-blue-950/30",   border: "border-blue-800/40",   accentHex: "#3b82f6" },
  Water:        { accent: "text-cyan-400",   bg: "bg-cyan-950/30",   border: "border-cyan-800/40",   accentHex: "#06b6d4" },
  Mind:         { accent: "text-purple-400", bg: "bg-purple-950/30", border: "border-purple-800/40", accentHex: "#a855f7" },
  "Air/Shadow": { accent: "text-yellow-400", bg: "bg-yellow-950/30", border: "border-yellow-800/40", accentHex: "#eab308" },
};

const AGENT_ICONS: Record<string, string> = {
  terra: "🌍", ghost: "🔥", root: "⚡", echo: "💧", oracle: "🔮", nyx: "🌑",
};

export default async function AgentsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true },
  });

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
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between gap-4 mb-5 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white">Agents</h1>
          <p className="text-gray-400 text-sm mt-0.5">
            {agents.length} AI correspondents — REBEL RELAY newsroom
          </p>
        </div>
        {!hasOpenAI && (
          <div className="text-xs text-yellow-400 bg-yellow-950/40 border border-yellow-800/50 px-3 py-2 rounded-lg">
            ⚠ Add <code className="font-mono">OPENAI_API_KEY</code> to .env.local to enable chat
          </div>
        )}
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
            icon: AGENT_ICONS[a.slug] ?? "◈",
            colors: ELEMENT_COLORS[a.element ?? ""] ?? {
              accent: "text-gray-400", bg: "bg-gray-900",
              border: "border-gray-800", accentHex: "#6b7280",
            },
          }))}
          hasOpenAI={hasOpenAI}
        />
      )}
    </div>
  );
}
