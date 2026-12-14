"use client";

/**
 * Plán po testu nanečisto v prohlížeči a u účtu.
 * - Odkaz z appky Vyhodnocení testů se do přihlášení drží jen v tomto zařízení (matemax-doporuceni-odkaz),
 *   aby se po registraci neztratil. Na server se nic neposílá, dokud si žák plán sám neuloží.
 * - Uložený plán: tabulka plan_po_testu (jeden na účet) + kopie v prohlížeči, kdyby tabulka ještě nebyla.
 * - Splněno: v každém doporučeném tématu aspoň 10 správných odpovědí od uložení plánu.
 * - Kopie v prohlížeči patří jednomu účtu (uid). Na sdíleném telefonu ji jiný účet nevidí –
 *   dřív se plán jednoho žáka ukazoval každému, kdo se na tom zařízení přihlásil.
 */
import { supabase } from "./supabase";
import { reportDbError } from "./db-error";
import { loadGamification } from "./gamification";
import { normalizujDoporuceni, nazevTematu, type Doporuceni } from "./doporuceni";
import { DAREK_NA_TEMA, zbyva, type Pouzito } from "./ochutnavka";
import { isTopicLocked } from "./subscription";

const KLIC_ODKAZ = "matemax-doporuceni-odkaz";
const KLIC_PLAN = "matemax-plan-po-testu";
const SPLNENO_SPRAVNE = 10;

export interface PlanPoTestu {
  doporuceni: Doporuceni;
  zaklad: Record<string, number>;
  ulozeno: string;
  splneno?: string | null;
  /** Účet, kterému kopie v prohlížeči patří (bez uid = uložil host). */
  uid?: string | null;
}

/** Smí tenhle účet použít kopii plánu z prohlížeče? Host jen svou (bez uid), přihlášený jen svou. */
export function lokalniPlanPatri(plan: Pick<PlanPoTestu, "uid"> | null, userId: string | null): boolean {
  if (!plan) return false;
  return userId ? plan.uid === userId : !plan.uid;
}

// ── odkaz čekající na přihlášení ──
export function ulozOdkaz(token: string): void {
  try { localStorage.setItem(KLIC_ODKAZ, JSON.stringify({ token, kdy: Date.now() })); } catch { /* soukromé okno */ }
}
export function nactiOdkaz(): string | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KLIC_ODKAZ) ?? "null") as { token: string; kdy: number } | null;
    // po 30 dnech odkaz zapomeneme
    if (!raw || Date.now() - raw.kdy > 30 * 86400000) return null;
    return raw.token;
  } catch { return null; }
}
export function zapomenOdkaz(): void {
  try { localStorage.removeItem(KLIC_ODKAZ); } catch { /* nic */ }
}

function spravneTed(): Record<string, number> {
  const stats = loadGamification().topicStats;
  return Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, v.correct]));
}

/**
 * Výchozí stav plánu: správné odpovědi z prohlížeče i z účtu, u každého tématu to vyšší. Na novém zařízení je
 * prohlížeč prázdný a obnova (ProgressSync) může doběhnout až po plánu, starší odpovědi by se pak započítaly
 * do plánu a ten by se hned označil za splněný. Null = stav účtu se nepodařilo zjistit.
 */
async function spravneSUctem(userId: string): Promise<Record<string, number> | null> {
  if (!supabase) return spravneTed();
  const { data, error } = await supabase.from("user_gamification").select("state").eq("user_id", userId).maybeSingle();
  if (error) { reportDbError("plan_po_testu.postup", error); return null; }
  const out = spravneTed();
  const stats = (data?.state as { topicStats?: Record<string, { correct?: number }> } | undefined)?.topicStats ?? {};
  for (const [k, v] of Object.entries(stats)) out[k] = Math.max(out[k] ?? 0, v.correct ?? 0);
  return out;
}

function lokalniPlan(): PlanPoTestu | null {
  try {
    const p = JSON.parse(localStorage.getItem(KLIC_PLAN) ?? "null") as PlanPoTestu | null;
    if (!p) return null;
    const d = normalizujDoporuceni(p.doporuceni);
    return d ? { ...p, doporuceni: d } : null;
  } catch { return null; }
}

/** Uloží doporučení jako plán k účtu (přepíše starší). Vrací false, když žák není přihlášený. */
export async function ulozPlan(doporuceni: Doporuceni): Promise<boolean> {
  const uid = supabase ? (await supabase.auth.getSession()).data.session?.user.id ?? null : null;
  const zaklad = (uid ? await spravneSUctem(uid) : null) ?? spravneTed();
  const plan: PlanPoTestu = { doporuceni, zaklad, ulozeno: new Date().toISOString(), splneno: null, uid };
  try { localStorage.setItem(KLIC_PLAN, JSON.stringify(plan)); } catch { /* nic */ }
  zapomenOdkaz();
  if (!supabase) return true;
  if (!uid) return false;
  const { error } = await supabase.from("plan_po_testu").upsert({
    user_id: uid, zdroj: "nanecisto", doporuceni, zaklad: plan.zaklad, ulozeno_at: plan.ulozeno, splneno_at: null,
  });
  reportDbError("plan_po_testu.upsert", error);
  return true;
}

/** Plán přihlášeného žáka: ze serveru, jinak z prohlížeče. Novější vyhrává. */
export async function nactiPlan(userId: string | null): Promise<PlanPoTestu | null> {
  const ulozeny = lokalniPlan();
  const lokal = lokalniPlanPatri(ulozeny, userId) ? ulozeny : null;
  if (!supabase || !userId) return lokal;
  const { data, error } = await supabase
    .from("plan_po_testu")
    .select("doporuceni, zaklad, ulozeno_at, splneno_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return lokal;
  const d = normalizujDoporuceni(data.doporuceni);
  if (!d) return lokal;
  let zaklad = (data.zaklad ?? {}) as Record<string, number>;
  // Plán, který sestavil server z výsledku testu (propojení s Vyhodnocením testů): postup se počítá
  // od chvíle, kdy ho žák poprvé uvidí, protože server je v tu chvíli nezná spolehlivě.
  if (zaklad._novy) {
    const uctu = await spravneSUctem(userId);
    zaklad = uctu ?? spravneTed();
    // Bez stavu z účtu výchozí stav neukládáme, zkusí se to při příštím otevření
    if (uctu) {
      const { error: e } = await supabase.from("plan_po_testu").update({ zaklad }).eq("user_id", userId);
      reportDbError("plan_po_testu.zaklad", e);
    }
  }
  const server: PlanPoTestu = { doporuceni: d, zaklad, ulozeno: data.ulozeno_at as string, splneno: data.splneno_at as string | null, uid: userId };
  const vysledek = lokal && lokal.ulozeno > server.ulozeno ? lokal : server;
  try { localStorage.setItem(KLIC_PLAN, JSON.stringify(vysledek)); } catch { /* nic */ }
  return vysledek;
}

/** Kolik správných odpovědí přibylo v každém doporučeném tématu od uložení plánu. */
export function postupPlanu(plan: PlanPoTestu): { k: string; pribylo: number; cil: number }[] {
  const ted = spravneTed();
  const temata = [...new Set(plan.doporuceni.top.map((t) => t.k))];
  return temata.map((k) => ({ k, pribylo: Math.max(0, (ted[k] ?? 0) - (plan.zaklad[k] ?? 0)), cil: SPLNENO_SPRAVNE }));
}

export function jeSplneny(plan: PlanPoTestu): boolean {
  return !!plan.splneno || postupPlanu(plan).every((p) => p.pribylo >= p.cil);
}

export interface PolozkaPlanu {
  k: string;
  nazev: string;
  /** Body z testu (části téhož tématu sečtené). */
  pts: number;
  max: number;
  pribylo: number;
  cil: number;
  hotovo: boolean;
  /** Kolik příkladů z dárku zbývá (null = téma je pro žáka volné). */
  darek: number | null;
  /** Dárek z Premium tématu je vyčerpaný: bez Premium v něm plán dál nepokračuje. */
  vycerpano: boolean;
}

/**
 * Témata plánu seřazená podle bodů, které v testu utekly. Dnes je na řadě první, které není splněné ani
 * vyčerpané. Bez Premium má žák z tématu jen `DAREK_NA_TEMA` příkladů, takže deset správných nemusí stihnout:
 * vyčerpané téma se proto přeskočí, aby plán nezůstal navždy viset na zamčeném tématu.
 */
export function polozkyPlanu(plan: PlanPoTestu, isPremium: boolean, pouzito: Pouzito): PolozkaPlanu[] {
  return postupPlanu(plan)
    .map((p) => {
      const casti = plan.doporuceni.top.filter((t) => t.k === p.k);
      const hotovo = p.pribylo >= p.cil;
      const darek = isTopicLocked(p.k, isPremium) ? zbyva(pouzito, p.k) : null;
      return {
        ...p,
        nazev: nazevTematu(casti.length === 1 ? casti[0] : { k: p.k }),
        pts: casti.reduce((a, t) => a + t.pts, 0),
        max: casti.reduce((a, t) => a + t.max, 0),
        hotovo, darek, vycerpano: !hotovo && darek === 0,
      };
    })
    .sort((a, b) => (b.max - b.pts) - (a.max - a.pts));
}

export const prikladuNaDnes = (p: Pick<PolozkaPlanu, "darek">) => Math.min(DAREK_NA_TEMA, p.darek ?? DAREK_NA_TEMA);

/** Témata rozpracovaného plánu z tohoto zařízení (předvýběr cvičného testu). Splněný nebo cizí třídy = nic. */
export function temataPlanuLokalne(trida: 5 | 9): string[] {
  const p = lokalniPlan();
  if (!p || p.splneno || p.doporuceni.g !== (trida === 5 ? "m5" : "m9")) return [];
  return postupPlanu(p).map((x) => x.k);
}

/** Zapíše splnění plánu (jednou). */
export async function oznacSplneny(plan: PlanPoTestu, userId: string | null): Promise<void> {
  const kdy = new Date().toISOString();
  try { localStorage.setItem(KLIC_PLAN, JSON.stringify({ ...plan, splneno: kdy })); } catch { /* nic */ }
  if (!supabase || !userId) return;
  const { error } = await supabase.from("plan_po_testu").update({ splneno_at: kdy }).eq("user_id", userId);
  reportDbError("plan_po_testu.splneno", error);
}
