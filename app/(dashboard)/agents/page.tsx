export default function AgentsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Agents</h1>
        <p className="text-gray-400 text-sm mt-1">
          Create and manage your AI agents.
        </p>
      </div>
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
        <div className="text-gray-600 text-4xl mb-3">◈</div>
        <p className="text-gray-400 text-sm">
          No agents yet. Agent creation is coming in Phase 2.
        </p>
      </div>
    </div>
  );
}
