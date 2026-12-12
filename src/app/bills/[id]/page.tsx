import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBill, getSnapshot } from "@/lib/data";
import { STANCE_LABEL, STANCE_ORDER, memberSeat, memberTitle } from "@/lib/stance";
import { BillTally, EvidenceItem, SampleBanner, StanceBadge, formatDate } from "@/components/ui";

export async function generateStaticParams() {
  const s = await getSnapshot();
  return s.bills.map((b) => ({ id: b.id }));
}

export async function generateMetadata({ params }: PageProps<"/bills/[id]">): Promise<Metadata> {
  const data = await getBill((await params).id);
  return data ? { title: data.bill.short_title, description: data.bill.summary } : {};
}

export default async function BillPage({ params }: PageProps<"/bills/[id]">) {
  const data = await getBill((await params).id);
  if (!data) notFound();
  const { bill, snapshot } = data;
  const sponsor = snapshot.members.find((m) => m.bioguide_id === bill.sponsor_bioguide);
  const byId = new Map(snapshot.members.map((m) => [m.bioguide_id, m]));

  const withPosition = snapshot.members
    .map((m) => ({ m, e: snapshot.stances[m.bioguide_id]?.[bill.id] }))
    .filter((x) => x.e);
  const groups = STANCE_ORDER.filter((s) => s !== "none")
    .map((s) => ({ s, rows: withPosition.filter((x) => x.e!.stance === s) }))
    .filter((g) => g.rows.length);
  const statements = snapshot.evidence.filter((e) => e.bill_id === bill.id && e.source_type !== "other");

  return (
    <>
      <SampleBanner snapshot={snapshot} />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-violet-700">
          {bill.status === "draft" ? "Draft bill, not yet introduced" : bill.status}
        </p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight">{bill.short_title}</h1>
        <p className="mt-2 text-stone-600">{bill.official_title}</p>
        <p className="mt-3 text-sm text-stone-600">
          {sponsor && (
            <>Sponsor: <Link href={`/politicians/${sponsor.bioguide_id}`} className="font-medium text-stone-900 hover:underline">
              {memberTitle(sponsor)} {sponsor.full_name} ({memberSeat(sponsor)})</Link> · </>
          )}
          {bill.draft_url && <a href={bill.draft_url} target="_blank" rel="noopener noreferrer" className="text-violet-700 hover:underline">Read the draft text ↗</a>}
          {bill.congress_gov_url && <> · <a href={bill.congress_gov_url} className="text-violet-700 hover:underline">Congress.gov ↗</a></>}
        </p>

        <section className="mt-8 grid gap-6 rounded-xl bg-white p-6 ring-1 ring-stone-200">
          <BillTally bill={bill} snapshot={snapshot} chamber="house" />
          <BillTally bill={bill} snapshot={snapshot} chamber="senate" />
        </section>

        <section className="mt-10 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="mb-2 text-xl font-bold">What it does</h2>
            <p className="text-stone-700">{bill.summary}</p>
          </div>
          <div>
            <h2 className="mb-2 text-xl font-bold">What it means for open-source AI</h2>
            <p className="text-stone-700">{bill.open_source_impact}</p>
          </div>
        </section>

        <section className="mt-10 rounded-xl border-2 border-dashed border-violet-200 bg-violet-50/50 p-6">
          <h2 className="text-xl font-bold">Our take</h2>
          {bill.our_take ? (
            <p className="mt-2 whitespace-pre-line text-stone-700">{bill.our_take}</p>
          ) : (
            <p className="mt-2 text-stone-600">Coming soon.</p>
          )}
        </section>

        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">Members with a public position</h2>
          {groups.length ? (
            <div className="grid gap-4">
              {groups.map(({ s, rows }) => (
                <div key={s}>
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-stone-700">
                    <StanceBadge stance={s} /> {rows.length}
                  </h3>
                  <ul className="flex flex-wrap gap-2">
                    {rows.map(({ m, e }) => (
                      <li key={m.bioguide_id}>
                        <Link href={`/politicians/${m.bioguide_id}`} title={`${STANCE_LABEL[s]} since ${formatDate(e!.published_at)}`}
                          className="inline-block rounded-lg bg-white px-3 py-1.5 text-sm ring-1 ring-stone-200 hover:ring-stone-400">
                          {memberTitle(m)} {m.full_name} <span className="text-stone-500">{memberSeat(m)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-stone-600">No member has taken a public position yet.</p>
          )}
          <p className="mt-4 text-sm text-stone-500">
            Everyone else: no public position found.{" "}
            <Link href={`/politicians`} className="underline">Browse all members</Link>
          </p>
        </section>

        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">Statements</h2>
          {statements.length ? (
            <ul className="grid gap-3">
              {statements.map((e) => <EvidenceItem key={e.id} e={e} member={byId.get(e.member_bioguide)} />)}
            </ul>
          ) : (
            <p className="text-stone-600">
              No statements yet. <Link href={`/submit?bill=${bill.id}`} className="text-violet-700 underline">Submit one we missed.</Link>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
