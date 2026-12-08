/**
 * Analytika v novém adminu po vzoru Wixu (Karel schválil mockup 8. 12. 2026, docs/admin-2026-12/mockup-admin-wix.html, část 2).
 * Zdroj: měření appky v analytics_events (stejné jako Chování: page_viewed, page_left, kliky, registrace…), seznam žáků
 * (registrace se zdrojem), aktivita (dny s tréninkem) a útrata za reklamu (ad_spend_saved). Nic nového se neměří.
 * Člověk = přihlášený žák (user_id) nebo denní otisk návštěvníka bez účtu (platí jen jeden den, bez cookies), proto
 * „noví a vracející se“ = bez účtu / s účtem. Polohu (IP) neukládáme, takže ji ani neukazujeme.
 * Čistá logika je bez databáze, testuje e2e/admin-analytika.spec.ts.
 */
import { supabaseAdmin } from "@/lib/supabase-admin";
import { pragueDateStr } from "@/lib/date";
import type { Kontext } from "./data";
import type { Aktivita, Zak } from "./typy";
import { nazevStranky, navstevy, osoba, s, stranky, type StatStranky, type Udalost } from "./navstevy";
import { posunDen } from "./metriky";

export const OBDOBI_ANALYTIKY = [["1", "Dnes"], ["7", "7 dní"], ["30", "30 dní"], ["90", "90 dní"]] as const;
export type DnyAnalytiky = 1 | 7 | 30 | 90;
export const dnyZ = (v: unknown): DnyAnalytiky => (v === "1" ? 1 : v === "7" ? 7 : v === "90" ? 90 : 30);

const hodina = (iso: string) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Prague" }).format(new Date(iso)));
const den = (iso: string) => pragueDateStr(new Date(iso));
/** Den v týdnu v Praze, pondělí = 0. */
const denTydne = (d: string) => (new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7;

export interface Obdobi { dni: DnyAnalytiky; od: string; do: string; predOd: string; predDo: string; popis: string }

export function obdobiAnalytiky(dni: DnyAnalytiky, dnes: string): Obdobi {
  const od = posunDen(dnes, -(dni - 1)), predDo = posunDen(od, -1), predOd = posunDen(predDo, -(dni - 1));
  const f = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric" });
  return { dni, od, do: dnes, predOd, predDo, popis: dni === 1 ? "Dnes proti včerejšku do stejné hodiny" : `${f(od)} – ${f(dnes)} proti ${f(predOd)} – ${f(predDo)}` };
}

export interface Dlazdice { id: string; nazev: string; hodnota: number; predchozi: number; rada: number[]; jednotka?: string; format?: "procenta" | "cas"; mensiJeLepsi?: boolean; info: string }
export interface BodGrafu { d: string; stitek: string; ted: number; pred: number; registrace: number }
export interface Zarizeni { nazev: string; lide: number; registrace: number }

export interface Analytika {
  o: Obdobi;
  dlazdice: Dlazdice[];
  graf: BodGrafu[];
  sUctem: number; bezUctu: number;
  stranky: StatStranky[];
  zarizeni: Zarizeni[];
  /** [den v týdnu 0–6][dvouhodinový blok 0–11] = počet různých lidí */
  mapa: number[][];
  spicka: { den: number; blok: number; lide: number } | null;
}

const DNY = ["pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota", "neděle"];
export const NAZVY_DNU = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];
export const popisSpicky = (x: { den: number; blok: number }) => `${DNY[x.den]} ${x.blok * 2}–${x.blok * 2 + 2} h`;

/** Počty pro jedno období (dny od–do včetně) a řadu po koších (dnech, u „Dnes“ po hodinách). */
function spocitejObdobi(ud: Udalost[], zaci: Zak[], od: string, doo: string, poHodinach: boolean) {
  const v = ud.filter((u) => { const d = den(u.created_at); return d >= od && d <= doo; });
  const kosu = poHodinach ? 24 : Math.round((Date.parse(`${doo}T12:00:00Z`) - Date.parse(`${od}T12:00:00Z`)) / 86_400_000) + 1;
  const kos = (iso: string) => (poHodinach ? hodina(iso) : Math.round((Date.parse(`${den(iso)}T12:00:00Z`) - Date.parse(`${od}T12:00:00Z`)) / 86_400_000));
  const lide = new Set<string>(), poKosich = Array.from({ length: kosu }, () => new Set<string>());
  let zobrazeni = 0;
  const radaZobr = new Array(kosu).fill(0);
  for (const u of v) {
    const o = osoba(u); if (!o) continue;
    if (u.event_name !== "page_viewed") continue;
    lide.add(o); zobrazeni++;
    const k = kos(u.created_at);
    if (k >= 0 && k < kosu) { poKosich[k].add(o); radaZobr[k]++; }
  }
  const nav = navstevy(v);
  const radaNav = new Array(kosu).fill(0);
  for (const n of nav) { const k = kos(n.zacatek); if (k >= 0 && k < kosu) radaNav[k]++; }
  // délka návštěvy: od první do poslední akce, u jediné akce se bere čas na stránce (page_left), strop 1 h
  const sekundyOdchodu = new Map<string, number>();
  for (const u of v) if (u.event_name === "page_left") { const o = osoba(u); const sek = Number(u.p.sekund); if (o && Number.isFinite(sek) && sek > 0) sekundyOdchodu.set(o + u.created_at.slice(0, 13), sek); }
  const delky = nav.map((n) => Math.min(3600, Math.max((Date.parse(n.konec) - Date.parse(n.zacatek)) / 1000, sekundyOdchodu.get(n.osoba + n.zacatek.slice(0, 13)) ?? 0)));
  // odchod po jedné stránce: návštěva s jedním zobrazením a bez kliknutí, formuláře, ukázky nebo registrace
  const podleOsoby = new Map<string, Udalost[]>();
  for (const u of v) { const o = osoba(u); if (o) podleOsoby.set(o, [...(podleOsoby.get(o) ?? []), u]); }
  let jednaStranka = 0;
  for (const n of nav) {
    const ev = (podleOsoby.get(n.osoba) ?? []).filter((u) => u.created_at >= n.zacatek && u.created_at <= n.konec);
    const pv = ev.filter((u) => u.event_name === "page_viewed").length;
    const akce = ev.some((u) => !["page_viewed", "page_left"].includes(u.event_name));
    if (pv <= 1 && !akce) jednaStranka++;
  }
  const reg = zaci.filter((z) => { const d = den(z.registrace); return d >= od && d <= doo; });
  const radaReg = new Array(kosu).fill(0);
  for (const z of reg) { const k = kos(z.registrace); if (k >= 0 && k < kosu) radaReg[k]++; }
  return {
    lide: lide.size, radaLide: poKosich.map((x) => x.size), zobrazeni, radaZobr, navstev: nav.length, radaNav,
    delka: delky.length ? Math.round(delky.reduce((a, b) => a + b, 0) / delky.length) : 0,
    jednaStranka: nav.length ? Math.round((jednaStranka / nav.length) * 100) : 0,
    registrace: reg.length, radaReg,
    sUctem: [...lide].filter((o) => o.startsWith("u:")).length,
  };
}

export function spocitejAnalytiku(ud: Udalost[], zaci: Zak[], aktivita: Aktivita[], o: Obdobi, ted_ = new Date().toISOString()): Analytika {
  const poHod = o.dni === 1;
  const ted = spocitejObdobi(ud, zaci, o.od, o.do, poHod);
  // u „Dnes“ se včerejšek bere jen do stejné hodiny, ať se srovnává srovnatelné
  const doHodiny = hodina(ted_);
  const vcera = (iso: string) => !poHod || hodina(iso) <= doHodiny;
  const pred = spocitejObdobi(ud.filter((u) => vcera(u.created_at)), zaci.filter((z) => den(z.registrace) !== o.predDo || vcera(z.registrace)), o.predOd, o.predDo, poHod);
  const tren = (od: string, doo: string) => new Set(aktivita.filter((a) => a.druh === "trenink" && a.den >= od && a.den <= doo).map((a) => a.user_id)).size;
  const radaTren = poHod ? new Array(24).fill(0) : Array.from({ length: ted.radaLide.length }, (_, i) => new Set(aktivita.filter((a) => a.druh === "trenink" && a.den === posunDen(o.od, i)).map((a) => a.user_id)).size);
  const konv = (r: number, l: number) => (l ? Math.round((r / l) * 1000) / 10 : 0);
  const dlazdice: Dlazdice[] = [
    { id: "lide", nazev: "Návštěvníci", hodnota: ted.lide, predchozi: pred.lide, rada: ted.radaLide, info: "Různí lidé: přihlášený žák nebo návštěvník bez účtu (ten se pozná jen v rámci jednoho dne, bez cookies)." },
    { id: "navstevy", nazev: "Návštěvy", hodnota: ted.navstev, predchozi: pred.navstev, rada: ted.radaNav, info: "Návštěva = akce jednoho člověka s mezerou nejvýš 30 minut." },
    { id: "zobrazeni", nazev: "Zobrazení stránek", hodnota: ted.zobrazeni, predchozi: pred.zobrazeni, rada: ted.radaZobr, info: "Kolikrát se otevřela nějaká stránka appky nebo webu." },
    { id: "delka", nazev: "Průměrná návštěva", hodnota: ted.delka, predchozi: pred.delka, rada: [], format: "cas", info: "Od první do poslední akce v návštěvě, u jediné stránky čas na ní. Strop 1 hodina." },
    { id: "odchod", nazev: "Odešli po 1 stránce", hodnota: ted.jednaStranka, predchozi: pred.jednaStranka, rada: [], format: "procenta", mensiJeLepsi: true, info: "Podíl návštěv s jedinou stránkou bez kliknutí, vyplňování, ukázkového příkladu nebo registrace." },
    { id: "registrace", nazev: "Registrace", hodnota: ted.registrace, predchozi: pred.registrace, rada: ted.radaReg, info: `Nové účty (bez testovacích a admina). Konverze návštěvník → účet ${konv(ted.registrace, ted.lide - ted.sUctem).toLocaleString("cs-CZ")} % (minule ${konv(pred.registrace, pred.lide - pred.sUctem).toLocaleString("cs-CZ")} %).` },
    { id: "trenovalo", nazev: "Trénovalo žáků", hodnota: tren(o.od, o.do), predchozi: tren(o.predOd, o.predDo), rada: radaTren, info: "Různí žáci s aspoň jedním dokončeným tréninkem v období." },
  ];
  const graf: BodGrafu[] = ted.radaLide.map((v, i) => {
    const d = poHod ? o.do : posunDen(o.od, i);
    return { d, stitek: poHod ? `${i}:00` : `${Number(d.slice(8))}. ${Number(d.slice(5, 7))}.`, ted: v, pred: pred.radaLide[i] ?? 0, registrace: ted.radaReg[i] ?? 0 };
  });

  // zařízení: lidé podle zařízení první stránky, registrace podle odeslání formuláře
  const zar = new Map<string, { lide: Set<string>; reg: Set<string> }>();
  const vObdobi = ud.filter((u) => { const d = den(u.created_at); return d >= o.od && d <= o.do; });
  for (const u of vObdobi) {
    const os = osoba(u); if (!os) continue;
    const z = s(u.p.zarizeni) ?? "neznámé";
    const x = zar.get(z) ?? { lide: new Set(), reg: new Set() };
    if (u.event_name === "page_viewed") x.lide.add(os);
    if (u.event_name === "signup_submitted" || u.event_name === "signup_google_started") x.reg.add(os);
    zar.set(z, x);
  }
  const NAZEV_ZAR: Record<string, string> = { mobil: "Mobil", pocitac: "Počítač", tablet: "Tablet" };
  const zarizeni = [...zar].filter(([, x]) => x.lide.size).map(([k, x]) => ({ nazev: NAZEV_ZAR[k] ?? k, lide: x.lide.size, registrace: x.reg.size })).sort((a, b) => b.lide - a.lide);

  // kdy lidé chodí: různí lidé po dni v týdnu a dvouhodinovém bloku
  const bunky = Array.from({ length: 7 }, () => Array.from({ length: 12 }, () => new Set<string>()));
  for (const u of vObdobi) { if (u.event_name !== "page_viewed") continue; const os = osoba(u); if (os) bunky[denTydne(den(u.created_at))][Math.floor(hodina(u.created_at) / 2)].add(os); }
  const mapa = bunky.map((r) => r.map((x) => x.size));
  let spicka: Analytika["spicka"] = null;
  mapa.forEach((r, d) => r.forEach((n, b) => { if (n > 0 && (!spicka || n > spicka.lide)) spicka = { den: d, blok: b, lide: n }; }));

  return { o, dlazdice, graf, sUctem: ted.sUctem, bezUctu: ted.lide - ted.sUctem, stranky: stranky(vObdobi), zarizeni, mapa, spicka };
}

// ── Teď v MateMaxu ─────────────────────────────────────────────────────────

export interface Zive { zaci: string[]; anonymne: number; kde: { nazev: string; lide: number }[] }

/** Kdo je v appce teď: žáci s minutovým signálem za 2 min, návštěvníci bez účtu se zobrazením za 5 min, a kde jsou. */
export async function nactiZive(k: Kontext, idsZaku: Set<string>): Promise<Zive> {
  if (k.demo) {
    const ids = [...idsZaku].slice(0, 2);
    return { zaci: ids, anonymne: 1, kde: [{ nazev: "Trénink", lide: 1 }, { nazev: "Hexík", lide: 1 }, { nazev: "Úvodní stránka", lide: 1 }] };
  }
  if (!supabaseAdmin) return { zaci: [], anonymne: 0, kde: [] };
  const [{ data: hb }, { data: pv }] = await Promise.all([
    supabaseAdmin.from("analytics_events").select("user_id, properties").eq("event_name", "app_heartbeat").gte("created_at", new Date(Date.now() - 120_000).toISOString()).limit(300),
    supabaseAdmin.from("analytics_events").select("properties").eq("event_name", "page_viewed").gte("created_at", new Date(Date.now() - 300_000).toISOString()).limit(500),
  ]);
  const kde = new Map<string, Set<string>>();
  const pridej = (c: unknown, kdo: string) => { const n = nazevStranky(typeof c === "string" && c ? c.split("?")[0] : "/"); kde.set(n, (kde.get(n) ?? new Set()).add(kdo)); };
  const zaci = new Set<string>();
  for (const r of (hb ?? []) as { user_id: string | null; properties: Record<string, unknown> | null }[]) if (r.user_id && idsZaku.has(r.user_id)) { zaci.add(r.user_id); pridej(r.properties?.cesta, r.user_id); }
  const anon = new Set<string>();
  for (const r of (pv ?? []) as { properties: Record<string, unknown> | null }[]) { const p = r.properties ?? {}; if (p.prihlasen || typeof p.v !== "string") continue; anon.add(p.v); pridej(p.cesta, `v:${p.v}`); }
  return { zaci: [...zaci], anonymne: anon.size, kde: [...kde].map(([nazev, x]) => ({ nazev, lide: x.size })).sort((a, b) => b.lide - a.lide).slice(0, 6) };
}

