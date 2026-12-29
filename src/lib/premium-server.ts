import { supabaseAdmin } from "./supabase-admin";
import { pasPlati } from "./pas";

/** Má účet teď Premium? Stejná pravidla jako usePremium v appce: Pas podle data, zkušební doba podle data, jinak příznak. */
export async function maPremium(userId: string): Promise<boolean> {
  if (!supabaseAdmin) return false;
  const { data, error } = await supabaseAdmin.from("user_premium").select("is_premium, trial_expires_at, premium_do").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  const p = data as { is_premium?: boolean; trial_expires_at?: string | null; premium_do?: string | null } | null;
  if (!p) return false;
  if (p.premium_do) return pasPlati(p.premium_do);
  return !!p.is_premium && (!p.trial_expires_at || Date.parse(p.trial_expires_at) > Date.now());
}
