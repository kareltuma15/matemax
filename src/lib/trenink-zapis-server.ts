import type { SupabaseClient } from "@supabase/supabase-js";
import { pragueDateStr } from "./date";

/** Kontrola a přírůstek zápisu tréninku (čistá logika pro /api/trenink-zapis, testuje e2e/zapis-treninku.spec.ts). */
export interface TemaZapisu { k: string; s?: string; n: number; ok: number }
export interface ZapisTreninku { kdy: string; sekund: number; temata: TemaZapisu[] }
const DEN = 86_400_000;

export function normalizujZapis(x: unknown, ted: number = Date.now()): ZapisTreninku | null {
  const b = x as { kdy?: unknown; sekund?: unknown; temata?: unknown } | null;
  if (!b || typeof b.kdy !== "string" || !Array.isArray(b.temata) || !b.temata.length || b.temata.length > 40) return null;
  const t = Date.parse(b.kdy);
  if (!Number.isFinite(t) || t > ted + 5 * 60_000 || t < ted - 14 * DEN) return null;
  const temata: TemaZapisu[] = [];
  for (const r of b.temata as { k?: unknown; s?: unknown; n?: unknown; ok?: unknown }[]) {
    const n = Number(r?.n), ok = Number(r?.ok);
    if (typeof r?.k !== "string" || !/^[a-z0-9_]{2,40}$/.test(r.k) || !Number.isInteger(n) || !Number.isInteger(ok) || n < 1 || n > 300 || ok < 0 || ok > n) return null;
    if (r.s !== undefined && (typeof r.s !== "string" || !/^[a-z0-9_]{1,40}$/.test(r.s))) return null;
    temata.push({ k: r.k, ...(r.s ? { s: r.s as string } : {}), n, ok });
  }
  return { kdy: new Date(t).toISOString(), sekund: Math.min(86_400, Math.max(0, Math.round(Number(b.sekund) || 0))), temata };
}

const soucet = (t: { n?: number; ok?: number }[]) => t.reduce<{ n: number; ok: number }>((s, x) => ({ n: s.n + (x.n ?? 0), ok: s.ok + (x.ok ?? 0) }), { n: 0, ok: 0 });

/** Co přibylo proti tomu, co už je zapsané; null = nic nového (opakované odeslání). */
export function prirustek(stare: { n?: number; ok?: number }[] | null, nove: TemaZapisu[]): { total: number; correct: number; xp_earned: number } | null {
  const a = soucet(stare ?? []), b = soucet(nove), total = b.n - a.n;
  if (total <= 0) return null;
  const correct = Math.min(total, Math.max(0, b.ok - a.ok));
  return { total, correct, xp_earned: correct * 10 + (total - correct) };
}

/** Zapíše sadu a do sessions přírůstek. Vrací stav odpovědi HTTP (204 = na serveru je všechno). */
export async function zapisSadu(db: SupabaseClient, userId: string, z: ZapisTreninku): Promise<number> {
  const datum = pragueDateStr(new Date(z.kdy));
  const chyba = (m: string) => { console.error("[trenink-zapis]", m); return 500; };
  const radek = () => db.from("procvicovani").select("id, sekund, temata").eq("user_id", userId).eq("kdy", z.kdy).order("id").limit(1).maybeSingle();
  // Dvě odeslání téže sady mohou přijít naráz (zavřená stránka a hned otevřená další): platí jen jedno, druhé se srovná s ním
  let d: ReturnType<typeof prirustek> = null, zapsano = false;
  for (let pokus = 0; pokus < 3 && !zapsano; pokus++) {
    const { data: stare, error } = await radek();
    if (error) return chyba(error.message);
    d = prirustek((stare?.temata ?? null) as { n?: number; ok?: number }[] | null, z.temata);
    if (!d) return 204;
    if (stare) {
      const { data, error: e1 } = await db.from("procvicovani").update({ sekund: Math.max(z.sekund, (stare.sekund as number) + 1), temata: z.temata }).eq("id", stare.id).eq("sekund", stare.sekund).select("id");
      if (e1) return chyba(e1.message);
      zapsano = !!data?.length;
    } else {
      const { data: novy, error: e1 } = await db.from("procvicovani").insert({ user_id: userId, datum, kdy: z.kdy, sekund: z.sekund, temata: z.temata }).select("id").single();
      if (e1) return chyba(e1.message);
      const { data: prvni, error: e3 } = await radek();
      if (e3) return chyba(e3.message);
      if (prvni && prvni.id !== novy.id) await db.from("procvicovani").delete().eq("id", novy.id);
      else zapsano = true;
    }
  }
  if (!zapsano || !d) return 409;
  const { error: e2 } = await db.from("sessions").insert({ user_id: userId, date: datum, ...d });
  if (e2) console.error("[trenink-zapis] sessions", e2.message);
  return 204;
}
