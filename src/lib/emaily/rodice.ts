import crypto from "crypto";
import { supabaseAdmin } from "../supabase-admin";
import { esc, odkaz, sestavHtml, sestavText, APP_URL, type ObsahEmailu } from "./sablona";
import { adresaOdpovedi, posliResend } from "../zpravy-log";
import { castkaText, den, dokladHtml, dokladText, type Doklad } from "./doklad";

/**
 * E-maily rodičům a plátcům (krok 2, mockup e-mailů schválený Karlem 24. 11. 2026). Vykání, podpis Matematika Snadno.
 * Ceny jen ze Stripe (skutečně účtovaná částka), žádné natvrdo.
 */

const OD = "MateMax <noreply@matematika-snadno.cz>";

export function pozvankaRodice(jmenoDitete: string, odkazPotvrzeni: string): ObsahEmailu {
  const j = esc(jmenoDitete);
  return {
    predmet: "Potvrďte odběr týdenního reportu MateMax",
    pre: `${jmenoDitete} chce, abyste viděli, jak se připravuje na přijímačky.`,
    nadpis: "Potvrďte odběr týdenního reportu",
    odstavce: [
      "Dobrý den,",
      `v MateMaxu (příprava na přijímačky z matematiky) zadal(a) <b>${j}</b> tento e-mail, aby vám každé pondělí ráno chodil přehled jeho/jejího tréninku.`,
      "V přehledu uvidíte, kolik trénuje, odhad bodů u přijímaček a témata, na kterých pracuje.",
    ],
    tlacitko: { text: "Potvrdit odběr", href: odkazPotvrzeni + (odkazPotvrzeni.includes("?") ? "&" : "?") + "utm_source=email&utm_campaign=pozvanka" },
    img: "rodic",
    rodic: true,
    bezOdhlaseni: true,
    pata: `Tento e-mail přišel, protože vaši adresu zadal(a) ${j} v MateMaxu. Pokud nic neznáte, e-mail ignorujte. Bez potvrzení vám nic dalšího nepošleme.`,
  };
}

/** Doklad do e-mailu: tabulka, textová verze a odkaz na účtenku ve Stripe. */
const castDoklad = (d: Doklad | null): Partial<ObsahEmailu> => d ? { vlastniHtml: dokladHtml(d), vlastniText: dokladText(d), ...(d.uctenka ? { druhe: { text: "Stáhnout účtenku ze Stripe", href: d.uctenka } } : {}) } : {};

/** Potvrzení Premium s dokladem; s datem pasDo jde o Pas do přijímaček (jednorázově, nic se neprodlužuje). Věta o zrušení měsíční platby jen tomu, kdo ji měl. */
export function premiumAktivni(pasDo?: string, doklad: Doklad | null = null, melMesicni = true): ObsahEmailu {
  return {
    predmet: (pasDo ? "Pas do přijímaček je aktivní 👑" : "Vítejte v MateMax Premium 👑") + (doklad ? " Doklad o zaplacení" : ""),
    pre: doklad ? `Zaplaceno ${castkaText(doklad.castka, doklad.mena)}, ${pasDo ? `Premium platí do ${pasDo}.` : doklad.dalsi ? `další platba ${den(doklad.dalsi)}.` : "Premium je aktivní."}` : pasDo ? `Premium platí do ${pasDo}, nic se neprodlužuje.` : "Co se odemklo a jak zapnout týdenní přehled.",
    nadpis: pasDo ? "Děkujeme, Pas do přijímaček je aktivní" : "Děkujeme, Premium je aktivní",
    odstavce: pasDo ? [
      `Dobrý den, děkujeme za důvěru. MateMax Premium teď platí do ${esc(pasDo)}, tedy i přes náhradní termín přijímaček.`,
      "Platba byla jednorázová: nic se neprodlužuje a nic nemusíte rušit." + (melMesicni ? " Pokud jste dosud platili měsíčně, měsíční předplatné se samo zruší ke konci zaplaceného měsíce." : ""),
    ] : [
      "Dobrý den, děkujeme za důvěru. MateMax Premium je od teď aktivní.",
      `${doklad?.dalsi ? `Další platba ${castkaText(doklad.castka, doklad.mena)} proběhne ${den(doklad.dalsi)}. ` : ""}Předplatné můžete kdykoli zrušit v MateMaxu na stránce Ceník → Spravovat předplatné.`,
    ],
    ...(doklad ? {} : { box: "🔓 Všechna témata a úrovně<br>📬 Týdenní přehled pro rodiče každé pondělí ráno" }),
    tlacitko: { text: "Propojit účet rodiče", href: odkaz("/rodice", "premium") },
    druhe: { text: "Otevřít MateMax", href: odkaz("/", "premium") },
    ...castDoklad(doklad),
    img: "premium",
    rodic: true,
    bezOdhlaseni: true,
    pata: pasDo ? "Tento e-mail dostáváte, protože jste zaplatili Pas do přijímaček v MateMaxu." : "Tento e-mail dostáváte, protože jste zaplatili MateMax Premium.",
  };
}

/** Doklad za další měsíc předplatného (při každém obnovení, Karel 1. 1. 2027). */
export function obnoveniPremium(d: Doklad): ObsahEmailu {
  return {
    predmet: `Doklad o zaplacení: MateMax Premium, ${castkaText(d.castka, d.mena)}`,
    pre: d.dalsi ? `Premium běží dál do ${den(d.dalsi)}.` : "Premium běží dál.",
    nadpis: "Platba proběhla, Premium běží dál",
    odstavce: [
      `Dobrý den, posíláme doklad o platbě za další měsíc MateMax Premium.${d.dalsi ? ` Další platba proběhne ${den(d.dalsi)}.` : ""}`,
      "Předplatné můžete kdykoli zrušit v MateMaxu na stránce Ceník → Spravovat předplatné.",
    ],
    ...castDoklad(d),
    rodic: true,
    bezOdhlaseni: true,
    pata: "Tento e-mail dostáváte, protože máte předplatné MateMax Premium.",
  };
}

export interface NakupProKarla { kdo: string; email: string | null; co: string; castka: number; mena: string; kdy: number; cislo: string | null; potvrzeni: boolean | null; url: string; /** co se stalo; obnovení není nový nákup */ obnoveni?: boolean; /** do kdy platí Premium */ plati?: string }

/** Zpráva Karlovi po každé platbě. `potvrzeni` = odešel zákazníkovi náš e-mail? (null = neměl kam) */
export function nakupProKarla(n: NakupProKarla): ObsahEmailu {
  const kc = castkaText(n.castka, n.mena), cas = new Date(n.kdy).toLocaleTimeString("cs-CZ", { hour: "numeric", minute: "2-digit", timeZone: "Europe/Prague" });
  return {
    predmet: `${n.obnoveni ? "Další platba" : "Nový nákup"}: ${n.co}, ${kc}`,
    pre: n.kdo,
    nadpis: `${n.obnoveni ? "Další platba" : "Nový nákup"}: ${kc}`,
    odstavce: [
      `<b>${esc(n.kdo)}</b>${n.email ? `<br>${esc(n.email)}` : ""}`,
      `${esc(n.co)}${n.plati ? `, Premium do ${esc(n.plati)}` : ""}.<br>Zaplaceno ${den(n.kdy)} v ${cas}${n.cislo ? `, číslo platby ${esc(n.cislo)}` : ""}.`,
      `${n.co === "Online test nanečisto" ? "Potvrzení" : "Doklad"} zákazníkovi: <b>${n.potvrzeni ? "odesláno" : n.potvrzeni === null ? "chybí e-mail, není kam poslat" : "neodešlo, napiš prosím ručně"}</b>`,
    ],
    tlacitko: { text: n.url.includes("/zaci/") ? "Otevřít kartu žáka" : "Otevřít v adminu", href: APP_URL + n.url },
    bezOdhlaseni: true,
    pata: "Tento e-mail chodí jen tobě po každém nákupu.",
  };
}

export async function posliKarlovi(n: NakupProKarla): Promise<boolean> {
  try {
    const o = nakupProKarla(n);
    const komu = (process.env.ADMIN_EMAILS ?? "karel.tuma15@gmail.com").split(",").map((x) => x.trim()).filter(Boolean);
    const r = await posliResend({ from: "MateMax Admin <noreply@matematika-snadno.cz>", to: komu, subject: o.predmet, html: sestavHtml(o), text: sestavText(o), tags: [{ name: "email", value: "nakup_admin" }] }, { sablona: "nakup_admin", prijemceTyp: "admin" });
    if (!r.ok) console.error("[emaily] nákup pro admina neodešel:", r.chyba);
    return r.ok;
  } catch (e) { console.error("[emaily] nákup pro admina", e); return false; }
}

export interface DataStoDni { odhad: { celkem: number; max: number; tema: string | null } | null; dnuTreninku: number }

/** „100 dní do přijímaček“ rodiči propojenému s dítětem v Premium (Karel 29. 12. 2026). Jen přehled, nic neprodává. */
export function stoDniRodici(d: DataStoDni): ObsahEmailu {
  return {
    predmet: "Do přijímaček zbývá 100 dní",
    pre: "Kde je vaše dítě teď a jak využít zbývající čas.",
    nadpis: "100 dní do přijímaček",
    odstavce: [
      "Dobrý den, do přijímacích zkoušek zbývá 100 dní. Posíláme krátký přehled, jak na tom vaše dítě je.",
      "Nejvíc pomáhá pravidelnost: 15 minut denně je za 100 dní 25 hodin tréninku.",
    ],
    box: [
      d.odhad ? `📈 Odhad bodů z matematiky dnes: <b>${esc(d.odhad.celkem)} z ${esc(d.odhad.max)}</b>` : null,
      d.dnuTreninku > 0
        ? `📅 Trénink ${d.dnuTreninku === 1 ? "v jednom dni" : `${d.dnuTreninku >= 2 && d.dnuTreninku <= 4 ? "ve" : "v"} ${d.dnuTreninku} dnech`} z posledních 30`
        : "📅 Za posledních 30 dní zatím žádný trénink",
      d.odhad?.tema ? `🎯 Nejvíc bodů může přidat v tématu ${esc(d.odhad.tema)}` : null,
    ].filter(Boolean).join("<br>"),
    tlacitko: { text: "Otevřít přehled dítěte", href: odkaz("/rodice/dashboard", "sto_dni_rodic") },
    img: "rodic",
    rodic: true,
  };
}

export function platbaSeNepovedla(castka: string | null, odkazPlatby: string | null): ObsahEmailu {
  return {
    predmet: "Platba za MateMax Premium se nepovedla",
    pre: "Prosím zkontrolujte platební kartu.",
    nadpis: "Platba se nepovedla",
    odstavce: [
      `Dobrý den, poslední platbu za MateMax Premium${castka ? ` (${esc(castka)})` : ""} se nepodařilo provést. Premium zatím běží dál.`,
      "Prosím zkontrolujte platební kartu. Pokud je vše v pořádku, platbu zkusíme znovu.",
    ],
    tlacitko: { text: "Zkontrolovat platbu", href: odkazPlatby ?? odkaz("/cenik", "platba") },
    img: "platba",
    rodic: true,
    bezOdhlaseni: true,
    pata: "Tento e-mail dostáváte, protože máte předplatné MateMax Premium.",
  };
}

export async function posliEmail(komu: string, obsah: ObsahEmailu, stitek: string, odkazy: { nastaveni?: string; odhlasit?: string; api?: string } = {}, zaznam: { userId?: string | null; vlastnosti?: Record<string, string> } = {}): Promise<boolean> {
  if (!process.env.RESEND_API_KEY) { console.warn(`[emaily] RESEND_API_KEY chybí, ${stitek} neodeslán`); return false; }
  try {
    // Odeslání + log zpráv (admin → Zprávy; u rodiče je user_id dítě nebo plátce, ke kterému e-mail patří)
    const r = await posliResend({
      from: OD, to: komu, replyTo: adresaOdpovedi(), subject: obsah.predmet,
      html: sestavHtml(obsah, odkazy), text: sestavText(obsah, odkazy),
      headers: odkazy.api ? { "List-Unsubscribe": `<${odkazy.api}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined,
      tags: [{ name: "email", value: stitek }],
    }, { sablona: stitek, prijemceTyp: "rodic", userId: zaznam.userId ?? null });
    if (!r.ok) { console.error(`[emaily] ${stitek}: Resend odmítl`, r.chyba); return false; }
    // Záznam pro analytiku e-mailů (Admin → E-maily)
    await supabaseAdmin?.from("analytics_events").insert({ user_id: zaznam.userId ?? null, event_name: "email_sent", properties: { e: stitek, ...(zaznam.vlastnosti ?? {}) } });
    return true;
  } catch (e) {
    console.error(`[emaily] ${stitek}: výjimka`, e);
    return false;
  }
}

// ── Odhlášení týdenního reportu (podepsaný odkaz z id propojení, bez e-mailu v adrese) ──
function tajemstvi(): string {
  return process.env.EMAILY_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}
export function podpisReportu(linkId: string): string {
  return crypto.createHmac("sha256", tajemstvi()).update(`report:${linkId}`).digest("hex").slice(0, 32);
}
export function overPodpisReportu(linkId: string, t: string): boolean {
  const a = Buffer.from(podpisReportu(linkId));
  const b = Buffer.from(String(t));
  return !!tajemstvi() && a.length === b.length && crypto.timingSafeEqual(a, b);
}
export function odkazyReportu(linkId: string) {
  const q = `l=${encodeURIComponent(linkId)}&t=${podpisReportu(linkId)}`;
  return { odhlasit: `${APP_URL}/rodice/odhlasit?${q}`, api: `${APP_URL}/api/rodice/odhlasit?${q}`, nastaveni: `${APP_URL}/rodice/nastaveni` };
}
