import type { Metadata } from "next";
import { Suspense } from "react";
import { getSnapshot } from "@/lib/data";
import { memberSeat, memberTitle } from "@/lib/stance";
import { SubmitForm } from "./submit-form";

export const metadata: Metadata = { title: "Submit a statement" };

export default function SubmitPage({ searchParams }: PageProps<"/submit">) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Submit a statement we missed</h1>
      <p className="mt-2 text-stone-600">
        Found a press release, floor speech, interview or letter where a member talks about the TRACE
        Act or the SAFE AI Act? Send us the link. A reviewer checks every submission against the
        original source before anything is published.
      </p>
      <Suspense fallback={<p className="mt-6 text-stone-500">Loading form…</p>}>
        <FormWithDefaults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FormWithDefaults({ searchParams }: { searchParams: PageProps<"/submit">["searchParams"] }) {
  const [sp, snapshot] = await Promise.all([searchParams, getSnapshot()]);
  const members = [...snapshot.members]
    .sort((a, b) => a.last_name.localeCompare(b.last_name))
    .map((m) => ({ id: m.bioguide_id, label: `${m.last_name}, ${m.first_name} (${memberTitle(m)} ${memberSeat(m)})` }));
  return (
    <SubmitForm
      members={members}
      bills={snapshot.bills.map((b) => ({ id: b.id, label: b.short_title }))}
      defaultMember={typeof sp.member === "string" ? sp.member : ""}
      defaultBill={typeof sp.bill === "string" ? sp.bill : ""}
    />
  );
}
