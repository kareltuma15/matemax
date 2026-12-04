/**
 * Ochrana osobních údajů (Karel 3. 12. 2026, zásady na matematika-snadno.cz/ochrana-osobnich-udaju).
 * Čistá logika bez databáze, testuje e2e/ochrana.spec.ts.
 *
 *  - Věk: všechny žáky bereme jako mladší 15 let (Karel 4. 12. 2026, bez otázky na věk). Souhlas s připomínkami,
 *    novinkami a upozorněními dává rodič (souhlasy, druh „rodic“, udělil „rodic“). user_metadata.vek15 = true
 *    by šlo nastavit ručně (žák, který prokazatelně má 15 let), appka se na věk neptá.
 *  - Neaktivní účty: 3 roky bez aktivity → 30 dní předem upozornění e-mailem, potom smazání (cron neaktivni-ucty).
 *  - Záznamy aktivity: mazání po 12 měsících (cron uklid-dat, zapne se až se zveřejněnými zásadami).
 */

export const NEAKTIVNI_LET = 3;
export const UPOZORNIT_DNI_PREDEM = 30;
export const RETENCE_MESICU = 12;
/** Tabulky se záznamy aktivity, které se po RETENCE_MESICU mažou (sloupec s časem záznamu). */
export const TABULKY_RETENCE = [
  { tabulka: "analytics_events", sloupec: "created_at" },
  { tabulka: "odpovedi", sloupec: "created_at" },
  { tabulka: "navstevy_ucet", sloupec: "created_at" },
  { tabulka: "chyby", sloupec: "created_at" },
] as const;

const DEN = 86_400_000;

/** Hranice pro mazání záznamů: všechno starší než tento okamžik (ISO) se smaže. */
export function hraniceRetence(ted = Date.now()): string {
  const d = new Date(ted);
  d.setUTCMonth(d.getUTCMonth() - RETENCE_MESICU);
  return d.toISOString();
}

export interface AktivitaUctu { user_id: string; posledni: string; upozorneno_smazani: string | null }

/** Den (YYYY-MM-DD) posunutý o n dní. */
const posun = (den: string, n: number) => new Date(Date.parse(`${den}T12:00:00Z`) + n * DEN).toISOString().slice(0, 10);
/** Den před X lety. */
const predLety = (den: string, let_: number) => { const d = new Date(`${den}T12:00:00Z`); d.setUTCFullYear(d.getUTCFullYear() - let_); return d.toISOString().slice(0, 10); };

/**
 * Které účty upozornit a které smazat. Upozorní se účet, kterému za UPOZORNIT_DNI_PREDEM dní uplynou 3 roky
 * bez aktivity. Smaže se jen účet, který upozornění dostal aspoň před UPOZORNIT_DNI_PREDEM dny a od té doby
 * nebyl aktivní (aktivita upozornění zruší, viz /api/zive).
 */
export function neaktivniUcty(radky: AktivitaUctu[], dnes: string): { upozornit: string[]; smazat: string[] } {
  const hraniceUpozorneni = posun(predLety(dnes, NEAKTIVNI_LET), UPOZORNIT_DNI_PREDEM);
  const upozornit: string[] = [], smazat: string[] = [];
  for (const r of radky) {
    if (r.posledni > hraniceUpozorneni) continue;
    if (!r.upozorneno_smazani) { upozornit.push(r.user_id); continue; }
    if (r.upozorneno_smazani <= posun(dnes, -UPOZORNIT_DNI_PREDEM) && r.posledni <= r.upozorneno_smazani) smazat.push(r.user_id);
  }
  return { upozornit, smazat };
}

/** Věk z účtu: true = aspoň 15 let, false = méně, null = žák ještě neodpověděl. */
export function vek15(meta: Record<string, unknown> | null | undefined): boolean | null {
  const v = meta?.vek15;
  return v === true ? true : v === false ? false : null;
}

/**
 * Smí appka žákovi posílat připomínky tréninku, novinky a nabízet upozornění v telefonu?
 * Od 15 let rozhoduje žák sám (připomínky jdou odhlásit, novinky jen se souhlasem). Pod 15 let a bez odpovědi
 * na věk jen se souhlasem rodiče.
 */
export function smiOslovovat(meta: Record<string, unknown> | null | undefined, souhlasRodice: boolean): boolean {
  return vek15(meta) === true || souhlasRodice;
}
