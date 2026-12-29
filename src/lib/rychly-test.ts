/**
 * Test na 10 minut (Karel schválil návrh 29. 12. 2026): 5 úloh na úrovni přijímaček, každá z jiného tématu.
 * Témata vybírá appka: nejvýš dvě slabší (plán, test nanečisto, diagnostika), zbytek ta, která v testu nebyla nejdéle.
 * Bez rýsování a bez ANO/NE a přiřazování, ty se do dvou minut nevejdou. Zdarma pro všechny i s Premium tématy.
 * Čistá logika bez Reactu, testuje e2e/rychly-test.spec.ts.
 */
import type { DBExample, Trida } from "@/types";
import { TEMA_LABELS } from "@/types";
import { typCasti, type UlohaTestu } from "./cvicny-test-5";
import { bodyUlohy, poradiUrovne, temataKratkehoTestu } from "./kratky-test";

export const RYCHLY_SEKUND = 10 * 60;
export const RYCHLY_ULOH = 5;
export const RYCHLY_HISTORIE = "rychly-test-historie";
const RYCHLY_POUZITE = "rychly-test-pouzite";
const RYSOVANI = ["konstrukce", "p5_rysovani"];
/** Odhad času v databázi je opatrný: na úlohu s odhadem 3 minuty žáci v tréninku potřebují kolem 100 sekund. */
const NEJDEL_ULOHA = 210;
const NEJDEL_CELKEM = 900;
const NEJDEL_ZADANI = 260;

/** Které úlohy a témata byly v posledních testech (od nejnovějších). */
export interface PouziteRychly { ulohy: string[]; temata: string[] }

export function temataRychlehoTestu(trida: Trida): string[] {
  return temataKratkehoTestu(trida).filter((t) => !RYSOVANI.includes(t));
}

/** Úloha na úrovni přijímaček, která se vejde do dvou minut: jen výsledek nebo výběr A–E. */
export function jeRychla(e: DBExample): boolean {
  const u = poradiUrovne(e), typ = typCasti(e);
  return (u === 0 || u === 1) && (typ === "text" || typ === "AE") && (e.cas_sekund ?? Infinity) <= NEJDEL_ULOHA && e.zadani.length <= NEJDEL_ZADANI;
}

export function vyberTemata(trida: Trida, slabsi: string[], pouzita: string[], nahoda: () => number = Math.random): string[] {
  const mozna = temataRychlehoTestu(trida);
  const vybrana = slabsi.filter((t) => mozna.includes(t)).slice(0, 2);
  const kdy = (t: string) => { const i = pouzita.indexOf(t); return i < 0 ? Infinity : i; };
  const dalsi = mozna.filter((t) => !vybrana.includes(t)).map((t) => ({ t, k: kdy(t), r: nahoda() })).sort((a, b) => (a.k === b.k ? a.r - b.r : b.k - a.k)).map((x) => x.t);
  const temata = [...vybrana, ...dalsi].slice(0, RYCHLY_ULOH);
  return mozna.filter((t) => temata.includes(t));
}

export function sestavRychlyTest(pool: DBExample[], temata: string[], pouzite: string[] = [], nahoda: () => number = Math.random): UlohaTestu[] {
  const kandidati = temata.map((t) => {
    const vse = pool.filter((e) => e.tema === t && jeRychla(e));
    const nove = vse.filter((e) => !pouzite.includes(e.id));
    return nove.length ? nove : vse;
  });
  const cas = (v: DBExample[]) => v.reduce((s, e) => s + (e.cas_sekund ?? 0), 0);
  // Několik losů: bere se první, který se vejde do času a má výsledky i výběr A–E, jinak ten nejkratší
  let nejlepsi: DBExample[] = [];
  for (let i = 0; i < 40; i++) {
    const los = kandidati.flatMap((k) => (k.length ? [k[Math.floor(nahoda() * k.length)]] : []));
    const vyberu = los.filter((e) => typCasti(e) === "AE").length;
    if (cas(los) <= NEJDEL_CELKEM && vyberu >= 1 && vyberu <= 3) { nejlepsi = los; break; }
    if (!nejlepsi.length || cas(los) < cas(nejlepsi)) nejlepsi = los;
  }
  return nejlepsi.map((ex, i) => { const typ = typCasti(ex)!; return { cislo: i + 1, nazev: TEMA_LABELS[ex.tema] ?? ex.tema, casti: [{ ex, body: bodyUlohy(ex, typ), typ }] }; });
}

export function nactiPouzite(trida: Trida): PouziteRychly {
  try {
    const p = JSON.parse(localStorage.getItem(`${RYCHLY_POUZITE}-${trida}`) ?? "null") as Partial<PouziteRychly> | null;
    return { ulohy: Array.isArray(p?.ulohy) ? p.ulohy : [], temata: Array.isArray(p?.temata) ? p.temata : [] };
  } catch { return { ulohy: [], temata: [] }; }
}

export function zapisPouzite(trida: Trida, ulohy: UlohaTestu[]): void {
  const p = nactiPouzite(trida), ex = ulohy.flatMap((u) => u.casti.map((c) => c.ex));
  const nove: PouziteRychly = { ulohy: [...new Set([...ex.map((e) => e.id), ...p.ulohy])].slice(0, 60), temata: [...new Set([...ex.map((e) => e.tema), ...p.temata])] };
  try { localStorage.setItem(`${RYCHLY_POUZITE}-${trida}`, JSON.stringify(nove)); } catch { /* soukromé okno */ }
}
