import type { PomocnaParam } from "@/lib/diagram-geometrie";

/**
 * Kreslení do obrázku úlohy podle stupně nápovědy (Karel 7. 12.: kreslí se jen kroky postupu, postupně, každý
 * stupeň přidá vrstvu):
 *   1 „Kam se dívat“ – zvýrazní údaje, které vzorec potřebuje, a pojmenuje je písmeny ze vzorce,
 *   2 „První krok“ – vzorec / pravidlo do pruhu pod obrázek (+ pomocná čára, kterou pravidlo používá: Z, 180°…),
 *   3 „Celý postup“ – dosazení (bez posledního výsledku, ten dopočítá žák),
 *   4 „Řešení“ – výsledek na místo otazníku (nebo doprostřed obrazce).
 *
 * Zápisy jsou v src/data/napovedy/kresleni.json (generátor scripts/build-kresleni.mjs), jména částí obrázku
 * podle lib/diagram-geometrie.ts (kostra).
 */

export interface PomocnaKresleni extends PomocnaParam {
  /** Stupeň, od kterého se pomocná čára ukáže (1 = údaj ze zadání, který v obrázku chybí). */
  od: 1 | 2 | 3;
  /** Popisek u pomocné čáry; podle stupně se může změnit ({"2": "?", "3": "65°"}). */
  popis?: string | Record<string, string>;
}

export interface KresleniUlohy {
  /** Části obrázku, které se na 1. stupni zvýrazní (čáry, úhly, plochy, popisky). */
  svit: string[];
  /** Popisky údajů písmeny ze vzorce (na místě původního popisku): {"a": "a = 12 cm"}. */
  pismena?: Record<string, string>;
  pomocne?: PomocnaKresleni[];
  /** 2. stupeň: vzorec nebo pravidlo. */
  vzorec: string;
  /** 3. stupeň: dosazení bez výsledku. */
  dosazeni: string;
  /** 4. stupeň: celý výsledek do pruhu (např. „S = 50 cm²“). */
  reseni: string;
  /** 4. stupeň: krátký výsledek do obrázku (např. „125°“). */
  vysledek: string;
  /** Kam výsledek napsat: popisek s otazníkem (skryje se), nebo „stred“. Víc míst = víc stejných úhlů. */
  vysledekNa: string[];
}

export type KresleniVse = Record<string, KresleniUlohy>;

let nacitani: Promise<KresleniVse> | null = null;
/** Zápisy kreslení se načtou až v tréninku (nejsou potřeba na startu appky). */
export function nactiKresleni(): Promise<KresleniVse> {
  nacitani ??= import("@/data/napovedy/kresleni.json").then((m) => (m.default ?? m) as unknown as KresleniVse);
  return nacitani;
}

/** Popisek pomocné čáry pro daný stupeň. */
export function popisPomocne(p: PomocnaKresleni, stupen: number): string | undefined {
  if (typeof p.popis !== "object") return p.popis;
  const klice = Object.keys(p.popis).map(Number).filter((k) => k <= stupen).sort((a, b) => b - a);
  return klice.length ? p.popis[String(klice[0])] : undefined;
}
