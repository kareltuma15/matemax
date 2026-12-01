"use client";

import { useEffect } from "react";
import { supabase } from "./supabase";
import { trackEvent } from "./analytics";

/**
 * Měření pro admin „Hexík a hra“ a „Jak se učí“ (Karel schválil mockup 1. 12. 2026). Jen záznam událostí na pozadí,
 * žák nic nového nevidí. Zapisuje se jen u přihlášeného žáka (tabulka analytics_events).
 *
 *   obchod_nakup     { id, nazev, cena, druh: "odmena" | "vybaveni" }      koupě v šatníku/Obchůdku nebo vybavení pokojíčku
 *   truhla_otevrena  { truhla, vzacnost, odmena, nova, krystaly }          co z truhly padlo
 *   hexik_cas        { cast, s }                                           kolik sekund strávil v části sekce Hexík
 *   uroven_zmena     { tema, dovednost, od, do, zmena, zdroj }              posun úrovně v tréninku
 *   trenink_odchod   { odpovedi, celkem, spravne, tema, dovednost }         odešel z tréninku před koncem sady
 */
export type UdalostHexika = "obchod_nakup" | "truhla_otevrena" | "hexik_cas" | "uroven_zmena" | "trenink_odchod";

export function merUdalost(nazev: UdalostHexika, vlastnosti: Record<string, unknown>): void {
  if (!supabase || typeof window === "undefined") return;
  void supabase.auth.getSession().then(({ data }) => {
    const uid = data.session?.user.id;
    if (uid) void trackEvent(uid, nazev, vlastnosti);
  });
}

/** Nejkratší pobyt, který se zapíše (kratší je jen proklik). */
export const MIN_SEKUND = 3;
/** Nejdelší započítaný pobyt v jednom kuse (zapomenutá otevřená záložka). */
export const MAX_SEKUND = 30 * 60;

/** Sekundy k zápisu: kratší než MIN_SEKUND se nezapíše (null), delší se usekne na MAX_SEKUND. */
export function sekundPobytu(ms: number): number | null {
  const s = Math.round(ms / 1000);
  if (s < MIN_SEKUND) return null;
  return Math.min(s, MAX_SEKUND);
}

/**
 * Čas v části sekce Hexík (záložka Sbírky, pokojíček…): počítá se jen, když je stránka vidět.
 * Zapíše se při změně části, odchodu ze stránky nebo schování aplikace.
 */
export function useCasVCasti(cast: string | null): void {
  useEffect(() => {
    if (!cast || typeof document === "undefined") return;
    let od: number | null = document.visibilityState === "visible" ? Date.now() : null;
    let soucet = 0;
    const zastav = () => { if (od !== null) { soucet += Date.now() - od; od = null; } };
    const zapis = () => {
      zastav();
      const s = sekundPobytu(soucet);
      soucet = 0;
      if (s !== null) merUdalost("hexik_cas", { cast, s });
    };
    const viditelnost = () => {
      if (document.visibilityState === "visible") { if (od === null) od = Date.now(); }
      else zapis();
    };
    document.addEventListener("visibilitychange", viditelnost);
    window.addEventListener("pagehide", zapis);
    return () => {
      document.removeEventListener("visibilitychange", viditelnost);
      window.removeEventListener("pagehide", zapis);
      zapis();
    };
  }, [cast]);
}
