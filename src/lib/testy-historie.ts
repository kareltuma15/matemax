import type { Trida } from "@/types";
import { infoPodleId } from "@/data/ulohy-seznam";
import { TEST5_HISTORIE } from "@/lib/cvicny-test-5";
import { KRATKY_HISTORIE } from "@/lib/kratky-test";
import { RYCHLY_HISTORIE } from "@/lib/rychly-test";
import { SIMULACE_HISTORIE } from "@/lib/simulace-9";

/** Výsledky a rozdělané testy uložené v prohlížeči. Zvlášť od samotného testu, ať si je stránka Testy přečte bez stažení úloh. */

/** Rozpracovaný test starší než 14 dní se zahodí. */
export const ZAHODIT_PO_MS = 14 * 24 * 3600 * 1000;

export type DruhTestu = "rychly" | "kratky" | "cely";

export interface VysledekCvicnehoTestu5 { date: string; body: number; max: number; pct: number }

/** Klíč rozpracovaného testu v prohlížeči. */
export function klicRozdelaneho(druh: DruhTestu, trida: Trida): string {
  if (druh === "cely") return trida === 9 ? "simulace-9-rozpracovany" : "cvicny-test-5-rozpracovany";
  return `${druh}-test-${trida}-rozpracovany`;
}

export function nactiHistorii(klic: string): VysledekCvicnehoTestu5[] {
  try {
    const h = JSON.parse(localStorage.getItem(klic) ?? "[]");
    return Array.isArray(h) ? h : [];
  } catch { return []; }
}

/** Výsledky celého testu 5. třídy (nejnovější první). */
export function nactiHistorii5(): VysledekCvicnehoTestu5[] { return nactiHistorii(TEST5_HISTORIE); }
/** Výsledky simulace přijímaček 9. třídy (nejnovější první). */
export function nactiHistorii9(): VysledekCvicnehoTestu5[] { return nactiHistorii(SIMULACE_HISTORIE); }
/** Výsledky krátkého cvičného testu dané třídy (nejnovější první). */
export function nactiHistoriiKratkeho(trida: Trida): VysledekCvicnehoTestu5[] { return nactiHistorii(`${KRATKY_HISTORIE}-${trida}`); }
/** Výsledky testu na 10 minut dané třídy (nejnovější první). */
export function nactiHistoriiRychleho(trida: Trida): VysledekCvicnehoTestu5[] { return nactiHistorii(`${RYCHLY_HISTORIE}-${trida}`); }

/** Test na 10 minut je rozdělaný (jde dokončit). */
export function jeRozdelanyRychly(trida: Trida): boolean {
  try {
    const u = JSON.parse(localStorage.getItem(klicRozdelaneho("rychly", trida)) ?? "null") as { ulozeno?: number; ulohy?: { casti?: { id: string }[] }[] } | null;
    if (!u?.ulohy?.length || (u.ulozeno && Date.now() - u.ulozeno > ZAHODIT_PO_MS)) return false;
    return u.ulohy.some((x) => x.casti?.some((c) => infoPodleId.has(c.id)));
  } catch { return false; }
}
