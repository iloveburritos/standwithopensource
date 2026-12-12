// Address -> state + congressional district, via the free U.S. Census Geocoder.
// The geocoder's "Current" vintage moves to the next Congress's district lines before that
// Congress is sworn in, so we pick the vintage whose districts match the sitting Congress.

const BASE = "https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress";

// Vintage that carries each Congress's districts. Add a row when a new Congress has
// redistricting before "Current" catches up.
const VINTAGE_FOR_CONGRESS: Record<number, string> = { 119: "ACS2025_Current" };

// State FIPS -> postal code
const FIPS: Record<string, string> = {
  "01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT", "10": "DE",
  "11": "DC", "12": "FL", "13": "GA", "15": "HI", "16": "ID", "17": "IL", "18": "IN", "19": "IA",
  "20": "KS", "21": "KY", "22": "LA", "23": "ME", "24": "MD", "25": "MA", "26": "MI", "27": "MN",
  "28": "MS", "29": "MO", "30": "MT", "31": "NE", "32": "NV", "33": "NH", "34": "NJ", "35": "NM",
  "36": "NY", "37": "NC", "38": "ND", "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI",
  "45": "SC", "46": "SD", "47": "TN", "48": "TX", "49": "UT", "50": "VT", "51": "VA", "53": "WA",
  "54": "WV", "55": "WI", "56": "WY", "60": "AS", "66": "GU", "69": "MP", "72": "PR", "78": "VI",
};

/** The Congress in session on a date. Each Congress begins January 3 of an odd year. */
export function currentCongress(d = new Date()) {
  const y = d.getUTCFullYear();
  const startedThisYear = y % 2 === 1 && (d.getUTCMonth() > 0 || d.getUTCDate() >= 3);
  const startYear = y % 2 === 1 ? (startedThisYear ? y : y - 2) : y - 1;
  return (startYear - 1789) / 2 + 1;
}

export type DistrictLookup =
  | { ok: true; state: string; district: number; matchedAddress: string }
  | { ok: false; reason: "not_found" | "error" };

type Geo = Record<string, { GEOID: string }[]>;

async function query(address: string, vintage: string) {
  const url = new URL(BASE);
  url.search = new URLSearchParams({
    address,
    benchmark: "Public_AR_Current",
    vintage,
    format: "json",
  }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`geocoder ${res.status}`);
  const body = await res.json();
  const match = body?.result?.addressMatches?.[0];
  if (!match) return null;
  const geos = match.geographies as Geo;
  const key = Object.keys(geos).find((k) => /^\d+\w\w Congressional Districts$/.test(k));
  if (!key) return null;
  return {
    congress: parseInt(key, 10),
    geoid: geos[key][0]?.GEOID,
    matchedAddress: match.matchedAddress as string,
  };
}

export async function lookupDistrict(address: string, now = new Date()): Promise<DistrictLookup> {
  try {
    const congress = currentCongress(now);
    let hit = await query(address, "Current_Current");
    if (hit && hit.congress !== congress && VINTAGE_FOR_CONGRESS[congress]) {
      hit = await query(address, VINTAGE_FOR_CONGRESS[congress]);
    }
    if (!hit?.geoid) return { ok: false, reason: "not_found" };
    const state = FIPS[hit.geoid.slice(0, 2)];
    const cd = parseInt(hit.geoid.slice(2), 10);
    if (!state) return { ok: false, reason: "not_found" };
    // 00 = at-large, 98 = non-voting delegate; both are district 0 in our data
    return { ok: true, state, district: cd === 98 ? 0 : cd, matchedAddress: hit.matchedAddress };
  } catch {
    return { ok: false, reason: "error" };
  }
}
