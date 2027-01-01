import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { casyTerminu, jePapir, posliPotvrzeniPapir, type PapirTermin } from "@/lib/online-test-papir-server";
import { platnyEmail, posledniStart, upravOsloveni } from "@/lib/online-test-papir";
import { zapisOtevrenouPlatbu } from "@/lib/platba-zahajena";
import { ceskyZakaznik } from "@/lib/stripe-zakaznik";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// POST — Stripe Checkout pro přihlášení na test nanečisto.
// Body: { sessionId } (id termínu z online_test_sessions)
// Online test na papír navíc: { osloveni, rodicEmail, souhlas: true } (jméno dítěte a e-mail rodiče pro Vyhodnocení).
// Termín zdarma (zkouška) se zapíše hned bez Stripe.
export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Not configured" }, { status: 503 });
    }

    const caller = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await caller.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const sessionId = body?.sessionId;
    if (typeof sessionId !== "string" || !sessionId) {
      return NextResponse.json({ error: "Chybí sessionId" }, { status: 400 });
    }

    // Termín musí být publikovaný a v budoucnu
    const { data: testSession } = await supabaseAdmin
      .from("online_test_sessions")
      .select("*")
      .eq("id", sessionId)
      .maybeSingle();
    const papir = jePapir(testSession as PapirTermin) ? (testSession as PapirTermin) : null;

    // Zkouška online testu je skrytá před starší verzí appky, přihlásit se do ní ale jde (odkaz se ?zkouska=1)
    if (!testSession || !(testSession.is_published || (papir && papir.vysledky_zkouska))) {
      return NextResponse.json({ error: "Termín nenalezen" }, { status: 404 });
    }
    // Přihláška na papírový test: jméno dítěte, e-mail rodiče a souhlas jsou povinné
    const osloveni = upravOsloveni(body?.osloveni);
    const rodicEmail = typeof body?.rodicEmail === "string" ? body.rodicEmail.trim().toLowerCase() : "";
    if (papir) {
      if (!osloveni) return NextResponse.json({ error: "Vyplň křestní jméno dítěte." }, { status: 400 });
      if (!platnyEmail(rodicEmail)) return NextResponse.json({ error: "Vyplň platný e-mail rodiče." }, { status: 400 });
      if (body?.souhlas !== true) return NextResponse.json({ error: "Bez souhlasu rodiče nejde test poslat k opravě." }, { status: 400 });
      if (Date.now() > posledniStart(casyTerminu(papir))) return NextResponse.json({ error: "Přihlášky na tento termín jsou uzavřené." }, { status: 400 });
    } else if (new Date(testSession.scheduled_at) < new Date()) {
      return NextResponse.json({ error: "Termín už proběhl" }, { status: 400 });
    }

    // Už přihlášen a zaplaceno?
    const { data: existing } = await supabaseAdmin
      .from("online_test_enrollments")
      .select("id, payment_status")
      .eq("session_id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing?.payment_status === "paid") {
      return NextResponse.json({ error: "Na tento termín už jsi přihlášen/a" }, { status: 409 });
    }

    // Kontrola kapacity (počítají se jen zaplacené přihlášky)
    const { count: paidCount } = await supabaseAdmin
      .from("online_test_enrollments")
      .select("*", { count: "exact", head: true })
      .eq("session_id", sessionId)
      .eq("payment_status", "paid");

    if ((paidCount ?? 0) >= testSession.capacity) {
      return NextResponse.json({ error: "Termín je plně obsazen" }, { status: 409 });
    }

    // Pending enrollment — webhook ho po platbě přepne na paid
    let enrollmentId = existing?.id as string | undefined;
    if (!enrollmentId) {
      const { data: enrollment, error: enrollError } = await supabaseAdmin
        .from("online_test_enrollments")
        .insert({ session_id: sessionId, user_id: user.id, ...(papir ? { osloveni, rodic_email: rodicEmail, souhlas_at: new Date().toISOString() } : {}) })
        .select("id")
        .single();
      if (enrollError || !enrollment) {
        console.error("test-checkout enrollment error:", enrollError);
        return NextResponse.json({ error: "Database error" }, { status: 500 });
      }
      enrollmentId = enrollment.id;
    } else if (papir) {
      await supabaseAdmin.from("online_test_enrollments")
        .update({ osloveni, rodic_email: rodicEmail, souhlas_at: new Date().toISOString() }).eq("id", enrollmentId);
    }

    // Zdarma (zkouška online testu): zapsat hned, Stripe neumí 0 Kč
    if (papir && testSession.price_czk === 0) {
      const { error } = await supabaseAdmin.from("online_test_enrollments").update({ payment_status: "paid" }).eq("id", enrollmentId);
      if (error) return NextResponse.json({ error: "Database error" }, { status: 500 });
      await posliPotvrzeniPapir(enrollmentId!).catch(() => false);
      return NextResponse.json({ url: `/test/${sessionId}?prihlaska=ok` });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://matemax.matematika-snadno.cz";
    const startDate = new Date(testSession.scheduled_at).toLocaleString("cs-CZ", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Europe/Prague",
    });

    const zakaznik = await ceskyZakaznik(stripe, supabaseAdmin, user);
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      ...(zakaznik ? { customer: zakaznik } : { customer_email: user.email }),
      line_items: [
        {
          price_data: {
            currency: "czk",
            unit_amount: testSession.price_czk * 100,
            product_data: {
              name: testSession.title,
              description: papir ? `Online test na papír, ${startDate} až ${new Date(papir.okno_do!).toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" })}. Stejný test jako na gymnáziu v Týně.` : `Online test nanečisto — ${startDate}`,
            },
          },
          quantity: 1,
        },
      ],
      success_url: papir ? `${appUrl}/test/${sessionId}?platba=ok` : `${appUrl}/testy-nanecisto?platba=ok`,
      cancel_url: `${appUrl}/testy-nanecisto?platba=zrusena`,
      locale: "cs",
      metadata: {
        type: "online_test",
        enrollment_id: enrollmentId!,
        supabase_user_id: user.id,
      },
    });

    await zapisOtevrenouPlatbu(supabaseAdmin, { userId: user.id, co: "online_test", platba: checkout, prihlaska: enrollmentId });
    return NextResponse.json({ url: checkout.url });
  } catch (err) {
    console.error("test-checkout error:", err);
    // Stripe vrací bezpečné, uživatelsky čitelné chybové zprávy (např. „Amount
    // must be at least..."). Zobrazit je místo obecného „Internal error" ušetří
    // hádání při diagnostice (viz E2E test 13.9. — amount_too_small).
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
