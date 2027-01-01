import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Zákazník ve Stripe s češtinou (Stripe píše účtenky v jazyce zákazníka, bez něj můžou být anglicky).
 * Použije toho, kterého už účet má z Pasu nebo Premium, jinak založí nového a uloží ho k účtu.
 * Vrací null, když to nejde: platba se pak otevře jen s e-mailem a nic se nezastaví.
 */
export async function ceskyZakaznik(
  stripe: { customers: Pick<Stripe["customers"], "create" | "retrieve"> },
  db: Pick<SupabaseClient, "from">,
  user: { id: string; email?: string },
): Promise<string | null> {
  try {
    const { data: row, error: chybaCteni } = await db.from("user_premium").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
    if (chybaCteni) throw new Error(chybaCteni.message);
    const ulozeny = row?.stripe_customer_id as string | null | undefined;
    if (ulozeny) {
      const c = await stripe.customers.retrieve(ulozeny);
      return c.deleted ? null : ulozeny;
    }
    const c = await stripe.customers.create({ email: user.email, preferred_locales: ["cs"], metadata: { supabase_user_id: user.id } });
    const { error } = await db.from("user_premium").upsert(
      { user_id: user.id, stripe_customer_id: c.id, ...(row ? {} : { is_premium: false }) },
      { onConflict: "user_id" },
    );
    if (error) console.error("[stripe-zakaznik] uložení stripe_customer_id selhalo:", error.message);
    return c.id;
  } catch (e) {
    console.error("[stripe-zakaznik]", e);
    return null;
  }
}
