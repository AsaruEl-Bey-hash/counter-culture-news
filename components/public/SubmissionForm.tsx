"use client";

import { useState } from "react";

const fieldClass = "mt-2 w-full rounded-sm border border-[#d2cec2] bg-white px-3 py-3 text-sm outline-none focus:border-[#ef252c]";

export function SubmissionForm() {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const result = await fetch("/api/public/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: form.get("type"), title: form.get("title"), details: form.get("details"),
        location: form.get("location"), contactName: form.get("contactName"), contactEmail: form.get("contactEmail"),
        aiAssisted: form.get("aiAssisted") === "on", website: form.get("website"),
      }),
    }).catch(() => null);
    setSending(false);
    if (result?.ok) {
      event.currentTarget.reset();
      setMessage("Received. Thank you for helping us report what matters. An editor will review your submission.");
    } else {
      const payload = await result?.json().catch(() => null);
      setMessage(payload?.error ?? "We couldn’t send that right now. Please try again.");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5 border border-[#d8d4c9] bg-[#eeebe2] p-5 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Submission type<select required name="type" className={fieldClass} defaultValue="TIP"><option value="TIP">News tip</option><option value="STORY_IDEA">Story idea</option><option value="LOCAL_REPORT">Local report</option><option value="DOCUMENT_LEAD">Document or evidence lead</option></select></label>
        <label className="block text-sm font-semibold">Community or location <span className="font-normal text-[#77746d]">(optional)</span><input name="location" maxLength={160} className={fieldClass} placeholder="City, neighborhood, region" /></label>
      </div>
      <label className="block text-sm font-semibold">Headline or short summary<input required name="title" minLength={5} maxLength={160} className={fieldClass} placeholder="What should our newsroom know?" /></label>
      <label className="block text-sm font-semibold">What happened?<textarea required name="details" minLength={30} maxLength={12000} rows={7} className={fieldClass} placeholder="Share what you know, when it happened, and how it can be verified." /></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Your name <span className="font-normal text-[#77746d]">(optional)</span><input name="contactName" maxLength={120} className={fieldClass} autoComplete="name" /></label>
        <label className="block text-sm font-semibold">Email for follow-up <span className="font-normal text-[#77746d]">(optional)</span><input name="contactEmail" type="email" maxLength={254} className={fieldClass} autoComplete="email" /></label>
      </div>
      <label className="flex items-start gap-3 text-sm leading-6 text-[#aab3c1]"><input type="checkbox" name="aiAssisted" className="mt-1 accent-[#ef252c]" />I used AI tools to help prepare this submission.</label>
      <label aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">Leave this field empty<input tabIndex={-1} autoComplete="off" name="website" /></label>
      <p className="text-xs leading-5 text-[#77746d]">Submissions go to editors for review. They are not published automatically. We may contact you if you leave an email.</p>
      <button disabled={sending} className="bg-[#ef252c] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#bd1c24] disabled:opacity-60">{sending ? "Sending…" : "Send to the newsroom"}</button>
      {message && <p role="status" aria-live="polite" className="text-sm font-medium">{message}</p>}
    </form>
  );
}
