import type { Member, Stance } from "./types";

// Display order, most supportive first. "none" = no public position.
export const STANCE_ORDER: (Stance | "none")[] = [
  "sponsor",
  "cosponsor",
  "supports",
  "leans_support",
  "undecided",
  "leans_oppose",
  "opposes",
  "none",
];

export const STANCE_LABEL: Record<Stance | "none", string> = {
  sponsor: "Sponsor",
  cosponsor: "Cosponsor",
  supports: "Supports",
  leans_support: "Leans support",
  undecided: "Undecided",
  leans_oppose: "Leans oppose",
  opposes: "Opposes",
  none: "No public position",
};

// Deliberately not green/red (reads as good/bad) and not blue/red (reads as party).
// Colors describe position on the bill, not our judgment of it.
export const STANCE_STYLE: Record<Stance | "none", { chip: string; bar: string }> = {
  sponsor: { chip: "bg-violet-800 text-white", bar: "bg-violet-800" },
  cosponsor: { chip: "bg-violet-700 text-white", bar: "bg-violet-700" },
  supports: { chip: "bg-violet-600 text-white", bar: "bg-violet-600" },
  leans_support: { chip: "bg-violet-100 text-violet-900 ring-1 ring-violet-300", bar: "bg-violet-300" },
  undecided: { chip: "bg-stone-200 text-stone-800", bar: "bg-stone-400" },
  leans_oppose: { chip: "bg-amber-100 text-amber-900 ring-1 ring-amber-300", bar: "bg-amber-300" },
  opposes: { chip: "bg-amber-600 text-white", bar: "bg-amber-600" },
  none: { chip: "bg-white text-stone-500 ring-1 ring-stone-300", bar: "bg-stone-200" },
};

export const PARTY_ABBR: Record<string, string> = {
  Democrat: "D",
  Republican: "R",
  Independent: "I",
  Libertarian: "L",
};

export const STATE_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AS: "American Samoa", AZ: "Arizona", AR: "Arkansas",
  CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
  FL: "Florida", GA: "Georgia", GU: "Guam", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine",
  MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
  MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire",
  NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota",
  MP: "Northern Mariana Islands", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  PR: "Puerto Rico", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VI: "U.S. Virgin Islands",
  VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

export function memberTitle(m: Member) {
  if (m.chamber === "senate") return "Sen.";
  return ["DC", "GU", "VI", "AS", "MP"].includes(m.state) ? "Del." : m.state === "PR" ? "Res. Comm." : "Rep.";
}

/** e.g. "D-NJ-5", "R-TX", "D-VT-At-large" */
export function memberSeat(m: Member) {
  const p = PARTY_ABBR[m.party] ?? m.party.slice(0, 1);
  if (m.chamber === "senate") return `${p}-${m.state}`;
  return `${p}-${m.state}-${m.district ? m.district : "AL"}`;
}

export function seatLong(m: Member) {
  const state = STATE_NAMES[m.state] ?? m.state;
  if (m.chamber === "senate") return `Senator from ${state}`;
  return m.district ? `${state}'s ${ordinal(m.district)} District` : `${state} (at-large)`;
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
