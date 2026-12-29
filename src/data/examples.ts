import type { DBExample, Trida } from "@/types";
import { examples, plainExamples, vsechny9 } from "./ulohy-9";
import { examples5, vsechny5 } from "./ulohy-5";
import { isPlainTyped } from "./druh-ulohy";

/**
 * Úlohy obou tříd najednou: pro server, administraci, náhled a testy.
 * POZOR: stránky a komponenty pro žáky odsud NEimportují, stáhly by si 285 kB úloh obou tříd. Mají:
 * - ulohy-seznam.ts = malý seznam (číslo, téma, úroveň…) na počítání a přehledy,
 * - src/lib/ulohy-tridy.ts = celé úlohy jedné třídy, stažené až na stránce, kde se řeší.
 * Hlídá to e2e/rychlost.spec.ts.
 */
export { examples, plainExamples, examples5 };
export { isPlainTyped, maVicOdpovedi } from "./druh-ulohy";

/**
 * Všechny úlohy obou tříd i s těmi mimo trénink — jen pro hledání podle id (historie žáka, uložené sezení, medaile,
 * odemčené úrovně, administrace). NIKDY se z nich nelosuje, na to jsou examples / examples5 / examplesFor.
 */
export const allExamples: DBExample[] = [...vsechny9, ...vsechny5];

/** Úlohy pro danou třídu — z nich se vždy losuje. */
export function examplesFor(trida: Trida): DBExample[] {
  return trida === 5 ? examples5 : examples;
}

export function getExampleById(id: string): DBExample | undefined {
  return allExamples.find((e) => e.id === id);
}

export function plainExamplesFor(trida: Trida): DBExample[] {
  return examplesFor(trida).filter(isPlainTyped);
}

export function getExamplesByTema(tema: string): DBExample[] {
  return examples.filter((e) => e.tema === tema);
}

export const allTemas = [...new Set(examples.map((e) => e.tema))];
