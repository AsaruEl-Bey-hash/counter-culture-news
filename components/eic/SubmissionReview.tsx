"use client";

import { useState } from "react";

type Submission = {
  id: string; type: string; status: string; title: string; details: string; location: string | null;
  contactName: string | null; contactEmail: string | null; aiAssisted: boolean; staffNotes: string | null; createdAt: string;
};

const statusLabels: Record<string, string> = { NEW: "New", REVIEWING: "Reviewing", FOLLOW_UP: "Follow up", ARCHIVED: "Archived" };

export function SubmissionReview({ submission }: { submission: Submission }) {
  const [status, setStatus] = useState(submission.status);
  const [notes, setNotes] = useState(submission.staffNotes ?? "");
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true); setFeedback("");
    const response = await fetch(`/api/eic/submissions/${submission.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, staffNotes: notes }) }).catch(() => null);
    setSaving(false);
    setFeedback(response?.ok ? "Saved" : "Could not save changes");
  }

  return (
    <article className="rounded-xl border border-gray-800 bg-gray-900 p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-red-300"><span>{submission.type.replaceAll("_", " ")}</span><span className="text-gray-600">·</span><span>{statusLabels[submission.status] ?? submission.status}</span>{submission.aiAssisted && <span className="rounded bg-violet-950 px-2 py-1 text-violet-300">AI assisted</span>}</div><h2 className="mt-2 text-xl font-semibold text-white">{submission.title}</h2></div>
        <time className="text-xs text-gray-500">{new Date(submission.createdAt).toLocaleString()}</time>
      </div>
      {submission.location && <p className="mt-3 text-sm text-gray-400">{submission.location}</p>}
      <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-gray-300">{submission.details}</p>
      {(submission.contactName || submission.contactEmail) && <p className="mt-4 border-t border-gray-800 pt-3 text-sm text-gray-400">Contact: {submission.contactName || "Name not provided"}{submission.contactEmail ? ` · ${submission.contactEmail}` : ""}</p>}
      <div className="mt-5 grid gap-3 md:grid-cols-[200px_1fr_auto]">
        <label className="text-xs font-semibold text-gray-400">Workflow<select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded-md border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white">{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="text-xs font-semibold text-gray-400">Private editor notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={5000} rows={2} className="mt-1 w-full rounded-md border border-gray-700 bg-gray-950 px-3 py-2 text-sm text-white" placeholder="Follow-up, verification, assignment…" /></label>
        <button onClick={save} disabled={saving} className="self-end rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50">{saving ? "Saving…" : "Save review"}</button>
      </div>
      {feedback && <p role="status" className="mt-2 text-xs text-gray-400">{feedback}</p>}
    </article>
  );
}
