# Stand With Open Source

**standwithopensource.com** tracks where every current member of the U.S. House and Senate stands on proposed AI legislation that affects open-source and open-weight AI. Each stance links to the member's own words or official record.

Tracked bills (both are drafts, so stances show where members are leaning):

- **TRACE Act** (Rep. Gottheimer): identity registration for anyone uploading or downloading covered AI models
- **SAFE AI Act** (Rep. Jacobs): federal oversight of frontier AI developers

## How it works

```
 sources ──► documents ──► prefilter ──► classifier ──► review queue ──► public site
 (press       (raw text)    (keywords)    (Claude)       (/admin)         (published
  releases,                                                               evidence only)
  Cong. Record,
  Congress.gov,
  submissions)
```

1. **Ingest** (GitHub Actions, every 15–30 min): member press releases (RSS feeds or scrapers), the Congressional Record (GovInfo API), and bill actions (Congress.gov API).
2. **Prefilter**: a free keyword pass using each bill's `keywords` and `related_keywords`.
3. **Classify**: Claude Haiku 5.5 checks relevance, then Claude Opus 5.5 extracts, for each member and bill:
   - the lane (`explicit`, `related` or `irrelevant`)
   - a suggested stance
   - a confidence score
   - the **verbatim quote**
   - a rationale
4. **Review**: a reviewer approves, edits, rejects or flags each item. One approval publishes it. Reviewers can promote a `related` item to `explicit`. Official records (sponsor, cosponsor, votes) publish automatically. Every decision is written to `audit_log`.
5. **Publish**:
   - A member's stance on a bill is their **most recent approved explicit evidence**.
   - `related` evidence appears on the member's page as context and never changes their stance.
   - Members with no explicit evidence show **No public position**.

Stance scale: Sponsor · Cosponsor · Supports · Leans support · Undecided · Leans oppose · Opposes · *No public position*.

## Stack

- Next.js (App Router, TypeScript, Tailwind) on Vercel
- Supabase: Postgres, reviewer logins, row-level security
- GitHub Actions for scheduled ingestion
- Claude API for classification
- Data: [`unitedstates/congress-legislators`](https://github.com/unitedstates/congress-legislators), Congress.gov API, GovInfo API, Census Geocoder (find your representative)

## Repo layout

```
supabase/migrations/   database schema (tables, views, RLS, audit trigger)
src/lib/bills.ts       tracked bills: summaries, keywords (source of truth)
scripts/seed.ts        refresh members and bills
src/app/               website and /admin review interface
```

## Setup

1. Create a Supabase project. Apply the migration with `supabase link` then `supabase db push`, or paste the SQL into the SQL editor.
2. `cp .env.example .env.local` and fill in the keys.
3. `npm install`
4. `npm run seed` loads 539 members and 2 bills.
5. `npm run dev`

Without Supabase settings the site runs in **preview mode**: real members and bills, and only the sponsor records (no invented positions).

To add a reviewer: invite them in Supabase Auth, then run `insert into reviewers (user_id, email) values ('<auth user id>', '<email>');`.

## Roadmap

- [x] Schema, row-level security, audit log, stance views
- [x] Member and bill seeding
- [x] Public site: directory with filters, member pages, bill pages ("Our take: coming soon"), methodology
- [x] Find your rep by address (Census Geocoder, matched to the sitting Congress), call-your-rep buttons
- [ ] Ingestion: Congress.gov bill status/cosponsors, Congressional Record, press releases (RSS first, then scrapers)
- [ ] Classifier (prefilter → Haiku relevance → Opus stance extraction)
- [ ] `/admin` review queue: Stance-changing and Context tabs, audit-sample review
- [x] Public "submit a statement" form (saves once Supabase is connected)
- [ ] Deploy to Vercel at standwithopensource.com

## License

Code is MIT-licensed (see [LICENSE](LICENSE)). Member data comes from the public-domain [unitedstates/congress-legislators](https://github.com/unitedstates/congress-legislators) project.
