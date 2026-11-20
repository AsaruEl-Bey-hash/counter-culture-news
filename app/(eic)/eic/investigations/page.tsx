import { requireEIC } from "@/lib/eic/auth";
import Link from "next/link";

export default async function InvestigationsPage() {
  await requireEIC();

  return (
    <div>
      <div className="mb-6">
        <Link href="/eic" className="text-gray-600 hover:text-gray-400 text-sm mb-4 inline-block">
          ← Command Center
        </Link>
        <h1 className="text-2xl font-bold text-white">Investigations</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          Assign deep-dive investigations to agents and track progress
        </p>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
        <div className="text-5xl mb-4">⟁</div>
        <div className="text-white font-bold text-lg mb-2">Investigation Desk</div>
        <div className="text-gray-500 text-sm max-w-md mx-auto">
          Assign multi-step investigations to agents, track sources, link evidence, and
          build long-form investigation packages. Coming in a future EIC phase.
        </div>
      </div>
    </div>
  );
}
