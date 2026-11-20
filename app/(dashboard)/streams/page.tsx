export default function StreamsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">News Streams</h1>
        <p className="text-gray-400 text-sm mt-1">
          Live multi-source intelligence feed panels.
        </p>
      </div>
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
        <div className="text-gray-600 text-4xl mb-3">◈</div>
        <p className="text-gray-400 text-sm">
          Live feed panels coming in Phase 3D — connect sources in{" "}
          <a href="/sources" className="text-blue-400 hover:text-blue-300">
            Source Manager
          </a>{" "}
          first.
        </p>
        <p className="text-gray-600 text-xs mt-2">
          Preview the full News Streams UI in the{" "}
          <a href="/demo" className="text-gray-500 hover:text-gray-400">
            Demo prototype
          </a>
          .
        </p>
      </div>
    </div>
  );
}
