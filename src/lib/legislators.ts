// Mapping from unitedstates/congress-legislators to our `members` row. Shared by the seed job
// and the site's sample mode.

export type Term = {
  type: "rep" | "sen";
  start: string;
  end: string;
  state: string;
  district?: number;
  class?: number;
  party: string;
  url?: string;
  rss_url?: string;
  contact_form?: string;
  address?: string;
  phone?: string;
};

export type Legislator = {
  id: { bioguide: string };
  name: { first: string; last: string; official_full?: string; nickname?: string };
  terms: Term[];
};

export function toMemberRow(l: Legislator) {
  const t = l.terms[l.terms.length - 1];
  const first = l.name.nickname ?? l.name.first;
  return {
    bioguide_id: l.id.bioguide,
    full_name: l.name.official_full ?? `${first} ${l.name.last}`,
    first_name: first,
    last_name: l.name.last,
    party: t.party,
    chamber: (t.type === "sen" ? "senate" : "house") as "senate" | "house",
    state: t.state,
    district: t.type === "rep" ? (t.district ?? 0) : null,
    senate_class: t.class ?? null,
    phone: t.phone ?? null,
    office_address: t.address ?? null,
    website: t.url ?? null,
    contact_form: t.contact_form ?? null,
    rss_url: t.rss_url ?? null,
    image_url: `https://unitedstates.github.io/images/congress/225x275/${l.id.bioguide}.jpg`,
    term_start: t.start,
    term_end: t.end,
    in_office: true,
  };
}
