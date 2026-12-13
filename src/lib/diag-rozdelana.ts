/**
 * Rozdělaná diagnostika: žák ji může přerušit a příště pokračovat tam, kde skončil (13. 12. 2026).
 * Dřív se postup ztratil při odchodu ze stránky. Z dat: diagnostika trvá 26–45 minut a jeden žák ji začínal třikrát.
 * Ukládá se jen v prohlížeči (jako rozdělaný trénink), platí 30 dní a maže se při odhlášení (profil).
 */
import type { Trida } from "@/types";

export const ROZDELANA_KEY = "matemax-diag-rozdelana";
const PLATNOST_MS = 30 * 86_400_000;

export type VysledkyDiag = Record<string, { correct: number; total: number }>;
export interface Rozdelana { trida: Trida; stepIdx: number; phase: 0 | 1; firstCorrect: boolean; results: VysledkyDiag; kdy: number }

/** Kolik úloh už je hotových (2 na téma). */
export const hotovoUloh = (r: Pick<Rozdelana, "stepIdx" | "phase">) => r.stepIdx * 2 + r.phase;

export function ulozRozdelanou(r: Omit<Rozdelana, "kdy">): void {
  try { localStorage.setItem(ROZDELANA_KEY, JSON.stringify({ ...r, kdy: Date.now() })); } catch { /* plné nebo vypnuté úložiště */ }
}

export function smazRozdelanou(): void {
  try { localStorage.removeItem(ROZDELANA_KEY); } catch { /* nic */ }
}

/** Rozdělaná diagnostika téhle třídy, nebo null (žádná, stará, jiná třída, poškozený zápis). */
export function nactiRozdelanou(trida: Trida, kroku = 8): Rozdelana | null {
  try {
    const r = JSON.parse(localStorage.getItem(ROZDELANA_KEY) ?? "null") as Rozdelana | null;
    if (!r || r.trida !== trida || !(Date.now() - r.kdy < PLATNOST_MS)) return null;
    if (!Number.isInteger(r.stepIdx) || r.stepIdx < 0 || r.stepIdx >= kroku || (r.phase !== 0 && r.phase !== 1)) return null;
    if (typeof r.results !== "object" || !r.results || Object.keys(r.results).length !== r.stepIdx) return null;
    return hotovoUloh(r) > 0 ? r : null;
  } catch { return null; }
}
