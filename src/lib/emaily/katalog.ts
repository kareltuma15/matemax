import { vokativ } from "@/lib/vokativ";
import { esc, odkaz, type ObsahEmailu } from "./sablona";

/**
 * E-maily pro žáky (mockup e-mailů schválený Karlem 24. 11. 2026). Texty pro obě třídy, bez nabídky placených věcí
 * (reklama dětem), bez oslovení jménem (český vokativ se automaticky splete), rod neutrálně.
 *
 * - uvitani: hned po registraci (servisní, chodí vždy)
 * - nezacal: 3 dny po registraci bez diagnostiky i tréninku (nahrazuje Loops D+1/D+3)
 * - plan: den po diagnostice, když ještě nebyl trénink
 * - plan_test: když z testu nanečisto dorazí plán (Karel 14. 12. 2026, docs/plan-z-testu-2026-12); jediný s oslovením
 * - styska: 3 dny bez tréninku (kdo dřív trénoval)
 * - spi: 7 dní bez tréninku, poslední připomínka, pak ticho (nahrazuje Loops D+7)
 * - sto_dni: jednou, 100 dní před přijímačkami (Karel 29. 12. 2026, docs/sto-dni-a-pas-2027-01)
 * - advent: 1. 12. jednorázově všem, kdo trénovali v posledních 30 dnech (Karel 25. 11. 2026)
 */
export type EmailZaka = "uvitani" | "nezacal" | "plan" | "plan_test" | "styska" | "spi" | "advent" | "sto_dni";
export const PRIPOMINKY: EmailZaka[] = ["nezacal", "plan", "plan_test", "styska", "spi", "advent", "sto_dni"];

export const NAZVY: Record<EmailZaka, string> = {
  uvitani: "Uvítání",
  nezacal: "Ještě jsi nezačal(a)",
  plan: "Plán po diagnostice",
  plan_test: "Plán z testu nanečisto",
  styska: "Stýská se mi (3 dny)",
  spi: "Hexík usnul (7 dní)",
  advent: "Adventní kalendář (1. 12.)",
  sto_dni: "Zbývá 100 dní (2. a 4. 1.)",
};

export const KDY: Record<EmailZaka, string> = {
  uvitani: "Hned po registraci",
  nezacal: "3 dny po registraci, když nemá diagnostiku ani trénink",
  plan: "Den po diagnostice, když ještě netrénoval(a)",
  plan_test: "V 16:00 v den, kdy dorazí výsledek testu nanečisto; jednou za test, jen když z plánu ještě nic nespočítal(a)",
  styska: "3 dny bez tréninku (kdo už trénoval)",
  spi: "7 dní bez tréninku, poslední připomínka",
  advent: "1. 12. v 16:00, jednou, kdo trénoval v posledních 30 dnech",
  sto_dni: "V 16:00, jednou: 9. třída 2. 1. 2027, 5. třída 4. 1. 2027; kdo aspoň jednou trénoval nebo má diagnostiku a nespí mu Hexík",
};

export interface DataZaka {
  trida: 5 | 9;
  /** Dnešní datum v Praze (YYYY-MM-DD). */
  dnes: string;
  /** Odhad bodů (pro „plan“ a „sto_dni“). */
  odhad?: { celkem: number; max: number; tema: { klic: string; label: string } | null };
  /** Nejslabší téma je v Premium a žák ho nemá: „sto_dni“ pak vede na test na 10 minut, ne do zamčeného tématu. */
  temaZamcene?: boolean;
  /** Datum posledního tréninku (YYYY-MM-DD). */
  posledniTrenink?: string;
  /** Kolik dní v řadě trénoval(a) před pauzou. */
  serie?: number;
  krystaly?: number;
  /** Křestní jméno (jen pro „plan_test“). */
  jmeno?: string;
  /** Plán z testu nanečisto: den testu (YYYY-MM-DD) a názvy témat. */
  planTest?: { datum: string; temata: string[] };
}

/** První den přijímaček 2027 podle ověřeného faktu jpz_2027 (čtyřleté obory 12. 4., víceletá gymnázia 14. 4.). */
const PRIJIMACKY: Record<5 | 9, string> = { 9: "2027-04-12", 5: "2027-04-14" };

export function dniDoPrijimacek(trida: 5 | 9, dnes: string): number {
  return Math.max(0, Math.round((Date.parse(PRIJIMACKY[trida]) - Date.parse(dnes)) / 86400000));
}

const DEN_V_TYDNU = ["v neděli", "v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek", "v sobotu"];
function kdyNaposledy(datum: string): string {
  return DEN_V_TYDNU[new Date(datum + "T12:00:00Z").getUTCDay()];
}
function dni(n: number): string {
  return n === 1 ? "den" : n >= 2 && n <= 4 ? "dny" : "dní";
}

const PLAN_100: [string, string][] = [
  ["Do konce února: témata", "Každý den jedno téma. Začni tam, kde přidáš nejvíc bodů."],
  ["Do půlky března: úlohy jako u přijímaček", "Testové příklady a krátké testy na 10 nebo 25 minut."],
  ["Poslední měsíc: celé testy", "Test na 70 minut a oprava toho, co se nepovedlo."],
];
const PLAN_100_HTML = `<p style="margin:0 0 4px;font-size:16px;font-weight:800;color:#0D1B3E">Jak je rozdělit</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px">${PLAN_100.map(([nadpis, text], i) =>
  `<tr><td style="padding:8px 0;vertical-align:top;width:34px"><div style="width:26px;height:26px;border-radius:13px;background:${i ? "#E4E2FF" : "#5B55D6"};color:${i ? "#5B55D6" : "#fff"};font-weight:800;font-size:13px;line-height:26px;text-align:center">${i + 1}</div></td><td style="padding:8px 0;font-size:15px;line-height:1.5;color:#33405F"><b style="color:#0D1B3E">${nadpis}</b><br>${text}</td></tr>`).join("")}</table>`;
const PLAN_100_TEXT = ["Jak je rozdělit", ...PLAN_100.map(([nadpis, text], i) => `${i + 1}. ${nadpis}. ${text}`)].join("\n");

export function obsahEmailu(id: EmailZaka, d: DataZaka): ObsahEmailu {
  const o = (cesta: string) => odkaz(cesta, id);
  switch (id) {
    case "uvitani":
      return {
        predmet: "Ahoj, já jsem Hexík 👋 Začneme?",
        pre: "Za pár minut zjistíme, co ti jde, a sestavím ti trénink.",
        nadpis: "Vítej v MateMaxu!",
        odstavce: [
          "Ahoj! Jsem Hexík a budu s tebou u každého příkladu.",
          "Začneme krátkou diagnostikou. Za pár minut zjistíme, co ti jde, a já ti z toho sestavím trénink na míru.",
        ],
        box: "🎯 Diagnostika je zdarma a zabere pár minut<br>🎁 Za správné příklady dostaneš krystaly a truhly s věcmi pro mě<br>📈 Uvidíš odhad bodů u přijímaček, který poroste s tebou",
        tlacitko: { text: "Spustit diagnostiku", href: o("/diagnostika") },
        img: "uvitani",
      };
    case "nezacal":
      return {
        predmet: "Hexík pořád čeká na tvůj první příklad",
        pre: "Stačí jeden příklad, zabere minutu.",
        nadpis: "Zkusíme první příklad?",
        odstavce: [
          "Od registrace uběhly tři dny a já pořád čekám, až spolu spočítáme první příklad.",
          "Nemusíš hned dělat diagnostiku. Klidně si zkus jeden příklad, zabere minutu.",
        ],
        tlacitko: { text: "Zkusit jeden příklad", href: o("/trenink") },
        druhe: { text: "Nebo spustit diagnostiku", href: o("/diagnostika") },
        img: "nezacal",
      };
    case "plan": {
      const tema = d.odhad?.tema ?? null;
      return {
        predmet: tema ? `Tvůj plán je hotový: začni tématem ${tema.label}` : "Tvůj plán je hotový",
        pre: "Pár příkladů a uvidíš, jak to jde.",
        nadpis: "Tvůj plán je připravený",
        odstavce: tema
          ? [
              `Z diagnostiky vím, kde můžeš přidat nejvíc bodů: <b>${esc(tema.label)}</b>.`,
              "Začni tréninkem v tomhle tématu. Po každém příkladu uvidíš, jak to šlo.",
            ]
          : ["Diagnostiku máš hotovou, takže víme, kde začít.", "Dej si první trénink. Po každém příkladu uvidíš, jak to šlo."],
        box: d.odhad
          ? `📈 Tvůj odhad dnes: <b>${esc(d.odhad.celkem)} z ${esc(d.odhad.max)} bodů</b>${tema ? `<br>🎯 Nejvíc přidáš v tématu ${esc(tema.label)}` : ""}`
          : undefined,
        tlacitko: { text: "Začít trénink", href: o(tema ? `/trenink?tema=${encodeURIComponent(tema.klic)}` : "/trenink") },
        img: "plan",
      };
    }
    case "plan_test": {
      const p = d.planTest;
      const n = p?.temata.length ?? 0;
      const osloveni = d.jmeno ? `Ahoj, ${esc(vokativ(d.jmeno))}!` : "Ahoj!";
      const den = p ? ` ${Number(p.datum.slice(8, 10))}. ${Number(p.datum.slice(5, 7))}.` : "";
      return {
        predmet: "Z tvého testu je hotový plán",
        pre: n === 3 ? "Tři témata, kde můžeš přidat nejvíc bodů." : "Podívej se, kde můžeš přidat nejvíc bodů.",
        nadpis: "Tvůj plán po testu je připravený",
        odstavce: [
          n === 1
            ? `${osloveni} Z testu nanečisto${den} jsem vybral téma, kde můžeš přidat nejvíc bodů:`
            : `${osloveni} Z testu nanečisto${den} jsem vybral ${n === 3 ? "tři témata" : n === 2 ? "dvě témata" : "témata"}, kde můžeš přidat nejvíc bodů${n ? ":" : "."}`,
          ...(n ? [p!.temata.map((t) => `• <b>${esc(t)}</b>`).join("<br>")] : []),
          `Diagnostiku dělat nemusíš. Začni ${n === 1 ? "hned" : "prvním tématem"}, zabere to asi deset minut.`,
        ],
        tlacitko: { text: "Otevřít plán", href: o("/") },
        img: "plan",
      };
    }
    case "styska": {
      const serie = d.serie ?? 0;
      const prvni = d.posledniTrenink
        ? `Naposledy jsme trénovali ${kdyNaposledy(d.posledniTrenink)}.${serie >= 2 ? ` Série ${serie} ${dni(serie)} skončila, ale nová začne jediným tréninkem.` : " Nová série začne jediným tréninkem."}`
        : "Nová série začne jediným tréninkem.";
      return {
        predmet: "Stýská se mi 🥺 Dáme dnes 10 minut?",
        pre: "Pár příkladů na rozjezd a jsme zase v rytmu.",
        nadpis: "Stýská se mi",
        odstavce: [prvni, "Stačí pár příkladů, ať se zase rozjedeš."],
        box: d.krystaly && d.krystaly > 0 ? `💎 Máš ${esc(d.krystaly)} krystalů, které čekají na utracení` : undefined,
        tlacitko: { text: "Pokračovat v tréninku", href: o("/trenink") },
        img: "styska",
      };
    }
    case "spi": {
      const zbyva = dniDoPrijimacek(d.trida, d.dnes);
      return {
        predmet: "Hexík usnul 😴 Probudíš ho?",
        pre: "Jeden krátký trénink a jsme zase v rytmu.",
        nadpis: "Hexík usnul",
        odstavce: [
          `Do přijímaček zbývá ${esc(zbyva)} ${dni(zbyva)}. Nemusíš dohánět všechno najednou, stačí jeden krátký trénink a jsme zase v rytmu.`,
          "Tohle je moje poslední připomínka. Pak tě nechám v klidu, dokud se nevrátíš.",
        ],
        tlacitko: { text: "Probudit Hexíka", href: o("/") },
        img: "spi",
      };
    }
    case "advent":
      return {
        predmet: "Adventní kalendář je tady 🎄 Otevři první okénko",
        pre: "Každý den po tréninku jedno okénko až do Štědrého dne.",
        nadpis: "Adventní kalendář je tady!",
        odstavce: [
          "Od dneška do Štědrého dne se každý den po tréninku otevře jedno okénko. Uvnitř jsou věci pro mě, které jinde nejsou, a mezi nimi i legendární Zlatá hvězda.",
          "Navíc od dneška: <b>Vánoční truhla</b> a <b>Vánoční pokojíček</b>.",
        ],
        tlacitko: { text: "Otevřít 1. okénko", href: o("/sbirka?tab=kalendar") },
        img: "advent",
      };
    case "sto_dni": {
      const tema = d.odhad?.tema ?? null;
      return {
        predmet: "Do přijímaček zbývá 100 dní 🚀",
        pre: "Ukážu ti, jak je rozdělit.",
        nadpis: "Zbývá 100 dní!",
        odstavce: ["Do přijímaček je to přesně 100 dní. Když budeš počítat 15 minut denně, nasbíráš do té doby 25 hodin tréninku."],
        box: d.odhad
          ? `📈 Tvůj odhad dnes: <b>${esc(d.odhad.celkem)} z ${esc(d.odhad.max)} bodů</b>${tema ? `<br>🎯 Nejvíc přidáš v tématu ${esc(tema.label)}` : ""}`
          : "⏱️ Nevíš, kde začít? Zkus test na 10 minut. Hned uvidíš, co ti jde a co potrénovat.",
        vlastniHtml: PLAN_100_HTML,
        vlastniText: PLAN_100_TEXT,
        tlacitko: tema && !d.temaZamcene
          ? { text: `Začít tématem ${tema.label}`, href: o(`/trenink?tema=${encodeURIComponent(tema.klic)}`) }
          : { text: "Zkusit test na 10 minut", href: o("/cermat-test?rychly=1") },
        img: "plan",
      };
    }
  }
}

/** Ukázková data pro náhled v adminu a testy. */
export function ukazkovaData(trida: 5 | 9, dnes: string): DataZaka {
  return {
    trida, dnes,
    odhad: { celkem: 24, max: 50, tema: trida === 9 ? { klic: "slovni_ulohy", label: "Slovní úlohy" } : { klic: "p5_slovni", label: "Slovní úlohy" } },
    posledniTrenink: "2026-11-20", serie: 6, krystaly: 340,
    jmeno: "Tomáš",
    planTest: { datum: "2027-01-09", temata: trida === 9 ? ["Geometrie", "Slovní úlohy: Pohyb", "Konstrukční úlohy"] : ["Slovní úlohy a úvaha", "Obvod a obsah", "Jednotky, čas a peníze"] },
  };
}
