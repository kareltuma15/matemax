/**
 * Online test nanečisto na papír (zadání od Vyhodnocení testů z 30. 11. 2026).
 * Čistá logika bez serveru: fáze testové místnosti, časy, kontrola souborů a tvar výsledku pro Vyhodnocení.
 * Průběh: okno (so 10:00–20:00) → Začít → 15 min tisk → 70 min psaní na papír → 15 min na fotky archu.
 * Do Vyhodnocení jde jako čas jen psaní (start = začátek psaní), tisk se nepočítá (Karel 30. 11.).
 */

export const MIN = 60_000;

/** Typy souborů, které Vyhodnocení přijme (HEIC ne, ten se v prohlížeči převádí na JPEG). */
export const POVOLENE_TYPY = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
export type TypSouboru = (typeof POVOLENE_TYPY)[number];
export const MAX_SOUBOR_B = 10 * 1024 * 1024;
export const MAX_SOUBORU = 12;
export const PRIPONA: Record<TypSouboru, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
export const jePovolenyTyp = (t: unknown): t is TypSouboru => typeof t === "string" && (POVOLENE_TYPY as readonly string[]).includes(t);

export const POMUCKY = ["tiskárnu (zadání a záznamový arch)", "propisku a tužku", "rýsovací potřeby (pravítko, kružítko)", "mobil na vyfocení archu"];

export interface CasyTerminu {
  /** začátek okna (scheduled_at) */
  oknoOd: number;
  /** konec okna: do té doby musí skončit psaní */
  oknoDo: number;
  tiskMin: number;
  psaniMin: number;
  nahraniMin: number;
}

export interface CasyOdevzdani {
  zacatek: number | null;
  psaniOd: number | null;
  psaniDo: number | null;
  odevzdano: number | null;
}

export type PapirFaze =
  | "pred"       // okno ještě není otevřené
  | "otevreno"   // jde kliknout na Začít
  | "zavreno"    // na start je pozdě (nezačal)
  | "tisk"       // 15 minut na tisk, zadání a arch jsou vidět
  | "psani"      // 70 minut psaní
  | "nahrani"    // psaní skončilo, čeká se na fotky
  | "odevzdano"; // fotky odeslané (do uzávěrky jde poslat lepší)

/** Poslední chvíle, kdy jde kliknout na Začít, aby psaní skončilo do konce okna (12. 12.: 18:35). */
export const posledniStart = (c: CasyTerminu) => c.oknoDo - (c.tiskMin + c.psaniMin) * MIN;
/** Do kdy přijde hodnocení: pondělí po testu, „pondělí 11. 1.“ (test 9. 1.). */
export function hodnoceniDo(oknoDo: string): string {
  const den = new Date(new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague" }).format(new Date(oknoDo)) + "T12:00:00Z");
  den.setUTCDate(den.getUTCDate() + (((8 - den.getUTCDay()) % 7) || 7));
  return `pondělí ${den.getUTCDate()}. ${den.getUTCMonth() + 1}.`;
}
/** Do kdy jde nahrát nebo vyměnit fotky (12. 12.: 20:15). */
export const uzaverkaNahrani = (c: CasyTerminu) => c.oknoDo + c.nahraniMin * MIN;

export interface StavMistnosti {
  faze: PapirFaze;
  /** kdy začne / začalo psaní */
  psaniOd: number | null;
  /** kdy skončí / skončilo psaní */
  psaniKonec: number | null;
  /** doporučený konec focení (konec psaní + 15 min) */
  nahraniDo: number | null;
  /** po uzávěrce už nejde nic nahrát ani vyměnit */
  poUzaverce: boolean;
}

export function stavMistnosti(c: CasyTerminu, o: CasyOdevzdani, ted: number): StavMistnosti {
  const poUzaverce = ted > uzaverkaNahrani(c);
  if (!o.zacatek) {
    const faze: PapirFaze = ted < c.oknoOd ? "pred" : ted <= posledniStart(c) ? "otevreno" : "zavreno";
    return { faze, psaniOd: null, psaniKonec: null, nahraniDo: null, poUzaverce };
  }
  const psaniOd = o.psaniOd ?? o.zacatek + c.tiskMin * MIN;
  const psaniKonec = o.psaniDo ?? psaniOd + c.psaniMin * MIN;
  const nahraniDo = psaniKonec + c.nahraniMin * MIN;
  let faze: PapirFaze;
  if (o.odevzdano) faze = "odevzdano";
  else if (ted < psaniOd) faze = "tisk";
  else if (ted < psaniKonec) faze = "psani";
  else faze = "nahrani";
  return { faze, psaniOd, psaniKonec, nahraniDo, poUzaverce };
}

/** Skutečné minuty psaní pro Vyhodnocení (nejvýš limit). */
export function minutPsani(c: CasyTerminu, s: StavMistnosti, odevzdano: number | null): number | null {
  if (s.psaniOd == null || s.psaniKonec == null) return null;
  const konec = Math.min(s.psaniKonec, odevzdano ?? s.psaniKonec);
  return Math.max(0, Math.min(c.psaniMin, Math.round((konec - s.psaniOd) / MIN)));
}

/** smazano = kdy se fotka smazala z úložiště (72 h po odeslání do Vyhodnocení, zásady ochrany osobních údajů). */
export interface ArchSoubor { cesta: string; typ: TypSouboru; stran: number; smazano?: string }

/** Fotky archu držíme jen po dobu platnosti odkazu pro Vyhodnocení (72 h), pak se mažou (Karel 4. 12. 2026). */
export const ARCH_DRZET_H = 72;

/** Má se fotka archu už smazat? Jen po úspěšném odeslání do Vyhodnocení a uplynutí ARCH_DRZET_H. */
export function archKeSmazani(o: { vysledky_stav: string | null; vysledky_odeslano_at: string | null; arch_soubory: ArchSoubor[] | null }, ted: number): boolean {
  if (o.vysledky_stav !== "odeslano" || !o.vysledky_odeslano_at) return false;
  if (!(o.arch_soubory ?? []).some((f) => !f.smazano)) return false;
  return ted - Date.parse(o.vysledky_odeslano_at) >= ARCH_DRZET_H * 60 * MIN;
}

const TYP_PRIPONY = Object.fromEntries(Object.entries(PRIPONA).map(([t, p]) => [p, t])) as Record<string, TypSouboru>;

/**
 * Pojistka po uzávěrce: dítě fotky nahrálo, ale neklepnulo na Odeslat. Z obsahu složky v úložišti sestaví arch
 * v pořadí nahrání (název začíná časem nahrání). Kdyby jich bylo víc, než Vyhodnocení přijme, platí ty poslední.
 */
export function archZUloziste(slozka: string, obsah: { nazev: string; velikost: number }[]): { soubory: ArchSoubor[]; nahrano: number | null } {
  const platne = obsah.flatMap(({ nazev, velikost }) => {
    const m = /^(\d{13})-[a-z0-9]+\.([a-z]+)$/.exec(nazev), typ = m ? TYP_PRIPONY[m[2]] : undefined;
    return m && typ && velikost > 0 && velikost <= MAX_SOUBOR_B ? [{ cas: Number(m[1]), nazev, typ }] : [];
  }).sort((a, b) => a.cas - b.cas || a.nazev.localeCompare(b.nazev)).slice(-MAX_SOUBORU);
  return { soubory: platne.map((f) => ({ cesta: `${slozka}/${f.nazev}`, typ: f.typ, stran: 1 })), nahrano: platne.at(-1)?.cas ?? null };
}

/** Kdy upozornit Karla, že chybí zadání: den před testem od 15:00 a v den testu od 8:00 (pražský čas), jinak null. */
export function kdyHlidatZadani(ted: Date, zacatekOkna: string): "den-predem" | "rano" | null {
  const praha = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague", dateStyle: "short", timeStyle: "short" }).format(d);
  const [den, cas] = praha(ted).split(" "), test = praha(new Date(zacatekOkna)).split(" ")[0];
  if (den === test) return cas >= "08:00" ? "rano" : null;
  const zitra = new Date(Date.parse(`${den}T12:00:00Z`) + 24 * 60 * MIN).toISOString().slice(0, 10);
  return zitra === test && cas >= "15:00" ? "den-predem" : null;
}

/** Kolik stran archu je nahráno (PDF se počítá po stranách). */
export const nahranoStran = (soubory: Pick<ArchSoubor, "stran">[]) => soubory.reduce((s, f) => s + Math.max(1, f.stran || 1), 0);

/** Hrubý počet stran PDF (bez knihovny): počet objektů /Type /Page. Když nic nenajde, počítá 1. */
export function pocetStranPdf(text: string): number {
  const n = (text.match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
  return Math.max(1, Math.min(n, 50));
}

/** Křestní jméno dítěte do Vyhodnocení: 1–40 znaků, jen první slovo, bez mezer okolo. */
export function upravOsloveni(s: unknown): string | null {
  if (typeof s !== "string") return null;
  const t = s.trim().replace(/\s+/g, " ");
  if (t.length < 1 || t.length > 40) return null;
  return t;
}

export function platnyEmail(s: unknown): s is string {
  return typeof s === "string" && s.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
}

export interface VysledekProVyhodnoceni {
  v: 1;
  id: string;
  d: string;
  n?: number;
  g: "m5" | "m9";
  zak: { osloveni: string };
  rodic: { email: string; souhlas?: string };
  link_id: string | null;
  cas?: { start?: string; odevzdano?: string; minut?: number };
  arch: string[];
  zkouska: boolean;
}

/** Plán opakování odeslání do Vyhodnocení při 502/503/timeoutu: za 1, 5, 15 a 60 minut, pak každou hodinu. */
export function dalsiPokus(pokusu: number, ted: number): number {
  const krok = [1, 5, 15, 60][pokusu - 1] ?? 60;
  return ted + krok * MIN;
}

/** Jak naložit s odpovědí Vyhodnocení: hotovo / zkusit znovu / chyba v datech (neopakovat). */
export function vyhodnotOdpoved(status: number | null, telo: unknown): { stav: "odeslano" | "ceka" | "chyba"; chyba: string | null } {
  const t = (telo && typeof telo === "object" ? telo : {}) as { ok?: unknown; error?: unknown; detail?: unknown };
  if (status === 200 && t.ok === true) return { stav: "odeslano", chyba: null };
  if (status === null) return { stav: "ceka", chyba: "bez odpovědi (síť nebo timeout)" };
  const popis = [t.error, t.detail].filter((x) => typeof x === "string").join(": ") || `HTTP ${status}`;
  if (status === 502 || status === 503 || status === 504 || status === 429 || status >= 500) return { stav: "ceka", chyba: popis };
  return { stav: "chyba", chyba: popis };
}
