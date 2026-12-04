/**
 * Ochrana osobních údajů (Karel 3. 12. 2026, zásady na matematika-snadno.cz/ochrana-osobnich-udaju).
 * Čistá logika bez databáze, testuje e2e/ochrana.spec.ts.
 *
 *  - Věk: všechny žáky bereme jako mladší 15 let (Karel 4. 12. 2026, bez otázky na věk). Souhlas s tipy a novinkami
 *    e-mailem (marketing) dává rodič (souhlasy, druh „rodic“, udělil „rodic“). Připomínky tréninku e-mailem a upozornění
 *    v telefonu jsou součást služby a žák je může kdykoli vypnout (varianta 2, Karel 4. 12. 2026).
 *    user_metadata.vek15 = true by šlo nastavit ručně, appka se na věk neptá.
 *  - Neaktivní účty: 3 roky bez aktivity → 30 dní předem upozornění e-mailem, potom smazání (cron neaktivni-ucty).
 *  - Záznamy aktivity: po 12 měsících smazat nebo odpojit od účtu, chyby po 90 dnech (cron uklid-dat, TABULKY_RETENCE).
 */

export const NEAKTIVNI_LET = 3;
export const UPOZORNIT_DNI_PREDEM = 30;
export const RETENCE_MESICU = 12;
export const CHYBY_DNI = 90;
/**
 * Co měsíční úklid dělá se starými záznamy (Karel 4. 12. 2026, zásady ochrany osobních údajů):
 *  - smazat: události (analytics_events) a spárování návštěv s účtem (navstevy_ucet) po RETENCE_MESICU,
 *    záznamy chyb (chyby, čas ve sloupci `cas`) po CHYBY_DNI dnech;
 *  - odpojit: odpovědi (odpovedi) po RETENCE_MESICU zůstanou jen pro statistiku úloh, smaže se u nich ID účtu
 *    (otisk zařízení odpovědi neukládají). Souhrn pokroku na účtu (karty opakování, Sbírka, plán) zůstává.
 */
export const TABULKY_RETENCE = [
  { tabulka: "analytics_events", sloupec: "created_at", akce: "smazat", dni: null },
  { tabulka: "navstevy_ucet", sloupec: "created_at", akce: "smazat", dni: null },
  { tabulka: "odpovedi", sloupec: "created_at", akce: "odpojit", dni: null },
  { tabulka: "chyby", sloupec: "cas", akce: "smazat", dni: CHYBY_DNI },
] as const;

const DEN = 86_400_000;

/** Hranice pro mazání záznamů: všechno starší než tento okamžik (ISO) se smaže. */
export function hraniceRetence(ted = Date.now(), dni: number | null = null): string {
  if (dni !== null) return new Date(ted - dni * DEN).toISOString();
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

/** Smí appka žákovi posílat tipy a novinky e-mailem? Jen se souhlasem rodiče (nebo u žáka, který má prokazatelně 15 let). */
export function smiOslovovat(meta: Record<string, unknown> | null | undefined, souhlasRodice: boolean): boolean {
  return vek15(meta) === true || souhlasRodice;
}
