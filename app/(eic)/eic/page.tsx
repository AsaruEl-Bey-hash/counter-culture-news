import { requireEIC } from "@/lib/eic/auth";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function EICPage() {
  const ctx = await requireEIC();

  // Pull live counts in parallel
  const [
    articleTotal,
    articleDraft,
    articleReview,
    articleVerified,
    articlePublished,
    agentCount,
    pendingEvidence,
    sourceCount,
    liveSourceCount,
    feedItemCount,
    recentAudit,
  ] = await Promise.all([
    db.article.count({ where: { organizationId: ctx.orgId } }),
    db.article.count({ where: { organizationId: ctx.orgId, status: "DRAFT" } }),
    db.article.count({ where: { organizationId: ctx.orgId, status: { in: ["IN_REVIEW", "VERIFIED"] } } }),
    db.article.count({ where: { organizationId: ctx.orgId, status: "APPROVED" } }),
    db.article.count({ where: { organizationId: ctx.orgId, status: "PUBLISHED" } }),
    db.agent.count({ where: { organizationId: ctx.orgId, isActive: true } }),
    db.evidenceItem.count({
      where: { organizationId: ctx.orgId, humanReviewRequired: true, humanReviewedAt: null },
    }),
    db.source.count({ where: { organizationId: ctx.orgId } }),
    db.source.count({ where: { organizationId: ctx.orgId, status: { in: ["LIVE", "CONNECTED"] } } }),
    db.feedItem.count({ where: { source: { organizationId: ctx.orgId } } }),
    db.adminAuditLog.findMany({
      where: { organizationId: ctx.orgId },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const feedToday = await db.feedItem.count({
    where: { source: { organizationId: ctx.orgId }, retrievedAt: { gte: today } },
  });

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="text-[10px] font-bold text-red-500 tracking-widest uppercase mb-2">
          ⬡ REBEL RELAY — EDITOR-IN-CHIEF
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">
          Command Center
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Welcome back, {ctx.userName ?? "Editor-in-Chief"} — full editorial authority active
        </p>
      </div>

      {/* Primary action */}
      <div className="bg-gray-900 border border-red-900/40 rounded-xl p-5 mb-6 flex items-center justify-between">
        <div>
          <div className="text-white font-bold text-lg mb-0.5">Call a Meeting</div>
          <div className="text-gray-500 text-sm">Summon TERRA, GHOST, ROOT, ECHO, ORACLE, NYX — or all six</div>
        </div>
        <Link
          href="/eic/meeting"
          className="flex items-center gap-2 px-6 py-3 rounded-lg bg-red-700 hover:bg-red-600 text-white font-bold text-sm transition-colors"
        >
          ◈ CALL A MEETING
        </Link>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-3 mb-8">
        {[
          { label: "Edit Story",          href: "/eic/stories",        icon: "◉" },
          { label: "Assign Investigation",href: "/eic/investigations",  icon: "⟁" },
          { label: "Manage Agents",       href: "/eic/agents",         icon: "⬡" },
          { label: "Editorial Direction", href: "/eic/editorial",      icon: "◎" },
          { label: "Open Terminal",       href: "/eic/terminal",       icon: "▸" },
          { label: "Activity Log",        href: "/eic/activity",       icon: "◫" },
        ].map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-gray-600 text-gray-300 text-sm font-medium transition-colors"
          >
            <span>{a.icon}</span> {a.label}
          </Link>
        ))}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <EICStatCard label="Stories"       value={articleTotal.toString()} sub={`${articleDraft} draft · ${articleReview} in review`} accent="blue"    href="/eic/stories" />
        <EICStatCard label="Approved"      value={articleVerified.toString()} sub="ready to publish"                                  accent="emerald" href="/eic/stories?status=APPROVED" />
        <EICStatCard label="Published"     value={articlePublished.toString()} sub="live stories"                                     accent="green"   href="/eic/stories?status=PUBLISHED" />
        <EICStatCard label="Pending Review" value={pendingEvidence.toString()} sub="reality check queue"                              accent="red"     href="/reality-check" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <EICStatCard label="Active Agents" value={agentCount.toString()}       sub="correspondents ready"               accent="purple"  href="/eic/agents" />
        <EICStatCard label="Sources"       value={`${liveSourceCount}/${sourceCount}`} sub="connected sources"          accent="orange"  href="/eic/sources" />
        <EICStatCard label="Feed Items"    value={feedItemCount.toLocaleString()} sub="in intelligence feed"           accent="cyan"    href="/streams" />
        <EICStatCard label="Ingested Today" value={feedToday.toString()}        sub="items retrieved today"             accent="gray"    href="/streams" />
      </div>

      {/* Recent activity */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Recent Administrative Actions
          </div>
          <Link href="/eic/activity" className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
            View all →
          </Link>
        </div>
        {recentAudit.length === 0 ? (
          <p className="text-sm text-gray-700 py-4 text-center">
            No administrative actions recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {recentAudit.map((log) => (
              <div key={log.id} className="flex items-center gap-3 py-1.5 border-b border-gray-800/50 last:border-0">
                <span className="text-[10px] font-mono text-gray-600 w-32 flex-shrink-0">
                  {new Date(log.createdAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                </span>
                <span className="text-xs font-mono text-blue-400 flex-shrink-0 w-40 truncate">
                  {log.action}
                </span>
                {log.entityTitle && (
                  <span className="text-xs text-gray-500 truncate">{log.entityTitle}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EICStatCard({
  label, value, sub, accent, href,
}: {
  label: string; value: string; sub: string;
  accent: "blue" | "green" | "emerald" | "red" | "orange" | "purple" | "cyan" | "gray";
  href: string;
}) {
  const colors: Record<string, string> = {
    blue:    "text-blue-400",
    green:   "text-green-400",
    emerald: "text-emerald-400",
    red:     "text-red-400",
    orange:  "text-orange-400",
    purple:  "text-purple-400",
    cyan:    "text-cyan-400",
    gray:    "text-gray-500",
  };
  return (
    <Link
      href={href}
      className="block bg-gray-900 border border-gray-800 rounded-xl p-4 hover:border-gray-700 transition-colors"
    >
      <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-wider mb-1">{label}</div>
      <div className={`text-2xl font-black mb-0.5 ${colors[accent]}`}>{value}</div>
      <div className="text-[10px] text-gray-600">{sub}</div>
    </Link>
  );
}
