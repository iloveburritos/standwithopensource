import Link from "next/link";
import { getSnapshot } from "@/lib/data";
import { AddressForm, BillTally, EvidenceItem, SampleBanner } from "@/components/ui";

export default async function Home() {
  const snapshot = await getSnapshot();
  const byId = new Map(snapshot.members.map((m) => [m.bioguide_id, m]));
  const recent = snapshot.evidence.filter((e) => e.source_type !== "other").slice(0, 6);

  return (
    <>
      <SampleBanner snapshot={snapshot} />
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-violet-700">Open-source AI is on the table in Congress</p>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Where does your member of Congress stand on open-source AI?
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-stone-600">
            Two draft bills would change who can publish, download and build on AI models. We track every
            House and Senate member&apos;s position on each one, and every position links to its source.
          </p>
          <div className="mt-8">
            <AddressForm />
            <p className="mt-2 text-sm text-stone-500">
              Or <Link href="/politicians" className="underline">browse all {snapshot.members.length} members</Link>.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-bold tracking-tight">The bills</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {snapshot.bills.map((b) => (
            <article key={b.id} className="flex flex-col gap-4 rounded-xl bg-white p-6 ring-1 ring-stone-200">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-bold">{b.short_title}</h3>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium uppercase text-stone-600">{b.status}</span>
                </div>
                <p className="mt-2 line-clamp-4 text-stone-600">{b.summary}</p>
              </div>
              <BillTally bill={b} snapshot={snapshot} chamber="house" />
              <BillTally bill={b} snapshot={snapshot} chamber="senate" />
              <Link href={`/bills/${b.id}`} className="mt-auto font-semibold text-violet-700 hover:underline">
                Read more and see positions →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <h2 className="mb-4 text-2xl font-bold tracking-tight">Latest statements</h2>
        {recent.length ? (
          <ul className="grid gap-3">
            {recent.map((e) => (
              <EvidenceItem key={e.id} e={e} member={byId.get(e.member_bioguide)}
                bill={snapshot.bills.find((b) => b.id === e.bill_id)} />
            ))}
          </ul>
        ) : (
          <p className="rounded-xl bg-white p-6 text-stone-600 ring-1 ring-stone-200">
            No statements yet. Both bills are still drafts, so most members haven&apos;t taken a public
            position. We check press releases and the Congressional Record continuously, and every
            statement is reviewed by a person before it appears here.{" "}
            <Link href="/submit" className="text-violet-700 underline">Seen one we missed?</Link>
          </p>
        )}
      </section>
    </>
  );
}
