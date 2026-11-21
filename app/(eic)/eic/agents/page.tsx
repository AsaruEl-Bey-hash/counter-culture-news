import { requireEIC } from "@/lib/eic/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { AgentAvatar } from "@/components/agents/AgentAvatar";

export default async function AgentManagementPage() {
  const ctx = await requireEIC();

  const agents = await db.agent.findMany({
    where: { organizationId: ctx.orgId },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <div className="mb-6">
        <Link href="/eic" className="text-gray-600 hover:text-gray-400 text-sm mb-4 inline-block">
          ← Command Center
        </Link>
        <h1 className="text-2xl font-bold text-white">Agent Management</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          {agents.length} agents registered — configure personas, enable/disable, manage assignments
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="bg-gray-900 border border-gray-800 rounded-xl p-5"
          >
            <div className="flex items-start justify-between mb-3 gap-3">
              <div>
                <div className="flex items-center gap-2 text-white font-bold text-sm"><AgentAvatar slug={agent.slug} size="md" />{agent.name}</div>
                <div className="text-gray-500 text-xs">{agent.role}</div>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${
                  agent.isActive
                    ? "text-green-400 bg-green-900/20 border-green-800/40"
                    : "text-gray-600 bg-gray-800/50 border-gray-700"
                }`}
              >
                {agent.isActive ? "Active" : "Offline"}
              </span>
            </div>
            <p className="text-gray-600 text-xs leading-relaxed line-clamp-3">
              {agent.description}
            </p>
            <div className="mt-3 pt-3 border-t border-gray-800 text-[10px] text-gray-700 font-mono">
              /{agent.slug}
            </div>
          </div>
        ))}
      </div>

      <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl text-sm text-gray-600">
        Full agent profile editor with persistent persona/background editing, capability toggles,
        and voice assignment is coming in EIC Phase 7.
      </div>
    </div>
  );
}
