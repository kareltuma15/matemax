/**
 * Úlohy mimo trénink (Karel schválil 22. 12. 2026): nelosují se do tréninku, testů, diagnostiky, výzvy ani bosse
 * a nepočítají se do počtu příkladů. V databázi zůstávají, aby seděla historie žáků, medaile, odemčené úrovně
 * a rozpracovaná sezení (viz allExamples v examples.ts). Vrátit úlohu do tréninku = smazat její id odtud.
 *
 * Podklad: rozbor 14 skutečných testů v docs/obsah-2026-12 (6 testů 9. třídy, 8 testů 5. třídy, 2025 a 2026).
 */
import type { Trida } from "@/types";

export interface SkupinaMimo { trida: Trida; duvod: string; ids: string[] }

const ids = (...radky: string[]) => radky.join(" ").split(" ");

export const MIMO_TRENINK: SkupinaMimo[] = [
  { trida: 9, duvod: "Vyšší mocniny a pravidla pro mocniny", ids: ids(
    "MOC_018 MOC_023 MOC_024 MOC_027 MOC_032 MOC_033 MOC_034 MOC_035 MOC_039 MOC_044 MOC_045 MOC_047 MOC_048",
    "MOC_051 MOC_052 MOC_054 MOC_055 MOC_059 MOC_060 MOC_063 VYR3_07 G05_32 t04_01 t04_03 t04_08 t04_10 t04_11",
    "t04_14 t04_20",
  ) },
  { trida: 9, duvod: "Opakující se jednoduché mocniny a odmocniny", ids: ids(
    "MOC_001 MOC_002 MOC_003 MOC_004 MOC_006 MOC_041 MOC_042 t04_05 t04_06 MOC_008 MOC_009 MOC_010 MOC_011 MOC_013",
    "MOC_014 MOC_021 MOC_030 MOC_062 G05_34 t04_02 t04_17 t04_18",
  ) },
  { trida: 9, duvod: "Dosazování do výrazů", ids: ids(
    "VYR_002 VYR_004 VYR_006 VYR_008 VYR_009 VYR_013 VYR_015 VYR_016 VYR_017 VYR_018 VYR_019 VYR_020 VYR_021",
    "VYR_022 VYR_023 VYR_024 VYR_025 VYR_026 VYR_027 VYR_029 VYR_030 VYR_031 VYR_033 VYR_035 VYR_036 VYR_037",
    "VYR_038 VYR_040 VYR_042 VYR_044 VYR_047 VYR_049 VYR_050 VYR_051 VYR_052 VYR_053 VYR_054 VYR_057 VYR_058",
    "VYR_059 VYR_060 G05_39",
  ) },
  { trida: 9, duvod: "Porovnávání zlomků a číselná osa", ids: ids(
    "ZLO_036 ZLO_037 ZLO_P01 ZLO_P02 ZLO_P03 ZLO_P04 ZLO_P05 ZLO_P06 G05_17 G05_18 G05_66 t02_07 ZLN1_04 G05_16",
    "G05_20",
  ) },
  { trida: 9, duvod: "Rovnice s neznámou ve jmenovateli", ids: ids(
    "ROV_046 ROV_058 ROV_069",
  ) },
  { trida: 9, duvod: "Holé číselné řady", ids: ids(
    "CIS_005 CIS_009 CIS_019 CIS_022 CIS_030 CIS_034 CIS_038 CIS_039 CIS_061 CIS_062 CIS_002 CIS_003 CIS_008",
    "CIS_010 CIS_017 CIS_023 CIS_027 CIS_036 CIS_037 CIS_040 CIS_042 CIS_045 CIS_050 CIS_051 CIS_053 CIS_055",
    "CIS_056 CIS_060 CIS_064 CIS_011 CIS_012 CIS_025 CIS_044 CIS_054 CIS_058 CIS_059 CIS_065 t10_03 CIS_024 CIS_029",
    "CIS_032 CIS_035 CIS_043 CIS_047 CIS_048 CIS_052 CIS_063 t10_12 t10_19",
  ) },
  { trida: 9, duvod: "Mimo test 2027 (změny CERMATu)", ids: ids(
    "GEO_021 GEO_022 GEO_087 GEOB1_08 TEL_4 t07_04 t07_05 GEOB2_04 SOU2_36 t07_13 t07_15 t07_16 GEO_041 GEO_069",
    "t07_10 GEO_042 KONS3_09 KONS2_02 KONS3_03 KONS3_08 G05_35 G05_37 G05_38 VYR3_01 VYR3_10 SES_VYR_14 TN2_05",
    "MOC_049 MOC_057 MOC_065 t04_04 t04_07",
    // jehlan a kužel: Karel schválil 22. 12. večer
    "GEO_031 GEO_032 GEO_064 t07_09 t07_12 t07_18 t07_19 t07_20",
    // Karel schválil 30. 12.: pravoúhlý trojúhelník přes Thaletovu kružnici, tečna v bodě, tečny z vnějšího bodu
    "KO9_05 KO9_19 KO9_11 KO9_10",
  ) },
  { trida: 9, duvod: "Dvojníci a mimo učivo (Karel schválil 30. 12.)", ids: ids(
    "SLO_070 t05_20 t09_16 KOM_058 KOM_060",
  ) },
  { trida: 5, duvod: "Čtení, řády a zaokrouhlování čísel", ids: ids(
    "P5_G03_16 P5_G03_18 P5_G07_33 P5_POC_20 P5_POC_30 P5_G03_17 P5_G03_20 P5_G03_21 P5_VIC_08 P5_VIC_22",
  ) },
  { trida: 5, duvod: "Porovnávání zlomků", ids: ids(
    "P5_ZLO_10 P5_ZLO_38",
  ) },
  { trida: 5, duvod: "Dělení dvojciferným číslem (CERMAT 2027 ho v 5. třídě nechce)", ids: ids(
    "P5_POC_32 P5_POC_35 P5_POC_36 P5_POR_09 P5_POR_10 P5_POR_11 P5_POR_13 P5_POR_15 P5_POR_16 P5_POR_18 P5_POR_27",
    "P5_POR_29 P5_POR_32 P5_POR_33 P5_POR_38 P5_POR_42 P5_POR_43 P5_POR_44 P5_POR_50 P5_SLV_07 P5_SLV_09 P5_SLV_11",
    "P5_SLV_37 P5_SLO_36",
  ) },
  { trida: 5, duvod: "Převody přes víc jednotek (CERMAT 2027 chce jen sousední jednotky)", ids: ids(
    "P5_JED_35 P5_JED_42 P5_G07_29 P5_G02_18",
  ) },
  { trida: 5, duvod: "Doplňování souměrného obrazce (CERMAT 2027 chce souměrnost jen poznat)", ids: ids(
    "P5_TEL_03 P5_TEL_07 P5_TEL_14 P5_TEL_39 P5_TEL_44 P5_G03_40 P5_G03_42 P5_G03_43",
  ) },
  { trida: 5, duvod: "Mimo požadavky CERMATu 2027 a dvojníci (Karel schválil 31. 12.)", ids: ids(
    "P5_RYS_08 P5_RYS_33 P5_RYN_10 P5_RYS_39 P5_RYN_08 P5_G02_17 P5_SLO_14",
  ) },
];

const DUVOD = new Map(MIMO_TRENINK.flatMap((g) => g.ids.map((id) => [id, g.duvod] as const)));

export const jeMimoTrenink = (id: string): boolean => DUVOD.has(id);
/** Proč je úloha mimo trénink (pro administraci). */
export const duvodMimoTrenink = (id: string): string | undefined => DUVOD.get(id);
