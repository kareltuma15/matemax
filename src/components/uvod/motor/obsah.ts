/** Obsah ukázek na úvodu: cvičný test vymyšleného dítěte, rozepsaný příklad v čele a obleky pro Hexíka. */
import type { Trida } from "@/types";

const ikona = (cesty: string) => `<svg width="30" height="22" viewBox="0 0 30 22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${cesty}</svg>`;
const TROJUHELNIK = ikona('<path d="M2 20 12 2l16 18z"/>');
const SLOUPCE = ikona('<path d="M2 21h26M6 21v-8M13 21V5M20 21V10"/>');
const KRUH = ikona('<circle cx="13" cy="11" r="9"/><path d="M13 11h15"/>');

export interface UkazkovyTest {
  temata: string[];
  /** Která úloha je rozepsaná v čele stránky. */
  hlavni: number;
  /** [co je na papíře, body, téma] */
  ulohy: [string, number, number][];
  /** Nezvládnuté úlohy na začátku, po měsíci a před testem. */
  chyby: [number[], number[], number[]];
}

export const TEST: Record<Trida, UkazkovyTest> = {
  9: {
    temata: ["Zlomky", "Výrazy", "Rovnice", "Geometrie", "Slovní úlohy", "Grafy a logika", "Konstrukční úlohy", "Úhly", "Souhrnné"],
    hlavni: 3,
    ulohy: [["¾ : 2", 2, 0], ["⅔ − ½", 3, 0], ["(x − 3)²", 3, 1], ["3(x − 2)", 4, 2], ["2 : 3", 3, 4], ["80 km/h", 4, 4], ["α + β", 3, 7], [SLOUPCE, 2, 5],
      [TROJUHELNIK, 3, 6], [KRUH, 4, 6], ["a² + b²", 2, 3], ["180°", 2, 7], ["S = ab", 2, 3], ["V = a³", 4, 3], ["15 %", 5, 4], ["2, 5, 8", 4, 8]],
    chyby: [[1, 3, 5, 8, 9, 13, 14, 15], [5, 8, 9, 13, 15], [9, 15]],
  },
  5: {
    temata: ["Počítání s čísly", "Jednotky, čas a peníze", "Slovní úlohy a úvaha", "Zlomky a části celku", "Obvod a obsah", "Tělesa a souměrnost", "Rýsování", "Grafy, tabulky a vzory"],
    hlavni: 0,
    ulohy: [["60 − 6 · 8", 4, 0], ["135 min", 4, 1], ["o 3 víc", 4, 2], ["¼ z 60", 4, 3], ["3krát", 4, 2], [SLOUPCE, 4, 7], [TROJUHELNIK, 6, 6],
      ["S = ab", 2, 4], ["o = 4a", 2, 4], ["m, cm", 2, 1], ["o 5 dřív", 5, 2], ["▦", 3, 5], ["1, 4, 7", 3, 7], ["◇", 3, 5]],
    chyby: [[1, 3, 5, 6, 8, 10, 12, 11], [3, 6, 10, 12], [6, 9]],
  },
};

export interface RozepsanyPriklad { kroky: string[]; moznosti: number[]; spravne: number; reakce: Record<number, string> }

export const PRIKLAD: Record<Trida, RozepsanyPriklad> = {
  9: {
    kroky: ["Rovnice jako v testu. Rozepíšeme ji.", "Trojka násobí všechno v první závorce.", "Mínus dvojka násobí i jedničku. Proto je tu − 2, ne + 2.", "Sečteme x s x a čísla s čísly.", "Poslední krok je na vás. Kolik je x?"],
    moznosti: [-3, 3, 13], spravne: 13,
    reakce: { [-3]: "− 3 − 8 je − 11. Osmičku je potřeba na obou stranách přičíst.", 3: "3 − 8 je − 5, ne 5. Zkuste to ještě jednou.", 13: "Správně. Zkouška: 3 · 11 − 2 · 14 = 33 − 28 = 5." },
  },
  5: {
    kroky: ["Příklad jako v testu. Rozepíšeme ho.", "Nejdřív závorka: 3 + 5 je 8.", "Násobení má přednost před odčítáním: 6 · 8 je 48.", "Poslední krok je na vás. Kolik to je?"],
    moznosti: [12, 22, 108], spravne: 12,
    reakce: { 22: "22 + 48 je 70, to je o deset víc než 60.", 108: "108 je součet. Tady se odčítá.", 12: "Správně. Zkouška: 12 + 48 = 60." },
  },
};

/** Obleky z Hexíkova šatníku, každá třída vidí jen své. Názvy a ceny hlídá e2e/uvod.spec.ts proti lib/sbirka. */
export const OBLEKY: Record<Trida, { podoba: string; nazev: string; cena: number }[]> = {
  9: [
    { podoba: "klasik", nazev: "Hexík", cena: 0 },
    { podoba: "neon", nazev: "Neon", cena: 400 },
    { podoba: "ninja", nazev: "Ninja", cena: 900 },
    { podoba: "street", nazev: "Streetwear", cena: 400 },
    { podoba: "kyber", nazev: "Kyber", cena: 900 },
    { podoba: "maskac", nazev: "Maskáč", cena: 400 },
  ],
  5: [
    { podoba: "klasik", nazev: "Hexík", cena: 0 },
    { podoba: "kocicka", nazev: "Kočičí Hexík", cena: 400 },
    { podoba: "dracek", nazev: "Dráček", cena: 900 },
    { podoba: "lisak", nazev: "Lišáček", cena: 400 },
    { podoba: "robutek", nazev: "Robůtek", cena: 400 },
    { podoba: "malina", nazev: "Malinový Hexík", cena: 150 },
  ],
};

/** Odhad bodů vymyšleného dítěte v posledních osmi týdnech (ukázka e-mailu rodičům). */
export const VYVOJ = [18, 20, 19, 23, 25, 24, 28, 31];
/** Dny s tréninkem v posledních třech týdnech. */
export const TRENINKY = [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1];
