/**
 * Domů adminu ve stylu Wixu (mockup schválený 30. 11. 2026): analytika s výběrem období, porovnáním
 * s předchozím obdobím a grafem po dnech (u „Dnes“ po hodinách) a živá Aktivita. Jen čtení z databáze.
 * Čísla: návštěvy appky (různá zařízení za den z page_viewed), nové registrace, trénovalo žáků,
 * vyřešené příklady (souhrny tréninků), tržby v MateMaxu (Premium, pas, online test, minus vrácené), přihlášky na online test.
 */
import { supabaseAdmin } from "../supabase-admin";
import { pragueDateStr } from "../date";
import type { Aktivita, Zak } from "./typy";
import { nazevPlatby } from "./nakupy";
import { nazevDiagUdalosti } from "../diag-rozdelana";

export type ObdobiDomu = "30" | "7" | "tyden" | "dnes";
export const OBDOBI_DOMU: { id: ObdobiDomu; nazev: string }[] = [
  { id: "30", nazev: "30 dní" }, { id: "7", nazev: "7 dní" }, { id: "tyden", nazev: "Tento týden" }, { id: "dnes", nazev: "Dnes" },
];
export const obdobiZ = (v: unknown): ObdobiDomu => (v === "7" || v === "tyden" || v === "dnes" ? v : "30");

const DEN = 86_400_000;
/** Půlnoc pražského dne (YYYY-MM-DD) jako okamžik. */
function pulnoc(den: string): number {
  const t = Date.parse(den + "T00:00:00Z");
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Prague" }).format(new Date(t)));
  return t - (h % 24) * 3_600_000;
}

export interface Rozsah { od: number; do: number; predOd: number; predDo: number; koše: number; poHodinach: boolean; popis: string }

export function rozsah(o: ObdobiDomu, ted = Date.now()): Rozsah {
  const dnes = pragueDateStr(new Date(ted)), zacDnes = pulnoc(dnes);
  const fmt = (t: number) => new Date(t).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", timeZone: "Europe/Prague" });
  if (o === "dnes") return { od: zacDnes, do: ted, predOd: zacDnes - DEN, predDo: ted - DEN, koše: 24, poHodinach: true, popis: "Dnes proti včerejšku ve stejný čas" };
  if (o === "tyden") {
    const dow = (new Date(zacDnes + 12 * 3_600_000).getUTCDay() + 6) % 7; // pondělí = 0
    const od = zacDnes - dow * DEN;
    return { od, do: ted, predOd: od - 7 * DEN, predDo: ted - 7 * DEN, koše: dow + 1, poHodinach: false, popis: `Od pondělí ${fmt(od)} proti stejné části minulého týdne` };
  }
  const n = o === "7" ? 7 : 30, od = zacDnes - (n - 1) * DEN;
  return { od, do: ted, predOd: od - n * DEN, predDo: od, koše: n, poHodinach: false, popis: `${fmt(od)}–dnes proti ${fmt(od - n * DEN)}–${fmt(od - DEN)}` };
}

export interface Metrika { id: string; nazev: string; hodnota: number; predchozi: number; rada: number[]; jednotka?: string; odkaz?: string }

const kos = (r: Rozsah, t: number) => Math.floor((t - r.od) / (r.poHodinach ? 3_600_000 : DEN));

/** Načte řádky po tisících (Supabase vrací nejvýš 1000 najednou). */
async function vse<T>(dotaz: (od: number, doo: number) => PromiseLike<{ data: T[] | null }>, max = 30_000): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < max; i += 1000) {
    const { data } = await dotaz(i, i + 999);
    out.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return out;
}

function spocitej(r: Rozsah, casy: { t: number; v: number; klic?: string }[]): { hodnota: number; predchozi: number; rada: number[] } {
  const rada = new Array(r.koše).fill(0);
  let hodnota = 0, predchozi = 0;
  const videno = new Set<string>(), videnoPred = new Set<string>();
  for (const c of casy) {
    if (c.t >= r.od && c.t <= r.do) {
      if (c.klic) { if (videno.has(c.klic)) continue; videno.add(c.klic); }
      hodnota += c.v;
      const k = kos(r, c.t);
      if (k >= 0 && k < r.koše) rada[k] += c.v;
    } else if (c.t >= r.predOd && c.t <= r.predDo) {
      if (c.klic) { if (videnoPred.has(c.klic)) continue; videnoPred.add(c.klic); }
      predchozi += c.v;
    }
  }
  return { hodnota, predchozi, rada };
}

export async function nactiAnalytiku(o: ObdobiDomu, zaci: Zak[], aktivita: Aktivita[], demo: boolean): Promise<{ r: Rozsah; metriky: Metrika[] }> {
  const r = rozsah(o);
  const odIso = new Date(r.predOd).toISOString();
  const den = (d: string) => pulnoc(d) + 12 * 3_600_000; // aktivita má jen den: počítá se do poledne toho dne
  const registrace = spocitej(r, zaci.map((z) => ({ t: Date.parse(z.registrace), v: 1 })));
  const trenovalo = spocitej(r, aktivita.filter((a) => a.druh === "trenink").map((a) => ({ t: r.poHodinach ? den(a.den) : den(a.den), v: 1, klic: `${a.user_id}` })));
  let navstevy = { hodnota: 0, predchozi: 0, rada: new Array(r.koše).fill(0) }, priklady = navstevy, trzby = navstevy, testy = navstevy;
  if (!demo && supabaseAdmin) {
    const db = supabaseAdmin;
    const [pv, proc, platby, prihl] = await Promise.all([
      vse<{ created_at: string; properties: { v?: string } | null }>((a, b) => db.from("analytics_events").select("created_at, properties").eq("event_name", "page_viewed").gte("created_at", odIso).order("created_at").range(a, b)),
      vse<{ kdy: string; temata: { n?: number }[] | null }>((a, b) => db.from("procvicovani").select("kdy, temata").gte("kdy", odIso).order("kdy").range(a, b)),
      vse<{ created_at: string; event_name: string; properties: { castka?: number } | null }>((a, b) => db.from("analytics_events").select("created_at, event_name, properties").in("event_name", ["invoice_paid", "pas_zaplacen", "online_test_zaplacen", "charge_refunded"]).gte("created_at", odIso).order("created_at").range(a, b), 5000),
      vse<{ enrolled_at: string }>((a, b) => db.from("online_test_enrollments").select("enrolled_at").eq("payment_status", "paid").gte("enrolled_at", odIso).order("enrolled_at").range(a, b), 5000),
    ]);
    navstevy = spocitej(r, pv.map((e) => { const t = Date.parse(e.created_at); return { t, v: 1, klic: `${pragueDateStr(new Date(t))}|${e.properties?.v ?? e.created_at}` }; }));
    priklady = spocitej(r, proc.map((p) => ({ t: Date.parse(p.kdy), v: (p.temata ?? []).reduce((s, x) => s + (Number(x.n) || 0), 0) })));
    trzby = spocitej(r, platby.map((p) => ({ t: Date.parse(p.created_at), v: (Number(p.properties?.castka ?? 0) / 100) * (p.event_name === "charge_refunded" ? -1 : 1) })));
    testy = spocitej(r, prihl.map((p) => ({ t: Date.parse(p.enrolled_at), v: 1 })));
  }
  // „Trénovalo žáků“ = různí žáci za celé období; v grafu počet žáků v daném dni
  const radaTren = new Array(r.koše).fill(0);
  if (!r.poHodinach) for (const a of aktivita) if (a.druh === "trenink") { const k = kos(r, den(a.den)); if (k >= 0 && k < r.koše) radaTren[k]++; }
  return {
    r,
    metriky: [
      { id: "navstevy", nazev: "Návštěvy appky", ...navstevy, odkaz: "/admin/novy/cisla/web" },
      { id: "registrace", nazev: "Nové registrace", ...registrace, odkaz: "/admin/novy/zaci?segment=novi" },
      { id: "trenovalo", nazev: "Trénovalo žáků", ...trenovalo, rada: r.poHodinach ? trenovalo.rada : radaTren, odkaz: "/admin/novy/zaci" },
      { id: "priklady", nazev: "Vyřešené příklady", ...priklady, odkaz: "/admin/novy/cisla/uceni" },
      { id: "trzby", nazev: "Tržby v MateMaxu", ...trzby, jednotka: "Kč", odkaz: "/admin/novy/cisla/penize" },
      { id: "testy", nazev: "Přihlášky na online test", ...testy, odkaz: "/admin/novy/testy" },
    ],
  };
}

export interface PolozkaAktivity { cas: string; typ: "trenink" | "novy" | "platba" | "test" | "diagnostika" | "zprava"; titulek: string; text: string; href?: string; userId?: string }

/** Aktivita (nejnovější nahoře) z posledních 7 dní: registrace, tréninky, platby, online test, diagnostiky, zprávy. */
export async function nactiFeed(zaci: Zak[], jm: (id: string) => string, demo: boolean, limit = 15): Promise<PolozkaAktivity[]> {
  const od = new Date(Date.now() - 7 * DEN).toISOString();
  const tr = (id: string) => zaci.find((z) => z.id === id)?.trida ?? 9;
  const out: PolozkaAktivity[] = zaci.filter((z) => z.registrace >= od).map((z) => ({ cas: z.registrace, typ: "novy" as const, titulek: `Nový žák: ${jm(z.id)}`, text: `${z.trida}. tř.`, href: `/admin/novy/zaci/${z.id}`, userId: z.id }));
  if (demo || !supabaseAdmin) return out.sort((a, b) => b.cas.localeCompare(a.cas)).slice(0, limit);
  const db = supabaseAdmin;
  const ids = new Set(zaci.map((z) => z.id));
  const [proc, ev, prihl, odev, zpr] = await Promise.all([
    db.from("procvicovani").select("user_id, kdy, temata").gte("kdy", od).order("kdy", { ascending: false }).limit(40),
    db.from("analytics_events").select("user_id, event_name, created_at, properties").in("event_name", ["invoice_paid", "pas_zaplacen", "online_test_zaplacen", "charge_refunded", "diagnostic_completed"]).gte("created_at", od).order("created_at", { ascending: false }).limit(40),
    db.from("online_test_enrollments").select("user_id, enrolled_at, osloveni").eq("payment_status", "paid").gte("enrolled_at", od).order("enrolled_at", { ascending: false }).limit(20),
    db.from("online_test_submissions").select("submitted_at, enrollment_id, arch_soubory").not("submitted_at", "is", null).gte("submitted_at", od).order("submitted_at", { ascending: false }).limit(20),
    db.from("schranka").select("id, created_at, stav").gte("created_at", od).order("created_at", { ascending: false }).limit(10),
  ]);
  for (const p of proc.data ?? []) {
    if (!ids.has(p.user_id as string)) continue;
    const t = (p.temata ?? []) as { k?: string; n?: number; ok?: number }[];
    const n = t.reduce((s, x) => s + (x.n ?? 0), 0), ok = t.reduce((s, x) => s + (x.ok ?? 0), 0);
    out.push({ cas: p.kdy as string, typ: "trenink", titulek: `Trénink: ${jm(p.user_id as string)}`, text: `${tr(p.user_id as string)}. tř. · ${n} příkladů, ${ok} správně`, href: `/admin/novy/zaci/${p.user_id}`, userId: p.user_id as string });
  }
  for (const e of ev.data ?? []) {
    const u = e.user_id as string | null, castka = Math.round(Number((e.properties as { castka?: number } | null)?.castka ?? 0) / 100);
    if (e.event_name === "diagnostic_completed") { if (u && ids.has(u)) out.push({ cas: e.created_at as string, typ: "diagnostika", titulek: `${nazevDiagUdalosti(e.properties as { cast?: unknown } | null)}: ${jm(u)}`, text: `${tr(u)}. tř.`, href: `/admin/novy/zaci/${u}`, userId: u }); continue; }
    const co = `${nazevPlatby(e.event_name as string, e.properties as { duvod?: string } | null)}${castka ? ` · ${castka.toLocaleString("cs-CZ")} Kč` : ""}`;
    const znamy = u && ids.has(u);
    out.push({ cas: e.created_at as string, typ: "platba", titulek: znamy ? `${e.event_name === "charge_refunded" ? "Vráceno" : "Nákup"}: ${jm(u)}` : co, text: znamy ? `${tr(u)}. tř. · ${co}` : "", href: znamy ? `/admin/novy/zaci/${u}` : "/admin/novy/rust?tab=penize", userId: znamy ? u : undefined });
  }
  for (const p of prihl.data ?? []) out.push({ cas: p.enrolled_at as string, typ: "test", titulek: "Přihláška na online test", text: (p.osloveni as string | null) ?? (ids.has(p.user_id as string) ? jm(p.user_id as string) : ""), href: "/admin/novy/testy" });
  for (const s of odev.data ?? []) out.push({ cas: s.submitted_at as string, typ: "test", titulek: "Odevzdaný arch z online testu", text: `${((s.arch_soubory as unknown[] | null) ?? []).length} souborů`, href: "/admin/novy/testy" });
  for (const z of zpr.data ?? []) out.push({ cas: z.created_at as string, typ: "zprava", titulek: "Nová zpráva", text: z.stav === "nove" ? "nepřečtená" : "", href: "/admin/novy/zpravy?tab=schranka" });
  return out.sort((a, b) => b.cas.localeCompare(a.cas)).slice(0, limit);
}
