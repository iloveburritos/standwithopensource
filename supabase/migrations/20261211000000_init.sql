-- Stand With Open Source: core schema
-- Pipeline: documents (raw sources) -> evidence (AI suggestion + human review) -> member_bill_stance (public view)

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type chamber as enum ('house', 'senate');

create type source_type as enum (
  'press_release',         -- member office press releases (RSS / scraped)
  'congressional_record',  -- floor statements via GovInfo
  'congress_gov',          -- official actions: sponsorship, cosponsorship, votes
  'submission',            -- statement submitted by the public, then fetched
  'other'
);

-- explicit:   clearly refers to the bill -> can set the member's stance
-- related:    same policy area, no clear bill reference -> shown as context only
-- irrelevant: dropped (a random sample is kept for audit)
create type evidence_lane as enum ('explicit', 'related', 'irrelevant');

create type stance as enum (
  'sponsor', 'cosponsor',
  'supports', 'leans_support', 'undecided', 'leans_oppose', 'opposes'
);

create type review_status as enum (
  'pending',        -- waiting for a reviewer
  'approved',       -- approved by a reviewer (published)
  'auto_approved',  -- official record (sponsor/cosponsor/vote), published without review
  'rejected',       -- reviewer rejected (not about the bill, wrong member, misquote...)
  'flagged'         -- reviewer wants a second opinion / discussion
);

-- ---------------------------------------------------------------------------
-- Members of Congress (seeded from unitedstates/congress-legislators)
-- ---------------------------------------------------------------------------
create table members (
  bioguide_id    text primary key,
  full_name      text not null,
  first_name     text not null,
  last_name      text not null,
  party          text not null,                 -- 'Democrat' | 'Republican' | 'Independent' | ...
  chamber        chamber not null,
  state          char(2) not null,
  district       int,                           -- null for senators; 0 for at-large
  senate_class   int,
  phone          text,                          -- DC office, used for the call CTA
  office_address text,
  website        text,
  contact_form   text,
  rss_url        text,                          -- press release feed, if known
  press_url      text,                          -- press release listing page (for scrapers)
  image_url      text,
  term_start     date,
  term_end       date,
  in_office      boolean not null default true,
  updated_at     timestamptz not null default now()
);
create index members_state_idx on members (state, chamber, district);

-- ---------------------------------------------------------------------------
-- Bills being tracked
-- ---------------------------------------------------------------------------
create table bills (
  id               text primary key,             -- slug, e.g. 'trace-act'
  short_title      text not null,
  official_title   text not null,
  sponsor_bioguide text references members (bioguide_id),
  status           text not null default 'draft',-- 'draft' | 'introduced' | 'passed_house' | ...
  congress         int,
  bill_type        text,                         -- 'hr' | 's' once introduced
  bill_number      int,
  draft_url        text,
  draft_date       date,
  congress_gov_url text,
  summary          text not null,
  open_source_impact text,                       -- neutral description of what it does to open models
  our_take         text,                         -- advocacy copy; null renders "Coming soon"
  keywords         text[] not null default '{}', -- explicit-reference prefilter terms
  related_keywords text[] not null default '{}', -- policy-area prefilter terms
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Raw source documents
-- ---------------------------------------------------------------------------
create table documents (
  id              uuid primary key default gen_random_uuid(),
  source_type     source_type not null,
  url             text not null unique,
  title           text,
  published_at    timestamptz,
  body_text       text not null,
  content_hash    text not null,
  member_bioguide text references members (bioguide_id), -- author / speaker if known
  prefilter_hit   boolean not null default false,
  classified_at   timestamptz,
  fetched_at      timestamptz not null default now()
);
create index documents_unclassified_idx on documents (fetched_at) where prefilter_hit and classified_at is null;
create index documents_member_idx on documents (member_bioguide);

-- ---------------------------------------------------------------------------
-- Evidence: one row per (document, member, bill) the classifier found.
-- ai_* columns are the model's suggestion; the rest is the human decision.
-- ---------------------------------------------------------------------------
create table evidence (
  id              uuid primary key default gen_random_uuid(),
  document_id     uuid not null references documents (id) on delete cascade,
  member_bioguide text not null references members (bioguide_id),
  bill_id         text not null references bills (id),

  ai_lane         evidence_lane not null,
  ai_stance       stance,
  ai_confidence   numeric(3, 2) check (ai_confidence between 0 and 1),
  ai_quote        text,
  ai_rationale    text,
  ai_model        text,

  review_status   review_status not null default 'pending',
  lane            evidence_lane,      -- final lane (reviewer may promote related -> explicit)
  stance          stance,             -- final stance (explicit lane only)
  quote           text,               -- final verbatim quote shown publicly
  reviewer_id     uuid,
  reviewer_note   text,
  reviewed_at     timestamptz,
  is_audit_sample boolean not null default false,

  created_at      timestamptz not null default now(),
  unique (document_id, member_bioguide, bill_id),
  check (lane is distinct from 'explicit' or stance is not null)
);
create index evidence_queue_idx on evidence (review_status, ai_lane, created_at);
create index evidence_member_bill_idx on evidence (member_bioguide, bill_id);

-- ---------------------------------------------------------------------------
-- Public submissions ("you missed a statement")
-- ---------------------------------------------------------------------------
create table submissions (
  id              uuid primary key default gen_random_uuid(),
  url             text not null,
  member_bioguide text references members (bioguide_id),
  bill_id         text references bills (id),
  note            text,
  status          text not null default 'new',  -- 'new' | 'ingested' | 'rejected'
  document_id     uuid references documents (id),
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reviewers and audit log
-- ---------------------------------------------------------------------------
create table reviewers (
  user_id    uuid primary key,                  -- auth.users.id
  email      text not null unique,
  role       text not null default 'reviewer' check (role in ('reviewer', 'admin')),
  created_at timestamptz not null default now()
);

create table audit_log (
  id          bigint generated always as identity primary key,
  evidence_id uuid not null references evidence (id) on delete cascade,
  actor_id    uuid,
  action      text not null,
  before      jsonb,
  after       jsonb,
  at          timestamptz not null default now()
);

create table ingest_runs (
  id          bigint generated always as identity primary key,
  job         text not null,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  ok          boolean,
  stats       jsonb,
  error       text
);

-- ---------------------------------------------------------------------------
-- Audit trigger: every review decision is recorded
-- ---------------------------------------------------------------------------
create function log_evidence_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (old.review_status, old.lane, old.stance, old.quote)
     is distinct from (new.review_status, new.lane, new.stance, new.quote) then
    insert into audit_log (evidence_id, actor_id, action, before, after)
    values (
      new.id, new.reviewer_id, new.review_status::text,
      jsonb_build_object('status', old.review_status, 'lane', old.lane, 'stance', old.stance, 'quote', old.quote),
      jsonb_build_object('status', new.review_status, 'lane', new.lane, 'stance', new.stance, 'quote', new.quote)
    );
  end if;
  return new;
end $$;

create trigger evidence_review_audit
after update on evidence
for each row execute function log_evidence_review();

-- ---------------------------------------------------------------------------
-- Public views
-- ---------------------------------------------------------------------------
-- All published evidence with its source.
create view published_evidence with (security_invoker = true) as
select
  e.id, e.member_bioguide, e.bill_id, e.lane, e.stance, e.quote, e.reviewed_at,
  d.source_type, d.url as source_url, d.title as source_title, d.published_at
from evidence e
join documents d on d.id = e.document_id
where e.review_status in ('approved', 'auto_approved')
  and e.lane in ('explicit', 'related');

-- Current stance per member per bill = most recent published explicit evidence.
-- Members with no row here show "No public position".
create view member_bill_stance with (security_invoker = true) as
select distinct on (member_bioguide, bill_id)
  member_bioguide, bill_id, stance, quote, source_url, source_title, published_at, id as evidence_id
from published_evidence
where lane = 'explicit'
order by member_bioguide, bill_id, published_at desc nulls last, reviewed_at desc nulls last;

-- ---------------------------------------------------------------------------
-- Row level security
-- Anonymous visitors: read members, bills, published evidence; insert submissions.
-- Reviewers: read/update everything in the review pipeline.
-- Ingestion jobs use the service role key, which bypasses RLS.
-- ---------------------------------------------------------------------------
create function is_reviewer() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from reviewers where user_id = auth.uid());
$$;

alter table members     enable row level security;
alter table bills       enable row level security;
alter table documents   enable row level security;
alter table evidence    enable row level security;
alter table submissions enable row level security;
alter table reviewers   enable row level security;
alter table audit_log   enable row level security;
alter table ingest_runs enable row level security;

create policy "public read members" on members for select using (true);
create policy "public read bills"   on bills   for select using (true);

create policy "public read published documents" on documents for select using (
  exists (select 1 from evidence e where e.document_id = documents.id
          and e.review_status in ('approved', 'auto_approved'))
  or is_reviewer()
);
create policy "public read published evidence" on evidence for select using (
  review_status in ('approved', 'auto_approved') or is_reviewer()
);
create policy "reviewers update evidence" on evidence for update
  using (is_reviewer()) with check (is_reviewer() and reviewer_id = auth.uid());

create policy "anyone can submit" on submissions for insert with check (status = 'new' and document_id is null);
create policy "reviewers read submissions"   on submissions for select using (is_reviewer());
create policy "reviewers update submissions" on submissions for update using (is_reviewer());

create policy "reviewers read reviewers" on reviewers   for select using (is_reviewer());
create policy "reviewers read audit"     on audit_log   for select using (is_reviewer());
create policy "reviewers read runs"      on ingest_runs for select using (is_reviewer());

-- Explicit table privileges (row-level security above still decides which rows).
-- Don't rely on Supabase's default grants, which newer projects may not apply.
grant usage on schema public to anon, authenticated, service_role;
grant select on members, bills, documents, evidence, published_evidence, member_bill_stance to anon, authenticated;
grant insert on submissions to anon, authenticated;
grant update on evidence, submissions to authenticated;
grant select on submissions, reviewers, audit_log, ingest_runs to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
