import type { DBExample } from "@/types";

/** Druh úlohy podle polí v databázi. Zvlášť od databáze, ať si ji kvůli téhle otázce nikdo nestahuje celou. */

/** Úloha s více výsledky (podúlohy, přiřazování A–F, pravda/nepravda) — vykresluje ji VicOdpovediCard. */
export function maVicOdpovedi(e: DBExample): boolean {
  return !!(e.podulohy && e.podulohy.length > 0) || !!e.prirazeni || !!(e.tvrzeni && e.tvrzeni.length > 0);
}

/**
 * Úloha, kterou lze zobrazit jako zadání + políčko pro odpověď. Úlohy s obrázkem, výběrem A–E, krokovou nebo rýsovací
 * konstrukcí a porovnáním potřebují vlastní kartu (PracticeCard/MoznostiCard/…) — stránky, které mají jen text + políčko
 * (denní výzva, boss battle, rychlý mód, CERMAT test), z nich proto nesmí losovat.
 */
export function isPlainTyped(e: DBExample): boolean {
  return !e.image && !(e.moznosti && e.moznosti.length > 0) && !(e.kroky_volby && e.kroky_volby.length > 0) && !e.porovnani && !e.konstrukce_scena && !maVicOdpovedi(e);
}
