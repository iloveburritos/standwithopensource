"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MemberPhoto } from "@/components/member-photo";
import { STANCE_LABEL, STANCE_ORDER, STANCE_STYLE, STATE_NAMES, memberSeat, memberTitle } from "@/lib/stance";
import type { Member, Stance } from "@/lib/types";

export type DirectoryRow = { member: Member; stances: Record<string, Stance | null> };
type BillRef = { id: string; short_title: string };

const select =
  "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20";

export function Directory({ rows, bills }: { rows: DirectoryRow[]; bills: BillRef[] }) {
  const [q, setQ] = useState("");
  const [chamber, setChamber] = useState("");
  const [party, setParty] = useState("");
  const [state, setState] = useState("");
  const [billStance, setBillStance] = useState<Record<string, string>>({});

  const parties = useMemo(() => [...new Set(rows.map((r) => r.member.party))].sort(), [rows]);
  const states = useMemo(() => [...new Set(rows.map((r) => r.member.state))].sort(), [rows]);

  const filtered = rows.filter(({ member: m, stances }) => {
    if (q && !`${m.full_name} ${m.state} ${STATE_NAMES[m.state] ?? ""}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (chamber && m.chamber !== chamber) return false;
    if (party && m.party !== party) return false;
    if (state && m.state !== state) return false;
    for (const [bill, want] of Object.entries(billStance)) {
      if (!want) continue;
      const s = stances[bill] ?? "none";
      if (want === "any_position" ? s === "none" : s !== want) return false;
    }
    return true;
  });

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2 rounded-xl bg-white p-3 ring-1 ring-stone-200">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or state"
          aria-label="Search by name or state"
          className={`${select} min-w-48 flex-1`}
        />
        <select aria-label="Chamber" className={select} value={chamber} onChange={(e) => setChamber(e.target.value)}>
          <option value="">House and Senate</option>
          <option value="house">House</option>
          <option value="senate">Senate</option>
        </select>
        <select aria-label="Party" className={select} value={party} onChange={(e) => setParty(e.target.value)}>
          <option value="">All parties</option>
          {parties.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select aria-label="State" className={select} value={state} onChange={(e) => setState(e.target.value)}>
          <option value="">All states</option>
          {states.map((s) => <option key={s} value={s}>{STATE_NAMES[s] ?? s}</option>)}
        </select>
        {bills.map((b) => (
          <select key={b.id} aria-label={`Position on ${b.short_title}`} className={select}
            value={billStance[b.id] ?? ""} onChange={(e) => setBillStance({ ...billStance, [b.id]: e.target.value })}>
            <option value="">{b.short_title}: any</option>
            <option value="any_position">{b.short_title}: has a position</option>
            {STANCE_ORDER.map((s) => <option key={s} value={s}>{b.short_title}: {STANCE_LABEL[s]}</option>)}
          </select>
        ))}
      </div>

      <p className="mt-4 text-sm text-stone-500" aria-live="polite">{filtered.length} members</p>

      <div className="mt-2 overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-4 py-3 font-medium">Member</th>
              <th className="px-4 py-3 font-medium">Seat</th>
              {bills.map((b) => <th key={b.id} className="px-4 py-3 font-medium">{b.short_title}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filtered.map(({ member: m, stances }) => (
              <tr key={m.bioguide_id} className="hover:bg-stone-50">
                <td className="px-4 py-2">
                  <Link href={`/politicians/${m.bioguide_id}`} className="flex items-center gap-3 font-medium text-stone-900 hover:underline">
                    <MemberPhoto member={m} className="h-10 w-8" />
                    <span>{memberTitle(m)} {m.full_name}</span>
                  </Link>
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-stone-600">{memberSeat(m)}</td>
                {bills.map((b) => {
                  const s = stances[b.id] ?? "none";
                  return (
                    <td key={b.id} className="px-4 py-2">
                      <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STANCE_STYLE[s].chip}`}>
                        {STANCE_LABEL[s]}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
