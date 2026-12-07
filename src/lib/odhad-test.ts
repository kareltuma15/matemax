/**
 * Odhad bodů z testu nanečisto v appce (Karel 7. 12. 2026): poslední test z Vyhodnocení testů a příklady
 * vyřešené od dne testu. Žák smí číst své řádky (RLS vysledky_testy + procvicovani), výpočet je stejný jako
 * na serveru (odhad-server.ts zTestuDitete). Výsledek se drží v prohlížeči, ať je odhad hned a i bez sítě;
 * Domov a profil ho po otevření obnoví.
 */
import { supabase } from "./supabase";
import { posledniTest, prikladyZTreninku, type RadekTestu, type ZTestu } from "./odhad-vypocet";
import type { Trida } from "@/types";

export const KLIC_ODHAD_TEST = "matemax-odhad-test";

/** Test v grafu odhadu (kosočtverec): den testu a celkové body. */
export interface BodTestu { d: string; pts: number; max: number }

interface Ulozeno { uid: string; trida: Trida; z: ZTestu; testy: BodTestu[] }

function nacti(trida: Trida): Ulozeno | null {
  try {
    const u = JSON.parse(localStorage.getItem(KLIC_ODHAD_TEST) ?? "null") as Ulozeno | null;
    return u && u.trida === trida && u.z?.test ? u : null;
  } catch {
    return null;
  }
}

/** Test pro odhad z prohlížeče (null = žák nemá test, nebo patří jiné třídě). */
export const nactiZTestu = (trida: Trida): ZTestu | null => nacti(trida)?.z ?? null;

/** Všechny testy dané třídy pro graf (nejstarší první). */
export const nactiTestyGrafu = (trida: Trida): BodTestu[] => nacti(trida)?.testy ?? [];

/**
 * Načte testy a tréninky od posledního testu ze serveru a uloží je. Vrací true, když se něco změnilo
 * (pak je potřeba odhad spočítat znovu). Chyba sítě nechá uložený stav beze změny.
 */
export async function obnovZTestu(uid: string, trida: Trida): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.from("vysledky_testy")
    .select("g, test_n, test_d, celkem, temata, prijato_at").eq("user_id", uid);
  if (error) return false;
  const radky = (data ?? []) as RadekTestu[];
  const test = posledniTest(radky, trida);
  let nove: Ulozeno | null = null;
  if (test) {
    const { data: tr, error: e2 } = await supabase.from("procvicovani").select("temata").eq("user_id", uid).gt("datum", test.d).limit(5000);
    if (e2) return false;
    const g = trida === 5 ? "m5" : "m9";
    const testy = radky
      .filter((r) => r.g === g)
      .map((r) => ({ d: r.test_d, pts: Number((r.celkem as { pts?: unknown } | null)?.pts), max: Number((r.celkem as { max?: unknown } | null)?.max) }))
      .filter((t) => Number.isFinite(t.pts) && Number.isFinite(t.max) && t.max > 0)
      .sort((a, b) => a.d.localeCompare(b.d));
    nove = { uid, trida, z: { test, odTestu: prikladyZTreninku((tr ?? []) as { temata: unknown }[]) }, testy };
  }
  const stare = localStorage.getItem(KLIC_ODHAD_TEST);
  const text = nove ? JSON.stringify(nove) : null;
  if (stare === text) return false;
  try {
    if (text) localStorage.setItem(KLIC_ODHAD_TEST, text);
    else localStorage.removeItem(KLIC_ODHAD_TEST);
  } catch { /* plné úložiště: odhad zůstane bez testu */ }
  return true;
}
