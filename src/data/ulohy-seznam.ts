import seznam from "./ulohy-seznam.json";
import type { DBExample, Trida } from "@/types";
import { jeMimoTrenink } from "./mimo-trenink";

/**
 * Malý seznam všech úloh (12 kB): číslo, téma, úroveň a druh, bez zadání a řešení. Stačí na postup v tématech,
 * medaile, bosse týdne i odemčené úrovně, takže si Domov, Testy, Hexík a Profil nemusí stahovat celou databázi.
 * Vytváří ho scripts/build-seznam-uloh.mjs, pořadí je stejné jako v examples.ts.
 */
export type UlohaInfo = Pick<DBExample, "id" | "tema" | "podtema" | "obtiznost" | "dovednost"> & {
  trida: Trida;
  /** Rýsování (scéna nebo výběr kroků). */
  rys: boolean;
  /** Výběr A–E. */
  ae: boolean;
  obrazek: boolean;
};

type Radek = [string, string, string, number, number, string?];
const rozbal = (radky: unknown, trida: Trida): UlohaInfo[] => (radky as Radek[]).map(([id, tema, podtema, obtiznost, druh, dovednost]) => ({
  id, tema, podtema, obtiznost: obtiznost as 1 | 2 | 3, trida,
  rys: !!(druh & 1), ae: !!(druh & 2), obrazek: !!(druh & 4),
  ...(dovednost ? { dovednost } : {}),
}));

const info9 = rozbal(seznam.d, 9), info5 = rozbal(seznam.p, 5);

/** Všechny úlohy obou tříd i s těmi mimo trénink (hledání podle id). Nelosuje se z nich. */
export const vsechnyInfo: UlohaInfo[] = [...info9, ...info5];
export const infoPodleId: ReadonlyMap<string, UlohaInfo> = new Map(vsechnyInfo.map((e) => [e.id, e]));

const trenink: Record<Trida, UlohaInfo[]> = {
  9: info9.filter((e) => !jeMimoTrenink(e.id)),
  5: info5.filter((e) => !jeMimoTrenink(e.id)),
};
/** Úlohy v tréninku dané třídy (bez těch mimo trénink). */
export function infoTridy(trida: Trida): UlohaInfo[] { return trenink[trida]; }
