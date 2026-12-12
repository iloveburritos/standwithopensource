"use server";

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export type SubmitState = { ok: boolean; message: string } | null;

const schema = z.object({
  url: z
    .string()
    .trim()
    .url("Enter a full link, starting with https://")
    .refine((u) => /^https?:\/\//i.test(u), "Enter a full link, starting with https://"),
  member: z.string().regex(/^[A-Z]\d{6}$/).optional().or(z.literal("")),
  bill: z.string().regex(/^[a-z0-9-]+$/).optional().or(z.literal("")),
  note: z.string().trim().max(1000, "Keep the note under 1,000 characters").optional(),
  website: z.string().max(0).optional(), // honeypot: bots fill it, people never see it
});

export async function submitStatement(_prev: SubmitState, form: FormData): Promise<SubmitState> {
  const parsed = schema.safeParse({
    url: form.get("url"),
    member: form.get("member") ?? "",
    bill: form.get("bill") ?? "",
    note: form.get("note") ?? "",
    website: form.get("website") ?? "",
  });
  if (!parsed.success) {
    // Honeypot hits get the same success message so bots learn nothing.
    if (parsed.error.issues.some((i) => i.path[0] === "website")) return { ok: true, message: "Thanks! A reviewer will check it." };
    return { ok: false, message: parsed.error.issues[0].message };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return { ok: false, message: "Submissions open once the site's database is connected. Please check back soon." };
  }

  const db = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await db.from("submissions").insert({
    url: parsed.data.url,
    member_bioguide: parsed.data.member || null,
    bill_id: parsed.data.bill || null,
    note: parsed.data.note || null,
  });
  if (error) return { ok: false, message: "Something went wrong saving your submission. Please try again." };
  return { ok: true, message: "Thanks! A reviewer will check the source before anything is published." };
}
