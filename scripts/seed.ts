// Seeds/refreshes members (from unitedstates/congress-legislators), tracked bills, and each
// draft author's sponsor record. Safe to run repeatedly; runs daily from GitHub Actions.
//   npm run seed
import { createHash } from "node:crypto";
import { BILLS } from "../src/lib/bills";
import { toMemberRow, type Legislator } from "../src/lib/legislators";
import { serviceClient } from "./lib/supabase";

const LEGISLATORS_URL =
  "https://unitedstates.github.io/congress-legislators/legislators-current.json";

async function main() {
  const db = serviceClient();
  const now = new Date().toISOString();

  const res = await fetch(LEGISLATORS_URL);
  if (!res.ok) throw new Error(`legislators fetch failed: ${res.status}`);
  const rows = ((await res.json()) as Legislator[]).map((l) => ({ ...toMemberRow(l), updated_at: now }));

  const { error: upErr } = await db.from("members").upsert(rows, { onConflict: "bioguide_id" });
  if (upErr) throw upErr;

  // Anyone no longer in the current list has left office.
  const current = rows.map((r) => r.bioguide_id);
  const { error: offErr } = await db
    .from("members")
    .update({ in_office: false })
    .not("bioguide_id", "in", `(${current.join(",")})`);
  if (offErr) throw offErr;

  const { error: billErr } = await db
    .from("bills")
    .upsert(BILLS.map((b) => ({ ...b, updated_at: now })), { onConflict: "id" });
  if (billErr) throw billErr;

  // The draft's author is its sponsor: an official record, so it publishes without review.
  for (const b of BILLS) {
    const { data: doc, error: docErr } = await db
      .from("documents")
      .upsert(
        {
          source_type: "other",
          url: b.draft_url,
          title: `${b.short_title} draft text`,
          published_at: b.draft_date,
          body_text: b.official_title,
          content_hash: createHash("sha256").update(b.draft_url).digest("hex"),
          member_bioguide: b.sponsor_bioguide,
        },
        { onConflict: "url" },
      )
      .select("id")
      .single();
    if (docErr) throw docErr;

    const { error: evErr } = await db.from("evidence").upsert(
      {
        document_id: doc.id,
        member_bioguide: b.sponsor_bioguide,
        bill_id: b.id,
        ai_lane: "explicit",
        ai_stance: "sponsor",
        review_status: "auto_approved",
        lane: "explicit",
        stance: "sponsor",
        reviewed_at: now,
      },
      { onConflict: "document_id,member_bioguide,bill_id", ignoreDuplicates: true },
    );
    if (evErr) throw evErr;
  }

  console.log(`Seeded ${rows.length} members, ${BILLS.length} bills and sponsor records.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
