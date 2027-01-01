/**
 * Zbytek staré Analytiky převedený do nového adminu (Karel 8. 12. 2026: „pokračuj zbytkem staré analytiky“), stejný styl
 * jako schválený mockup: zapojení a herní funkce, poznámky do grafu, pondělní report a peníze (Růst → Peníze).
 * Zdroje beze změny: analytics_events (app_heartbeat = minuta v appce, feature_used, chart_note_added, ad_spend_saved,
 * weekly_report_created, platby z webhooku Stripe), log odpovědí a dny tréninku. Čistá logika testuje e2e/admin-analytika-zbytek.spec.ts.
 */
import { supabaseAdmin } from "@/lib/supabase-admin";
import { pragueDateStr } from "@/lib/date";
import { pulnocPraha } from "@/lib/analytika-server";
import type { Kontext } from "./data";
import type { DnyAktivity } from "./metriky";
import { posunDen } from "./metriky";
import { demoUceni } from "./uceni";
import { demoUdalosti as demoHexik } from "./hexik";
import { cesta, osoba, type Udalost } from "./navstevy";

const den = (iso: string) => pragueDateStr(new Date(iso));
const pct = (n: number, z: number) => (z ? Math.round((n / z) * 100) : null);

// ── Zapojení ──

export const FUNKCE: [string, string][] = [["uloha_dne", "Úloha dne"], ["mise", "Denní mise"], ["truhla", "Truhly"], ["satnik", "Šatník Hexíka"], ["obchudek", "Obchůdek"], ["boss", "Boss týdne"], ["pokojicek", "Pokojíček"], ["sady", "Sady"], ["kalendar", "Adventní kalendář"]];

export interface CislaZapojeni { aktivnich: number; minut: number | null; odpovedi: number; spravne: number; dniTreninku: number }
export interface DlazdiceZapojeni { id: string; nazev: string; hodnota: number | null; predchozi: number | null; format?: "procenta"; info: string }

/** Aktivní žáci v období = aspoň jeden den tréninku, testu nebo diagnostiky. */
export function aktivniVObdobi(dny: DnyAktivity, pocitani: Set<string>, od: string, doo: string): string[] {
  const out: string[] = [];
  for (const [id, s] of dny) { if (!pocitani.has(id)) continue; for (const d of s) if (d >= od && d <= doo) { out.push(id); break; } }
  return out;
}
export function dniTreninku(dny: DnyAktivity, ids: string[], od: string, doo: string): number {
  let n = 0; for (const id of ids) for (const d of dny.get(id) ?? []) if (d >= od && d <= doo) n++; return n;
}

/** Dlaždice zapojení na aktivního žáka za týden (stejně jako stará Analytika), u úspěšnosti posun v bodech. */
export function dlazdiceZapojeni(a: CislaZapojeni, b: CislaZapojeni | null, dni: number): DlazdiceZapojeni[] {
  const tydnu = Math.max(1, dni / 7);
  const naZaka = (x: number | null, c: CislaZapojeni) => (x === null || !c.aktivnich ? null : Math.round((x / c.aktivnich / tydnu) * 10) / 10);
  const tydenText = dni === 1 ? "za den" : "za týden";
  return [
    { id: "minut", nazev: `Minut v appce na žáka ${tydenText}`, hodnota: naZaka(a.minut, a), predchozi: b ? naZaka(b.minut, b) : null, info: "Minuty, kdy měl aktivní žák appku otevřenou a viditelnou (appka posílá znamení každou minutu), vydělené počtem aktivních žáků a týdnů." },
    { id: "odpovedi", nazev: `Odpovědí na žáka ${tydenText}`, hodnota: naZaka(a.odpovedi, a), predchozi: b ? naZaka(b.odpovedi, b) : null, info: "Všechny odpovědi z logu odpovědí (od 26. 11. 2026) na aktivního žáka a týden." },
    { id: "dni", nazev: `Dní tréninku na žáka ${tydenText}`, hodnota: naZaka(a.dniTreninku, a), predchozi: b ? naZaka(b.dniTreninku, b) : null, info: "Kolik různých dní aktivní žák trénoval (trénink, test nebo diagnostika), průměrně za týden." },
    { id: "uspesnost", nazev: "Úspěšnost odpovědí", hodnota: pct(a.spravne, a.odpovedi), predchozi: b ? pct(b.spravne, b.odpovedi) : null, format: "procenta", info: "Podíl správných odpovědí ze všech (i opakované pokusy). Úspěšnost na první pokus je v Učení." },
  ];
}

/** Kolik aktivních žáků v období použilo kterou herní funkci. */
export function pouzitiFunkci(ud: { event_name: string; user_id: string | null; created_at: string; properties: Record<string, unknown> | null }[], aktivni: string[], od: string, doo: string) {
  const mnozina = new Set(aktivni);
  return FUNKCE.map(([k, nazev]) => {
    const kdo = new Set(ud.filter((e) => e.event_name === "feature_used" && e.properties?.f === k && e.user_id && mnozina.has(e.user_id) && den(e.created_at) >= od && den(e.created_at) <= doo).map((e) => e.user_id!));
    return { k, nazev, zaku: kdo.size, podil: pct(kdo.size, aktivni.length) ?? 0 };
  }).sort((x, y) => y.zaku - x.zaku);
}

async function pocet(dotaz: PromiseLike<{ count: number | null; error: unknown }>): Promise<number | null> {
  const { count, error } = await dotaz;
  return error ? null : count ?? 0;
}

/** Načte čísla zapojení pro jedno období (počty se dělají v databázi, ať se netahají tisíce minut). */
export async function nactiZapojeni(k: Kontext, ids: string[], od: string, doo: string, dny: DnyAktivity): Promise<CislaZapojeni> {
  const dniT = dniTreninku(dny, ids, od, doo);
  if (k.demo) {
    const odp = demoUceni().odpovedi.filter((r) => ids.includes(r.user_id) && den(r.created_at) >= od && den(r.created_at) <= doo);
    return { aktivnich: ids.length, minut: null, odpovedi: odp.length, spravne: odp.filter((r) => r.spravne).length, dniTreninku: dniT };
  }
  if (!supabaseAdmin || !ids.length) return { aktivnich: ids.length, minut: ids.length ? null : 0, odpovedi: 0, spravne: 0, dniTreninku: dniT };
  const odIso = new Date(pulnocPraha(od)).toISOString(), doIso = new Date(pulnocPraha(posunDen(doo, 1))).toISOString();
  const sb = supabaseAdmin;
  let minut = 0, odpovedi = 0, spravne = 0, chyba = false;
  for (let i = 0; i < ids.length; i += 150) {
    const cast = ids.slice(i, i + 150);
    const [m, o, s] = await Promise.all([
      pocet(sb.from("analytics_events").select("id", { count: "exact", head: true }).eq("event_name", "app_heartbeat").in("user_id", cast).gte("created_at", odIso).lt("created_at", doIso)),
      pocet(sb.from("odpovedi").select("user_id", { count: "exact", head: true }).in("user_id", cast).gte("created_at", odIso).lt("created_at", doIso)),
      pocet(sb.from("odpovedi").select("user_id", { count: "exact", head: true }).in("user_id", cast).eq("spravne", true).gte("created_at", odIso).lt("created_at", doIso)),
    ]);
    if (m === null) chyba = true;
    minut += m ?? 0; odpovedi += o ?? 0; spravne += s ?? 0;
  }
  return { aktivnich: ids.length, minut: chyba ? null : minut, odpovedi, spravne, dniTreninku: dniT };
}

export async function nactiFunkce(k: Kontext, odIso: string) {
  if (k.demo) return demoHexik().filter((u) => u.event_name === "feature_used");
  if (!supabaseAdmin) return [];
  const { data } = await supabaseAdmin.from("analytics_events").select("event_name, user_id, created_at, properties").eq("event_name", "feature_used").gte("created_at", odIso).limit(20000);
  return (data ?? []) as { event_name: string; user_id: string | null; created_at: string; properties: Record<string, unknown> | null }[];
}

// ── Poznámky do grafu a pondělní report ──

export interface Poznamka { den: string; text: string; reklama?: boolean }

/** Poznámky admina (chart_note_added) a první den útraty každé reklamy. Za stejný den a text platí jeden zápis. */
export async function nactiPoznamky(k: Kontext): Promise<Poznamka[]> {
  if (k.demo) return [{ den: posunDen(pragueDateStr(), -12), text: "Ukázková poznámka: spuštěna reklama" }];
  if (!supabaseAdmin) return [];
  const { data } = await supabaseAdmin.from("analytics_events").select("event_name, properties").in("event_name", ["chart_note_added", "ad_spend_saved"]).order("created_at").limit(5000);
  const out: Poznamka[] = [];
  const prvniUtrata = new Map<string, string>();
  for (const r of data ?? []) {
    const p = (r.properties ?? {}) as Record<string, unknown>;
    const d = typeof p.den === "string" ? p.den : null;
    if (!d) continue;
    if (r.event_name === "chart_note_added" && typeof p.text === "string" && p.text.trim()) out.push({ den: d, text: p.text.trim() });
    if (r.event_name === "ad_spend_saved" && typeof p.zdroj === "string" && Number(p.castka) > 0 && (!prvniUtrata.has(p.zdroj) || d < prvniUtrata.get(p.zdroj)!)) prvniUtrata.set(p.zdroj, d);
  }
  for (const [zdroj, d] of prvniUtrata) out.push({ den: d, text: `Reklama: ${zdroj}`, reklama: true });
  const videno = new Set<string>();
  return out.filter((x) => { const kl = `${x.den}|${x.text}`; if (videno.has(kl)) return false; videno.add(kl); return true; }).sort((a, b) => a.den.localeCompare(b.den));
}

export async function nactiReport(k: Kontext): Promise<{ kdy: string; text: string } | null> {
  if (k.demo) return { kdy: new Date().toISOString(), text: "Ukázkový pondělní report (demo).\nNávštěvníci 120 (minule 98)\nNové účty 9 (minule 7)" };
  if (!supabaseAdmin) return null;
  const { data } = await supabaseAdmin.from("analytics_events").select("created_at, properties").eq("event_name", "weekly_report_created").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) return null;
  return { kdy: data.created_at as string, text: String((data.properties as Record<string, unknown> | null)?.text ?? "") };
}

// ── Peníze (Růst → Peníze) ──

export interface Platba { druh: "predplatne" | "pas" | "test" | "vraceno"; castka: number; den: string; user_id: string | null; nove: boolean }
export interface CislaPenez { prijem: number; plateb: number; novych: number; zrusenych: number; vraceno: number; selhalo: number }
export interface DlazdicePenez { id: string; nazev: string; hodnota: number; predchozi: number | null; kc?: boolean; mensiJeLepsi?: boolean; info: string }

/** Platby z událostí webhooku Stripe: faktura Premium, Pas do přijímaček, online test, vrácení. Jen Kč, částky v haléřích. */
export function platbyZUdalosti(ev: { event_name: string; user_id: string | null; created_at: string; properties: Record<string, unknown> | null }[]): Platba[] {
  const out: Platba[] = [];
  for (const e of ev) {
    const p = e.properties ?? {};
    if (String(p.mena ?? "czk").toLowerCase() !== "czk") continue;
    const castka = Math.round(Number(p.castka ?? 0) / 100);
    const druh = e.event_name === "invoice_paid" ? "predplatne" : e.event_name === "pas_zaplacen" ? "pas" : e.event_name === "online_test_zaplacen" ? "test" : e.event_name === "charge_refunded" ? "vraceno" : null;
    if (!druh) continue;
    out.push({ druh, castka, den: den(e.created_at), user_id: e.user_id, nove: druh === "pas" || (druh === "predplatne" && p.duvod === "subscription_create") });
  }
  return out;
}

export function cislaPenez(platby: Platba[], webhooky: { typ: string; den: string }[], od: string, doo: string): CislaPenez {
  const v = platby.filter((p) => p.den >= od && p.den <= doo);
  const w = webhooky.filter((x) => x.den >= od && x.den <= doo);
  const prijato = v.filter((p) => p.druh !== "vraceno");
  const vraceno = v.filter((p) => p.druh === "vraceno").reduce((s, p) => s + p.castka, 0);
  return {
    prijem: prijato.reduce((s, p) => s + p.castka, 0) - vraceno,
    plateb: prijato.length,
    novych: prijato.filter((p) => p.nove).length,
    zrusenych: w.filter((x) => x.typ === "customer.subscription.deleted").length,
    vraceno,
    selhalo: w.filter((x) => x.typ === "invoice.payment_failed").length,
  };
}

export function dlazdicePenez(a: CislaPenez, b: CislaPenez | null): DlazdicePenez[] {
  return [
    { id: "prijem", nazev: "Příjem", hodnota: a.prijem, predchozi: b?.prijem ?? null, kc: true, info: "Zaplacené faktury Premium, Pasy do přijímaček a online testy minus vrácené platby (jen Kč)." },
    { id: "plateb", nazev: "Plateb", hodnota: a.plateb, predchozi: b?.plateb ?? null, info: "Počet přijatých plateb včetně měsíčních obnov předplatného." },
    { id: "novych", nazev: "Nových zákazníků", hodnota: a.novych, predchozi: b?.novych ?? null, info: "První faktura nového předplatného nebo zaplacený Pas do přijímaček." },
    { id: "zrusenych", nazev: "Zrušená předplatná", hodnota: a.zrusenych, predchozi: b?.zrusenych ?? null, mensiJeLepsi: true, info: "Předplatná, která Stripe ukončil (zrušení zákazníkem nebo po neúspěšných platbách)." },
    { id: "selhalo", nazev: "Neprošlé platby", hodnota: a.selhalo, predchozi: b?.selhalo ?? null, mensiJeLepsi: true, info: "Platby, které neprošly (Stripe je pak zkouší znovu)." },
    { id: "vraceno", nazev: "Vráceno", hodnota: a.vraceno, predchozi: b?.vraceno ?? null, kc: true, mensiJeLepsi: true, info: "Vrácené platby v Kč." },
  ];
}

/** Od otevření Premium po zaplacení (lidé = denní otisk návštěvníka nebo účet). */
export function krokyPremium(ud: Udalost[], platby: Platba[], od: string, doo: string): { nazev: string; pocet: number }[] {
  const lide = (jmeno: string, f?: (u: Udalost) => boolean) => new Set(ud.filter((u) => u.event_name === jmeno && den(u.created_at) >= od && den(u.created_at) <= doo && (!f || f(u))).map(osoba).filter(Boolean)).size;
  const premium = lide("premium_viewed") || lide("page_viewed", (u) => cesta(u).startsWith("/premium"));
  return [
    { nazev: "Otevřeli Premium", pocet: premium },
    { nazev: "Začali platit", pocet: lide("checkout_started") },
    { nazev: "Zaplatili (noví)", pocet: platby.filter((p) => p.nove && p.den >= od && p.den <= doo).length },
  ];
}

export async function nactiPlatby(k: Kontext, odIso: string): Promise<{ platby: Platba[]; webhooky: { typ: string; den: string }[] }> {
  if (k.demo) {
    const d = (o: number) => posunDen(pragueDateStr(), -o);
    return {
      platby: [{ druh: "predplatne", castka: 99, den: d(3), user_id: null, nove: true }, { druh: "pas", castka: 399, den: d(9), user_id: null, nove: true }, { druh: "predplatne", castka: 99, den: d(40), user_id: null, nove: true }],
      webhooky: [{ typ: "invoice.payment_failed", den: d(5) }],
    };
  }
  if (!supabaseAdmin) return { platby: [], webhooky: [] };
  const [{ data: ev }, { data: wh }] = await Promise.all([
    supabaseAdmin.from("analytics_events").select("event_name, user_id, created_at, properties").in("event_name", ["invoice_paid", "charge_refunded", "pas_zaplacen", "online_test_zaplacen"]).gte("created_at", odIso).limit(5000),
    supabaseAdmin.from("webhooky").select("typ, prijato_at").eq("zdroj", "stripe").in("typ", ["customer.subscription.deleted", "invoice.payment_failed"]).gte("prijato_at", odIso).limit(5000),
  ]);
  return {
    platby: platbyZUdalosti((ev ?? []) as Parameters<typeof platbyZUdalosti>[0]),
    webhooky: (wh ?? []).map((w) => ({ typ: w.typ as string, den: den(w.prijato_at as string) })),
  };
}
