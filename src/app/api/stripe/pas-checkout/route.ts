import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { prihlasenyZak } from "@/lib/vysledky-server";
import { PAS_DO_TEXT, cenaPasu, pasPlati, prodejPasu } from "@/lib/pas";
import { zapisOtevrenouPlatbu } from "@/lib/platba-zahajena";

/**
 * Stripe Checkout pro Pas do přijímaček (jednorázová platba, Premium do 30. 4. 2027).
 * Cena podle dne koupě (lib/pas). Po zaplacení webhook nastaví premium_do a zruší případné měsíční předplatné
 * ke konci zaplaceného měsíce.
 */
export async function POST(req: Request) {
  try {
    if (!supabaseAdmin) return NextResponse.json({ error: "Not configured" }, { status: 503 });
    const user = await prihlasenyZak(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!prodejPasu()) return NextResponse.json({ error: "Pas do přijímaček se už neprodává." }, { status: 400 });

    const { data: row } = await supabaseAdmin.from("user_premium").select("*").eq("user_id", user.id).maybeSingle();
    if (pasPlati(row?.premium_do as string | null)) return NextResponse.json({ error: "Pas do přijímaček už máš." }, { status: 409 });

    let customerId = row?.stripe_customer_id as string | undefined;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email, preferred_locales: ["cs"], metadata: { supabase_user_id: user.id } });
      customerId = customer.id;
      const { error } = await supabaseAdmin.from("user_premium").upsert(
        { user_id: user.id, stripe_customer_id: customerId, ...(row ? {} : { is_premium: false }) },
        { onConflict: "user_id" },
      );
      if (error) console.error("[pas-checkout] uložení stripe_customer_id selhalo:", error);
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://matemax.matematika-snadno.cz";
    const kc = cenaPasu();
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "payment",
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "czk",
          unit_amount: kc * 100,
          product_data: { name: "Pas do přijímaček · MateMax", description: `Premium do ${PAS_DO_TEXT}, jednorázová platba. Nic se neprodlužuje.` },
        },
      }],
      allow_promotion_codes: true,
      locale: "cs",
      success_url: `${appUrl}/premium-aktivovan?pas=1`,
      cancel_url: `${appUrl}/premium?zruseno=1`,
      metadata: { type: "pas", supabase_user_id: user.id, cena_kc: String(kc) },
      payment_intent_data: { metadata: { type: "pas", supabase_user_id: user.id } },
    });
    await zapisOtevrenouPlatbu(supabaseAdmin, { userId: user.id, co: "pas", platba: session });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("pas-checkout error:", err);
    return NextResponse.json({ error: "Platbu se nepodařilo otevřít." }, { status: 500 });
  }
}
