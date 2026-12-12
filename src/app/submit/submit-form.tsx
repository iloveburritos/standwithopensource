"use client";

import { useActionState } from "react";
import { submitStatement, type SubmitState } from "./actions";

type Opt = { id: string; label: string };
const field =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20";

export function SubmitForm({ members, bills, defaultMember, defaultBill }: {
  members: Opt[]; bills: Opt[]; defaultMember: string; defaultBill: string;
}) {
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitStatement, null);

  if (state?.ok) {
    return <p className="mt-6 rounded-lg bg-violet-50 p-4 text-violet-900 ring-1 ring-violet-200">{state.message}</p>;
  }

  return (
    <form action={action} className="mt-6 grid gap-4">
      <div>
        <label htmlFor="url" className="mb-1 block text-sm font-medium">Link to the statement *</label>
        <input id="url" name="url" type="url" required placeholder="https://" className={field} />
      </div>
      <div>
        <label htmlFor="member" className="mb-1 block text-sm font-medium">Member of Congress</label>
        <select id="member" name="member" defaultValue={defaultMember} className={field}>
          <option value="">Not sure / several</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="bill" className="mb-1 block text-sm font-medium">Bill</label>
        <select id="bill" name="bill" defaultValue={defaultBill} className={field}>
          <option value="">Not sure / both</option>
          {bills.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="note" className="mb-1 block text-sm font-medium">Anything we should know? <span className="font-normal text-stone-500">(optional)</span></label>
        <textarea id="note" name="note" rows={3} maxLength={1000} className={field}
          placeholder="e.g. the relevant quote is in the third paragraph" />
      </div>
      {/* Honeypot: hidden from people and screen readers */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {state && !state.ok && <p className="text-sm text-amber-800" role="alert">{state.message}</p>}
      <button disabled={pending} className="justify-self-start rounded-lg bg-violet-700 px-5 py-2.5 font-semibold text-white hover:bg-violet-800 disabled:opacity-60">
        {pending ? "Sending…" : "Submit"}
      </button>
      <p className="text-xs text-stone-500">We don&apos;t collect your name or email.</p>
    </form>
  );
}
