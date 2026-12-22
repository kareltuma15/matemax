/** Návrh úprav obsahu podle skutečných testů (22. 12. 2026). Nic nemaže, jen popisuje; schvaluje Karel. */
/** Body v testech: každá úloha zařazená k hlavnímu tématu, součet za test = 50. */
export const TESTY9 = ["2025 A", "2025 B", "2026 A", "2026 B", "2026 C", "2026 D"];
export const BODY9 = {
  "Procenta": [8, 6, 8, 9, 6, 8],
  "Konstrukce": [5, 6, 5, 5, 5, 5],
  "Slovní úlohy: část celku, výraz s proměnnou, rovnice": [0, 5, 5, 6, 5, 7],
  "Zlomky a číselné výpočty": [3, 3, 6, 4, 4, 4],
  "Obrázkové řady, pravidla, logika": [4, 4, 4, 6, 4, 4],
  "Úpravy výrazů": [4, 4, 3, 4, 4, 4],
  "Dosazování do výrazů": [0, 0, 1, 0, 0, 0],
  "Mocniny a odmocniny": [1, 1, 0, 0, 0, 0],
  "Rovnice a soustavy": [4, 4, 4, 4, 4, 4],
  "Obvod a obsah, kruh, Pythagoras": [8, 4, 2, 5, 3, 2],
  "Tělesa": [8, 4, 2, 2, 3, 5],
  "Grafy, tabulky, průměr": [2, 4, 4, 4, 4, 4],
  "Úhly": [3, 2, 3, 0, 3, 0],
  "Pohyb, poměr, úměra": [0, 0, 3, 0, 4, 3],
  "Ostatní (jednotky, čas, dělitelé)": [0, 3, 0, 1, 1, 0],
};
export const TESTY5 = ["2025 A", "2025 B", "2025 C", "2025 D", "2026 A", "2026 B", "2026 C", "2026 D"];
export const BODY5 = {
  "Slovní úlohy (tempo, ceny, hmotnosti)": [9, 5, 9, 12, 7, 4, 11, 8],
  "Rýsování": [5, 6, 6, 6, 6, 6, 6, 6],
  "Obvod a skládání obrazců": [4, 8, 7, 7, 4, 4, 5, 5],
  "Grafy a tabulky": [4, 4, 4, 4, 4, 4, 4, 4],
  "Vzory, řady a pravidla hry": [4, 4, 4, 0, 4, 7, 4, 4],
  "Pořadí počítání": [4, 0, 4, 4, 4, 4, 5, 4],
  "Obsah ve čtvercové síti": [4, 5, 0, 0, 4, 4, 4, 5],
  "Krychličky a kvádr": [5, 2, 2, 6, 2, 5, 2, 2],
  "Logika a úvaha": [5, 4, 5, 8, 2, 0, 0, 2],
  "Zlomky a části celku": [2, 3, 5, 3, 5, 0, 5, 2],
  "Doplň číslo, tabulku, diagram": [4, 6, 4, 0, 0, 3, 2, 5],
  "Jednotky, čas, peníze": [0, 3, 0, 0, 8, 7, 2, 3],
  "Souměrnost": [0, 0, 0, 0, 0, 2, 0, 0],
  "Velká čísla, zaokrouhlování, osa": [0, 0, 0, 0, 0, 0, 0, 0],
};
const s = (x) => x.trim().split(/\s+/);
/** Skrýt z tréninku a testů (úlohy zůstanou v databázi, historie žáků se nemění). */
export const SKRYT = [
  { t: 9, k: "Vyšší mocniny a pravidla pro mocniny", proc: "V šesti testech CERMATu není ani jednou mocnina vyšší než druhá ani úloha jen na pravidla pro mocniny.",
    ids: s("MOC_018 MOC_023 MOC_024 MOC_027 MOC_032 MOC_033 MOC_034 MOC_035 MOC_039 MOC_044 MOC_045 MOC_047 MOC_048 MOC_051 MOC_052 MOC_054 MOC_055 MOC_059 MOC_060 MOC_063 VYR3_07 G05_32 t04_01 t04_03 t04_08 t04_10 t04_11 t04_14 t04_20") },
  { t: 9, k: "Opakující se jednoduché mocniny a odmocniny", proc: "Skoro stejné úlohy typu 4² nebo √49. Stačí jich pár na zahřátí, zbytek jen ředí trénink.",
    ids: s("MOC_001 MOC_002 MOC_003 MOC_004 MOC_006 MOC_041 MOC_042 t04_05 t04_06 MOC_008 MOC_009 MOC_010 MOC_011 MOC_013 MOC_014 MOC_021 MOC_030 MOC_062 G05_34 t04_02 t04_17 t04_18") },
  { t: 9, k: "Dosazování do výrazů (necháme 24 z 66)", proc: "Dosazení čísla bylo v šesti testech jednou, za 1 bod ze 300. V appce je to největší část výrazů.",
    ids: s("VYR_002 VYR_004 VYR_006 VYR_008 VYR_009 VYR_013 VYR_015 VYR_016 VYR_017 VYR_018 VYR_019 VYR_020 VYR_021 VYR_022 VYR_023 VYR_024 VYR_025 VYR_026 VYR_027 VYR_029 VYR_030 VYR_031 VYR_033 VYR_035 VYR_036 VYR_037 VYR_038 VYR_040 VYR_042 VYR_044 VYR_047 VYR_049 VYR_050 VYR_051 VYR_052 VYR_053 VYR_054 VYR_057 VYR_058 VYR_059 VYR_060 G05_39") },
  { t: 9, k: "Porovnávání zlomků a číselná osa", proc: "Samostatná úloha „porovnej zlomky“ ani zlomek na ose v šesti testech není.",
    ids: s("ZLO_036 ZLO_037 ZLO_P01 ZLO_P02 ZLO_P03 ZLO_P04 ZLO_P05 ZLO_P06 G05_17 G05_18 G05_66 t02_07 ZLN1_04 G05_16 G05_20") },
  { t: 9, k: "Rovnice s neznámou ve jmenovateli", proc: "V testech je neznámá vždy jen v čitateli.", ids: s("ROV_046 ROV_058 ROV_069") },
  { t: 9, k: "Holé číselné řady (necháme 32 z 81)", proc: "Test dává obrázky nebo pravidlo se třemi otázkami, ne „doplň další číslo“, součet řady nebo vzorec pro n-tý člen.",
    ids: s("CIS_005 CIS_009 CIS_019 CIS_022 CIS_030 CIS_034 CIS_038 CIS_039 CIS_061 CIS_062 CIS_002 CIS_003 CIS_008 CIS_010 CIS_017 CIS_023 CIS_027 CIS_036 CIS_037 CIS_040 CIS_042 CIS_045 CIS_050 CIS_051 CIS_053 CIS_055 CIS_056 CIS_060 CIS_064 CIS_011 CIS_012 CIS_025 CIS_044 CIS_054 CIS_058 CIS_059 CIS_065 t10_03 CIS_024 CIS_029 CIS_032 CIS_035 CIS_043 CIS_047 CIS_048 CIS_052 CIS_063 t10_12 t10_19") },
  { t: 9, k: "Mimo test 2027 (změny CERMATu)", proc: "Objem a povrch válce, koule, tři konstrukce, částečné odmocňování, odmocnina ze součinu a zlomku, rozklad podle vzorce. Seznam čeká od 9. prosince, přibyla jedna úloha z 2. testu nanečisto.",
    ids: s("GEO_021 GEO_022 GEO_087 GEOB1_08 TEL_4 t07_04 t07_05 GEOB2_04 SOU2_36 t07_13 t07_15 t07_16 GEO_041 GEO_069 t07_10 GEO_042 KONS3_09 KONS2_02 KONS3_03 KONS3_08 G05_35 G05_37 G05_38 VYR3_01 VYR3_10 SES_VYR_14 TN2_05 MOC_049 MOC_057 MOC_065 t04_04 t04_07") },
  { t: 5, k: "Čtení, řády a zaokrouhlování čísel", proc: "Zaokrouhlování bylo z 18 testů jen v jednom (u grafu). Pět úloh toho typu a písemné počítání necháme.",
    ids: s("P5_G03_16 P5_G03_18 P5_G07_33 P5_POC_20 P5_POC_30 P5_G03_17 P5_G03_20 P5_G03_21 P5_VIC_08 P5_VIC_22") },
  { t: 5, k: "Porovnávání zlomků", proc: "Který zlomek je větší se v osmi testech neptá. Tři úlohy na představu dílků necháme.", ids: s("P5_ZLO_10 P5_ZLO_38") },
];
/** Přidat: [třída, co, dnes (počítá build), kolik, jak vypadá v testu] */
export const PRIDAT = [
  { t: 9, k: "Úpravy výrazů", kolik: 30, proc: "Závorky, umocnění dvojčlenu, vytýkání. V každém testu 3 příklady za 4 body." },
  { t: 9, k: "Konstrukce", kolik: 20, proc: "Dvě v každém testu, 5–6 bodů. Zadané body a přímky, najdi všechna řešení." },
  { t: 9, k: "Výraz s proměnnou ve slovní úloze", kolik: 15, proc: "„Délku označíme x, vyjádři výrazem…“ a pak dopočítej. V 5 ze 6 testů." },
  { t: 9, k: "Procenta jako přiřazování A–F", kolik: 15, proc: "Úloha 15 v každém testu, 6 bodů – nejvíc z celého testu." },
  { t: 9, k: "Grafy a tabulky s tvrzeními ANO/NE", kolik: 15, proc: "Úloha 11, 4 body. V 5 ze 6 testů graf nebo diagram." },
  { t: 9, k: "Obrázkové řady a pravidla se třemi otázkami", kolik: 15, proc: "Úloha 16 v každém testu, 4 body." },
  { t: 9, k: "Tělesa bez válce", kolik: 15, proc: "Slepené kvádry, vyříznuté krychličky, hranoly, povrch a objem." },
  { t: 9, k: "Zlomky s druhou mocninou a odmocninou", kolik: 10, proc: "Tam mocniny do testu patří: uvnitř delšího výpočtu." },
  { t: 5, k: "Obvod, skládání obrazců a čtvercová síť", kolik: 25, proc: "Přeskládej trojúhelníky, o kolik se liší obvody. Průměrně 9 bodů z 50." },
  { t: 5, k: "Rýsování", kolik: 20, proc: "Dvě úlohy v každém testu, 5–6 bodů." },
  { t: 5, k: "Logika a úvaha", kolik: 20, proc: "Číslice místo písmen, kdo kde bydlí, kolik možností. Nová dovednost." },
  { t: 5, k: "Vzory, řady a pravidla hry", kolik: 15, proc: "Úloha 14: rostoucí obrazce, výměny, žetony." },
  { t: 5, k: "Tabulky a diagramy s chybějícím číslem", kolik: 10, proc: "Součtové a násobicí tabulky, výpočty po šipkách." },
];
