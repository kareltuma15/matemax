import { test, expect } from "@playwright/test";
import { castkaText, cisloZId, dokladText, dokladZFaktury, dokladZPlatby, PRODAVAJICI } from "../src/lib/emaily/doklad";
import { nakupProKarla, obnoveniPremium, premiumAktivni } from "../src/lib/emaily/rodice";
import { sestavHtml, sestavText } from "../src/lib/emaily/sablona";

/** Doklady o zaplacení v e-mailech (schváleno Karlem 1. 1. 2027): částky a data jen ze Stripe, nic natvrdo. */
const s = (iso: string) => Date.parse(iso) / 1000;
const bezMezer = (t: string) => t.replace(/\u00a0|&nbsp;/g, " ");
const faktura = (x: Record<string, unknown> = {}) => ({
  id: "in_abc12345678", number: "V5C4-0005", amount_paid: 9900, currency: "czk", hosted_invoice_url: "https://invoice.stripe.com/i/x", created: s("2027-02-01T08:00:00Z"),
  status_transitions: { paid_at: s("2027-02-01T09:00:00Z") }, lines: { data: [{ period: { start: s("2027-02-01T08:00:00Z"), end: s("2027-03-01T08:00:00Z") } }] }, ...x,
}) as unknown as Parameters<typeof dokladZFaktury>[0];
const platba = (x: Record<string, unknown> = {}) => ({ id: "cs_1", amount_total: 29900, currency: "czk", created: s("2027-01-01T14:20:00Z"), payment_intent: "pi_3Uxxxx7K2F9ABC", ...x }) as unknown as Parameters<typeof dokladZPlatby>[0];
const charge = (type: string) => ({ created: s("2027-01-01T14:22:00Z"), receipt_url: "https://pay.stripe.com/receipts/x", payment_method_details: { type } }) as unknown as Parameters<typeof dokladZPlatby>[2];

test("Pas: doklad má zaplacenou částku, datum, číslo a prodávajícího; schválené texty", () => {
  const d = dokladZPlatby(platba(), "Pas do přijímaček, MateMax", charge("card"))!;
  const e = premiumAktivni("30. 4. 2027", d, false);
  expect(e.predmet).toBe("Pas do přijímaček je aktivní 👑 Doklad o zaplacení");
  expect(bezMezer(e.pre)).toBe("Zaplaceno 299 Kč, Premium platí do 30. 4. 2027.");
  expect(e.odstavce.join(" ")).not.toContain("měsíční předplatné");
  for (const t of [bezMezer(sestavHtml(e)), bezMezer(sestavText(e))]) {
    for (const x of ["299 Kč", "1. 1. 2027", "MM-7K2F9ABC", "kartou online", PRODAVAJICI, "https://pay.stripe.com/receipts/x"]) expect(t).toContain(x);
    expect(t).not.toMatch(/undefined|NaN|null/);
  }
  expect(premiumAktivni("30. 4. 2027", d, true).odstavce.join(" ")).toContain("měsíční předplatné se samo zruší");
});

test("jiná cena a jiný způsob platby: doklad píše, co se opravdu stalo", () => {
  const d = dokladZPlatby(platba({ amount_total: 39900 }), "Pas", charge("link"))!;
  expect(bezMezer(dokladText(d))).toContain("Zaplaceno: 399 Kč");
  expect(dokladText(d)).toContain("online přes Stripe");
  expect(dokladText(d)).not.toContain("kartou");
});

test("Stripe neodpověděl: doklad odejde bez odkazu a kartu netvrdí; nulová platba doklad nemá", () => {
  const d = dokladZPlatby(platba(), "Pas", null)!;
  expect(d.uctenka).toBeNull();
  expect(d.kartou).toBe(false);
  expect(sestavHtml(premiumAktivni("30. 4. 2027", d))).not.toContain("Stáhnout účtenku");
  expect(dokladZPlatby(platba({ amount_total: 0 }), "Pas", null)).toBeNull();
  expect(dokladZFaktury(faktura({ amount_paid: 0 }), true)).toBeNull();
});

test("měsíční Premium: první platba i obnovení mají období a datum další platby z faktury", () => {
  const d = dokladZFaktury(faktura(), true)!;
  expect(bezMezer(d.polozka)).toBe("MateMax Premium, 1. 2. až 1. 3. 2027");
  const prvni = premiumAktivni(undefined, d);
  expect(prvni.predmet).toBe("Vítejte v MateMax Premium 👑 Doklad o zaplacení");
  expect(bezMezer(prvni.pre)).toBe("Zaplaceno 99 Kč, další platba 1. 3. 2027.");
  expect(bezMezer(prvni.odstavce.join(" "))).toContain("Další platba 99 Kč proběhne 1. 3. 2027.");
  const dalsi = obnoveniPremium(d);
  expect(bezMezer(dalsi.predmet)).toBe("Doklad o zaplacení: MateMax Premium, 99 Kč");
  expect(bezMezer(sestavHtml(dalsi))).toContain("Další platba proběhne 1. 3. 2027.");
  expect(sestavHtml(dalsi)).toContain("V5C4-0005");
  // faktura bez období: nic si nevymýšlí
  const bez = dokladZFaktury(faktura({ lines: { data: [] }, number: null }), true)!;
  expect(bez.polozka).toBe("MateMax Premium na měsíc");
  expect(bez.cislo).toBe(cisloZId("in_abc12345678"));
  expect(sestavHtml(obnoveniPremium(bez))).not.toMatch(/Další platba|undefined|NaN/);
});

test("zpráva Karlovi: kdo, co, kolik, kdy a jestli doklad odešel; jméno nejde vložit jako HTML", () => {
  const n = { kdo: "Eva <b>x</b> (9. tř.)", email: "rodic@example.cz", co: "Pas do přijímaček", plati: "30. 4. 2027", castka: 29900, mena: "czk", kdy: Date.parse("2027-01-01T14:22:00Z"), cislo: "MM-7K2F9ABC", potvrzeni: true, url: "/admin/novy/zaci/1" };
  const e = nakupProKarla(n), html = bezMezer(sestavHtml(e));
  expect(bezMezer(e.predmet)).toBe("Nový nákup: Pas do přijímaček, 299 Kč");
  for (const x of ["Nový nákup: 299 Kč", "rodic@example.cz", "Premium do 30. 4. 2027", "1. 1. 2027 v 15:22", "odesláno", "Otevřít kartu žáka"]) expect(html).toContain(x);
  expect(html).not.toContain("<b>x</b>");
  expect(sestavHtml(nakupProKarla({ ...n, potvrzeni: false }))).toContain("neodešlo, napiš prosím ručně");
  expect(nakupProKarla({ ...n, co: "Měsíční Premium", obnoveni: true }).predmet).toContain("Další platba: Měsíční Premium");
});

test("částky: koruny bez haléřů, haléře jen když jsou", () => {
  expect(bezMezer(castkaText(9900, "czk"))).toBe("99 Kč");
  expect(bezMezer(castkaText(9950, "czk"))).toBe("99,50 Kč");
});

test("online test: potvrzení zaplacené přihlášky má stejný doklad, generálka zdarma ne", async () => {
  const { buildPapirPotvrzeni, buildEnrollmentConfirmation } = await import("../src/lib/online-test-emails");
  const d = dokladZPlatby(platba({ amount_total: 19900 }), "Online test nanečisto, MateMax", charge("card"))!;
  const o = { osloveni: "Eva", sessionId: "x", oknoOd: "2027-01-09T09:00:00Z", oknoDo: "2027-01-09T19:00:00Z", posledniStart: "2027-01-09T17:20:00Z" };
  for (const e of [buildPapirPotvrzeni({ ...o, doklad: d }), buildEnrollmentConfirmation({ jmeno: "Eva", title: "Test", scheduledAt: o.oknoOd, sessionId: "x", doklad: d })]) {
    const html = bezMezer(e.html);
    for (const x of ["Doklad o zaplacení", "Online test nanečisto, MateMax", "199 Kč", "MM-7K2F9ABC", PRODAVAJICI, "Stáhnout účtenku ze Stripe"]) expect(html).toContain(x);
    expect(html).not.toMatch(/undefined|NaN/);
  }
  expect(buildPapirPotvrzeni(o).html).not.toContain("Doklad o zaplacení");
  expect(buildPapirPotvrzeni({ ...o, zkouska: true, doklad: d }).html).not.toContain("Doklad o zaplacení");
});
