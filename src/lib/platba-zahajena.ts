/**
 * Zápis otevřené platby k účtu (Karel 30. 12. 2026: hlídat, kdo došel na pokladnu a odešel).
 * Událost checkout_started z prohlížeče je schválně anonymní, proto se tohle píše na serveru, když se platba ve Stripe zakládá.
 * Ukládá se jen co, za kolik a ID platby: žádné jméno, e-mail ani údaje o kartě. Smaže se s účtem (analytics_events v smazani-uctu).
 * Nikdy neshodí platbu. Zkušební platby (testovací klíč Stripe, vývojový server) se nezapisují.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type CoPlati = "pas" | "mesicne" | "online_test";

export async function zapisOtevrenouPlatbu(
  db: Pick<SupabaseClient, "from">,
  p: { userId: string; co: CoPlati; platba: { id: string; livemode: boolean; amount_total: number | null }; prihlaska?: string },
): Promise<boolean> {
  if (!p.platba.livemode) return false;
  try {
    const { error } = await db.from("analytics_events").insert({
      user_id: p.userId, event_name: "platba_otevrena",
      properties: { co: p.co, castka: p.platba.amount_total, platba: p.platba.id, ...(p.prihlaska ? { prihlaska: p.prihlaska } : {}) },
    });
    if (error) { console.error("[platba-zahajena]", error.message); return false; }
    return true;
  } catch (e) {
    console.error("[platba-zahajena]", e);
    return false;
  }
}

/** Zaplacená faktura za měsíční Premium. Stejná faktura může přijít dvěma zprávami ze Stripe, zapíše se jen jednou. Nikdy neshodí webhook. */
export async function zapisZaplacenouFakturu(
  db: Pick<SupabaseClient, "from">,
  p: { userId: string | null; faktura: string | null; castka: number; mena: string | null; duvod: string | null },
): Promise<boolean> {
  try {
    if (p.faktura) {
      const { data } = await db.from("analytics_events").select("id").eq("event_name", "invoice_paid").eq("properties->>faktura", p.faktura).limit(1);
      if (data?.length) return false;
    }
    const { error } = await db.from("analytics_events").insert({ user_id: p.userId, event_name: "invoice_paid", properties: { castka: p.castka, mena: p.mena, faktura: p.faktura, duvod: p.duvod } });
    if (error) { console.error("[platba-zahajena] faktura", error.message); return false; }
    return true;
  } catch (e) {
    console.error("[platba-zahajena] faktura", e);
    return false;
  }
}
