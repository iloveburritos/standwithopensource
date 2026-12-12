import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { getSnapshot } from "@/lib/data";
import { lookupDistrict } from "@/lib/geocode";
import { STATE_NAMES } from "@/lib/stance";
import { AddressForm, CallScript, MemberCard } from "@/components/ui";

export const metadata: Metadata = { title: "Find your representatives" };

export default function FindPage({ searchParams }: PageProps<"/find">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Find your representatives</h1>
      <p className="mt-2 max-w-2xl text-stone-600">
        Enter your street address to find your House representative and both senators. We send the
        address to the U.S. Census Geocoder to look up your district, and we don&apos;t store it.
      </p>
      <Suspense fallback={<div className="mt-6"><AddressForm /></div>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/find">["searchParams"] }) {
  const sp = await searchParams;
  const address = typeof sp.address === "string" ? sp.address.trim().slice(0, 200) : "";
  const stateParam = typeof sp.state === "string" ? sp.state.toUpperCase() : "";

  const form = <div className="mt-6"><AddressForm defaultValue={address} /></div>;
  if (!address && !stateParam) return <>{form}<StatePicker /></>;

  const snapshot = await getSnapshot();
  let state = stateParam;
  let district: number | null = null;
  let note: React.ReactNode = null;

  if (address) {
    await io(); // the district map depends on today's date (which Congress is sitting)
    const r = await lookupDistrict(address);
    if (!r.ok) {
      return (
        <>
          {form}
          <p className="mt-4 rounded-lg bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-200">
            {r.reason === "not_found"
              ? "We couldn't match that address. Try your full street address with city and state, or pick your state below."
              : "The address lookup service isn't responding right now. Pick your state below instead."}
          </p>
          <StatePicker />
        </>
      );
    }
    state = r.state;
    district = r.district;
    note = <>Matched <span className="font-medium">{r.matchedAddress}</span></>;
  }

  const members = snapshot.members
    .filter((m) => m.state === state && (district === null || m.chamber === "senate" || m.district === district))
    .sort((a, b) => (a.chamber === b.chamber ? (a.district ?? 0) - (b.district ?? 0) : a.chamber === "house" ? -1 : 1));

  return (
    <>
      {form}
      <p className="mt-4 text-sm text-stone-500">
        {note ?? <>All members from <span className="font-medium">{STATE_NAMES[state] ?? state}</span></>}
      </p>
      {members.length ? (
        <>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {members.map((m) => (
              <MemberCard key={m.bioguide_id} member={m} stances={snapshot.stances[m.bioguide_id] ?? {}} bills={snapshot.bills} />
            ))}
          </div>
          <div className="mt-8 max-w-2xl">
            <h2 className="mb-2 text-lg font-bold">When you call</h2>
            <CallScript member={members[0]} bills={snapshot.bills} />
            <p className="mt-2 text-sm text-stone-500">
              Calls go to the member&apos;s Washington office. Staff log every call by topic, and calls
              from constituents count most.
            </p>
          </div>
        </>
      ) : (
        <p className="mt-4 text-stone-600">No members found. <Link href="/politicians" className="underline">Browse everyone</Link>.</p>
      )}
    </>
  );
}

function StatePicker() {
  return (
    <form action="/find" method="get" className="mt-6 flex items-center gap-2 text-sm">
      <label htmlFor="state" className="text-stone-600">Or show everyone from</label>
      <select id="state" name="state" className="rounded-lg border border-stone-300 bg-white px-3 py-2">
        {Object.entries(STATE_NAMES).sort((a, b) => a[1].localeCompare(b[1])).map(([abbr, name]) => (
          <option key={abbr} value={abbr}>{name}</option>
        ))}
      </select>
      <button className="rounded-lg bg-stone-900 px-3 py-2 font-medium text-white">Go</button>
    </form>
  );
}
