import { PAS_DO_TEXT } from "@/lib/pas";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { pragueDateStr } from "@/lib/date";
import { obsahEmailu, ukazkovaData, NAZVY, KDY, PRIPOMINKY, type EmailZaka } from "@/lib/emaily/katalog";
import { sestavHtml } from "@/lib/emaily/sablona";
import { denniBeh } from "@/lib/emaily/denni-beh";
import { nakupProKarla, obnoveniPremium, pozvankaRodice, premiumAktivni, platbaSeNepovedla, stoDniRodici } from "@/lib/emaily/rodice";
import { buildPapirPotvrzeni, buildReminder24h, buildSubmissionReceived } from "@/lib/online-test-emails";

/**
 * Admin → E-maily: náhledy všech e-mailů (ukázková data, pro 5. i 9. třídu), kdo by je dnes dostal (nanečisto,
 * nic se neposílá) a co naposledy odešlo.
 */
const PORADI: EmailZaka[] = ["uvitani", "nezacal", "plan", "plan_test", "styska", "spi", "advent", "sto_dni"];
const UKAZKA_ODKAZY = { nastaveni: "#nastaveni", odhlasit: "#odhlasit" };

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!supabaseAdmin) return NextResponse.json({ error: "Chybí service role" }, { status: 500 });

  const dnes = pragueDateStr();
  const nahledy = PORADI.flatMap((id) => ([9, 5] as const).map((trida) => {
    const obsah = obsahEmailu(id, ukazkovaData(trida, dnes));
    return { id, trida, nazev: NAZVY[id], kdy: KDY[id], pripominka: PRIPOMINKY.includes(id), predmet: obsah.predmet, pre: obsah.pre, html: sestavHtml(obsah, UKAZKA_ODKAZY) };
  }));

  // Rodiče, platby a testy nanečisto (ukázková data). Týdenní report má vlastní náhled /report-preview.
  const t = { jmeno: "Tomáš", title: "Online test nanečisto 9. 1.", scheduledAt: "2027-01-09T09:00:00Z", sessionId: "ukazka", archUrl: "#" };
  const zaznam = (id: string, nazev: string, kdy: string, predmet: string, html: string) => ({ id, trida: 0 as const, nazev, kdy, pripominka: false, predmet, pre: "", html });
  const ukazkaDokladu = { polozka: "MateMax Premium, 1. 2. až 1. 3. 2027", castka: 9900, mena: "czk", kdy: Date.parse("2027-02-01T09:00:00Z"), cislo: "ABCD1234-0001", kartou: true, uctenka: "#uctenka", dalsi: Date.parse("2027-03-01T09:00:00Z") };
  const ostatni = [
    (() => { const o = pozvankaRodice("Tomáš", "#potvrdit"); return zaznam("pozvanka", "Pozvánka rodiči", "Dítě v profilu zadá e-mail rodiče", o.predmet, sestavHtml(o)); })(),
    (() => { const o = stoDniRodici({ odhad: { celkem: 24, max: 50, tema: "Slovní úlohy" }, dnuTreninku: 11 }); return zaznam("sto_dni_rodic", "Zbývá 100 dní (rodiči)", "9. třída 2. 1., 5. třída 4. 1. 2027 v 16:00; propojený rodič dítěte s Premium, když mu ten den nepřišel přehled", o.predmet, sestavHtml(o, UKAZKA_ODKAZY)); })(),
    (() => { const o = premiumAktivni(PAS_DO_TEXT, { ...ukazkaDokladu, polozka: "Pas do přijímaček, MateMax", castka: 29900, cislo: "MM-7K2F9ABC", dalsi: null }, false); return zaznam("pas", "Pas je aktivní, s dokladem", "Hned po zaplacení Pasu (Stripe)", o.predmet, sestavHtml(o)); })(),
    (() => { const o = premiumAktivni(undefined, ukazkaDokladu); return zaznam("premium", "Vítejte v Premium, s dokladem", "Hned po první měsíční platbě (Stripe)", o.predmet, sestavHtml(o)); })(),
    (() => { const o = obnoveniPremium(ukazkaDokladu); return zaznam("obnoveni", "Doklad za další měsíc", "Při každém obnovení předplatného (Stripe)", o.predmet, sestavHtml(o)); })(),
    (() => { const o = nakupProKarla({ kdo: "Eva (9. tř.)", email: "rodic.evy@example.cz", co: "Pas do přijímaček", plati: PAS_DO_TEXT, castka: 29900, mena: "czk", kdy: ukazkaDokladu.kdy, cislo: "MM-7K2F9ABC", potvrzeni: true, url: "/admin/novy/zaci/ukazka" }); return zaznam("nakup_admin", "Nový nákup (jen tobě)", "Po každém nákupu", o.predmet, sestavHtml(o)); })(),
    (() => { const o = platbaSeNepovedla("99 Kč", null); return zaznam("platba", "Platba se nepovedla", "Při prvním selhání platby (Stripe)", o.predmet, sestavHtml(o)); })(),
    (() => { const e = buildPapirPotvrzeni({ osloveni: "Tomáš", sessionId: "ukazka", oknoOd: "2027-01-09T09:00:00Z", oknoDo: "2027-01-09T19:00:00Z", posledniStart: "2027-01-09T17:20:00Z", doklad: { ...ukazkaDokladu, polozka: "Online test nanečisto, MateMax", castka: 19900, cislo: "MM-7K2F9ABC", dalsi: null } }); return zaznam("test-potvrzeni", "Test: přihláška potvrzena, s dokladem", "Po zaplacení online testu", e.subject, e.html); })(),
    (() => { const e = buildReminder24h(t); return zaznam("test-zitra", "Test: zítra", "Večer před testem", e.subject, e.html); })(),
    (() => { const e = buildSubmissionReceived({ ...t, photoCount: 2 }); return zaznam("test-arch", "Test: arch přijat", "Po odevzdání archu", e.subject, e.html); })(),
  ];

  let dnesBy: { trida: 5 | 9; posle: EmailZaka; email: string }[] = [];
  let chybaBehu: string | null = null;
  try {
    dnesBy = (await denniBeh(true)).polozky.map(({ trida, posle, email }) => ({ trida, posle, email }));
  } catch (e) { chybaBehu = e instanceof Error ? e.message : String(e); }

  const { data: ev } = await supabaseAdmin.from("analytics_events")
    .select("created_at, user_id, properties").eq("event_name", "email_sent")
    .order("created_at", { ascending: false }).limit(50);

  return NextResponse.json({ dnes, nahledy, ostatni, dnesBy, chybaBehu, odeslane: ev ?? [] });
}
