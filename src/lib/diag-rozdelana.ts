/**
 * Diagnostika po částech (Karel schválil návrh 1. 1. 2027, docs/vyzvy-2027-01): 8 témat ve dvou částech po 4 tématech
 * (8 úloh, asi 12 minut). Po první části jde žák rovnou trénovat, druhou udělá, kdy chce. Dřív bylo všech 16 úloh
 * najednou a většina dětí skončila uprostřed.
 * Rozdělaná část se ukládá jen v prohlížeči (13. 12. 2026), platí 30 dní a maže se při odhlášení (profil).
 */
import type { Trida } from "@/types";

export const ROZDELANA_KEY = "matemax-diag-rozdelana";
export const VYSLEDKY_KEY = "matemax-diag-results";
const PLATNOST_MS = 30 * 86_400_000;

export type VysledkyDiag = Record<string, { correct: number; total: number }>;
export interface Rozdelana {
  trida: Trida;
  /** Téma, u kterého žák skončil. */
  tema: string;
  phase: 0 | 1;
  firstCorrect: boolean;
  results: VysledkyDiag;
  /** Žák diagnostiku opakuje: uložené výsledky se berou jako staré, dokud téma neudělá znovu. */
  opakuje?: boolean;
  kdy: number;
}

/** Pořadí témat: první čtyři = první část. U 9. třídy to, co je v testu nejvíc a na čem stojí zbytek. */
export const PORADI_DIAG: Record<Trida, readonly string[]> = {
  9: ["zlomky", "vyrazy", "rovnice", "slovni_ulohy", "geometrie", "uhly", "grafy_logika", "konstrukce"],
  5: ["p5_pocitani", "p5_jednotky", "p5_slovni", "p5_zlomky", "p5_obsah", "p5_telesa", "p5_rysovani", "p5_grafy"],
};
/** Pořadí před rozdělením na části: zápisy do 1. 1. 2027 mají místo tématu jen číslo kroku. */
const STARE_PORADI: Record<Trida, readonly string[]> = {
  9: ["zlomky", "vyrazy", "rovnice", "geometrie", "slovni_ulohy", "grafy_logika", "konstrukce", "uhly"],
  5: PORADI_DIAG[5],
};
export const TEMAT_V_CASTI = 4;
export const ULOH_V_CASTI = TEMAT_V_CASTI * 2;
export const MINUT_CASTI = 12;

export const temataCasti = (trida: Trida, cast: 1 | 2): string[] =>
  cast === 1 ? PORADI_DIAG[trida].slice(0, TEMAT_V_CASTI) : PORADI_DIAG[trida].slice(TEMAT_V_CASTI);

export function ulozRozdelanou(r: Omit<Rozdelana, "kdy">): void {
  try { localStorage.setItem(ROZDELANA_KEY, JSON.stringify({ ...r, kdy: Date.now() })); } catch { /* plné nebo vypnuté úložiště */ }
}

export function smazRozdelanou(): void {
  try { localStorage.removeItem(ROZDELANA_KEY); } catch { /* nic */ }
}

/** Ověří zápis a starý tvar (číslo kroku) převede na téma. Žádný, prošlý, z jiné třídy nebo poškozený = null. */
export function prectiRozdelanou(syrovy: string | null, trida: Trida, ted = Date.now()): Rozdelana | null {
  try {
    const r = JSON.parse(syrovy ?? "null") as (Partial<Rozdelana> & { stepIdx?: number }) | null;
    if (!r || r.trida !== trida || !(ted - (r.kdy ?? 0) < PLATNOST_MS) || (r.phase !== 0 && r.phase !== 1)) return null;
    if (typeof r.results !== "object" || !r.results) return null;
    const tema = r.tema ?? STARE_PORADI[trida][r.stepIdx ?? -1];
    if (!tema || !PORADI_DIAG[trida].includes(tema)) return null;
    if (!r.opakuje && r.phase === 0 && Object.keys(r.results).length === 0) return null; // ještě nic neudělal
    return { trida, tema, phase: r.phase, firstCorrect: !!r.firstCorrect, results: r.results, ...(r.opakuje ? { opakuje: true } : {}), kdy: r.kdy! };
  } catch { return null; }
}

export interface StavDiag {
  /** Výsledky témat, která má žák hotová (uložené i rozdělané). */
  vysledky: VysledkyDiag;
  cast: 1 | 2;
  /** Témata, která v téhle části zbývají; první je na řadě. Prázdné = hotové obě části. */
  zbyva: string[];
  phase: 0 | 1;
  firstCorrect: boolean;
  /** Hotové úlohy v téhle části (z ULOH_V_CASTI). */
  hotovo: number;
  opakuje: boolean;
  vse: boolean;
}

/** Kde žák je: která část, co v ní zbývá a kolik úloh má hotových. */
export function stavDiag(trida: Trida, ulozene: VysledkyDiag, r: Rozdelana | null): StavDiag {
  const zdroj = r?.opakuje ? r.results : { ...ulozene, ...(r?.results ?? {}) };
  const vysledky = Object.fromEntries(PORADI_DIAG[trida].filter((t) => zdroj[t]?.total > 0).map((t) => [t, zdroj[t]]));
  const nehotova = (c: 1 | 2) => temataCasti(trida, c).filter((t) => !vysledky[t]);
  const cast = nehotova(1).length > 0 ? 1 : 2;
  let zbyva = nehotova(cast);
  // Starý zápis mohl skončit uprostřed tématu, které je teď až v druhé části: to se zeptá znovu od první úlohy.
  const uprostred = r?.phase === 1 && zbyva.includes(r.tema);
  if (uprostred) zbyva = [r.tema, ...zbyva.filter((t) => t !== r.tema)];
  const phase = uprostred ? 1 : 0;
  return { vysledky, cast, zbyva, phase, firstCorrect: uprostred ? r.firstCorrect : false, hotovo: (TEMAT_V_CASTI - zbyva.length) * 2 + phase, opakuje: !!r?.opakuje, vse: zbyva.length === 0 };
}

/** Jak událost „diagnostika dokončena“ pojmenovat v adminu (do 1. 1. 2027 byla vcelku). */
export const nazevDiagUdalosti = (p: { cast?: unknown } | null | undefined): string =>
  p?.cast === 1 ? "První část diagnostiky hotová" : p?.cast === 2 ? "Druhá část diagnostiky hotová" : "Diagnostika hotová";

export function nactiVysledky(): VysledkyDiag {
  try { return (JSON.parse(localStorage.getItem(VYSLEDKY_KEY) ?? "null") as VysledkyDiag | null) ?? {}; } catch { return {}; }
}

export function nactiStavDiag(trida: Trida): StavDiag {
  let syrovy: string | null = null;
  try { syrovy = localStorage.getItem(ROZDELANA_KEY); } catch { /* vypnuté úložiště */ }
  return stavDiag(trida, nactiVysledky(), prectiRozdelanou(syrovy, trida));
}
