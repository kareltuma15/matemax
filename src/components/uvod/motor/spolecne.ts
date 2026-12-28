/** Drobnosti společné pro pohyb na úvodní stránce. */
import type { Trida } from "@/types";

export type Barva = [number, number, number];

export const NAVY: Barva = [13, 27, 62], BILA: Barva = [255, 255, 255], LAV: Barva = [175, 172, 251], MODRA: Barva = [46, 109, 164];
export const ZELENA: Barva = [27, 129, 89], CERVENA: Barva = [201, 64, 44], RUZOVA: Barva = [253, 228, 222], FIALOVA: Barva = [108, 102, 224];

/** Hladký náběh 0 → 1. */
export const nabeh = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
export const mezi = (a: number, b: number, e: number) => a + (b - a) * e;
/** Stejná hranice jako v uvod.css. */
export const naMobilu = () => window.innerWidth <= 860;
export const bezPohybu = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const bodu = (n: number) => `${n} ${n === 1 ? "bod" : n > 1 && n < 5 ? "body" : "bodů"}`;
const zeZ = (n: number) => `${n === 4 || n === 3 ? "ze" : "z"} ${n}`;
export const bodyUlohy = (ma: number, z: number) => `${ma} ${zeZ(z)} bodů`;

/** Dny do řádného termínu přijímaček 2027 (čtyřleté obory 12. 4., víceletá gymnázia 14. 4.). */
export function dnyDoPrijimacek(trida: Trida, ted = new Date()): number {
  const dnes = new Date(ted.getFullYear(), ted.getMonth(), ted.getDate());
  return Math.max(0, Math.round((new Date(2027, 3, trida === 9 ? 12 : 14).getTime() - dnes.getTime()) / 864e5));
}

/** Hledání uvnitř úvodu. Chybějící prvek je chyba v kódu, ne stav, se kterým by se počítalo. */
export function hledac(root: HTMLElement) {
  return {
    $<E extends Element = HTMLElement>(s: string): E {
      const e = root.querySelector<E>(s);
      if (!e) throw new Error(`Úvod: chybí prvek ${s}`);
      return e;
    },
    $$<E extends Element = HTMLElement>(s: string): E[] { return [...root.querySelectorAll<E>(s)]; },
  };
}

/** Kam vede „Začít zdarma“ (host po diagnostice pokračuje rovnou v tréninku). */
export interface Start { href: string }
