import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMember, getSnapshot } from "@/lib/data";
import { memberTitle, seatLong, memberSeat } from "@/lib/stance";
import { CallButton, CallScript, EvidenceItem, SampleBanner, StanceBadge, formatDate } from "@/components/ui";
import { MemberPhoto } from "@/components/member-photo";

export async function generateStaticParams() {
  const s = await getSnapshot();
  return s.members.map((m) => ({ id: m.bioguide_id }));
}

export async function generateMetadata({ params }: PageProps<"/politicians/[id]">): Promise<Metadata> {
  const data = await getMember((await params).id);
  if (!data) return {};
  const m = data.member;
  return { title: `${memberTitle(m)} ${m.full_name} (${memberSeat(m)})` };
}

export default async function MemberPage({ params }: PageProps<"/politicians/[id]">) {
  const { id } = await params;
  const data = await getMember(id);
  if (!data) notFound();
  const { member: m, stances, evidence, bills } = data;
  const snapshot = await getSnapshot();

  return (
    <>
      <SampleBanner snapshot={snapshot} />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Link href="/politicians" className="text-sm text-stone-500 hover:underline">← All members</Link>

        <header className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center">
          <MemberPhoto member={m} className="h-36 w-28" />
          <div className="flex-1">
            <h1 className="text-3xl font-bold tracking-tight">{memberTitle(m)} {m.full_name}</h1>
            <p className="mt-1 text-stone-600">{m.party} · {seatLong(m)}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <CallButton member={m} />
              {m.contact_form && (
                <a href={m.contact_form} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-violet-700 hover:underline">
                  Email their office ↗
                </a>
              )}
              {m.website && (
                <a href={m.website} target="_blank" rel="noopener noreferrer" className="text-sm text-stone-500 hover:underline">
                  Official website ↗
                </a>
              )}
            </div>
          </div>
        </header>

        <section className="mt-10 grid gap-4 sm:grid-cols-2">
          {bills.map((b) => {
            const current = stances[b.id];
            return (
              <div key={b.id} className="rounded-xl bg-white p-5 ring-1 ring-stone-200">
                <Link href={`/bills/${b.id}`} className="font-semibold hover:underline">{b.short_title}</Link>
                <div className="mt-3"><StanceBadge stance={current?.stance} size="md" /></div>
                {current ? (
                  <p className="mt-3 text-sm text-stone-600">
                    Based on {current.source_title ?? "a source"} from {formatDate(current.published_at)}.{" "}
                    <a href={current.source_url} target="_blank" rel="noopener noreferrer" className="text-violet-700 hover:underline">View source ↗</a>
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-stone-600">
                    We haven&apos;t found a public statement from {m.last_name} on this bill.{" "}
                    <Link href={`/submit?member=${m.bioguide_id}&bill=${b.id}`} className="text-violet-700 hover:underline">Know of one?</Link>
                  </p>
                )}
              </div>
            );
          })}
        </section>

        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">Ask where they stand</h2>
          <CallScript member={m} bills={bills} />
        </section>

        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">Statements and records</h2>
          {evidence.length ? (
            <ul className="grid gap-3">
              {evidence.map((e) => (
                <EvidenceItem key={e.id} e={e} bill={bills.find((b) => b.id === e.bill_id)} />
              ))}
            </ul>
          ) : (
            <p className="text-stone-600">Nothing yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
