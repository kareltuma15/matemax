/**
 * Pravidla nového online testu (sdílí formulář i server). Cena a průběh podle ověřeného faktu z MS Dashboardu:
 * 199 Kč za třídu, 15 minut tisk + 70 minut psaní + 15 minut na fotky archu.
 */
export const TISK_MINUT = 15, PSANI_MINUT = 70, FOTKY_MINUT = 15, CENA_ONLINE = 199, KAPACITA_ONLINE = 1000;

/** Termíny testů nanečisto v sezóně 2026/27 (ověřený fakt test_nanecisto_terminy). Online začíná až 9. 1. */
export const SOBOTY_TESTU = ["2027-01-09", "2027-01-23", "2027-02-06", "2027-02-20", "2027-03-06", "2027-03-20", "2027-04-03"];

export interface NovyTermin { tridy: (5 | 9)[]; den: string; od: string; do: string; cena: number }

const minuty = (h: string) => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(h); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

/** Poslední chvíle, kdy jde kliknout na Začít, aby psaní skončilo do konce okna („20:00“ → „18:35“). */
export function posledniZacatek(konec: string): string | null {
  const m = minuty(konec);
  if (m === null) return null;
  const p = m - TISK_MINUT - PSANI_MINUT;
  return p < 0 ? null : `${Math.floor(p / 60)}:${String(p % 60).padStart(2, "0")}`;
}

/** Pražský den a čas → ISO v UTC (správně v létě i v zimě). */
export function prahaNaIso(den: string, hodina: string): string {
  const utc = Date.parse(`${den}T${hodina}:00Z`);
  const praha = Date.parse(new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague", dateStyle: "short", timeStyle: "medium" }).format(utc).replace(" ", "T") + "Z");
  return new Date(utc - (praha - utc)).toISOString();
}

/** Odkaz na zkoušku: skrytý termín se ukáže jen přes něj. */
export const ODKAZ_ZKOUSKY = "https://matemax.matematika-snadno.cz/testy-nanecisto?zkouska=1";
/** Zkouška končí ve 20:00 jako ostrý test, ať se vyzkouší i uzávěrka fotek ve 20:15. */
export const ZKOUSKA_KONEC = "20:00";

/** Co je špatně na dni, do kterého má být zkouška otevřená, nebo null. */
export function chybaZkousky(den: string, ted: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(den) || Number.isNaN(Date.parse(den))) return "Vyber den.";
  const zbyva = Date.parse(prahaNaIso(den, ZKOUSKA_KONEC)) - ted;
  if (zbyva < (TISK_MINUT + PSANI_MINUT) * 60_000) return `Tenhle den už se zkouška nestihne, poslední začátek je v ${posledniZacatek(ZKOUSKA_KONEC)}.`;
  if (zbyva > 31 * 86_400_000) return "Zkouška může být otevřená nejdéle měsíc.";
  return null;
}

/** Řádek zkoušky pro jednu třídu: 1. test ze 14. 11., zdarma a vždy skrytě, otevřená hned. */
export function radekZkousky(den: string, trida: 5 | 9, ted: number) {
  return {
    title: `Zkouška online testu (1. test 14. 11.) – ${trida}. třída`, scheduled_at: new Date(ted).toISOString(), okno_do: prahaNaIso(den, ZKOUSKA_KONEC),
    duration_minutes: PSANI_MINUT, tisk_minut: TISK_MINUT, capacity: KAPACITA_ONLINE, price_czk: 0, is_published: false, trida,
    vysledky_g: trida === 5 ? "m5" : "m9", vysledky_d: "2026-11-14", vysledky_zkouska: true,
  };
}

/** Co je na termínu špatně, nebo null. */
export function chybaTerminu(n: NovyTermin, dnes: string): string | null {
  if (!n.tridy.length || n.tridy.some((t) => t !== 5 && t !== 9)) return "Vyber třídu.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n.den) || Number.isNaN(Date.parse(n.den))) return "Vyber den.";
  if (n.den < dnes) return "Den už proběhl.";
  const od = minuty(n.od), konec = minuty(n.do);
  if (od === null || konec === null) return "Doplň začátek a konec.";
  if (konec - od < TISK_MINUT + PSANI_MINUT) return `Okno je krátké, test potřebuje aspoň ${TISK_MINUT + PSANI_MINUT} minut.`;
  if (!Number.isInteger(n.cena) || n.cena < 0 || n.cena > 5000) return "Zkontroluj cenu.";
  if (n.cena > 0 && n.cena < 15) return "Platba kartou jde nejmíň od 15 Kč.";
  return null;
}
