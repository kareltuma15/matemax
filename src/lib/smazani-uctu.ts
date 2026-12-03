import { supabaseAdmin } from "./supabase-admin";

/**
 * Úplné smazání účtu žáka (Karel 3. 12. 2026): sám žák v profilu, admin v adminu, automaticky po 3 letech bez aktivity.
 *  1. aktivní předplatné ve Stripe se zruší (zákazník a faktury ve Stripe zůstávají, účetní doklady se musí uchovat),
 *  2. kontakt v Loops se smaže (Loops se už nepoužívá, ale starší účty v něm kontakt mají),
 *  3. data v tabulkách se smažou (i tam, kde chybí kaskáda na auth.users), záznamy aktivity a odpovědi také,
 *  4. smaže se samotný účet (přihlášení, jméno, e-mail).
 * Záznam v auditu adminu (kdo a kdy účet smazal) zůstává bez osobních údajů. Resend si drží záznamy o odeslání
 * e-mailů sám (podle svých podmínek), z appky se smazat nedají.
 */

/** Tabulky s údaji žáka a sloupec s jeho ID. */
export const TABULKY_ZAKA: { tabulka: string; sloupec: string }[] = [
  { tabulka: "analytics_events", sloupec: "user_id" },
  { tabulka: "odpovedi", sloupec: "user_id" },
  { tabulka: "navstevy_ucet", sloupec: "user_id" },
  { tabulka: "chyby", sloupec: "user_id" },
  { tabulka: "procvicovani", sloupec: "user_id" },
  { tabulka: "plan_po_testu", sloupec: "user_id" },
  { tabulka: "vysledky_testy", sloupec: "user_id" },
  { tabulka: "vysledky_propojeni", sloupec: "user_id" },
  { tabulka: "sessions", sloupec: "user_id" },
  { tabulka: "sm2_cards", sloupec: "user_id" },
  { tabulka: "diagnostic_results", sloupec: "user_id" },
  { tabulka: "user_onboarding", sloupec: "user_id" },
  { tabulka: "user_xp", sloupec: "user_id" },
  { tabulka: "user_gamification", sloupec: "user_id" },
  { tabulka: "user_badges", sloupec: "user_id" },
  { tabulka: "user_sbirka", sloupec: "user_id" },
  { tabulka: "user_feedback", sloupec: "user_id" },
  { tabulka: "user_premium", sloupec: "user_id" },
  { tabulka: "weekly_leaderboard", sloupec: "user_id" },
  { tabulka: "push_subscriptions", sloupec: "user_id" },
  { tabulka: "parent_child_link", sloupec: "child_user_id" },
  { tabulka: "parent_messages", sloupec: "child_user_id" },
  { tabulka: "online_test_enrollments", sloupec: "user_id" },
  { tabulka: "admin_poznamky", sloupec: "user_id" },
  { tabulka: "admin_stitky", sloupec: "user_id" },
  { tabulka: "souhlasy", sloupec: "user_id" },
  { tabulka: "ucet_aktivita", sloupec: "user_id" },
];

/** Chyba, která znamená „tabulka nebo sloupec v této databázi není“: přeskočí se. */
const neexistuje = (m: string) => /does not exist|schema cache|Could not find/i.test(m);

export interface VysledekSmazani { ok: boolean; chyby: string[]; predplatne: "zruseno" | "zadne" | "chyba"; loops: boolean }

export async function smazUcetKompletne(userId: string): Promise<VysledekSmazani> {
  const out: VysledekSmazani = { ok: false, chyby: [], predplatne: "zadne", loops: false };
  if (!supabaseAdmin) { out.chyby.push("chybí service role"); return out; }
  const db = supabaseAdmin;
  const { data: u, error: chybaUctu } = await db.auth.admin.getUserById(userId);
  if (chybaUctu || !u.user) { out.chyby.push(chybaUctu?.message ?? "účet neexistuje"); return out; }
  const email = u.user.email ?? null;

  // 1. Stripe: aktivní předplatné zrušit hned (jinak by se dál strhávaly platby)
  const { data: prem } = await db.from("user_premium").select("stripe_subscription_id").eq("user_id", userId).maybeSingle();
  const sub = (prem as { stripe_subscription_id?: string | null } | null)?.stripe_subscription_id;
  if (sub && process.env.STRIPE_SECRET_KEY) {
    try {
      const { stripe } = await import("./stripe");
      await stripe.subscriptions.cancel(sub);
      out.predplatne = "zruseno";
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      // Už zrušené předplatné Stripe nenajde: to je v pořádku
      if (/No such subscription|canceled/i.test(m)) out.predplatne = "zruseno";
      else { out.predplatne = "chyba"; out.chyby.push(`Stripe: ${m}`); }
    }
  }

  // Předplatné, které se nepodařilo zrušit, by se dál strhávalo: účet se v tom případě nesmaže
  if (out.predplatne === "chyba") return out;

  // 2. Loops: smazat kontakt podle e-mailu (tichý neúspěch, když klíč není nastavený)
  if (email && process.env.LOOPS_API_KEY) {
    try {
      const r = await fetch("https://app.loops.so/api/v1/contacts/delete", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.LOOPS_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      out.loops = r.ok || r.status === 404;
    } catch { out.loops = false; }
  }

  // 3. Data v tabulkách
  for (const t of TABULKY_ZAKA) {
    const { error } = await db.from(t.tabulka).delete().eq(t.sloupec, userId);
    if (error && !neexistuje(error.message)) out.chyby.push(`${t.tabulka}: ${error.message}`);
  }

  // 4. Účet
  const { error } = await db.auth.admin.deleteUser(userId);
  if (error) { out.chyby.push(`účet: ${error.message}`); return out; }
  out.ok = true;
  return out;
}
