/**
 * Simulace přijímaček pro 9. třídu (Karel schválil mockup 13. 12. 2026): 16 úloh, 70 minut, 50 bodů.
 * Kostra a body podle 2. testu nanečisto a skutečných přijímaček. Skládá se z testových úloh; starší úlohy z databáze
 * jen ty vyjmenované (navic), protože ostatní bývají lehčí než přijímačky.
 * Úpravy výrazů a soustavy mají výběr A–E: výraz napsaný na telefonu appka spolehlivě nezkontroluje.
 * První simulace je zdarma, další v Premium. Čistá logika bez Reactu, testuje e2e/simulace-9.spec.ts.
 */
import type { DBExample } from "@/types";
import { dovednostUlohy, TESTOVE } from "./dovednosti";
import { typCasti, type CastTestu, type TypCasti, type UlohaTestu } from "./cvicny-test-5";

export const SIMULACE_SEKUND = 70 * 60;
export const SIMULACE_MAX = 50;
export const SIMULACE_HISTORIE = "simulace-9-historie";
/** Úlohy z posledních simulací, ať se neopakují. */
export const SIMULACE_POUZITE = "simulace-9-pouzite";
/** Kolik dokončených simulací je zdarma. */
export const SIMULACE_ZDARMA = 1;

export interface Cast9 {
  body: number;
  typy: TypCasti[];
  /** Testové úlohy, které sem patří ("*" = jakékoli téma). */
  testove?: { tema: string; podtemata?: string[]; krome?: string[] }[];
  /** Další úlohy podle id (starší, ale na úrovni přijímaček). */
  navic?: string[];
  /** Body podle počtu správných částí (jinak poměrně dolů). */
  skala?: number[];
}
interface Uloha9 { cislo: number; nazev: string; postup?: boolean; casti: Cast9[] }

const VYRAZY: Cast9 = { body: 1, typy: ["AE"], testove: [{ tema: "vyrazy" }] };
const PLOCHY: Cast9 = {
  body: 2, typy: ["text"], testove: [{ tema: "geometrie" }],
  navic: ["G06_11", "G06_16", "G06_17", "G08_28", "GEO_052", "GEO_059", "t04_19", "t06_19"],
};
const SLOVNI: Cast9 = {
  body: 2, typy: ["text"], testove: [{ tema: "slovni_ulohy", podtemata: ["pomer_meritko", "umera", "finance", "procenta"] }],
  navic: ["ROV3_16", "ROV3_20", "TN2_13", "SLO_030", "SLO_050", "SLO_077", "SLO_078", "t01_19", "t01_20", "G05_67"],
};

/** Součet bodů = 50 (hlídá test). `postup` = u přijímaček se hodnotí i postup. */
export const KOSTRA_9: Uloha9[] = [
  { cislo: 1, nazev: "Úvaha s číslem", casti: [{ body: 1, typy: ["text"], navic: ["TN2_01", "ROV3_18", "ROV3_24", "ROV_036", "ROV_037", "ROV_040", "ROV_055", "G05_65"] }] },
  { cislo: 2, nazev: "Zlomky", postup: true, casti: [
    { body: 1, typy: ["text"], navic: ["SES_ZLO_07", "SES_ZLO_08", "G05_05", "G05_06", "G05_07", "G05_12", "G05_13", "G05_14", "G05_23", "G05_25", "ZLO_051", "ZLO_052", "ZLO_061"] },
    { body: 2, typy: ["text"], testove: [{ tema: "zlomky", krome: ["slovni_uloha"] }], navic: ["SES_ZLO_13", "SES_ZLO_14", "SES_ZLO_16", "t02_18"] },
  ] },
  { cislo: 3, nazev: "Úpravy výrazů", casti: [VYRAZY, VYRAZY, { ...VYRAZY, body: 2 }] },
  { cislo: 4, nazev: "Rovnice", postup: true, casti: [
    { body: 2, typy: ["text"], testove: [{ tema: "rovnice", podtemata: ["linearni_se_zavorkou"] }], navic: ["G05_51", "G05_52", "G05_53", "ROV3_30", "ROV3_31", "ROV3_32"] },
    { body: 2, typy: ["text", "AE"], testove: [{ tema: "rovnice", podtemata: ["linearni_se_zlomky", "soustava"] }], navic: ["ROV3_26", "ROV3_27", "ROV3_28"] },
  ] },
  { cislo: 5, nazev: "Obvod, obsah a délky", casti: [PLOCHY, PLOCHY] },
  { cislo: 6, nazev: "Slovní úlohy", casti: [SLOVNI, SLOVNI] },
  { cislo: 7, nazev: "Pohyb a společná práce", casti: [{ body: 3, typy: ["text"], testove: [{ tema: "slovni_ulohy", podtemata: ["pohyb", "spolecna_prace"] }], navic: ["G06_56", "SLO_042", "SLO_068", "SLO_071"] }] },
  { cislo: 8, nazev: "Konstrukce", casti: [{ body: 3, typy: ["rys"], testove: [{ tema: "konstrukce" }] }] },
  { cislo: 9, nazev: "Úhly", casti: [{ body: 3, typy: ["text"], testove: [{ tema: "uhly" }], navic: ["G06_30", "G06_31", "G06_37", "G08_19", "G08_21", "G08_26", "t09_18", "t09_20"] }] },
  { cislo: 10, nazev: "Konstrukce", casti: [{ body: 3, typy: ["rys"], testove: [{ tema: "konstrukce" }] }] },
  { cislo: 11, nazev: "Geometrie", casti: [{ body: 2, typy: ["AE"], testove: [{ tema: "geometrie" }] }] },
  { cislo: 12, nazev: "Slovní úloha", casti: [{ body: 2, typy: ["AE"], testove: [{ tema: "slovni_ulohy", krome: ["procenta"] }] }] },
  { cislo: 13, nazev: "Grafy a logika", casti: [{ body: 2, typy: ["AE"], testove: [{ tema: "grafy_logika" }] }] },
  { cislo: 14, nazev: "Procenta", casti: [{ body: 2, typy: ["AE"], testove: [{ tema: "slovni_ulohy", podtemata: ["procenta"] }, { tema: "souhrnne", podtemata: ["procenta_slovni", "procenta_tabulka", "tabulka_procenta"] }] }] },
  // Bodování jako v klíčích CERMATu: čtyřbodová úloha 4–2–0–0, šestibodová 6–4–2–0
  { cislo: 15, nazev: "Pravda, nebo nepravda", casti: [{ body: 4, typy: ["AN"], testove: [{ tema: "*" }], skala: [0, 0, 2, 4] }] },
  { cislo: 16, nazev: "Přiřazování", casti: [{ body: 6, typy: ["AF"], testove: [{ tema: "*" }], skala: [0, 2, 4, 6] }] },
];

/** Úloha, u které se u přijímaček hodnotí i postup (appka ho nehodnotí, jen připomene). */
export const jePostup = (cislo: number) => !!KOSTRA_9.find((u) => u.cislo === cislo)?.postup;

/**
 * Testové úlohy, které v přijímačkách 2027 nebudou (docs/mimo-test-2027): konstrukce tečny a Thaletovy kružnice,
 * rozklad na součin podle vzorců. V tréninku zatím zůstávají, simulace je nevylosuje.
 */
export const MIMO_2027 = new Set(["KONS3_02", "KONS3_03", "KONS3_08", "KONS3_09", "VYR3_01", "VYR3_10"]);

/** Všechny úlohy, které se na dané místo hodí. */
export function vhodneUlohy(pool: DBExample[], c: Cast9): DBExample[] {
  return pool.filter((e) => {
    const typ = typCasti(e);
    if (!typ || !c.typy.includes(typ) || MIMO_2027.has(e.id)) return false;
    if (c.navic?.includes(e.id)) return true;
    return dovednostUlohy(e) === TESTOVE && !!c.testove?.some((t) =>
      (t.tema === "*" || t.tema === e.tema) && (!t.podtemata || t.podtemata.includes(e.podtema)) && !t.krome?.includes(e.podtema));
  });
}

/**
 * Složí simulaci. `nedavne` = id z minulých simulací od nejnovějších: vezmou se, jen když jiná vhodná úloha není,
 * a pak ta nejdéle nepoužitá. `nahoda` jde podstrčit kvůli testům.
 */
export function sestavSimulaci9(pool: DBExample[], nedavne: string[] = [], nahoda: () => number = Math.random): UlohaTestu[] {
  const pouzite = new Set<string>();
  const stari = (id: string) => { const i = nedavne.indexOf(id); return i < 0 ? Infinity : i; };
  return KOSTRA_9.map((u) => ({
    cislo: u.cislo, nazev: u.nazev,
    casti: u.casti.flatMap((c): CastTestu[] => {
      const ex = vhodneUlohy(pool, c).filter((e) => !pouzite.has(e.id)).map((e) => ({ e, s: stari(e.id), r: nahoda() }))
        .sort((a, b) => (a.s === b.s ? a.r - b.r : b.s - a.s))[0]?.e;
      if (!ex) return [];
      pouzite.add(ex.id);
      return [{ ex, body: c.body, typ: typCasti(ex)!, ...(c.skala ? { skala: c.skala } : {}) }];
    }),
  }));
}
