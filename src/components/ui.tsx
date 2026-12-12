import Link from "next/link";
import { STANCE_LABEL, STANCE_STYLE, STANCE_ORDER, memberSeat, memberTitle } from "@/lib/stance";
import type { Bill, Evidence, Member, Snapshot, Stance } from "@/lib/types";
import { MemberPhoto } from "./member-photo";

export function StanceBadge({ stance, size = "sm" }: { stance: Stance | null | undefined; size?: "sm" | "md" }) {
  const key = stance ?? "none";
  const pad = size === "md" ? "px-3 py-1 text-sm" : "px-2 py-0.5 text-xs";
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full font-medium ${pad} ${STANCE_STYLE[key].chip}`}>
      {STANCE_LABEL[key]}
    </span>
  );
}

export function SourceLabel({ type }: { type: Evidence["source_type"] }) {
  const label = {
    press_release: "Press release",
    congressional_record: "Congressional Record",
    congress_gov: "Congress.gov",
    submission: "Submitted source",
    other: "Bill text",
  }[type];
  return <span className="text-xs uppercase tracking-wide text-stone-500">{label}</span>;
}

export function formatDate(d: string | null) {
  if (!d) return "";
  return new Date(d.length === 10 ? `${d}T12:00:00Z` : d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function CallButton({ member }: { member: Member }) {
  if (!member.phone) return null;
  return (
    <a
      href={`tel:${member.phone.replace(/[^\d+]/g, "")}`}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-700"
    >
      <PhoneIcon /> Call {memberTitle(member)} {member.last_name}
      <span className="font-normal text-stone-300">{member.phone}</span>
    </a>
  );
}

function PhoneIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 fill-current">
      <path d="M2 3.5A1.5 1.5 0 0 1 3.5 2h2.1a1.5 1.5 0 0 1 1.46 1.15l.6 2.6a1.5 1.5 0 0 1-.43 1.44L6 8.4a11 11 0 0 0 5.6 5.6l1.2-1.23a1.5 1.5 0 0 1 1.44-.43l2.6.6A1.5 1.5 0 0 1 18 14.4v2.1a1.5 1.5 0 0 1-1.5 1.5H15C7.8 18 2 12.2 2 5V3.5Z" />
    </svg>
  );
}

/** Suggested call script. Asks for the member's position; does not presume it. */
export function CallScript({ member, bills }: { member: Member; bills: Bill[] }) {
  const names = bills.map((b) => `the ${b.short_title}`).join(" and ");
  return (
    <div className="rounded-lg bg-stone-50 p-4 text-sm text-stone-700 ring-1 ring-stone-200">
      <p className="mb-1 font-semibold text-stone-900">What to say</p>
      <p>
        &ldquo;Hi, my name is ___ and I&apos;m a constituent from ___. I care about open-source AI, and
        I&apos;d like to know where {memberTitle(member)} {member.last_name} stands on {names}. I&apos;d
        ask {member.chamber === "senate" ? "the Senator" : "them"} to protect the ability to openly
        publish, download and build on AI models. Thank you.&rdquo;
      </p>
    </div>
  );
}

export function MemberCard({ member, stances, bills }: { member: Member; stances: Record<string, Evidence>; bills: Bill[] }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-white p-5 ring-1 ring-stone-200">
      <div className="flex items-center gap-4">
        <MemberPhoto member={member} className="h-16 w-14" />
        <div>
          <Link href={`/politicians/${member.bioguide_id}`} className="font-semibold text-stone-900 hover:underline">
            {memberTitle(member)} {member.full_name}
          </Link>
          <p className="text-sm text-stone-500">{memberSeat(member)}</p>
        </div>
      </div>
      <dl className="grid gap-2">
        {bills.map((b) => (
          <div key={b.id} className="flex items-center justify-between gap-2">
            <dt className="text-sm text-stone-600">{b.short_title}</dt>
            <dd><StanceBadge stance={stances[b.id]?.stance} /></dd>
          </div>
        ))}
      </dl>
      <CallButton member={member} />
    </div>
  );
}

/** Stacked bar of member positions on a bill, for one chamber. */
export function BillTally({ bill, snapshot, chamber }: { bill: Bill; snapshot: Snapshot; chamber: "house" | "senate" }) {
  const members = snapshot.members.filter((m) => m.chamber === chamber);
  const counts = new Map<string, number>();
  for (const m of members) {
    const s = snapshot.stances[m.bioguide_id]?.[bill.id]?.stance ?? "none";
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  const total = members.length;
  const order = STANCE_ORDER.filter((s) => counts.get(s));
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-stone-500">
        <span className="font-medium uppercase tracking-wide">{chamber === "house" ? "House" : "Senate"}</span>
        <span>{total - (counts.get("none") ?? 0)} of {total} have a public position</span>
      </div>
      <div className="flex h-3 w-full gap-px overflow-hidden rounded-full bg-stone-100" role="img"
        aria-label={order.map((s) => `${STANCE_LABEL[s]}: ${counts.get(s)}`).join(", ")}>
        {order.map((s) => (
          <div key={s} className={STANCE_STYLE[s].bar} style={{ width: `${((counts.get(s) ?? 0) / total) * 100}%`, minWidth: s === "none" ? 0 : 4 }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
        {order.map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span className={`inline-block h-2 w-2 rounded-full ${STANCE_STYLE[s].bar}`} />
            {STANCE_LABEL[s]} <span className="font-semibold text-stone-900">{counts.get(s)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AddressForm({ defaultValue = "", compact = false }: { defaultValue?: string; compact?: boolean }) {
  return (
    <form action="/find" method="get" className={`flex w-full flex-col gap-2 sm:flex-row ${compact ? "" : "max-w-xl"}`}>
      <label htmlFor="address" className="sr-only">Your street address</label>
      <input
        id="address"
        name="address"
        required
        defaultValue={defaultValue}
        autoComplete="street-address"
        placeholder="Street address, city, state"
        className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-stone-900 placeholder:text-stone-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
      />
      <button className="rounded-lg bg-violet-700 px-5 py-2.5 font-semibold text-white hover:bg-violet-800">
        Find my representatives
      </button>
    </form>
  );
}

export function EvidenceItem({ e, bill, member }: { e: Evidence; bill?: Bill; member?: Member }) {
  return (
    <li className="rounded-lg bg-white p-4 ring-1 ring-stone-200">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {member && (
          <Link href={`/politicians/${member.bioguide_id}`} className="font-semibold text-stone-900 hover:underline">
            {memberTitle(member)} {member.full_name} <span className="font-normal text-stone-500">({memberSeat(member)})</span>
          </Link>
        )}
        {bill && <span className="text-sm text-stone-600">on the {bill.short_title}</span>}
        {e.lane === "explicit" ? <StanceBadge stance={e.stance} /> : (
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">Related comment, does not set stance</span>
        )}
      </div>
      {e.quote && <blockquote className="border-l-2 border-stone-300 pl-3 text-stone-800">&ldquo;{e.quote}&rdquo;</blockquote>}
      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <SourceLabel type={e.source_type} />
        <span className="text-stone-400">·</span>
        <span className="text-stone-500">{formatDate(e.published_at)}</span>
        <span className="text-stone-400">·</span>
        <a href={e.source_url} className="text-violet-700 hover:underline" target="_blank" rel="noopener noreferrer">
          {e.source_title ?? "Source"} ↗
        </a>
      </p>
    </li>
  );
}

export function SampleBanner({ snapshot }: { snapshot: Snapshot }) {
  if (snapshot.mode !== "sample") return null;
  return (
    <div className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-900 ring-1 ring-amber-200">
      Preview mode: database not connected. Members and bills are real; the only positions shown are each draft&apos;s sponsor.
    </div>
  );
}
