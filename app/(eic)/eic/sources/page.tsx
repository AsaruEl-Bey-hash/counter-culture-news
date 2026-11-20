import { requireEIC } from "@/lib/eic/auth";
import { db } from "@/lib/db";
import Link from "next/link";

export default async function EICSourcesPage() {
  const ctx = await requireEIC();

  const sources = await db.source.findMany({
    where: { organizationId: ctx.orgId },
    orderBy: { name: "asc" },
    take: 50,
  });

  const statusColors: Record<string, string> = {
    LIVE:        "text-green-400 bg-green-900/20 border-green-800/40",
    CONNECTED:   "text-blue-400 bg-blue-900/20 border-blue-800/40",
    PENDING:     "text-yellow-400 bg-yellow-900/20 border-yellow-800/40",
    ERROR:       "text-red-400 bg-red-900/20 border-red-800/40",
    DISABLED:    "text-gray-600 bg-gray-800/50 border-gray-700",
    TESTING:     "text-orange-400 bg-orange-900/20 border-orange-800/40",
  };

  return (
    <div>
      <div className="mb-6">
        <Link href="/eic" className="text-gray-600 hover:text-gray-400 text-sm mb-4 inline-block">
          ← Command Center
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Source Management</h1>
            <p className="text-gray-500 text-sm mt-0.5">{sources.length} sources configured</p>
          </div>
          <Link
            href="/sources"
            className="text-sm text-gray-400 hover:text-white border border-gray-700 hover:border-gray-600 px-4 py-2 rounded-lg transition-colors"
          >
            Full Source Manager →
          </Link>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {sources.length === 0 ? (
          <div className="p-10 text-center text-gray-600 text-sm">No sources configured.</div>
        ) : (
          <div className="divide-y divide-gray-800">
            {sources.map((s) => (
              <div key={s.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-800/30 transition-colors">
                <div className="min-w-0 flex-1">
                  <div className="text-white text-sm font-medium">{s.name}</div>
                  <div className="text-gray-600 text-xs mt-0.5 truncate">{s.feedUrl}</div>
                </div>
                <span
                  className={`ml-4 flex-shrink-0 text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${
                    statusColors[s.status] ?? "text-gray-500 bg-gray-800 border-gray-700"
                  }`}
                >
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
