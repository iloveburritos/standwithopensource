import type { Metadata } from "next";
import { getSnapshot } from "@/lib/data";
import { SampleBanner } from "@/components/ui";
import { Directory, type DirectoryRow } from "./directory";

export const metadata: Metadata = { title: "Politicians" };

export default async function PoliticiansPage() {
  const snapshot = await getSnapshot();
  const rows: DirectoryRow[] = snapshot.members.map((m) => ({
    member: m,
    stances: Object.fromEntries(
      snapshot.bills.map((b) => [b.id, snapshot.stances[m.bioguide_id]?.[b.id]?.stance ?? null]),
    ),
  }));

  return (
    <>
      <SampleBanner snapshot={snapshot} />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Every member of Congress</h1>
        <p className="mt-2 max-w-2xl text-stone-600">
          Positions come from members&apos; own statements and official records, and each one is checked
          by a reviewer. Click a member to see their sources.
        </p>
        <Directory rows={rows} bills={snapshot.bills.map((b) => ({ id: b.id, short_title: b.short_title }))} />
      </div>
    </>
  );
}
