import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { SubmissionForm } from "@/components/public/SubmissionForm";

export default function SubmitPage() {
  return (
    <main className="min-h-screen bg-[#080b11] text-[#e7e9ec]">
      <PublicHeader />
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#ef252c]">Citizen journalism · Newsroom intake</p>
          <h1 className="mt-4 max-w-lg font-serif text-5xl font-black leading-[0.98] tracking-[-0.045em] sm:text-6xl">Your community sees what headlines miss.</h1>
          <p className="mt-6 max-w-lg leading-7 text-[#aab3c1]">Share a tip, a local report, or a story worth investigating. Editors review every submission before anything is reported or published.</p>
          <div className="mt-8 border-l-2 border-[#ef252c] pl-4 text-sm leading-6 text-[#aab3c1]">
            <strong className="text-[#e7e9ec]">Protect yourself.</strong> This form is not anonymous or encrypted. Avoid sending passwords, private records, or anything that could put someone at risk. For sensitive documents, ask for a secure channel first.
          </div>
          <Link href="/about" className="mt-6 inline-block text-sm font-semibold text-[#ef252c] hover:underline">How our newsroom works →</Link>
        </section>
        <SubmissionForm />
      </div>
    </main>
  );
}
