/**
 * Učení → Trénink (návrh nového tréninku, krok T1): jak žáci prochází tréninkové sady.
 * Kolik úloh v sadě udělají, kde odcházejí, a jestli úlohy nejsou moc lehké (rychlá správná odpověď).
 *
 * Pravidla:
 * - Sada = odpovědi se stejným sada_id v režimu trénink (bez opakování, testů a diagnostiky).
 * - Rychlá odpověď = správně na první pokus za méně než polovinu očekávaného času úlohy (cas_sekund).
 *   Stejné pravidlo bude v T2 posouvat žáka o úroveň výš.
 * - Čas pod 1,5 s je chyba měření (první úloha sady do 29. 11. 2026 měla čas 0), do rychlých se nepočítá.
 */
import { getExampleById } from "@/data/examples";
import { temaLabel } from "@/types";
import type { Odpoved } from "./uceni";

export const VELIKOST_SADY = 7;
export const RYCHLE_POD = 0.5;
export const NEMERENO_POD_MS = 1500;
const REZIMY_SADY = new Set(["trenink", "chyby"]);

export interface Sada { id: string; user_id: string; tema: string | null; uloh: number; spravne: number; preskoceno: number; posledniSpatne: boolean; urovne: number[] }
export interface RadekUrovne { uroven: number; pokusy: number; spravne: number; merenych: number; rychlych: number; medianMs: number | null; ocekavanoMs: number | null }
export interface RadekTematu { tema: string; nazev: string; pokusy: number; merenych: number; rychlych: number; spravne: number }
export interface StatTreninku {
  sad: number;
  dokoncenych: number;
  delky: { nazev: string; pocet: number }[];
  odchodPoChybe: number;
  nedokoncenych: number;
  urovne: RadekUrovne[];
  temata: RadekTematu[];
  nemereno: number;
}

const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };

/** Očekávaný čas úlohy v ms (z databáze úloh), nebo null, když úlohu neznáme. */
export function ocekavanyCas(ulohaId: string): number | null {
  const ex = getExampleById(ulohaId);
  return ex?.cas_sekund ? ex.cas_sekund * 1000 : null;
}

export function jeRychla(r: Pick<Odpoved, "spravne_napoprve" | "cas_ms" | "uloha_id">, oc = ocekavanyCas(r.uloha_id)): boolean {
  return r.spravne_napoprve === true && r.cas_ms !== null && r.cas_ms >= NEMERENO_POD_MS && oc !== null && r.cas_ms < oc * RYCHLE_POD;
}

export function sadyTreninku(odp: Odpoved[]): Sada[] {
  const mapa = new Map<string, Odpoved[]>();
  for (const r of odp) {
    if (!REZIMY_SADY.has(r.rezim) || !r.sada_id) continue;
    const a = mapa.get(r.sada_id);
    if (a) a.push(r); else mapa.set(r.sada_id, [r]);
  }
  return [...mapa].map(([id, rs]) => {
    rs.sort((a, b) => (a.poradi ?? 0) - (b.poradi ?? 0) || a.created_at.localeCompare(b.created_at));
    const posledni = rs[rs.length - 1];
    return {
      id, user_id: rs[0].user_id, tema: rs[0].tema,
      uloh: rs.length,
      spravne: rs.filter((r) => r.spravne_napoprve === true).length,
      preskoceno: rs.filter((r) => r.preskoceno).length,
      posledniSpatne: posledni.preskoceno || posledni.spravne_napoprve === false,
      urovne: rs.map((r) => r.uroven ?? 0),
    };
  });
}

export function statTreninku(odp: Odpoved[]): StatTreninku {
  const sady = sadyTreninku(odp);
  const dokoncene = sady.filter((s) => s.uloh >= VELIKOST_SADY);
  const nedokoncene = sady.filter((s) => s.uloh < VELIKOST_SADY);
  const delky = [["1–2 úlohy", 1, 2], ["3–4 úlohy", 3, 4], ["5–6 úloh", 5, 6], ["celá sada (7)", 7, Infinity]] as const;

  const vSadach = odp.filter((r) => REZIMY_SADY.has(r.rezim) && !r.preskoceno);
  const urovne = new Map<number, { pokusy: number; spravne: number; merenych: number; rychlych: number; casy: number[]; ocek: number[] }>();
  const temata = new Map<string, RadekTematu>();
  let nemereno = 0;
  for (const r of vSadach) {
    const oc = ocekavanyCas(r.uloha_id);
    const merena = r.cas_ms !== null && r.cas_ms >= NEMERENO_POD_MS;
    if (!merena) nemereno++;
    const rychla = jeRychla(r, oc);
    const u = r.uroven ?? 0;
    const ru = urovne.get(u) ?? { pokusy: 0, spravne: 0, merenych: 0, rychlych: 0, casy: [], ocek: [] };
    ru.pokusy++;
    if (r.spravne_napoprve) ru.spravne++;
    if (merena) { ru.merenych++; ru.casy.push(r.cas_ms!); if (oc) ru.ocek.push(oc); }
    if (rychla) ru.rychlych++;
    urovne.set(u, ru);
    const t = r.tema ?? "?";
    const rt = temata.get(t) ?? { tema: t, nazev: temaLabel(t), pokusy: 0, merenych: 0, rychlych: 0, spravne: 0 };
    rt.pokusy++;
    if (r.spravne_napoprve) rt.spravne++;
    if (merena) rt.merenych++;
    if (rychla) rt.rychlych++;
    temata.set(t, rt);
  }

  return {
    sad: sady.length,
    dokoncenych: dokoncene.length,
    delky: delky.map(([nazev, od, do_]) => ({ nazev, pocet: sady.filter((s) => s.uloh >= od && s.uloh <= do_).length })),
    odchodPoChybe: nedokoncene.filter((s) => s.posledniSpatne).length,
    nedokoncenych: nedokoncene.length,
    urovne: [...urovne].sort((a, b) => a[0] - b[0]).map(([uroven, x]) => ({ uroven, pokusy: x.pokusy, spravne: x.spravne, merenych: x.merenych, rychlych: x.rychlych, medianMs: median(x.casy), ocekavanoMs: median(x.ocek) })),
    temata: [...temata.values()].filter((t) => t.merenych > 0).sort((a, b) => b.rychlych / b.merenych - a.rychlych / a.merenych),
    nemereno,
  };
}
