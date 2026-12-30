import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";
import { pasPlati } from "@/lib/pas";
import { zapisOtevrenouPlatbu } from "@/lib/platba-zahajena";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const token = authHeader.slice(7);

    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const priceId = process.env.STRIPE_PRICE_ID;
    if (!priceId) {
      return NextResponse.json({ error: "Stripe price not configured" }, { status: 500 });
    }

    // Find or create Stripe customer
    const { data: premiumRow } = await supabaseAdmin
      .from("user_premium")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    // S platným Pasem do přijímaček se měsíční Premium neprodává (platil by dvakrát)
    if (pasPlati(premiumRow?.premium_do as string | null)) {
      return NextResponse.json({ error: "Pas do přijímaček už máš, Premium ti platí do 30. 4. 2027." }, { status: 409 });
    }

    let customerId = premiumRow?.stripe_customer_id as string | undefined;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        // Stripe posílá potvrzení a účtenky v jazyce zákazníka — bez tohoto chodí anglicky.
        preferred_locales: ["cs"],
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;

      // Upsert so the customer ID is stored even before payment
      const { error: saveErr } = await supabaseAdmin.from("user_premium").upsert(
        { user_id: user.id, stripe_customer_id: customerId, is_premium: false },
        { onConflict: "user_id" }
      );
      // Platbu kvůli tomu nerušíme (webhook páruje i přes metadata.supabase_user_id), ale
      // bez uloženého customer id by příští nákup založil dalšího zákazníka ve Stripe.
      if (saveErr) console.error("[create-checkout] uložení stripe_customer_id selhalo:", saveErr);
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://matemax.matematika-snadno.cz";

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/premium-aktivovan`,
      cancel_url: `${appUrl}/cenik?canceled=1`,
      locale: "cs",
      allow_promotion_codes: true,
      subscription_data: {
        metadata: { supabase_user_id: user.id },
      },
    });

    await zapisOtevrenouPlatbu(supabaseAdmin, { userId: user.id, co: "mesicne", platba: session });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("create-checkout error:", err);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
