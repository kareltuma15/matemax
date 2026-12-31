/**
 * Pas do přijímaček: Premium jednou platbou do 30. 4. 2027 (návrh schválený 18. 11. 2026, rozhodnutí Karla 30. 11.):
 * cena klesá podle data koupě (399 Kč do 8. 1., 299 Kč od 9. 1., 199 Kč od 1. 3.; Karel 31. 12. posunul 299 Kč z 1. 1. na 9. 1.), prodej do 15. 4. 2027,
 * kdo platí měsíčně, tomu se měsíční předplatné samo zruší ke konci zaplaceného měsíce. Měsíční Premium = 99 Kč.
 * Čistá logika bez serveru (používá obrazovka Premium, ceník, platba i webhook).
 */

/** Konec platnosti pasu: konec 30. 4. 2027 v Praze (CEST, UTC+2). */
export const PAS_DO = "2027-04-30T22:00:00.000Z";
/** Poslední den prodeje: do konce 15. 4. 2027 v Praze. */
export const PAS_PRODEJ_DO = "2027-04-15T22:00:00.000Z";
export const MESICNE_KC = 99;

/** Ceník pasu podle dne koupě (pražský čas): od data včetně. */
const CENY: { od: string; kc: number }[] = [
  { od: "2027-02-28T23:00:00.000Z", kc: 199 }, // od 1. 3. 2027
  { od: "2027-01-08T23:00:00.000Z", kc: 299 }, // od 9. 1. 2027
  { od: "1970-01-01T00:00:00.000Z", kc: 399 },
];

export function cenaPasu(ted: Date = new Date()): number {
  const t = ted.getTime();
  return CENY.find((c) => t >= Date.parse(c.od))!.kc;
}

export const prodejPasu = (ted: Date = new Date()) => ted.getTime() < Date.parse(PAS_PRODEJ_DO);

/** Od kdy appka ukazuje Pas rodičům jako první (Karel 29. 12. 2026: s cenou 299 Kč, tedy od 9. 1. 2027 v Praze). */
export const PAS_V_POPREDI_OD = "2027-01-08T23:00:00.000Z";
/** Ukazovat Pas jako první nabídku? Po konci prodeje (15. 4.) se vrací měsíční platba. */
export const pasVPopredi = (ted: Date = new Date()) => ted.getTime() >= Date.parse(PAS_V_POPREDI_OD) && prodejPasu(ted);

/** Kolik měsíčních plateb by bylo do konce dubna 2027 (každý načatý měsíc od teď, pražský čas). */
export function mesicuDoKonce(ted: Date = new Date()): number {
  const [r, m] = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: "Europe/Prague" }).format(ted).split("-").map(Number);
  return Math.max(0, (2027 - r) * 12 + (4 - m) + 1);
}

/** Řádek „Měsíčně by to bylo…“, jen když je pas opravdu levnější. */
export function usporaPasu(ted: Date = new Date()): { mesicu: number; mesicne: number; pas: number } | null {
  const mesicu = mesicuDoKonce(ted);
  const mesicne = mesicu * MESICNE_KC;
  const pas = cenaPasu(ted);
  return mesicne > pas ? { mesicu, mesicne, pas } : null;
}

/** Platí pas (podle data konce Premium u účtu)? */
export const pasPlati = (premiumDo: string | null | undefined, ted: Date = new Date()) => !!premiumDo && Date.parse(premiumDo) > ted.getTime();

export function dniDoKonce(premiumDo: string, ted: Date = new Date()): number {
  return Math.max(0, Math.ceil((Date.parse(premiumDo) - ted.getTime()) / 86_400_000));
}

export const PAS_DO_TEXT = "30. 4. 2027";
