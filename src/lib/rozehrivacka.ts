/**
 * Rozehřívačka před tréninkem (Karel schválil návrh 29. 12. 2026): 5 rychlých otázek k dnešnímu tématu, asi 2 minuty.
 * Je dobrovolná, chyba nic nestojí (nezapisuje se do odpovědí ani do odhadu bodů). Krystal za správnou odpověď jednou denně.
 * Otázky: scripts/rozehrivacka/banka.mjs → src/data/rozehrivacka.json. Čistá logika, testuje e2e/rozehrivacka.spec.ts.
 */
import { TEMATA_ORDER, TEMATA_ORDER_5, type Trida } from "@/types";
import { pripis, type SbirkaStav } from "./sbirka";

export const ROZEHRIVACKA_OTAZEK = 5;
/** Kolik dřív pokažených otázek se nejvýš vrátí v jedné rozehřívačce. */
const VRATIT_CHYB = 2;
const KLIC = "matemax-rozehrivacka";

export interface RychlaOtazka { i: string; q: string; m: string[]; s: number; p: string }
export type Banka = Record<string, RychlaOtazka[]>;
/** Co už žák viděl (pořadí = od nejstarší) a co minule pokazil. */
export interface PametRozehrivacky { videl: string[]; chyby: string[] }

/** Témata, ze kterých jde rozehřívačka složit. Souhrnné úlohy vlastní otázky nemají, berou je z výpočtů a geometrie. */
const ZE_VSECH: Record<string, string[]> = { souhrnne: ["zlomky", "slovni_ulohy", "geometrie", "rovnice"] };

export function temaRozehrivacky(trida: Trida, tema: string | null): string | null {
  const mozna: readonly string[] = trida === 5 ? TEMATA_ORDER_5 : TEMATA_ORDER;
  return tema && mozna.includes(tema) ? tema : null;
}

/** 5 otázek: nejvýš dvě dřív pokažené, pak ty, které žák ještě neviděl nebo viděl nejdřív. */
export function vyberOtazky(banka: Banka, tema: string, pamet: PametRozehrivacky, nahoda: () => number = Math.random): RychlaOtazka[] {
  const pool = (ZE_VSECH[tema] ?? [tema]).flatMap((t) => banka[t] ?? []);
  const zamichane = pool.map((o) => ({ o, r: nahoda() })).sort((a, b) => a.r - b.r).map((x) => x.o);
  const chyby = zamichane.filter((o) => pamet.chyby.includes(o.i)).slice(0, VRATIT_CHYB);
  const dalsi = zamichane.filter((o) => !chyby.includes(o)).sort((a, b) => pamet.videl.indexOf(a.i) - pamet.videl.indexOf(b.i));
  return [...chyby, ...dalsi].slice(0, ROZEHRIVACKA_OTAZEK).map((o) => ({ o, r: nahoda() })).sort((a, b) => a.r - b.r).map((x) => x.o);
}

export function nactiPamet(): PametRozehrivacky {
  try {
    const p = JSON.parse(localStorage.getItem(KLIC) ?? "null") as Partial<PametRozehrivacky> | null;
    return { videl: Array.isArray(p?.videl) ? p.videl : [], chyby: Array.isArray(p?.chyby) ? p.chyby : [] };
  } catch { return { videl: [], chyby: [] }; }
}

export function poOdpovedi(p: PametRozehrivacky, id: string, spravne: boolean): PametRozehrivacky {
  return {
    videl: [...p.videl.filter((x) => x !== id), id].slice(-400),
    chyby: spravne ? p.chyby.filter((x) => x !== id) : [...p.chyby.filter((x) => x !== id), id].slice(-60),
  };
}

export function ulozPamet(p: PametRozehrivacky): void { try { localStorage.setItem(KLIC, JSON.stringify(p)); } catch { /* soukromé okno */ } }

/** Krystaly za dokončenou rozehřívačku: 1 za správnou odpověď, první v ten den, v rámci denního stropu. */
export function odmenRozehrivacku(s: SbirkaStav, spravne: number, den: string): { s: SbirkaStav; vysledek: number } {
  if (s.rozehrato === den) return { s, vysledek: 0 };
  return pripis({ ...s, rozehrato: den }, spravne, den);
}

/** Kam z rozehřívačky: trénink, který by žák spustil i bez ní. */
export function cilTreninku(tema: string, dovednost: string | null, plan: boolean): string {
  if (plan) return `/trenink?plan=1&start=${tema}`;
  return `/trenink?tema=${tema}${dovednost ? `&dovednost=${encodeURIComponent(dovednost)}` : ""}`;
}

export function odkazRozehrivacky(tema: string, dovednost: string | null, plan = false): string {
  return `/rozehrivacka?tema=${tema}${plan ? "&plan=1" : dovednost ? `&dovednost=${encodeURIComponent(dovednost)}` : ""}`;
}
