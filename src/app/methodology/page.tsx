import type { Metadata } from "next";
import Link from "next/link";
import { STANCE_LABEL, STANCE_ORDER } from "@/lib/stance";
import { StanceBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Methodology" };

const DEFINITIONS: Record<string, string> = {
  sponsor: "Wrote or introduced the bill.",
  cosponsor: "Formally signed on as a cosponsor, per Congress.gov.",
  supports: "Publicly and clearly supports the bill.",
  leans_support: "Has spoken favorably about the bill but stopped short of endorsing it, or supports it with reservations.",
  undecided: "Has addressed the bill publicly but not taken a side, or holds mixed views.",
  leans_oppose: "Has raised significant concerns about the bill without clearly opposing it.",
  opposes: "Publicly and clearly opposes the bill.",
  none: "We have not found a public statement or official record that refers to the bill.",
};

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 text-stone-700">
      <h1 className="text-3xl font-bold tracking-tight text-stone-900">How we determine positions</h1>
      <p className="mt-4">
        Stand With Open Source advocates for open-source AI. Our record of where members stand is
        neutral: a position appears only when it&apos;s backed by the member&apos;s own words or an
        official record, and every position links to that source.
      </p>

      <h2 className="mt-10 text-xl font-bold text-stone-900">Sources</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li>Press releases from members&apos; official websites</li>
        <li>Floor statements in the Congressional Record</li>
        <li>Sponsorship, cosponsorship and votes from Congress.gov</li>
        <li>Statements submitted by the public, which we verify against the original source</li>
      </ul>

      <h2 className="mt-10 text-xl font-bold text-stone-900">Process</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5">
        <li>We collect new documents from these sources throughout the day.</li>
        <li>An AI model flags documents that mention the bills or their subject matter, extracts the exact quote, and suggests a position.</li>
        <li>
          <strong>A person reviews every statement before it appears on this site.</strong> The AI&apos;s
          suggestion is a starting point; the reviewer checks the quote against the source and decides the position.
        </li>
        <li>Official records (sponsorship, cosponsorship, recorded votes) are published automatically because they are unambiguous.</li>
      </ol>

      <h2 className="mt-10 text-xl font-bold text-stone-900">What counts</h2>
      <p className="mt-3">
        A position is set only by a statement that <strong>clearly refers to the bill</strong>. Comments
        on related topics, such as AI safety or open models in general, appear on a member&apos;s page as
        context but never change their position on a bill. When a member makes several statements,
        the most recent one sets their position.
      </p>

      <h2 className="mt-10 text-xl font-bold text-stone-900">Position definitions</h2>
      <dl className="mt-3 grid gap-3">
        {STANCE_ORDER.map((s) => (
          <div key={s} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-4">
            <dt className="w-40 shrink-0"><StanceBadge stance={s === "none" ? null : s} /></dt>
            <dd><span className="sr-only">{STANCE_LABEL[s]}: </span>{DEFINITIONS[s]}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-stone-500">
        Colors describe a member&apos;s position on the bill. They are not a judgment of that position.
      </p>

      <h2 className="mt-10 text-xl font-bold text-stone-900">Corrections</h2>
      <p className="mt-3">
        If we&apos;ve missed a statement or got something wrong, <Link href="/submit" className="text-violet-700 underline">tell us</Link>.
        This project is open source, so our code and data are public.
      </p>
    </div>
  );
}
