import type Stripe from "stripe";
import { esc } from "./sablona";

/**
 * Doklad o zaplacení v e-mailu zákazníkovi a zpráva o nákupu Karlovi (návrh schválený Karlem 1. 1. 2027,
 * docs/uctenky-2027-01). Částky a data jen ze Stripe (skutečně zaplacené), nic natvrdo.
 * Prodávající podle ověřeného faktu lokalita_a_firma: neplátce DPH.
 */
export const PRODAVAJICI = "Ing. Karel Tůma, Bohunice 81, 375 01 Všemyslice, IČO 29949840. Neplátce DPH.";

export interface Doklad {
  polozka: string;
  /** zaplaceno v haléřích */
  castka: number;
  mena: string;
  /** kdy platba proběhla (ms) */
  kdy: number;
  cislo: string;
  /** zaplaceno kartou? Jen když to Stripe potvrdí, jinak doklad píše obecně „online přes Stripe“ (např. Link) */
  kartou: boolean;
  /** účtenka na stránkách Stripe */
  uctenka: string | null;
  /** kdy proběhne další platba (jen měsíční Premium, ms) */
  dalsi?: number | null;
}

const fmtDen = (ms: number, rok = true) => new Date(ms).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric", ...(rok ? { year: "numeric" } : {}), timeZone: "Europe/Prague" });
/** Datum bez zalomení uprostřed („1. 2. 2027“). */
export const den = (ms: number) => fmtDen(ms).replace(/ /g, "\u00a0");
export const castkaText = (halere: number, mena: string) =>
  new Intl.NumberFormat("cs-CZ", { style: "currency", currency: (mena || "czk").toUpperCase(), minimumFractionDigits: halere % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(halere / 100);

/** Krátké číslo platby z ID ve Stripe, když platba nemá číslo faktury. */
export const cisloZId = (id: string) => `MM-${id.slice(-8).toUpperCase()}`;

const radky = (d: Doklad): [string, string][] => [
  ["Položka", d.polozka], ["Datum platby", den(d.kdy)], ["Způsob platby", d.kartou ? "kartou online" : "online přes Stripe"], ["Číslo platby", d.cislo], ["Zaplaceno", castkaText(d.castka, d.mena)],
];

export function dokladHtml(d: Doklad): string {
  const r = radky(d).map(([a, b], i, v) => {
    const silne = i === v.length - 1;
    return `<tr><td style="padding:7px 0;font-size:14px;color:#6B7590;vertical-align:top;white-space:nowrap">${a}</td><td align="right" style="padding:7px 0 7px 12px;font-size:${silne ? 18 : 14}px;color:#0D1B3E;font-weight:${silne ? 800 : 600}">${esc(b)}</td></tr>`;
  }).join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #DDE2EE;border-radius:14px;margin:4px 0 20px"><tr><td style="padding:16px 18px">`
    + `<p style="margin:0 0 6px;font-size:16px;font-weight:800;color:#0D1B3E">Doklad o zaplacení</p>`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${r}</table>`
    + `<p style="margin:10px 0 0;padding-top:10px;border-top:1px solid #E8ECF4;font-size:12px;line-height:1.6;color:#6B7590">Prodávající: ${PRODAVAJICI}</p></td></tr></table>`;
}

export const dokladText = (d: Doklad) => ["DOKLAD O ZAPLACENÍ", ...radky(d).map(([a, b]) => `${a}: ${b}`), `Prodávající: ${PRODAVAJICI}`].join("\n");

/** Zaplacená faktura za měsíční Premium → doklad. Období a další platba jsou z řádku faktury. */
export function dokladZFaktury(f: Pick<Stripe.Invoice, "id" | "number" | "amount_paid" | "currency" | "hosted_invoice_url" | "created" | "status_transitions" | "lines">, kartou: boolean): Doklad | null {
  if (!(f.amount_paid > 0)) return null;
  const obdobi = f.lines?.data?.find((l) => l.period && l.period.end > l.period.start)?.period;
  return {
    polozka: obdobi ? `MateMax Premium, ${fmtDen(obdobi.start * 1000, false).replace(/ /g, "\u00a0")} až ${den(obdobi.end * 1000)}` : "MateMax Premium na měsíc",
    castka: f.amount_paid, mena: f.currency, kdy: (f.status_transitions?.paid_at ?? f.created) * 1000,
    cislo: f.number ?? cisloZId(f.id ?? ""), kartou, uctenka: f.hosted_invoice_url ?? null, dalsi: obdobi ? obdobi.end * 1000 : null,
  };
}

/** Jednorázová platba (Pas) → doklad. Účtenka je u platby kartou, pokud se ji podaří načíst. */
export function dokladZPlatby(s: Pick<Stripe.Checkout.Session, "id" | "amount_total" | "currency" | "created" | "payment_intent">, polozka: string, platba: Pick<Stripe.Charge, "created" | "receipt_url" | "payment_method_details"> | null): Doklad | null {
  if (!((s.amount_total ?? 0) > 0)) return null;
  return {
    polozka, castka: s.amount_total!, mena: s.currency ?? "czk", kdy: (platba?.created ?? s.created) * 1000,
    cislo: cisloZId(typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? s.id), kartou: platba?.payment_method_details?.type === "card", uctenka: platba?.receipt_url ?? null,
  };
}
