export type Chamber = "house" | "senate";

export type Stance =
  | "sponsor"
  | "cosponsor"
  | "supports"
  | "leans_support"
  | "undecided"
  | "leans_oppose"
  | "opposes";

export type Member = {
  bioguide_id: string;
  full_name: string;
  first_name: string;
  last_name: string;
  party: string;
  chamber: Chamber;
  state: string;
  district: number | null;
  phone: string | null;
  office_address: string | null;
  website: string | null;
  contact_form: string | null;
  image_url: string | null;
};

export type Bill = {
  id: string;
  short_title: string;
  official_title: string;
  sponsor_bioguide: string | null;
  status: string;
  draft_url: string | null;
  congress_gov_url: string | null;
  summary: string;
  open_source_impact: string | null;
  our_take: string | null;
};

export type SourceType = "press_release" | "congressional_record" | "congress_gov" | "submission" | "other";

export type Evidence = {
  id: string;
  member_bioguide: string;
  bill_id: string;
  lane: "explicit" | "related";
  stance: Stance | null;
  quote: string | null;
  source_type: SourceType;
  source_url: string;
  source_title: string | null;
  published_at: string | null;
};

/** Everything the public site renders, fetched once and cached. */
export type Snapshot = {
  members: Member[];
  bills: Bill[];
  evidence: Evidence[]; // published only
  /** current stance: stances[bioguide][billId] */
  stances: Record<string, Record<string, Evidence>>;
  mode: "live" | "sample";
};
