import type { DruhStupne } from "@/lib/napovedy";

/**
 * Nápověda s plátnem (Karel schválil mockup docs/napovedy-platno-2026-12 dne 16. 12. 2026, vzor: rozbor s Hexíkem).
 *
 * Scénář = funkce pro typ úlohy, která z čísel úlohy složí kroky, obrázky a otázky. Pravidla:
 *   - každý krok je vidět na plátně; mezivýpočet ukáže svorka, chvíli zůstane a pak se výraz přepíše,
 *   - kroky se odkrývají po jednom, poslední výpočet zbude na žákovi, výsledek až po „Ukaž mi celé řešení“,
 *   - každý krok má `druh`, podle kterého platí stejná pravidla odměny a opakování jako u textové nápovědy (lib/napovedy.ts).
 */

/** Šířka textu v jednotkách plátna (v prohlížeči z canvasu, v testech odhadem). */
export type Merit = (text: string, velikost: number) => number;
/** Jeden obrázek plátna: celé SVG jako text (jen z čísel a znaků úlohy, nic od uživatele). */
export type Snimek = (merit: Merit) => string;

export interface OtazkaPlatna {
  otazka: string;
  /** První je správná; na obrazovce se pořadí míchá podle úlohy a kroku (poradiMoznosti). */
  moznosti: string[];
  ok: string;
  chyba: string;
}
export interface RadekPlatna { vypocet: string; poznamka?: string; vysledek?: boolean }
export interface KrokPlatna {
  text: string;
  druh: DruhStupne;
  otazka?: OtazkaPlatna;
  /** Obrázek, dokud žák neodpoví na otázku. */
  pred?: Snimek;
  /** Obrázky kroku za sebou, mezi nimi je prodleva na přečtení mezivýpočtu. */
  snimky: Snimek[];
  /** Řádky výpočtu pod plátnem, přibudou s posledním obrázkem kroku. */
  radky?: RadekPlatna[];
  /** Poslední krok před řešením: výpočet zbývá na žákovi. */
  dopocitej?: boolean;
}
export interface Scenar {
  nazev: string;
  /** Krátké zadání nad plátnem, když se úloha dá zapsat jedním výrazem (pevné mezery hlídají, kde se smí zalomit). */
  zadani?: { pokyn: string; vyraz: string };
  kroky: KrokPlatna[];
  /** Krátká rada po špatné odpovědi. */
  rada: string;
  /** „Na co si dát pozor“ po správné odpovědi a u celého řešení. */
  pozor: string;
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Pořadí možností na obrazovce: indexy do `moznosti`. Stejná úloha a krok = vždy stejné pořadí. */
export function poradiMoznosti(id: string, krok: number, pocet: number): number[] {
  const p = Array.from({ length: pocet - 1 }, (_, i) => i + 1);
  p.splice(hash(`${id}/${krok}`) % pocet, 0, 0);
  return p;
}
