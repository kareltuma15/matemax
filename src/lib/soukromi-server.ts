import type { User } from "@supabase/supabase-js";
import { supabaseAdmin } from "./supabase-admin";
import { smiOslovovat, vek15 } from "./ochrana";
import { emailovyStav } from "./emaily/odeslat";

/**
 * Souhlasy a soukromí žáka na serveru (Karel 3. 12. 2026). Souhlasy jsou v tabulce souhlasy jako historie:
 * platí poslední řádek daného druhu. Souhlas rodiče = druh „rodic“, udělil „rodic“.
 */

type Radek = { user_id: string; druh: string; udelen: boolean; created_at: string };

/** Poslední souhlas daného druhu pro každý účet (bez řádku = neuděleno). */
export async function posledniSouhlasy(druh: "rodic" | "novinky_email", userIds?: string[]): Promise<Map<string, boolean>> {
  const m = new Map<string, boolean>();
  if (!supabaseAdmin) return m;
  for (let i = 0; i < 100_000; i += 1000) {
    let q = supabaseAdmin.from("souhlasy").select("user_id, druh, udelen, created_at").eq("druh", druh).order("created_at", { ascending: true }).range(i, i + 999);
    if (userIds) q = q.in("user_id", userIds);
    const { data, error } = await q;
    if (error) break;
    for (const r of (data ?? []) as Radek[]) m.set(r.user_id, r.udelen); // novější přepíše starší
    if ((data ?? []).length < 1000) break;
  }
  return m;
}

export interface StavSoukromi {
  /** true = aspoň 15 let, false = méně, null = neodpověděl. */
  vek15: boolean | null;
  souhlasRodice: boolean;
  /** Smí appka posílat připomínky, novinky a nabízet upozornění. */
  smiOslovovat: boolean;
  novinky: boolean;
  pripominkyOdhlaseny: boolean;
  /** Kolik zařízení má zapnutá upozornění. */
  zarizeniSUpozornenim: number;
}

export async function stavSoukromi(user: User): Promise<StavSoukromi> {
  const [rodic, novinky, push] = await Promise.all([
    posledniSouhlasy("rodic", [user.id]),
    posledniSouhlasy("novinky_email", [user.id]),
    supabaseAdmin ? supabaseAdmin.from("push_subscriptions").select("endpoint", { count: "exact", head: true }).eq("user_id", user.id) : Promise.resolve({ count: 0 }),
  ]);
  const souhlasRodice = rodic.get(user.id) === true;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  return {
    vek15: vek15(meta),
    souhlasRodice,
    smiOslovovat: smiOslovovat(meta, souhlasRodice),
    novinky: novinky.get(user.id) === true,
    pripominkyOdhlaseny: !!emailovyStav(user).odhlaseno,
    zarizeniSUpozornenim: (push as { count: number | null }).count ?? 0,
  };
}
