import { db } from "@/lib/db";
import { requireEIC } from "@/lib/eic/auth";
import { SubmissionReview } from "@/components/eic/SubmissionReview";

export default async function SubmissionsPage() {
  const { orgId } = await requireEIC();
  const submissions = await db.publicSubmission.findMany({
    where: { organizationId: orgId }, orderBy: { createdAt: "desc" }, take: 100,
  });
  return (
    <div className="mx-auto max-w-6xl p-6 md:p-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-red-400">Community desk</p><h1 className="mt-2 text-3xl font-bold text-white">Public submissions</h1><p className="mt-2 text-sm text-gray-400">Private newsroom intake. Nothing here is published automatically.</p></div>
        <div className="rounded-lg border border-gray-800 bg-gray-900 px-4 py-3 text-sm text-gray-300">{submissions.filter((item) => item.status === "NEW").length} new · {submissions.length} total</div>
      </div>
      <div className="space-y-4">
        {submissions.length ? submissions.map((submission) => <SubmissionReview key={submission.id} submission={{ ...submission, createdAt: submission.createdAt.toISOString() }} />) : <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-center text-sm text-gray-400">No submissions yet. New tips and reports will appear here.</div>}
      </div>
    </div>
  );
}
