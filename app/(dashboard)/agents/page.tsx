import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

const ELEMENT_COLORS: Record<string, { accent: string; bg: string; border: string }> = {
  Earth:        { accent: "text-green-400",  bg: "bg-green-950/30",  border: "border-green-800/40" },
  Fire:         { accent: "text-red-400",    bg: "bg-red-950/30",    border: "border-red-800/40" },
  Life:         { accent: "text-blue-400",   bg: "bg-blue-950/30",   border: "border-blue-800/40" },
  Water:        { accent: "text-cyan-400",   bg: "bg-cyan-950/30",   border: "border-cyan-800/40" },
  Mind:         { accent: "text-purple-400", bg: "bg-purple-950/30", border: "border-purple-800/40" },
  "Air/Shadow": { accent: "text-yellow-400", bg: "bg-yellow-950/30", border: "border-yellow-800/40" },
};

const AGENT_ICONS: Record<string, string> = {
  terra: "🌍",
  ghost: "🔥",
  root: "⚡",
  echo: "💧",
  oracle: "🔮",
  nyx: "🌑",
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
        where: { organizationId: membership.organizationId },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          slug: true,
          role: true,
          element: true,
          description: true,
          personality: true,
          skills: true,
          tools: true,
          isActive: true,
          _count: { select: { runs: true, taskAssignments: true } },
        },
      })
    : [];

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Agents</h1>
            <p className="text-gray-400 text-sm mt-1">
              {agents.length} AI correspondents — REBEL RELAY newsroom
            </p>
          </div>
          <div className="text-xs text-gray-600 bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-lg">
            Agent chat — Phase 4A
          </div>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {agents.map((agent) => {
            const colors =
              ELEMENT_COLORS[agent.element ?? ""] ?? {
                accent: "text-gray-400",
                bg: "bg-gray-900",
                border: "border-gray-800",
              };
            const icon = AGENT_ICONS[agent.slug] ?? "◈";

            return (
              <div
                key={agent.id}
                className={`${colors.bg} border ${colors.border} rounded-xl p-5 relative overflow-hidden`}
              >
                {/* Active indicator bar */}
                <div
                  className={`absolute top-0 left-0 right-0 h-0.5 ${colors.accent.replace("text-", "bg-")}`}
                />

                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="text-3xl">{icon}</div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded border ${
                        agent.isActive
                          ? `${colors.bg} ${colors.accent} ${colors.border}`
                          : "bg-gray-800 text-gray-500 border-gray-700"
                      }`}
                    >
                      {agent.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <div
                  className={`text-base font-bold mb-0.5 ${colors.accent}`}
                >
                  {agent.name}
                </div>
                {agent.element && (
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-gray-500 mb-2">
                    {agent.element} · {agent.role}
                  </div>
                )}

                {agent.description && (
                  <p className="text-xs text-gray-400 leading-relaxed mb-3 line-clamp-3">
                    {agent.description}
                  </p>
                )}

                {/* Skills */}
                {agent.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {agent.skills.slice(0, 4).map((skill) => (
                      <span
                        key={skill}
                        className="text-[10px] px-2 py-0.5 rounded bg-gray-800/60 text-gray-500 border border-gray-700/50"
                      >
                        {skill.replace(/_/g, " ")}
                      </span>
                    ))}
                    {agent.skills.length > 4 && (
                      <span className="text-[10px] text-gray-600">
                        +{agent.skills.length - 4} more
                      </span>
                    )}
                  </div>
                )}

                {/* Stats */}
                <div className="flex gap-4 text-[11px] text-gray-600 pt-2 border-t border-gray-800/50">
                  <span>
                    <span className="text-gray-400 font-medium">
                      {agent._count.runs}
                    </span>{" "}
                    runs
                  </span>
                  <span>
                    <span className="text-gray-400 font-medium">
                      {agent._count.taskAssignments}
                    </span>{" "}
                    tasks
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
