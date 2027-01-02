import type { EmailZaka } from "./katalog";
import { rozhodni, type VstupRozhodnuti } from "./rozhodnuti";

/**
 * Výhled připomínek pro admin (Zprávy → Co kdy chodí, karta žáka). Počítá ho stejné pravidlo, podle kterého se
 * v 16:00 opravdu posílá (rozhodni), jen s budoucím datem a s předpokladem, že žák do té doby nic neudělá.
 */

/** Cron emaily-zakum běží v 15:00 UTC (vercel.json): v zimě 16:00, v létě 17:00 pražského času. */
const HODINA_UTC = 15;
/** Několik sekund po celé, jako skutečný běh: kvůli okénku „nic dalšího do 20 hodin“ a týdennímu stropu. */
export const casBehu = (den: string) => `${den}T${HODINA_UTC}:00:05.000Z`;

/** Hodina v Praze pro čas v UTC daného dne („16:00“, „7:00“). */
export function hodinaPrahy(den: string, utc: number = HODINA_UTC): string {
  return new Date(`${den}T${String(utc).padStart(2, "0")}:00:00Z`).toLocaleTimeString("cs-CZ", { hour: "numeric", minute: "2-digit", timeZone: "Europe/Prague" });
}

/** Den nejbližšího běhu: dnešek, dokud ještě nezačal, potom zítřek. */
export function nejblizsiBeh(ted: Date, dnes: string): string {
  return ted.getTime() < Date.parse(`${dnes}T${HODINA_UTC}:00:00Z`) ? dnes : posun(dnes, 1);
}

export function posun(den: string, o: number): string {
  return new Date(Date.parse(`${den}T12:00:00Z`) + o * 86400000).toISOString().slice(0, 10);
}

export interface PolozkaVyhledu { den: string; posle: EmailZaka; duvod: string }

/** Co by žák dostal v `dnu` dnech od `od` včetně, když mezitím nepřijde trénovat. */
export function vyhled(v: VstupRozhodnuti, od: string, dnu: number): PolozkaVyhledu[] {
  const out: PolozkaVyhledu[] = [];
  let stav = v.stav;
  for (let i = 0; i < dnu; i++) {
    const den = posun(od, i), ted = casBehu(den);
    const r = rozhodni({ ...v, stav, dnes: den, ted });
    if (!r.posle) continue;
    out.push({ den, posle: r.posle, duvod: r.duvod });
    // Stejný zápis jako po skutečném odeslání (odeslat.ts)
    stav = { ...stav, odeslano: { ...stav.odeslano, [r.posle]: ted }, historie: [...(stav.historie ?? []), ted].slice(-6) };
  }
  return out;
}
