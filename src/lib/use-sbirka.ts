"use client";

import { useSyncExternalStore } from "react";
import { nactiSbirku, vychoziStav, SBIRKA_EVENT, SBIRKA_KEY, type SbirkaStav } from "./sbirka";

// Stav Sbírky se čte přímo z prohlížeče přes useSyncExternalStore (Karel 6. 12. 2026). Dřív se načítal v efektu:
// Next 16 spouští první vykreslení s nízkou prioritou a React ji předal i těm změnám, takže na pomalém telefonu
// (3D pokojíček kreslí každý snímek) čekaly i desítky sekund a karta sady nebo počítadlo kouzel ukazovaly starý stav.
// Takhle všechny komponenty vidí vždy stejný a aktuální stav hned při vykreslení.

/** Na serveru a při oživení stránky výchozí stav (stejný objekt, ať React nehlásí změnu). */
const NA_SERVERU = vychoziStav();
let posledniRaw: string | null | undefined;
let posledniStav: SbirkaStav = NA_SERVERU;

/** Stejný text v úložišti = stejný objekt (React jinak vykresluje dokola). */
function snimek(): SbirkaStav {
  let raw: string | null = null;
  try { raw = localStorage.getItem(SBIRKA_KEY); } catch { /* soukromé okno */ }
  if (raw !== posledniRaw) { posledniRaw = raw; posledniStav = nactiSbirku(); }
  return posledniStav;
}

function odebirej(zmena: () => void) {
  window.addEventListener(SBIRKA_EVENT, zmena);
  window.addEventListener("storage", zmena);
  return () => {
    window.removeEventListener(SBIRKA_EVENT, zmena);
    window.removeEventListener("storage", zmena);
  };
}
const bezOdberu = () => () => {};

/** Aktuální stav Sbírky v komponentě (překreslí se po každé změně, i z jiné karty prohlížeče). */
export function useSbirka(): { stav: SbirkaStav; nacteno: boolean } {
  const stav = useSyncExternalStore(odebirej, snimek, () => NA_SERVERU);
  // false na serveru a při oživení stránky (kostra jako dřív), v prohlížeči hned true
  const nacteno = useSyncExternalStore(bezOdberu, () => true, () => false);
  return { stav, nacteno };
}
