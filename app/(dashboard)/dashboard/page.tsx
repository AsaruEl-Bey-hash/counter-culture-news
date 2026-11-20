import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  // Get the user's primary org
  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true },
    orderBy: { createdAt: "asc" },
  });

  const orgId = membership?.organizationId;

  // Parallel DB counts — real data
  const [agentCount, taskCount, evidenceCount, sourceCount, feedItemCount] =
    await Promise.all([
      orgId ? db.agent.count({ where: { organizationId: orgId, isActive: true } }) : 0,
      orgId ? db.task.count({ where: { organizationId: orgId, status: { in: ["PENDING", "RUNNING", "REVIEW"] } } }) : 0,
      orgId ? db.evidenceItem.count({ where: { organizationId: orgId } }) : 0,
      orgId ? db.source.count({ where: { organizationId: orgId } }) : 0,
      orgId
        ? db.feedItem.count({
            where: { source: { organizationId: orgId } },
          })
        : 0,
    ]);

  const liveSourceCount = orgId
    ? await db.source.count({
        where: { organizationId: orgId, status: { in: ["LIVE", "CONNECTED"] } },
      })
    : 0;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          Welcome back{session.user.name ? `, ${session.user.name}` : ""}
        </h1>
        <p className="text-gray-400 mt-1 text-sm">
          REBEL RELAY workspace — Counter Culture News
        </p>
      </div>

      {/* Primary stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <StatCard
          title="Active Agents"
          value={agentCount.toString()}
          description={agentCount === 6 ? "All 6 correspondents ready" : `${agentCount} of 6 active`}
          href="/agents"
          accent="green"
        />
        <StatCard
          title="Active Tasks"
          value={taskCount.toString()}
          description={taskCount === 0 ? "No tasks running" : `${taskCount} task${taskCount !== 1 ? "s" : ""} in progress`}
          href="/tasks"
          accent="blue"
        />
        <StatCard
          title="Evidence Items"
          value={evidenceCount.toString()}
          description={evidenceCount === 0 ? "No claims submitted yet" : `${evidenceCount} items in Reality Check`}
          href="/reality-check"
          accent="cyan"
        />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <StatCard
          title="Sources"
          value={sourceCount.toString()}
          description={
            liveSourceCount > 0
              ? `${liveSourceCount} connected · ${sourceCount - liveSourceCount} pending`
              : "All sources need testing"
          }
          href="/sources"
          accent="orange"
        />
        <StatCard
          title="Feed Items"
          value={feedItemCount.toString()}
          description={feedItemCount === 0 ? "No items ingested yet" : "Items in intelligence feed"}
          href="/streams"
          accent="purple"
        />
        <StatCard
          title="News Streams"
          value="—"
          description="Live feed panels (Phase 3D)"
          href="/streams"
          accent="gray"
        />
      </div>

      {/* Quick actions */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
          Quick Actions
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/sources"
            className="text-sm font-medium px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
          >
            ⊕ Source Manager
          </Link>
          <Link
            href="/agents"
            className="text-sm font-medium px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors border border-gray-700"
          >
            ⬡ View Agents
          </Link>
          <Link
            href="/reality-check"
            className="text-sm font-medium px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors border border-gray-700"
          >
            ⟁ Reality Check
          </Link>
          <Link
            href="/demo"
            className="text-sm font-medium px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors border border-gray-700"
          >
            ◆ View Prototype
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  href,
  accent = "blue",
}: {
  title: string;
  value: string;
  description: string;
  href: string;
  accent?: "blue" | "green" | "cyan" | "orange" | "purple" | "gray";
}) {
  const accentColors = {
    blue: "text-blue-400",
    green: "text-green-400",
    cyan: "text-cyan-400",
    orange: "text-orange-400",
    purple: "text-purple-400",
    gray: "text-gray-500",
  };

  return (
    <Link
      href={href}
      className="block bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors group"
    >
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
        {title}
      </div>
      <div className={`text-3xl font-bold mb-1 ${accentColors[accent]}`}>
        {value}
      </div>
      <div className="text-sm text-gray-500">{description}</div>
    </Link>
  );
}
