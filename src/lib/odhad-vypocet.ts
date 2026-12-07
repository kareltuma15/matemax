/**
 * Čistý výpočet odhadu bodů (bez prohlížeče): používá ho profil, rodičovský přehled i týdenní e-mail rodičům.
 */
import { skoreTematu } from "./readiness";
import type { Trida } from "@/types";

export const MAX_BODU = 50;

/**
 * Kolik bodů za téma bývá v testu (součet 50).
 * 5. třída: rozbor 18 sešitů CERMAT (docs/CERMAT-5-ROZBOR.md): úloha 1 a část 2 počítání, 2 a část 9–12 jednotky,
 * 3, 4 a část 9–12 úvaha, 13 a část 9–12 zlomky, 5 + 6 obvod a obsah, 11–13 tělesa, 7 rýsování, 8 + 14 grafy a vzory.
 * 9. třída: struktura šesti ověřených testů 2025/26 (docs/STRUKTURA-cermat-sesit-matemax.md); body po tématech
 * jsou přibližné, souhrnné úlohy se nepočítají (jsou mix ostatních témat).
 */
export const BODY_TEMAT: Record<Trida, Record<string, number>> = {
  9: { zlomky: 6, vyrazy: 6, rovnice: 6, geometrie: 9, slovni_ulohy: 10, grafy_logika: 5, konstrukce: 4, uhly: 4 },
  5: { p5_pocitani: 6, p5_jednotky: 5, p5_slovni: 9, p5_zlomky: 4, p5_obsah: 8, p5_telesa: 4, p5_rysovani: 6, p5_grafy: 8 },
};

/**
 * Test nanečisto z Vyhodnocení testů (Karel 7. 12. 2026, varianta B): v tématu se počítá jako 40 vyřešených
 * příkladů s úspěšností z testu. Trénink od testu odhad posouvá, novější test ho nahradí.
 */
export const VAHA_TESTU = 40;

type Pocty = Record<string, { correct: number; total: number }>;

/** Poslední test nanečisto pro odhad: body po tématech (části s dovedností sečtené do tématu). */
export interface TestOdhadu {
  n: number;
  d: string;
  celkem: { pts: number; max: number } | null;
  temata: Record<string, { pts: number; max: number }>;
}

/** Test + příklady vyřešené od dne testu (z tabulky procvicovani) po tématech. */
export interface ZTestu {
  test: TestOdhadu;
  odTestu: Record<string, { n: number; ok: number }>;
}

export interface BodyTematu {
  tema: string;
  max: number;
  /** Připravenost 0–100. */
  skore: number;
  /** Body, které by teď získal (na desetiny). */
  body: number;
  /** Téma bylo v posledním testu nanečisto: body z testu a příklady od testu. */
  test?: { pts: number; max: number; n: number; ok: number };
}

export interface Odhad {
  celkem: number;
  max: number;
  temata: BodyTematu[];
  /** Žák zatím nic neřešil ani nemá diagnostiku: odhad nemá smysl ukazovat jako číslo. */
  bezDat: boolean;
  /** Poslední test nanečisto, ze kterého odhad vychází (jen u propojených s Vyhodnocením). */
  test: { n: number; d: string; celkem: { pts: number; max: number } | null } | null;
}

/** Čistý výpočet (bez prohlížeče), použije ho i test. */
export function spocitejOdhad(trida: Trida, stats: Pocty, diag: Pocty, zTestu?: ZTestu | null): Odhad {
  const vahy = BODY_TEMAT[trida];
  let soucet = 0;
  const temata = Object.entries(vahy).map(([tema, max]): BodyTematu => {
    const vt = zTestu?.test.temata[tema];
    if (vt && vt.max > 0) {
      const od = zTestu!.odTestu[tema] ?? { n: 0, ok: 0 };
      const n = Math.max(0, od.n), ok = Math.min(n, Math.max(0, od.ok));
      const podil = ((vt.pts / vt.max) * VAHA_TESTU + ok) / (VAHA_TESTU + n);
      soucet += max * podil;
      return { tema, max, skore: Math.round(podil * 100), body: Math.round(max * podil * 10) / 10, test: { pts: vt.pts, max: vt.max, n, ok } };
    }
    const skore = skoreTematu(stats[tema], diag[tema]);
    soucet += Math.max(0, max * skore / 100);
    return { tema, max, skore, body: Math.round(max * skore / 10) / 10 };
  });
  const sTestem = temata.some((t) => t.test);
  const bezDat = !sTestem && Object.keys(vahy).every((t) => !(stats[t]?.total) && !(diag[t]?.total));
  const test = sTestem && zTestu ? { n: zTestu.test.n, d: zTestu.test.d, celkem: zTestu.test.celkem } : null;
  return { celkem: Math.round(soucet), max: MAX_BODU, temata, bezDat, test };
}

/** Řádek tabulky vysledky_testy (jen co odhad potřebuje). */
export interface RadekTestu { g: string; test_n: number; test_d: string; celkem: unknown; temata: unknown; prijato_at?: string }

/**
 * Nejnovější test dané třídy (podle data testu, pak podle příchodu) převedený pro odhad.
 * Části tématu s dovedností (`s`) jsou samostatné úlohy testu, sečtou se do tématu.
 */
export function posledniTest(radky: RadekTestu[], trida: Trida): TestOdhadu | null {
  const g = trida === 5 ? "m5" : "m9";
  const r = radky
    .filter((x) => x.g === g && typeof x.test_d === "string")
    .sort((a, b) => b.test_d.localeCompare(a.test_d) || (b.prijato_at ?? "").localeCompare(a.prijato_at ?? ""))[0];
  if (!r) return null;
  const temata: TestOdhadu["temata"] = {};
  for (const t of Array.isArray(r.temata) ? r.temata : []) {
    const k = (t as { k?: unknown })?.k, pts = Number((t as { pts?: unknown }).pts), max = Number((t as { max?: unknown }).max);
    if (typeof k !== "string" || !(k in BODY_TEMAT[trida]) || !Number.isFinite(pts) || !Number.isFinite(max) || max <= 0 || pts < 0) continue;
    const x = temata[k] ?? { pts: 0, max: 0 };
    temata[k] = { pts: x.pts + Math.min(pts, max), max: x.max + max };
  }
  if (Object.keys(temata).length === 0) return null;
  const c = r.celkem as { pts?: unknown; max?: unknown } | null;
  const cp = Number(c?.pts), cm = Number(c?.max);
  return { n: r.test_n, d: r.test_d, celkem: Number.isFinite(cp) && Number.isFinite(cm) && cm > 0 ? { pts: cp, max: cm } : null, temata };
}

/** Příklady po tématech ze záznamů tréninků (tabulka procvicovani; položky s dovedností jsou samostatné části). */
export function prikladyZTreninku(radky: { temata: unknown }[]): ZTestu["odTestu"] {
  const out: ZTestu["odTestu"] = {};
  for (const r of radky) for (const t of Array.isArray(r.temata) ? r.temata : []) {
    const k = (t as { k?: unknown })?.k, n = Number((t as { n?: unknown }).n), ok = Number((t as { ok?: unknown }).ok);
    if (typeof k !== "string" || !Number.isFinite(n) || n <= 0) continue;
    const x = out[k] ?? { n: 0, ok: 0 };
    out[k] = { n: x.n + n, ok: x.ok + (Number.isFinite(ok) ? Math.min(n, Math.max(0, ok)) : 0) };
  }
  return out;
}

/** „Test 14. 11.: 17 b.“ (u testu s jiným maximem než 50 „17 z 40 b.“). */
export function popisTestu(t: NonNullable<Odhad["test"]>): string {
  const d = `${Number(t.d.slice(8, 10))}. ${Number(t.d.slice(5, 7))}.`;
  if (!t.celkem) return `Test ${d}`;
  return `Test ${d}: ${t.celkem.pts}${t.celkem.max === MAX_BODU ? "" : ` z ${t.celkem.max}`} b.`;
}
