import { createClient } from "@supabase/supabase-js";

// Service-role client for ingestion jobs. Bypasses RLS: never import this from app code.
export function serviceClient() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example)");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
