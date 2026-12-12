import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { BILLS } from "./bills";
import { toMemberRow, type Legislator } from "./legislators";
import type { Bill, Evidence, Member, Snapshot } from "./types";

const LEGISLATORS_URL =
  "https://unitedstates.github.io/congress-legislators/legislators-current.json";

export const SNAPSHOT_TAG = "snapshot";

function supabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/**
 * The whole public dataset (about 540 members, 2 bills, published evidence): small enough to load
 * at once and derive every page from. Cached; ingestion and review call revalidateTag(SNAPSHOT_TAG).
 */
export async function getSnapshot(): Promise<Snapshot> {
  "use cache";
  cacheLife("minutes");
  cacheTag(SNAPSHOT_TAG);

  const { members, bills, evidence, mode } = supabaseConfigured()
    ? await loadLive()
    : await loadSample();

  return { members, bills, evidence, stances: currentStances(evidence), mode };
}

/** Most recent published explicit evidence per member and bill (mirrors the member_bill_stance view). */
function currentStances(evidence: Evidence[]) {
  const out: Snapshot["stances"] = {};
  const explicit = evidence
    .filter((e) => e.lane === "explicit" && e.stance)
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));
  for (const e of explicit) {
    out[e.member_bioguide] ??= {};
    out[e.member_bioguide][e.bill_id] ??= e;
  }
  return out;
}

async function loadLive() {
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  );

  const page = 1000; // PostgREST default max rows
  async function all<T>(table: string, query: (q: ReturnType<typeof db.from>) => unknown) {
    const rows: T[] = [];
    for (let from = 0; ; from += page) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const q = (query(db.from(table)) as any).range(from, from + page - 1);
      const { data, error } = await q;
      if (error) throw new Error(`${table}: ${error.message}`);
      rows.push(...(data as T[]));
      if (!data || data.length < page) return rows;
    }
  }

  const [members, bills, evidence] = await Promise.all([
    all<Member>("members", (q) =>
      q.select(
        "bioguide_id, full_name, first_name, last_name, party, chamber, state, district, phone, office_address, website, contact_form, image_url",
      ).eq("in_office", true).order("last_name"),
    ),
    all<Bill>("bills", (q) =>
      q.select(
        "id, short_title, official_title, sponsor_bioguide, status, draft_url, congress_gov_url, summary, open_source_impact, our_take",
      ).order("id", { ascending: false }),
    ),
    all<Evidence>("published_evidence", (q) =>
      q.select(
        "id, member_bioguide, bill_id, lane, stance, quote, source_type, source_url, source_title, published_at",
      ).order("published_at", { ascending: false }),
    ),
  ]);
  return { members, bills, evidence, mode: "live" as const };
}

/**
 * Sample mode (no database configured): real members and bills, and only the evidence we know
 * to be true: each draft's author is its sponsor. No stances are invented.
 */
async function loadSample() {
  const res = await fetch(LEGISLATORS_URL);
  if (!res.ok) throw new Error(`legislators fetch failed: ${res.status}`);
  const members = ((await res.json()) as Legislator[])
    .map(toMemberRow)
    .map((r): Member => ({
      bioguide_id: r.bioguide_id, full_name: r.full_name, first_name: r.first_name, last_name: r.last_name,
      party: r.party, chamber: r.chamber, state: r.state, district: r.district, phone: r.phone,
      office_address: r.office_address, website: r.website, contact_form: r.contact_form, image_url: r.image_url,
    }))
    .sort((a, b) => a.last_name.localeCompare(b.last_name));

  const bills: Bill[] = BILLS.map((b) => ({ ...b, congress_gov_url: null }));
  const evidence: Evidence[] = BILLS.map(sponsorEvidence);
  return { members, bills, evidence, mode: "sample" as const };
}

export function sponsorEvidence(b: (typeof BILLS)[number]): Evidence {
  return {
    id: `sponsor-${b.id}`,
    member_bioguide: b.sponsor_bioguide,
    bill_id: b.id,
    lane: "explicit",
    stance: "sponsor",
    quote: null,
    source_type: "other",
    source_url: b.draft_url,
    source_title: `${b.short_title} draft text`,
    published_at: b.draft_date,
  };
}

// ---------------------------------------------------------------------------
// Derived helpers
// ---------------------------------------------------------------------------
export async function getMember(bioguide: string) {
  const s = await getSnapshot();
  const member = s.members.find((m) => m.bioguide_id === bioguide);
  if (!member) return null;
  return {
    member,
    stances: s.stances[bioguide] ?? {},
    evidence: s.evidence.filter((e) => e.member_bioguide === bioguide),
    bills: s.bills,
  };
}

export async function getBill(id: string) {
  const s = await getSnapshot();
  const bill = s.bills.find((b) => b.id === id);
  if (!bill) return null;
  return { bill, snapshot: s };
}
