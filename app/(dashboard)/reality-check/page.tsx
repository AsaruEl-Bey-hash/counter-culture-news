export default function RealityCheckPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Reality Check</h1>
        <p className="text-gray-400 text-sm mt-1">
          Verify claims, analyze sources, and classify evidence.
        </p>
      </div>
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-8 text-center">
        <div className="text-gray-600 text-4xl mb-3">⟁</div>
        <p className="text-gray-400 text-sm">
          Reality Check verification pipeline coming in Phase 4.
        </p>
        <p className="text-gray-600 text-xs mt-2">
          All verification results will display explicit uncertainty markers and require human review.
        </p>
      </div>
    </div>
  );
}
