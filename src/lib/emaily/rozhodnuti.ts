import type { EmailZaka } from "./katalog";

/**
 * Kdo dnes dostane jakou připomínku (denní běh v 16:00). Čistá funkce bez databáze, aby šla otestovat.
 * Pravidla z mockupu e-mailů: nejvýš 2 připomínky týdně a 1 denně, kdo dnes trénoval, nic nedostane,
 * po „Hexík usnul“ ticho až do návratu, odhlášení a testovací účty nic. Jen účty z letošní sezóny
 * (registrace od 1. 9. 2026), aby loňským deváťákům po přijímačkách nechodilo „do přijímaček zbývá…“.
 */

export const ZACATEK_SEZONY = "2026-09-01";
export const MAX_ZA_TYDEN = 2;
/** Adventní e-mail jde jednou, 1. 12., těm, kdo trénovali v posledních 30 dnech (Karel 25. 11. 2026). */
export const ADVENT_DEN = "2026-12-01";

/**
 * E-mail o plánu z testu nanečisto: poprvé po testu 9. 1. 2027. Žákům, kterým výsledky dorazily dřív,
 * se nic zpětně neposílá (Karel 14. 12. 2026).
 */
export const PLAN_TEST_OD = "2027-01-09";

/**
 * „Zbývá 100 dní“: jednou, přesně 100 dní před prvním dnem přijímaček (9. třída 12. 4., 5. třída 14. 4. 2027).
 * Kdo aspoň jednou trénoval nebo má diagnostiku; po „Hexík usnul“ platí slíbené ticho (Karel 29. 12. 2026).
 */
export const STO_DNI: Record<5 | 9, string> = { 9: "2027-01-02", 5: "2027-01-04" };

export interface PlanTestu {
  /** Den testu (YYYY-MM-DD). */
  test: string;
  /** Den, kdy výsledek dorazil a vznikl z něj plán (YYYY-MM-DD, Praha). */
  prislo: string;
  /** Žák už od té doby řešil některé téma plánu. */
  zacal: boolean;
}

export interface EmailovyStav {
  odhlaseno?: boolean;
  /** Kdy naposledy odešel který e-mail (ISO). */
  odeslano?: Partial<Record<EmailZaka, string>>;
  /** Časy odeslaných připomínek (ISO), posledních pár kvůli stropu. */
  historie?: string[];
}

export interface VstupRozhodnuti {
  trida: 5 | 9;
  /** Datum registrace (YYYY-MM-DD, Praha). */
  registrace: string;
  emailPotvrzen: boolean;
  testovaci: boolean;
  /** Datum dokončené diagnostiky (YYYY-MM-DD) nebo null. */
  diagnostika: string | null;
  /** Dny s tréninkem (YYYY-MM-DD), libovolné pořadí. */
  treninky: string[];
  /** Plán z posledního testu nanečisto (jen od propojení s Vyhodnocením testů), nebo nic. */
  planTest?: PlanTestu | null;
  stav: EmailovyStav;
  /** Dnes v Praze (YYYY-MM-DD). */
  dnes: string;
  /** Teď (ISO), kvůli stropu za 7 dní. */
  ted: string;
}

export function rozdilDni(od: string, do_: string): number {
  return Math.round((Date.parse(do_) - Date.parse(od)) / 86400000);
}

/** Kolik dní v řadě trénoval(a) až do posledního tréninku včetně. */
export function serie(treninky: string[]): number {
  const dny = [...new Set(treninky)].sort();
  if (!dny.length) return 0;
  let n = 1;
  for (let i = dny.length - 1; i > 0 && rozdilDni(dny[i - 1], dny[i]) === 1; i--) n++;
  return n;
}

/** Proč žák dnes něco dostane, nebo nedostane. Klíč slouží k seskupení v adminu, text je pro Karla. */
export type KlicDuvodu = "posle" | "odhlaseno" | "testovaci" | "nepotvrzeno" | "sezona" | "dnes_uz" | "strop" | "trenoval" | "pauza" | "uz_prislo" | "ticho" | "ceka";
export interface Rozhodnuti { posle: EmailZaka | null; klic: KlicDuvodu; duvod: string }

const dni = (n: number) => `${n} ${n === 1 ? "den" : n >= 2 && n <= 4 ? "dny" : "dní"}`;

/** Jediné místo s pravidly připomínek: podle něj se v 16:00 posílá i kreslí přehled v adminu (Zprávy → Co kdy chodí). */
export function rozhodni(v: VstupRozhodnuti): Rozhodnuti {
  const { stav, dnes } = v;
  const ne = (klic: KlicDuvodu, duvod: string): Rozhodnuti => ({ posle: null, klic, duvod });
  const ano = (posle: EmailZaka, duvod: string): Rozhodnuti => ({ posle, klic: "posle", duvod });
  if (v.testovaci) return ne("testovaci", "testovací účet");
  if (stav.odhlaseno) return ne("odhlaseno", "připomínky má odhlášené");
  if (!v.emailPotvrzen) return ne("nepotvrzeno", "e-mail ještě není potvrzený");
  if (v.registrace < ZACATEK_SEZONY) return ne("sezona", "účet z minulé sezóny");

  const tyden = Date.parse(v.ted) - 7 * 86400000;
  const nedavne = (stav.historie ?? []).filter((t) => Date.parse(t) > tyden);
  // Nikdy dva e-maily za jeden den (ani adventní)
  if (nedavne.some((t) => Date.parse(t) > Date.parse(v.ted) - 20 * 3600000)) return ne("dnes_uz", "jedna připomínka už přišla");

  const dny = [...new Set(v.treninky)].sort();
  const posledni = dny[dny.length - 1];
  const odeslanoDen = (id: EmailZaka) => stav.odeslano?.[id]?.slice(0, 10) ?? null;

  // Adventní kalendář: jednorázová novinka, má přednost a nepodléhá týdennímu stropu
  if (dnes === ADVENT_DEN && !odeslanoDen("advent") && posledni && rozdilDni(posledni, dnes) <= 30) return ano("advent", "adventní kalendář začíná");

  // 100 dní do přijímaček: jednorázově, stejně jako advent má přednost a nepodléhá týdennímu stropu
  if (dnes === STO_DNI[v.trida] && !odeslanoDen("sto_dni") && (posledni || v.diagnostika)) {
    const usnul = odeslanoDen("spi");
    if (!usnul || (posledni && posledni >= usnul)) return ano("sto_dni", "do přijímaček zbývá 100 dní");
  }

  if (nedavne.length >= MAX_ZA_TYDEN) return ne("strop", "tento týden už přišly 2 připomínky");

  // Plán z testu nanečisto: v den, kdy výsledek dorazí (nebo do tří dnů, když ten den něco jiného odešlo či žák trénoval).
  // Jednou za test: opakovaně poslaný výsledek téhož testu další e-mail nespustí.
  const pt = v.planTest;
  if (pt && pt.test >= PLAN_TEST_OD && !pt.zacal && posledni !== dnes) {
    const odPrichodu = rozdilDni(pt.prislo, dnes);
    const uzOdeslano = odeslanoDen("plan_test");
    if (odPrichodu >= 0 && odPrichodu <= 3 && rozdilDni(pt.test, dnes) <= 21 && (!uzOdeslano || uzOdeslano < pt.test)) return ano("plan_test", "dorazil výsledek testu nanečisto");
  }

  if (!posledni) {
    if (v.diagnostika) {
      const poDiag = rozdilDni(v.diagnostika, dnes);
      if (odeslanoDen("plan")) return ne("uz_prislo", "e-mail o plánu už přišel, trénink zatím žádný");
      if (poDiag >= 1 && poDiag <= 7) return ano("plan", `${dni(poDiag)} po diagnostice, zatím bez tréninku`);
      return poDiag < 1 ? ne("ceka", "diagnostika je z dneška") : ne("ticho", "od diagnostiky uběhl víc než týden");
    }
    const poRegistraci = rozdilDni(v.registrace, dnes);
    if (odeslanoDen("nezacal")) return ne("uz_prislo", "e-mail o prvním příkladu už přišel, trénink zatím žádný");
    if (poRegistraci >= 3 && poRegistraci <= 7) return ano("nezacal", `${dni(poRegistraci)} po registraci, zatím bez tréninku i diagnostiky`);
    return poRegistraci < 3 ? ne("ceka", "účet je nový, první připomínka je až třetí den") : ne("ticho", "od registrace uběhl víc než týden");
  }

  if (posledni >= dnes) return ne("trenoval", "ten den už trénink byl");
  const pauza = rozdilDni(posledni, dnes);
  const poPauze = (id: EmailZaka) => { const d = odeslanoDen(id); return !!d && d > posledni; };
  if (pauza < 3) return ne("pauza", "pauza kratší než 3 dny");
  if (pauza > 13) return ne("ticho", "pauza delší než 13 dní, píše se až po návratu");
  if (poPauze("spi")) return ne("ticho", "Hexík usnul, čeká se na návrat");
  if (pauza >= 7) return ano("spi", `${dni(pauza)} bez tréninku`);
  if (poPauze("styska")) return ne("uz_prislo", "za tuhle pauzu už e-mail přišel");
  return ano("styska", `${dni(pauza)} bez tréninku`);
}

export const coPoslat = (v: VstupRozhodnuti): EmailZaka | null => rozhodni(v).posle;
