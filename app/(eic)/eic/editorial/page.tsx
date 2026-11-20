import { requireEIC } from "@/lib/eic/auth";
import Link from "next/link";

export default async function EditorialDirectionPage() {
  await requireEIC();

  return (
    <div>
      <div className="mb-6">
        <Link href="/eic" className="text-gray-600 hover:text-gray-400 text-sm mb-4 inline-block">
          ← Command Center
        </Link>
        <h1 className="text-2xl font-bold text-white">Editorial Direction</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          Set themes, directives, and priorities that guide your agents
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
            Active Themes
          </div>
          <div className="text-gray-700 text-sm italic">No themes set yet</div>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-3">
            Active Directives
          </div>
          <div className="text-gray-700 text-sm italic">No directives set yet</div>
        </div>
      </div>

      <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl text-sm text-gray-600">
        Editorial Direction — set persistent themes, directives, and newsroom priorities that
        shape how agents cover stories. Coming in EIC Phase 8.
      </div>
    </div>
  );
}
