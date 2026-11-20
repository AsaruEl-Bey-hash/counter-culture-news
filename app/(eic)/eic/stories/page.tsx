import { requireEIC } from "@/lib/eic/auth";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function EICStoriesPage() {
  const ctx = await requireEIC();

  const articles = await db.article.findMany({
    where: { organizationId: ctx.orgId },
    orderBy: { updatedAt: "desc" },
    take: 20,
    select: {
      id: true,
      title: true,
      status: true,
      slug: true,
      updatedAt: true,
      bylineAgentName: true,
    },
  });

  const statusColors: Record<string, string> = {
    DRAFT:     "text-gray-500 bg-gray-800/50 border-gray-700",
    IN_REVIEW: "text-yellow-400 bg-yellow-900/20 border-yellow-800/40",
    VERIFIED:  "text-blue-400 bg-blue-900/20 border-blue-800/40",
    APPROVED:  "text-emerald-400 bg-emerald-900/20 border-emerald-800/40",
    PUBLISHED: "text-green-400 bg-green-900/20 border-green-800/40",
    ARCHIVED:  "text-gray-700 bg-gray-900 border-gray-800",
  };

  return (
    <div>
      <div className="mb-6">
        <Link href="/eic" className="text-gray-600 hover:text-gray-400 text-sm mb-4 inline-block">
          ← Command Center
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Story Editor</h1>
            <p className="text-gray-500 text-sm mt-0.5">{articles.length} recent stories</p>
          </div>
          <Link
            href="/stories"
            className="text-sm text-gray-400 hover:text-white border border-gray-700 hover:border-gray-600 px-4 py-2 rounded-lg transition-colors"
          >
            Open in Newsroom →
          </Link>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {articles.length === 0 ? (
          <div className="p-10 text-center text-gray-600 text-sm">No stories yet.</div>
        ) : (
          <div className="divide-y divide-gray-800">
            {articles.map((a) => (
              <div key={a.id} className="flex items-center justify-between px-5 py-4 hover:bg-gray-800/30 transition-colors">
                <div className="min-w-0 flex-1">
                  <div className="text-white text-sm font-medium truncate">{a.title}</div>
                  <div className="text-gray-600 text-xs mt-0.5">
                    {a.bylineAgentName ?? "No author"} ·{" "}
                    {new Date(a.updatedAt).toLocaleString("en-US", {
                      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                    })}
                  </div>
                </div>
                <span
                  className={`ml-4 flex-shrink-0 text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${
                    statusColors[a.status] ?? "text-gray-500 bg-gray-800 border-gray-700"
                  }`}
                >
                  {a.status.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 p-5 bg-gray-900 border border-gray-800 rounded-xl text-sm text-gray-600">
        Rich EIC story editor with revision history, AI-assisted edits, and agent assignments is coming in EIC Phase 5.
      </div>
    </div>
  );
}
