import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true },
    orderBy: { createdAt: "asc" },
  });

  const orgId = membership?.organizationId;

  // ── Parallel counts ──────────────────────────────────────────────────────
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    agentCount,
    taskCount,
    evidenceCount,
    sourceCount,
    feedItemCount,
    feedItemTodayCount,
    pendingReviewCount,
  ] = await Promise.all([
    orgId ? db.agent.count({ where: { organizationId: orgId, isActive: true } }) : 0,
    orgId
      ? db.task.count({
          where: { organizationId: orgId, status: { in: ["PENDING", "RUNNING", "REVIEW"] } },
        })
      : 0,
    orgId ? db.evidenceItem.count({ where: { organizationId: orgId } }) : 0,
    orgId ? db.source.count({ where: { organizationId: orgId } }) : 0,
    orgId
      ? db.feedItem.count({ where: { source: { organizationId: orgId } } })
      : 0,
    orgId
      ? db.feedItem.count({
          where: {
            source: { organizationId: orgId },
            retrievedAt: { gte: today },
          },
        })
      : 0,
    orgId
      ? db.evidenceItem.count({
          where: {
            organizationId: orgId,
            humanReviewRequired: true,
            humanReviewedAt: null,
          },
        })
      : 0,
  ]);

  const liveSourceCount = orgId
    ? await db.source.count({
        where: { organizationId: orgId, status: { in: ["LIVE", "CONNECTED"] } },
      })
    : 0;

  // ── Recent feed items (last 5) ───────────────────────────────────────────
  const recentFeedItems = orgId
    ? await db.feedItem.findMany({
        where: { source: { organizationId: orgId } },
        orderBy: { retrievedAt: "desc" },
        take: 5,
        select: {
          id: true,
          title: true,
          originalUrl: true,
          retrievedAt: true,
          verificationStatus: true,
          source: { select: { name: true } },
        },
      })
    : [];

  // ── Source health (up to 6 sources, most recently fetched first) ─────────
  const sourceHealth = orgId
    ? await db.source.findMany({
        where: { organizationId: orgId, isEnabled: true },
        orderBy: { lastFetchedAt: { sort: "desc", nulls: "last" } },
        take: 6,
        select: {
          id: true,
          name: true,
          status: true,
          lastFetchedAt: true,
          consecutiveErrors: true,
        },
      })
    : [];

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

      {/* ── Primary stats ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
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
          title="Pending Review"
          value={pendingReviewCount.toString()}
          description={
            pendingReviewCount === 0
              ? "No items awaiting review"
              : `${pendingReviewCount} claim${pendingReviewCount !== 1 ? "s" : ""} need human review`
          }
          href="/reality-check"
          accent="red"
        />
      </div>

      {/* ── Secondary stats ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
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
          value={feedItemCount.toLocaleString()}
          description="Total in intelligence feed"
          href="/streams"
          accent="purple"
        />
        <StatCard
          title="Ingested Today"
          value={feedItemTodayCount.toString()}
          description={feedItemTodayCount === 0 ? "No new items today" : "Items retrieved today"}
          href="/streams"
          accent="cyan"
        />
        <StatCard
          title="Evidence Items"
          value={evidenceCount.toString()}
          description={evidenceCount === 0 ? "No claims submitted yet" : "Items in Reality Check"}
          href="/reality-check"
          accent="gray"
        />
      </div>

      {/* ── Recent feed + Source health ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">

        {/* Recent Feed */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Recent Feed
            </div>
            <Link
              href="/streams"
              className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
            >
              View all →
            </Link>
          </div>
          {recentFeedItems.length === 0 ? (
            <p className="text-sm text-gray-600 py-6 text-center">
              No feed items yet — ingest a source to get started.
            </p>
          ) : (
            <div className="space-y-3">
              {recentFeedItems.map((item) => (
                <div key={item.id} className="flex items-start gap-2.5">
                  <div className="flex-1 min-w-0">
                    <a
                      href={item.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-gray-300 hover:text-white transition-colors leading-snug line-clamp-2 block"
                    >
                      {item.title}
                    </a>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-[10px] text-gray-600">
                        {item.source.name}
                      </span>
                      <span className="text-[10px] text-gray-700">·</span>
                      <span className="text-[10px] text-gray-600">
                        {relTime(item.retrievedAt.toISOString())}
                      </span>
                      {item.verificationStatus &&
                        item.verificationStatus !== "UNVERIFIED" && (
                          <>
                            <span className="text-[10px] text-gray-700">·</span>
                            <VerifBadge status={item.verificationStatus} />
                          </>
                        )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Source Health */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Source Health
            </div>
            <Link
              href="/sources"
              className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
            >
              Manage →
            </Link>
          </div>
          {sourceHealth.length === 0 ? (
            <p className="text-sm text-gray-600 py-6 text-center">
              No sources configured yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {sourceHealth.map((src) => (
                <div key={src.id} className="flex items-center gap-3">
                  <StatusDot
                    status={src.status}
                    errors={src.consecutiveErrors}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-gray-300 truncate">
                      {src.name}
                    </div>
                    <div className="text-[10px] text-gray-600">
                      {src.lastFetchedAt
                        ? `Last fetched ${relTime(src.lastFetchedAt.toISOString())}`
                        : "Never fetched"}
                      {src.consecutiveErrors > 0 && (
                        <span className="ml-2 text-red-500">
                          {src.consecutiveErrors} error
                          {src.consecutiveErrors !== 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${sourceStatusStyle(src.status)}`}
                  >
                    {src.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Quick actions ──────────────────────────────────────────────── */}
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
            href="/streams"
            className="text-sm font-medium px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors border border-gray-700"
          >
            ◈ News Streams
          </Link>
          <Link
            href="/tech"
            className="text-sm font-medium px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors border border-gray-700"
          >
            ◎ Tech & AI
          </Link>
        </div>
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function relTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function sourceStatusStyle(status: string): string {
  const map: Record<string, string> = {
    LIVE: "bg-green-950/60 text-green-400",
    CONNECTED: "bg-blue-950/60 text-blue-400",
    DEGRADED: "bg-yellow-950/60 text-yellow-400",
    DISCONNECTED: "bg-red-950/60 text-red-400",
    DEMO: "bg-gray-800 text-gray-500",
    UNAVAILABLE: "bg-gray-800 text-gray-600",
  };
  return map[status] ?? "bg-gray-800 text-gray-500";
}

function StatusDot({
  status,
  errors,
}: {
  status: string;
  errors: number;
}) {
  const color =
    errors > 2
      ? "bg-red-500"
      : status === "LIVE"
      ? "bg-green-500"
      : status === "CONNECTED"
      ? "bg-blue-400"
      : status === "DEGRADED"
      ? "bg-yellow-400"
      : "bg-gray-600";
  return (
    <span className={`flex-shrink-0 w-2 h-2 rounded-full ${color}`} />
  );
}

function VerifBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    CONFIRMED: "text-green-500",
    PARTIALLY_CONFIRMED: "text-yellow-500",
    DISPUTED: "text-orange-500",
    CONTRADICTED: "text-red-500",
    UNVERIFIED: "text-gray-600",
    UNKNOWN: "text-gray-600",
  };
  const labels: Record<string, string> = {
    CONFIRMED: "Confirmed",
    PARTIALLY_CONFIRMED: "Partial",
    DISPUTED: "Disputed",
    CONTRADICTED: "Contradicted",
    UNVERIFIED: "Unverified",
    UNKNOWN: "Unknown",
  };
  return (
    <span className={`text-[10px] font-medium ${styles[status] ?? "text-gray-600"}`}>
      {labels[status] ?? status}
    </span>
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
  accent?: "blue" | "green" | "cyan" | "orange" | "purple" | "gray" | "red";
}) {
  const accentColors: Record<string, string> = {
    blue: "text-blue-400",
    green: "text-green-400",
    cyan: "text-cyan-400",
    orange: "text-orange-400",
    purple: "text-purple-400",
    gray: "text-gray-500",
    red: "text-red-400",
  };

  return (
    <Link
      href={href}
      className="block bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors"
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
