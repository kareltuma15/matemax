import { pragueDateStr } from "@/lib/date";
import { PAS_DO_TEXT } from "@/lib/pas";
import { buildPapirPotvrzeni, buildPapirPripominka } from "@/lib/online-test-emails";
import { buildReportHtml } from "@/lib/report-rodice";
import { ukazkaReportu } from "@/lib/report-ukazka";
import { NAZVY, obsahEmailu, ukazkovaData, type EmailZaka } from "./katalog";
import { nakupProKarla, obnoveniPremium, platbaSeNepovedla, pozvankaRodice, premiumAktivni, stoDniRodici } from "./rodice";
import { sestavHtml, sestavText, type ObsahEmailu } from "./sablona";
import { emailUpozorneni } from "./smazani";

/**
 * Náhledy automatických e-mailů s ukázkovými daty (admin → Zprávy → Co kdy chodí → detail, i zkušební odeslání na adresu
 * admina). Staví je stejné šablony, které odcházejí doopravdy; id odpovídají src/lib/admin2/automaticke-zpravy.ts.
 */
export interface Nahled { predmet: string; pre: string; html: string; text?: string; podleTridy: boolean }

const ODKAZY = { nastaveni: "#nastaveni", odhlasit: "#odhlasit" };
const DOKLAD = { polozka: "MateMax Premium, 1. 2. až 1. 3. 2027", castka: 9900, mena: "czk", kdy: Date.parse("2027-02-01T09:00:00Z"), cislo: "ABCD1234-0001", kartou: true, uctenka: "#uctenka", dalsi: Date.parse("2027-03-01T09:00:00Z") };
const TEST = { osloveni: "Tomáš", sessionId: "ukazka", oknoOd: "2027-01-09T09:00:00Z", oknoDo: "2027-01-09T19:00:00Z", posledniStart: "2027-01-09T17:20:00Z" };

const zObsahu = (o: ObsahEmailu, podleTridy = false, odkazy: typeof ODKAZY | undefined = undefined): Nahled =>
  ({ predmet: o.predmet, pre: o.pre, html: sestavHtml(o, odkazy), text: sestavText(o, odkazy), podleTridy });

export function nahledZpravy(id: string, trida: 5 | 9): Nahled | null {
  if (id in NAZVY) return zObsahu(obsahEmailu(id as EmailZaka, ukazkovaData(trida, pragueDateStr())), true, ODKAZY);
  switch (id) {
    case "smazani": return zObsahu(emailUpozorneni());
    case "pozvanka": return zObsahu(pozvankaRodice("Tomáš", "#potvrdit"));
    case "report": {
      const d = ukazkaReportu(trida, "data");
      return { predmet: `Týdenní přehled: ${d.childName} má odhad ${d.odhad.celkem} z ${d.odhad.max} bodů`, pre: "", html: buildReportHtml({ ...d, obdobi: "tyden" }), podleTridy: true };
    }
    case "sto_dni_rodic": return zObsahu(stoDniRodici({ odhad: { celkem: 24, max: 50, tema: "Slovní úlohy" }, dnuTreninku: 11 }), false, ODKAZY);
    case "premium": return zObsahu(premiumAktivni(PAS_DO_TEXT, { ...DOKLAD, polozka: "Pas do přijímaček, MateMax", castka: 29900, cislo: "MM-7K2F9ABC", dalsi: null }, false));
    case "premium_mesic": return zObsahu(premiumAktivni(undefined, DOKLAD));
    case "obnoveni": return zObsahu(obnoveniPremium(DOKLAD));
    case "platba": return zObsahu(platbaSeNepovedla("99 Kč", null));
    case "test_prihlaska": { const e = buildPapirPotvrzeni({ ...TEST, doklad: { ...DOKLAD, polozka: "Online test nanečisto, MateMax", castka: 19900, cislo: "MM-7K2F9ABC", dalsi: null } }); return { predmet: e.subject, pre: "", html: e.html, podleTridy: false }; }
    case "test_den": { const e = buildPapirPripominka(TEST); return { predmet: e.subject, pre: "", html: e.html, podleTridy: false }; }
    case "nakup_admin": return zObsahu(nakupProKarla({ kdo: "Eva (9. tř.)", email: "rodic.evy@example.cz", co: "Pas do přijímaček", plati: PAS_DO_TEXT, castka: 29900, mena: "czk", kdy: DOKLAD.kdy, cislo: "MM-7K2F9ABC", potvrzeni: true, url: "/admin/novy/zaci/ukazka" }));
    default: return null;
  }
}
