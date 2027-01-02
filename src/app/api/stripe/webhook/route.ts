import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";
import { sendEnrollmentConfirmation } from "@/lib/online-test-emails";
import { jePapir, posliPotvrzeniPapir, type PapirTermin } from "@/lib/online-test-papir-server";
import { PAS_DO, PAS_DO_TEXT, pasPlati } from "@/lib/pas";
import type Stripe from "stripe";
import { obnoveniPremium, posliEmail, posliKarlovi, premiumAktivni, platbaSeNepovedla } from "@/lib/emaily/rodice";
import { dokladZFaktury, dokladZPlatby, type Doklad } from "@/lib/emaily/doklad";
import { dokonciWebhook, prijmiWebhook } from "@/lib/zpravy-log";
import { zapisChybu } from "@/lib/system-log";
import { upozorniAdmina } from "@/lib/admin-push";
import { zapisZaplacenouFakturu } from "@/lib/platba-zahajena";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Next.js must not parse the body — Stripe needs raw bytes for signature verification
export const runtime = "nodejs";

/**
 * Najde uživatele podle Stripe zákazníka. Primárně přes user_premium.stripe_customer_id;
 * když se ID při zakládání checkoutu neuložilo (create-checkout to jen zaloguje, platbu nerušil),
 * použije se supabase_user_id z metadat předplatného, nebo zákazníka ve Stripe.
 * Bez tohoto záložního párování by zaplatil zákazník zůstal bez prémia.
 */
async function findUserId(customerId: string, hintUserId?: string | null): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("user_premium")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();
  if (data?.user_id) return data.user_id as string;
  if (hintUserId) return hintUserId;
  try {
    const customer = await stripe.customers.retrieve(customerId);
    if (!customer.deleted) return customer.metadata?.supabase_user_id ?? null;
  } catch (err) {
    console.error("webhook: načtení zákazníka ze Stripe selhalo", customerId, err);
  }
  return null;
}

async function setPremium(customerId: string, isPremium: boolean, subscriptionId?: string, hintUserId?: string | null) {
  const userId = await findUserId(customerId, hintUserId);
  if (!userId) {
    // Chyba, ne tiché přeskočení: Stripe webhook zopakuje a v logu je vidět, že platba nemá uživatele.
    throw new Error(`webhook: nenalezen uživatel pro zákazníka ${customerId}`);
  }
  // Pas do přijímaček: konec měsíčního předplatného nesmí vzít Premium, dokud platí pas.
  // Nové předplatné po skončení pasu: staré datum pasu smazat, ať ho denní úklid nevypne.
  const { data: row } = await supabaseAdmin.from("user_premium").select("*").eq("user_id", userId).maybeSingle();
  const premiumDo = (row?.premium_do as string | null) ?? null;
  if (!isPremium && pasPlati(premiumDo)) isPremium = true;
  const smazatPas = isPremium && !!premiumDo && !pasPlati(premiumDo);

  const { error } = await supabaseAdmin.from("user_premium").upsert(
    {
      user_id: userId,
      is_premium: isPremium,
      trial_expires_at: null,
      stripe_customer_id: customerId,
      ...(subscriptionId ? { stripe_subscription_id: subscriptionId } : {}),
      ...(smazatPas ? { premium_do: null } : {}),
    },
    { onConflict: "user_id" }
  );
  // Selhání zápisu musí shodit webhook (500) — Stripe ho pak zopakuje, místo aby zaplacené prémium zmizelo.
  if (error) throw new Error(`webhook: zápis user_premium selhal: ${error.message}`);
}

// Potvrzení přihlášení na test nanečisto. Stripe umí webhook zopakovat,
// proto se odeslání hlídá přes confirm_sent_at. Selhání emailu nesmí shodit
// webhook — platba už proběhla a enrollment je zaplacený.
async function sendOnlineTestConfirmation(enrollmentId: string, doklad: Doklad | null) {
  try {
    const { data: enrollment } = await supabaseAdmin
      .from("online_test_enrollments")
      .select("id, user_id, session_id, confirm_sent_at")
      .eq("id", enrollmentId)
      .maybeSingle();
    if (!enrollment || enrollment.confirm_sent_at) return;

    const { data: session } = await supabaseAdmin
      .from("online_test_sessions")
      .select("*")
      .eq("id", enrollment.session_id)
      .maybeSingle();
    if (!session) return;
    // Online test na papír: potvrzení jde rodiči na e-mail z přihlášky
    if (jePapir(session as PapirTermin)) { await posliPotvrzeniPapir(enrollmentId, doklad); return; }

    const { data: userRes } = await supabaseAdmin.auth.admin.getUserById(enrollment.user_id);
    const to = userRes?.user?.email;
    if (!to) return;

    const meta = (userRes.user?.user_metadata ?? {}) as Record<string, unknown>;
    const jmeno =
      (typeof meta.first_name === "string" && meta.first_name) ||
      (typeof meta.full_name === "string" && meta.full_name.split(" ")[0]) ||
      to.split("@")[0];

    const ok = await sendEnrollmentConfirmation({
      to, jmeno, title: session.title, scheduledAt: session.scheduled_at, sessionId: session.id, doklad,
    });
    if (ok) {
      await supabaseAdmin
        .from("online_test_enrollments")
        .update({ confirm_sent_at: new Date().toISOString() })
        .eq("id", enrollmentId);
    }
  } catch (err) {
    console.error("webhook: online_test confirmation email failed", enrollmentId, err);
  }
}

/** Kdo koupil, pro upozornění na Karlův telefon (jména tam smí, Karel 30. 11.). Nikdy neshodí webhook. */
async function kdoKoupil(userId: string | null): Promise<{ kdo: string; url: string }> {
  const bez = { kdo: "Neznámý účet", url: "/admin/novy/rust?tab=penize" };
  if (!userId) return bez;
  try {
    const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (!data.user) return bez;
    const m = (data.user.user_metadata ?? {}) as Record<string, unknown>;
    const jmeno = (typeof m.first_name === "string" && m.first_name) || (typeof m.full_name === "string" && m.full_name.split(" ")[0]) || (data.user.email ?? "Žák").split("@")[0];
    return { kdo: `${jmeno} (${Number(m.trida) === 5 ? 5 : 9}. tř.)`, url: `/admin/novy/zaci/${userId}` };
  } catch {
    return bez;
  }
}

/** Účtenka a čas platby kartou u jednorázové platby. Když Stripe neodpoví, doklad odejde bez odkazu na účtenku. */
async function platbaZeStripe(session: Stripe.Checkout.Session): Promise<Stripe.Charge | null> {
  if (typeof session.payment_intent !== "string") return null;
  try {
    const pi = await stripe.paymentIntents.retrieve(session.payment_intent, { expand: ["latest_charge"] });
    return pi.latest_charge && typeof pi.latest_charge === "object" ? pi.latest_charge : null;
  } catch (err) {
    console.error("webhook: načtení účtenky selhalo", session.id, err);
    return null;
  }
}

/** Byla poslední platba zákazníka kartou? Když to Stripe nepotvrdí, doklad kartu netvrdí. */
async function platilKartou(customer: unknown): Promise<boolean> {
  if (typeof customer !== "string") return false;
  try {
    return (await stripe.charges.list({ customer, limit: 1 })).data[0]?.payment_method_details?.type === "card";
  } catch { return false; }
}

/** Pas do přijímaček po zaplacení. Selhání zápisu shodí webhook (Stripe zopakuje); e-mail a upozornění jsou vedlejší. */
async function aktivujPas(session: Stripe.Checkout.Session) {
  const customerId = session.customer as string | null;
  const userId = session.metadata?.supabase_user_id || (customerId ? await findUserId(customerId) : null);
  if (!userId) throw new Error(`webhook: pas bez uživatele (${session.id})`);
  const { data: row } = await supabaseAdmin.from("user_premium").select("*").eq("user_id", userId).maybeSingle();
  const { error } = await supabaseAdmin.from("user_premium").upsert(
    { user_id: userId, is_premium: true, trial_expires_at: null, premium_do: PAS_DO, pas_platba_id: session.id, ...(customerId ? { stripe_customer_id: customerId } : {}) },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(`webhook: zápis pasu selhal: ${error.message}`);
  // Kdo platil měsíčně, tomu se předplatné zruší ke konci zaplaceného měsíce (Karel 30. 11.)
  const sub = row?.stripe_subscription_id as string | null;
  if (sub) {
    try {
      const s = await stripe.subscriptions.retrieve(sub);
      if (["active", "trialing", "past_due"].includes(s.status) && !s.cancel_at_period_end) await stripe.subscriptions.update(sub, { cancel_at_period_end: true });
    } catch (err) {
      console.error("webhook: zrušení měsíčního předplatného po koupi pasu selhalo", sub, err);
      await upozorniAdmina("platba", "Pas: zruš měsíční předplatné ručně", "Po koupi pasu se nepodařilo zrušit měsíční předplatné ve Stripe.", "/admin/novy/rust?tab=penize", "Po koupi Pasu je potřeba ručně zrušit měsíční předplatné ve Stripe");
    }
  }
  await supabaseAdmin.from("analytics_events").insert({ user_id: userId, event_name: "pas_zaplacen", properties: { castka: session.amount_total, mena: session.currency, platba: session.id } });
  const komu = session.customer_details?.email ?? session.customer_email;
  const doklad = dokladZPlatby(session, "Pas do přijímaček, MateMax", await platbaZeStripe(session));
  const potvrzeni = komu ? await posliEmail(komu, premiumAktivni(PAS_DO_TEXT, doklad, !!sub), "premium", {}, { userId }).catch(() => false) : null;
  const k = await kdoKoupil(userId);
  await posliKarlovi({ kdo: k.kdo, email: komu ?? null, co: "Pas do přijímaček", plati: PAS_DO_TEXT, castka: session.amount_total ?? 0, mena: session.currency ?? "czk", kdy: doklad?.kdy ?? session.created * 1000, cislo: doklad?.cislo ?? null, potvrzeni, url: k.url });
  await upozorniAdmina("platba", `Pas ${Math.round((session.amount_total ?? 0) / 100)} Kč: ${k.kdo}`, `Koupen Pas do přijímaček, Premium do ${PAS_DO_TEXT}.`, k.url, `Pas do přijímaček, ${Math.round((session.amount_total ?? 0) / 100)} Kč`);
}

export async function POST(req: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const rawBody = await req.arrayBuffer();
    event = stripe.webhooks.constructEvent(Buffer.from(rawBody), sig, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Proti duplicitám (Stripe stejnou událost někdy doručí víckrát) a pro Zdraví systému v adminu
  const objekt = event.data.object as { id?: string };
  if ((await prijmiWebhook("stripe", event.id, event.type, { objekt: objekt.id ?? null })) === "duplicita") {
    return NextResponse.json({ received: true, duplicita: true });
  }

  try {
    switch (event.type) {
      // Peníze v adminu (RU-05, karta žáka → Platby): zaplacená faktura a vrácená platba, jen částka a ID
      case "invoice.paid": {
        const inv = event.data.object as Stripe.Invoice;
        const uid = inv.customer ? await findUserId(inv.customer as string).catch(() => null) : null;
        const nova = await zapisZaplacenouFakturu(supabaseAdmin, { userId: uid, faktura: inv.id ?? null, castka: inv.amount_paid, mena: inv.currency, duvod: inv.billing_reason ?? null });
        // Doklad za každé obnovení. První platbu potvrzuje checkout.session.completed, tady by přišla podruhé.
        const doklad = nova && inv.billing_reason === "subscription_cycle" ? dokladZFaktury(inv, await platilKartou(inv.customer)) : null;
        if (doklad) {
          const potvrzeni = inv.customer_email ? await posliEmail(inv.customer_email, obnoveniPremium(doklad), "obnoveni", {}, { userId: uid }).catch(() => false) : null;
          const k = await kdoKoupil(uid);
          await posliKarlovi({ kdo: k.kdo, email: inv.customer_email, co: "Měsíční Premium", obnoveni: true, castka: doklad.castka, mena: doklad.mena, kdy: doklad.kdy, cislo: doklad.cislo, potvrzeni, url: k.url });
        }
        break;
      }
      case "charge.refunded": {
        const ch = event.data.object as Stripe.Charge;
        const uid = ch.customer ? await findUserId(ch.customer as string).catch(() => null) : null;
        await supabaseAdmin.from("analytics_events").insert({ user_id: uid, event_name: "charge_refunded", properties: { castka: ch.amount_refunded, mena: ch.currency, platba: ch.id } });
        break;
      }

      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "subscription" && session.customer) {
          await setPremium(
            session.customer as string,
            true,
            session.subscription as string
          );
          // Potvrzení „Vítejte v Premium“ plátci (rodiči), vedlejší efekt, nesmí shodit webhook
          const komu = session.customer_details?.email ?? session.customer_email;
          const uid = session.metadata?.supabase_user_id ?? (await findUserId(session.customer as string).catch(() => null));
          const faktura = typeof session.invoice === "string" ? await stripe.invoices.retrieve(session.invoice).catch((err) => { console.error("webhook: načtení faktury selhalo", session.id, err); return null; }) : null;
          const doklad = faktura ? dokladZFaktury(faktura, await platilKartou(session.customer)) : dokladZPlatby(session, "MateMax Premium na měsíc", null);
          const potvrzeni = komu ? await posliEmail(komu, premiumAktivni(undefined, doklad), "premium", {}, { userId: uid }).catch(() => false) : null;
          const k = await kdoKoupil(uid);
          await posliKarlovi({ kdo: k.kdo, email: komu ?? null, co: "Měsíční Premium", castka: session.amount_total ?? 0, mena: session.currency ?? "czk", kdy: doklad?.kdy ?? session.created * 1000, cislo: doklad?.cislo ?? null, potvrzeni, url: k.url });
          // První měsíční platba do Posledních nákupů hned odsud: zpráva invoice.paid ze Stripe nemusí být zapnutá
          await zapisZaplacenouFakturu(supabaseAdmin, { userId: session.metadata?.supabase_user_id ?? (await findUserId(session.customer as string).catch(() => null)), faktura: (session.invoice as string | null) ?? null, castka: session.amount_total ?? 0, mena: session.currency, duvod: "subscription_create" });
          await upozorniAdmina("platba", `Premium ${Math.round((session.amount_total ?? 0) / 100)} Kč: ${k.kdo}`, "Koupeno měsíční Premium.", k.url, `Měsíční Premium, ${Math.round((session.amount_total ?? 0) / 100)} Kč`);
        }
        // Pas do přijímaček: Premium do 30. 4. 2027, měsíční předplatné se zruší ke konci zaplaceného měsíce
        if (session.mode === "payment" && session.metadata?.type === "pas" && session.payment_status === "paid") {
          await aktivujPas(session);
        }
        // Jednorázová platba za online test nanečisto
        if (session.mode === "payment" && session.metadata?.type === "online_test") {
          const enrollmentId = session.metadata.enrollment_id;
          if (enrollmentId) {
            const { error } = await supabaseAdmin
              .from("online_test_enrollments")
              .update({
                payment_status: "paid",
                stripe_payment_intent_id: session.payment_intent as string,
              })
              .eq("id", enrollmentId);
            if (error) {
              console.error("webhook: online_test enrollment update failed", enrollmentId, error);
            } else {
              const doklad = dokladZPlatby(session, "Online test nanečisto, MateMax", await platbaZeStripe(session));
              await sendOnlineTestConfirmation(enrollmentId, doklad);
              // Tržby a Aktivita v adminu + upozornění pro Karla
              const { data: en } = await supabaseAdmin.from("online_test_enrollments").select("user_id, osloveni, session_id").eq("id", enrollmentId).maybeSingle();
              await supabaseAdmin.from("analytics_events").insert({ user_id: en?.user_id ?? null, event_name: "online_test_zaplacen", properties: { castka: session.amount_total, mena: session.currency, platba: session.id, prihlaska: enrollmentId } });
              const { data: ts } = en ? await supabaseAdmin.from("online_test_sessions").select("trida").eq("id", en.session_id).maybeSingle() : { data: null };
              const { data: po } = await supabaseAdmin.from("online_test_enrollments").select("confirm_sent_at").eq("id", enrollmentId).maybeSingle();
              await posliKarlovi({ kdo: `${en?.osloveni ?? "Žák"} (${ts?.trida ?? 9}. tř.)`, email: session.customer_details?.email ?? session.customer_email, co: "Online test nanečisto", castka: session.amount_total ?? 0, mena: session.currency ?? "czk", kdy: doklad?.kdy ?? session.created * 1000, cislo: doklad?.cislo ?? null, potvrzeni: !!po?.confirm_sent_at, url: en ? `/admin/novy/testy/${en.session_id}` : "/admin/novy/testy" });
              await upozorniAdmina("online_test", `Online test: přihláška ${Math.round((session.amount_total ?? 0) / 100)} Kč`, `${en?.osloveni ?? "Žák"} (${ts?.trida ?? 9}. tř.)`, "/admin/testy/online", `Přihláška na online test, ${ts?.trida ?? 9}. třída, ${Math.round((session.amount_total ?? 0) / 100)} Kč`);
            }
          } else {
            console.error("webhook: online_test checkout without enrollment_id", session.id);
          }
        }
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        // past_due = platba selhala, ale Stripe ji ještě opakuje (zákazník dostal e-mail) — Premium necháme.
        // Odebere se, až Stripe předplatné zruší (customer.subscription.deleted) nebo ho označí za unpaid.
        const active = sub.status === "active" || sub.status === "trialing" || sub.status === "past_due";
        await setPremium(sub.customer as string, active, sub.id, sub.metadata?.supabase_user_id);
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await setPremium(sub.customer as string, false, sub.id, sub.metadata?.supabase_user_id);
        break;
      }

      case "invoice.payment_failed": {
        // Záměrně NEODEBÍRÁME Premium: Stripe platbu zkouší znovu a zákazník dostane e-mail.
        // O stavu rozhodují události customer.subscription.updated/deleted.
        const invoice = event.data.object as Stripe.Invoice;
        console.warn("webhook: selhala platba faktury", invoice.id, "zákazník", invoice.customer);
        if (invoice.attempt_count === 1) await upozorniAdmina("platba", "Platba se nepovedla", "Platba za Premium neprošla, Stripe ji zkusí znovu.", "/admin/novy/rust?tab=penize", "Platba za Premium neprošla, Stripe ji zkusí znovu");
        // Náš e-mail jen při prvním selhání (Stripe pak zkouší znovu a případně posílá vlastní upozornění)
        if (invoice.attempt_count === 1 && invoice.customer_email) {
          const castka = typeof invoice.amount_due === "number"
            ? new Intl.NumberFormat("cs-CZ", { style: "currency", currency: (invoice.currency || "czk").toUpperCase(), maximumFractionDigits: 0 }).format(invoice.amount_due / 100)
            : null;
          await posliEmail(invoice.customer_email, platbaSeNepovedla(castka, invoice.hosted_invoice_url ?? null), "platba", {}, { vlastnosti: invoice.id ? { faktura: invoice.id } : {} }).catch(() => false);
        }
        break;
      }
    }
  } catch (err) {
    console.error("Webhook handler error:", err);
    const zprava = err instanceof Error ? err.message : String(err);
    await dokonciWebhook("stripe", event.id, "chyba", zprava);
    await zapisChybu({ zdroj: "webhook", zprava: `Stripe ${event.type}: ${zprava}`, cesta: "/api/stripe/webhook" });
    return NextResponse.json({ error: "Handler error" }, { status: 500 });
  }

  await dokonciWebhook("stripe", event.id, "zpracovano");
  return NextResponse.json({ received: true });
}
