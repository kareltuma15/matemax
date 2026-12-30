/**
 * Kdo má Premium a kdo co koupil (Karel 30. 12. 2026: „někdo si koupil Pas a já vůbec neviděl kdo“).
 * Jedno pojmenování druhu Premium pro seznam žáků, Dnes, Aktivitu i zvonek. Jen čtení.
 */
import { supabaseAdmin } from "../supabase-admin";
import type { Premium, Zak } from "./typy";

export const DRUHY_PREMIUM: { klic: Premium; nazev: string; kratce: string; ton: string }[] = [
  { klic: "pas", nazev: "Pas do přijímaček", kratce: "Pas", ton: "pas" },
  { klic: "stripe", nazev: "Měsíční Premium", kratce: "Měsíční", ton: "ok" },
  { klic: "rucne", nazev: "Premium od tebe", kratce: "Od tebe", ton: "" },
  { klic: "zkusebni", nazev: "Zkušební Premium", kratce: "Zkouší", ton: "pozor" },
  { klic: "zdarma", nazev: "Zdarma", kratce: "Zdarma", ton: "seda" },
];
export const druhPremium = (p: Premium) => DRUHY_PREMIUM.find((d) => d.klic === p) ?? DRUHY_PREMIUM[DRUHY_PREMIUM.length - 1];

/** Skupina v seznamu žáků: ano = jakékoli Premium, jinak konkrétní druh. Neznámá hodnota = bez filtru. */
export function filtrPremium(v: string | undefined): ((z: Zak) => boolean) | null {
  if (v === "ano") return (z) => z.premium !== "zdarma";
  return DRUHY_PREMIUM.some((d) => d.klic === v) ? (z) => z.premium === v : null;
}

export const UDALOSTI_PLATEB = ["invoice_paid", "pas_zaplacen", "online_test_zaplacen", "charge_refunded", "premium_purchased"];

/** Lidský název platby podle události; obnovení předplatného se pozná podle důvodu faktury. */
export function nazevPlatby(event: string, p: { duvod?: string | null } | null): string {
  if (event === "pas_zaplacen") return "Pas do přijímaček";
  if (event === "online_test_zaplacen") return "Online test";
  if (event === "charge_refunded") return "Vrácená platba";
  if (event === "invoice_paid" && p?.duvod === "subscription_cycle") return "Měsíční Premium, další měsíc";
  return "Měsíční Premium";
}

export interface Nakup { cas: string; userId: string | null; jmeno: string; trida: 5 | 9 | null; nazev: string; castka: number; vraceno: boolean }

/** Poslední platby se jménem žáka, nejnovější nahoře. */
export async function nactiNakupy(zaci: Zak[], jm: (id: string) => string, demo: boolean, dni = 60, limit = 3): Promise<Nakup[]> {
  const mapa = new Map(zaci.map((z) => [z.id, z]));
  if (demo || !supabaseAdmin) {
    return zaci.filter((z) => z.premium === "pas" || z.premium === "stripe").slice(0, limit)
      .map((z, i) => ({ cas: new Date(Date.now() - (2 + i * 40) * 3_600_000).toISOString(), userId: z.id, jmeno: jm(z.id), trida: z.trida, nazev: druhPremium(z.premium).nazev, castka: z.premium === "pas" ? 399 : 99, vraceno: false }));
  }
  const { data } = await supabaseAdmin.from("analytics_events").select("user_id, event_name, created_at, properties")
    .in("event_name", UDALOSTI_PLATEB.filter((u) => u !== "premium_purchased")).gte("created_at", new Date(Date.now() - dni * 86_400_000).toISOString())
    .order("created_at", { ascending: false }).limit(limit);
  return (data ?? []).map((e) => {
    const p = e.properties as { castka?: number; duvod?: string } | null, z = e.user_id ? mapa.get(e.user_id as string) : undefined;
    return { cas: e.created_at as string, userId: z?.id ?? null, jmeno: z ? jm(z.id) : "Účet není v přehledu žáků", trida: z?.trida ?? null, nazev: nazevPlatby(e.event_name as string, p), castka: Math.round(Number(p?.castka ?? 0) / 100), vraceno: e.event_name === "charge_refunded" };
  });
}
