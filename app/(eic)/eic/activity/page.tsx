import { requireEIC } from "@/lib/eic/auth";
import { db } from "@/lib/db";
import Link from "next/link";

interface Props {
  searchParams: Promise<{ page?: string }>;
}

export default async function ActivityLogPage({ searchParams }: Props) {
  const ctx = await requireEIC();
  const { page: pageParam } = await searchParams;
  const page  = Math.max(1, parseInt(pageParam ?? "1", 10));
  const limit = 50;

  const [logs, total] = await Promise.all([
    db.adminAuditLog.findMany({
      where: { organizationId: ctx.orgId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.adminAuditLog.count({ where: { organizationId: ctx.orgId } }),
  ]);

  const pages = Math.ceil(total / limit);

  return (
    <div>
      <div className="mb-6">
        <Link href="/eic" className="text-gray-600 hover:text-gray-400 text-sm mb-4 inline-block">← Command Center</Link>
        <h1 className="text-2xl font-bold text-white">Activity Log</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          {total > 0 ? `${total} administrative action${total !== 1 ? "s" : ""} recorded` : "No actions recorded yet"}
        </p>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-10 text-center text-gray-600 text-sm">
            No administrative actions have been logged yet. Actions will appear here as you use the Command Center.
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left text-gray-600 font-semibold uppercase tracking-wider px-5 py-3">Time</th>
                <th className="text-left text-gray-600 font-semibold uppercase tracking-wider px-5 py-3">Action</th>
                <th className="text-left text-gray-600 font-semibold uppercase tracking-wider px-5 py-3">Entity</th>
                <th className="text-left text-gray-600 font-semibold uppercase tracking-wider px-5 py-3">Detail</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-gray-800/50 hover:bg-gray-800/20 transition-colors">
                  <td className="px-5 py-3 font-mono text-gray-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString("en-US", {
                      month: "short", day: "numeric",
                      hour: "2-digit", minute: "2-digit", second: "2-digit",
                    })}
                  </td>
                  <td className="px-5 py-3">
                    <span className="font-mono text-blue-400">{log.action}</span>
                  </td>
                  <td className="px-5 py-3">
                    {log.entityType && (
                      <span className="text-gray-400">
                        <span className="text-gray-600">{log.entityType}</span>
                        {log.entityTitle ? ` · ${log.entityTitle.slice(0, 50)}` : ""}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-gray-600 max-w-xs truncate">
                    {log.detail ? (
                      <code className="text-[10px]">{log.detail.slice(0, 120)}</code>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-between mt-5 pt-4 border-t border-gray-800">
          <div className="text-xs text-gray-600">Page {page} of {pages}</div>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={`/eic/activity?page=${page - 1}`}
                className="px-3 py-1.5 rounded-lg text-sm border border-gray-700 text-gray-400 hover:border-gray-600 hover:text-white transition-colors"
              >
                ← Prev
              </Link>
            )}
            {page < pages && (
              <Link
                href={`/eic/activity?page=${page + 1}`}
                className="px-3 py-1.5 rounded-lg text-sm border border-gray-700 text-gray-400 hover:border-gray-600 hover:text-white transition-colors"
              >
                Next →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
