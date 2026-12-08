/**
 * Plán ve stylu Wixu (mockup schválen 8. 12. 2026): posledních 8 celých týdnů (pondělí až neděle) se stejnými definicemi
 * jako dlaždice na Dnes a týden v kostce. Dlaždice = poslední celý týden proti předchozímu, křivka = 8 týdnů.
 * Čistá logika bez databáze, testuje e2e/admin-zpravy-plan.spec.ts.
 */
import { lideMetriky, posunDen, type DnyAktivity, type MetrikaId, DEFINICE } from "./metriky";
import { minulyTyden } from "./plan";
import type { Zak } from "./typy";

export interface TydenPlanu { od: string; do: string; pravidelni: number; novi: number; aktivovani: number; platici: number; testy: number; trenovali: number; dniTreninku: number }
export interface DlazdicePlanu { id: string; nazev: string; hodnota: number; predchozi: number; rada: number[]; info: string }

const METRIKY: MetrikaId[] = ["pravidelni", "novi", "aktivovani", "platici", "testy"];

export function tydnyZpet(zaci: Zak[], dny: DnyAktivity, dnes: string, n = 8): TydenPlanu[] {
  const posledni = minulyTyden(dnes);
  return Array.from({ length: n }, (_, i) => {
    const od = posunDen(posledni.od, -7 * (n - 1 - i)), doo = posunDen(od, 6);
    const t: TydenPlanu = { od, do: doo, pravidelni: 0, novi: 0, aktivovani: 0, platici: 0, testy: 0, trenovali: 0, dniTreninku: 0 };
    for (const id of METRIKY) t[id as Exclude<keyof TydenPlanu, "od" | "do" | "trenovali" | "dniTreninku">] = lideMetriky(id, zaci, dny, od, doo).lide.length;
    for (const z of zaci) { let k = 0; for (const d of dny.get(z.id) ?? []) if (d >= od && d <= doo) k++; if (k) { t.trenovali++; t.dniTreninku += k; } }
    return t;
  });
}

export function dlazdicePlanu(tydny: TydenPlanu[]): DlazdicePlanu[] {
  const a = tydny.at(-1), b = tydny.at(-2);
  if (!a) return [];
  const d = (id: keyof TydenPlanu, nazev: string, info: string): DlazdicePlanu => ({ id, nazev, hodnota: a[id] as number, predchozi: (b?.[id] as number) ?? 0, rada: tydny.map((t) => t[id] as number), info });
  return [
    d("trenovali", "Trénovalo aspoň 1 den", "Různí žáci s aspoň jedním dnem tréninku, testu nebo diagnostiky v týdnu."),
    d("dniTreninku", "Dní tréninku", "Součet dní s tréninkem přes všechny žáky."),
    ...METRIKY.map((id) => d(id, DEFINICE[id].nazev, DEFINICE[id].definice)),
  ];
}
