// Úlohy 9. třídy s odpovědí slovy nebo se dvěma údaji: návrh jednoznačného zadání a formátu odpovědi (leden 2027).
// Spuštění: node scripts/uprav-odpovedi-2027-01.mjs          … jen kontrola, vypíše chyby a souhrn
//           node scripts/uprav-odpovedi-2027-01.mjs zapis    … zapíše do databáze a nápověd (až po schválení)
// Úlohy ze skupiny MIMO se do mimo-trenink.ts dopisují ručně.
import fs from "node:fs";

const zdroje = ["databaze.json", "cermat-200.json", "doplnky-uhly-souhrnne.json"].map((f) => ({ f: `src/data/${f}`, db: JSON.parse(fs.readFileSync(`src/data/${f}`, "utf8")) }));
const podle = new Map(zdroje.flatMap(({ db }) => db.examples.map((e) => [e.id, e])));
export const navrh = new Map(); let chyb = 0;
const zle = (id, co) => { chyb++; console.log("CHYBA", id, co); };
const pridej = (id, zmena, svit) => { if (!podle.has(id)) return zle(id, "není v databázi"); if (navrh.has(id)) zle(id, "dvakrát"); navrh.set(id, { ...zmena, ...(svit ? { svit } : {}) }); };
/** Políčka: [otázka, výsledek, jednotka?] */
const P = (id, zadani, casti, kroky, svit) => pridej(id, { typ: "policka", zadani, casti, kroky }, svit);
/** Jedno číslo (nebo čas, poměr) */
const C = (id, zadani, odpoved, kroky, svit) => pridej(id, { typ: "cislo", zadani, odpoved, kroky }, svit);
/** Nabídka možností */
const M = (id, zadani, spravne, spatne, kroky, svit) => pridej(id, { typ: "nabidka", zadani, spravne, spatne, kroky }, svit);
/** ANO / NE: [tvrzení, pravda] */
const T = (id, zadani, tvrzeni, kroky, svit) => pridej(id, { typ: "anone", zadani, tvrzeni, kroky }, svit);
const VEN = (id, duvod) => pridej(id, { typ: "mimo", duvod });
const NIC = (id, duvod) => pridej(id, { typ: "beze", duvod });

/** Uložená podoba úlohy před úpravou. */
export const puvodni = (id) => podle.get(id);

// ── Soustavy: řešení se ověří dosazením do rovnic ──
const SOU = (id, r, rovnice) => { for (const f of rovnice) if (Math.abs(f(...r)) > 1e-9) zle(id, "řešení nevyhovuje rovnici"); P(id, null, r.map((v, i) => [`Kolik je ${"xyz"[i]}?`, String(v)])); };
SOU("ROV_026", [3, 2], [(x, y) => x + y - 5, (x, y) => x - y - 1]);
SOU("ROV_027", [3, 1], [(x, y) => 2 * x + y - 7, (x, y) => x - y - 2]);
SOU("ROV_028", [4, 2], [(x, y) => x + 2 * y - 8, (x, y) => x - y - 2]);
SOU("ROV_029", [3, 2], [(x, y) => 3 * x + y - 11, (x, y) => x + y - 5]);
SOU("ROV_030", [5, 5], [(x, y) => x + y - 10, (x, y) => 2 * x + y - 15]);
SOU("ROV_031", [3, 2], [(x, y) => 2 * x + 3 * y - 12, (x, y) => x + y - 5]);
SOU("ROV_032", [2, 1], [(x, y) => x - 2 * y, (x, y) => 3 * x + y - 7]);
SOU("ROV_033", [1, 2], [(x, y) => 4 * x + 3 * y - 10, (x, y) => 2 * x - y]);
SOU("ROV_047", [3, 2], [(x, y) => 2 * x + 5 * y - 16, (x, y) => 3 * x - 2 * y - 5]);
SOU("ROV_048", [0, 12], [(x, y) => x / 2 + y / 3 - 4, (x, y) => x / 3 + y / 4 - 3]);
SOU("ROV_053", [1, 3, 2], [(x, y, z) => x + y + z - 6, (x, y) => x + y - 4, (x, y, z) => y + z - 5]);
SOU("ROV_056", [5, 4], [(x, y) => 3 * x - 2 * y - 7, (x, y) => 5 * x + 3 * y - 37]);
SOU("ROV_060", [6, 3], [(x, y) => x - 2 * y, (x, y) => 3 * x - y - 15]);
SOU("ROV_066", [4, 3], [(x, y) => 2 * x + y - 11, (x, y) => x + 2 * y - 10]);
SOU("G05_58", [4, 3], [(x, y) => x + y - 7, (x, y) => x - y - 1]);
SOU("G05_59", [5, 3], [(x, y) => y - 3, (x, y) => 2 * x + y - 13]);
SOU("t05_12", [7, 3], [(x, y) => x + y - 10, (x, y) => x - y - 4]);
SOU("t05_13", [2, 3], [(x, y) => 2 * x + y - 7, (x, y) => x + 2 * y - 8]);
SOU("t05_17", [3, 4], [(x, y) => 3 * x - y - 5, (x, y) => 2 * x + 3 * y - 18]);

// ── Výrazy: nabídka, správná možnost se rovná zadání a žádná jiná ne (dosazení čísel) ──
const V = (id, spravne, spatne) => M(id, null, `$${spravne}$`, spatne.map((s) => `$${s}$`));
V("SES_VYR_01", "10x - 5", ["10x + 5", "5x", "21x - 5", "4x - 5"]);
V("SES_VYR_02", "6a - 3", ["6a + 3", "6a - 15", "2a - 3", "3a"]);
V("SES_VYR_03", "7x - 15", ["7x - 5", "7x + 15", "6x - 15", "5x - 15"]);
V("SES_VYR_04", "13 - 2y", ["-3 - 2y", "1 - 2y", "3y - 12", "13 + 2y"]);
V("SES_VYR_05", "6(m + 2)", ["6(m + 12)", "6(m + 6)", "6m(1 + 2)", "2(3m + 12)"]);
V("SES_VYR_06", "2p + 7", ["2p + 1", "2p + 3", "14p + 7", "2p - 7"]);
V("SES_VYR_07", "6x - 22", ["6x - 2", "6x - 7", "10x - 22", "6x + 22"]);
V("SES_VYR_08", "3a^{2} - 8a + 2", ["3a^{2} - 4a + 2", "3a^{2} - 3a", "3a^{2} + 8a + 2", "3a^{2} - 7a + 2"]);
V("SES_VYR_09", "3k(3k - 2)", ["3k(3k - 6)", "3k(6k - 3)", "3(3k - 2)", "9k(k - 6)"]);
V("SES_VYR_10", "x^{2} - 3x - 3", ["x^{2} + 5x - 3", "x^{2} - 5x - 3", "x^{2} - 3x + 3", "3x^{2} - 3x - 3"]);
V("SES_VYR_12", "7y^{2} - 11y + 1", ["7y^{2} - 5y + 1", "7y^{2} - 5y - 1", "7y^{2} - y + 1", "7y^{2} + 5y + 1"]);
V("SES_VYR_13", "-x + 2", ["-2x^{2} - x + 2", "-x - 2", "x + 2", "-3x + 2"]);
V("SES_VYR_16", "\\frac{1}{5}x + 1", ["\\frac{1}{5}x - 2", "\\frac{1}{5}x - 1", "\\frac{1}{5}x + 2", "x + 1"]);
V("SES_VYR_17", "\\frac{1}{3}(-11a^{2} - 63a + 30)", ["\\frac{1}{3}(-11a^{2} + 63a + 30)", "\\frac{1}{3}(-11a^{2} - 7a + 10)", "\\frac{1}{3}(25a^{2} - 63a + 30)", "\\frac{1}{3}(-11a^{2} - 63a - 30)"]);
V("G05_42", "3x + 10", ["7x + 10", "3x - 4", "13x", "3x + 4"]);
V("G05_43", "4x + 8", ["4x + 2", "4x + 6", "8x", "x + 8"]);
V("G05_44", "3(2x + 3)", ["3(2x + 9)", "3(3x + 6)", "6(x + 3)", "3(2x + 6)"]);
V("G05_46", "4x + 5", ["4x - 11", "4x - 5", "4x - 9", "8x + 5"]);

// ── Slovní úlohy a geometrie: každé číslo má svoje políčko ──
P("ROV_038", "Součet dvou po sobě jdoucích celých čísel je 25. Která čísla to jsou?", [["Menší číslo", "12"], ["Větší číslo", "13"]], ["Menší číslo označíme x, větší je x + 1: x + (x + 1) = 25.", "2x = 24, takže x = 12.", "Čísla jsou 12 a 13. Zkouška: 12 + 13 = 25."]);
P("ROV_039", "Obdélník má obvod 32 cm. Jeho délka je o 4 cm větší než šířka. Jaké má rozměry?", [["Délka", "10", "cm"], ["Šířka", "6", "cm"]]);
P("ROV_041", "Dvě čísla mají součet 20 a rozdíl 6. Která čísla to jsou?", [["Větší číslo", "13"], ["Menší číslo", "7"]]);
P("ROV_049", "Otec je nyní 4× starší než syn. Za 6 let bude 2× starší než syn. Kolik let je každému z nich teď?", [["Věk syna", "3", "let"], ["Věk otce", "12", "let"]], ["Věk syna označíme s, otci je 4s. Za 6 let: 4s + 6 = 2 · (s + 6).", "4s + 6 = 2s + 12, takže 2s = 6 a s = 3.", "Synovi jsou 3 roky a otci 4 · 3 = 12 let. Zkouška za 6 let: 18 = 2 · 9."]);
C("ROV_050", "Cyklista A jede rychlostí 18 km/h. O 30 minut později vyjede za ním cyklista B rychlostí 24 km/h. Za kolik hodin od výjezdu cyklisty A ho dohoní?", "2 hodiny");
P("ROV_054", "Součet tří po sobě jdoucích lichých čísel je 51. Která čísla to jsou?", [["Nejmenší číslo", "15"], ["Prostřední číslo", "17"], ["Největší číslo", "19"]], ["Nejmenší číslo označíme n, další jsou n + 2 a n + 4.", "n + (n + 2) + (n + 4) = 51, tedy 3n + 6 = 51 a n = 15.", "Čísla jsou 15, 17 a 19. Zkouška: 15 + 17 + 19 = 51."]);
P("SLO_009", "Vlak A jede 60 km/h a vlak B 90 km/h. Vyjedou zároveň proti sobě z míst vzdálených 300 km.", [["Za kolik hodin se setkají?", "2", "h"], ["Jak daleko od místa výjezdu vlaku A se setkají?", "120", "km"]]);
C("SLO_012", "A zvládne práci za 4 h, B za 6 h. Kolik minut jim bude práce trvat, když budou pracovat spolu?", "144 minut", ["A udělá za hodinu 1/4 práce, B udělá 1/6 práce.", "Spolu za hodinu udělají 1/4 + 1/6 = 3/12 + 2/12 = 5/12 práce.", "Celá práce trvá 12/5 = 2,4 hodiny. To je 2,4 · 60 = 144 minut, tedy 2 h 24 min."]);
P("SLO_018", "Mícháme čaj za 120 Kč/100g a za 80 Kč/100g. Chceme získat 200g za 95 Kč/100g. Kolik gramů každého čaje potřebujeme?", [["Dražší čaj", "75", "g"], ["Levnější čaj", "125", "g"]], ["Cena směsi je 2 · 95 = 190 Kč. Dražšího čaje bude x gramů, levnějšího 200 − x gramů.", "Gram dražšího stojí 1,20 Kč, gram levnějšího 0,80 Kč: 1,2x + 0,8 · (200 − x) = 190.", "0,4x + 160 = 190, takže 0,4x = 30 a x = 75. Dražšího čaje je 75 g a levnějšího 200 − 75 = 125 g."], ["120 Kč/100g", "80 Kč/100g", "200g za 95 Kč/100g"]);
P("SLO_019", "Jedna slitina obsahuje 20 % mědi, druhá 80 % mědi. Slitím obou chceme získat 100 g slitiny, ve které je 50 % mědi. Kolik gramů každé slitiny potřebujeme?", [["Slitina s 20 % mědi", "50", "g"], ["Slitina s 80 % mědi", "50", "g"]], ["První slitiny vezmeme x gramů, druhé 100 − x gramů. Mědi má být 50 g.", "0,2x + 0,8 · (100 − x) = 50, tedy 80 − 0,6x = 50.", "0,6x = 30 a x = 50. Potřebujeme 50 g první a 50 g druhé slitiny."], ["20 % mědi", "80 % mědi", "50 % mědi"]);
P("SLO_021", "Otec je 4× starší než syn. Za 5 let bude 3× starší než syn. Kolik let je každému z nich teď?", [["Věk syna", "10", "let"], ["Věk otce", "40", "let"]]);
C("SLO_033", "Čerpadlo A plní bazén za 6 h, čerpadlo B za 4 h. Za kolik minut společné práce bude bazén plný ze 3/4?", "108 minut", ["Obě čerpadla za hodinu naplní 1/6 + 1/4 = 5/12 bazénu.", "Tři čtvrtiny bazénu trvají 3/4 : 5/12 = 9/5 hodiny, to je 1,8 hodiny.", "1,8 · 60 = 108 minut, tedy 1 h 48 min."]);
P("SLO_045", "Pavel je 2× starší než Tomáš. Za 4 roky bude Pavel o 8 let starší než Tomáš. Kolik let je každému z nich teď?", [["Věk Tomáše", "8", "let"], ["Věk Pavla", "16", "let"]], ["Věkový rozdíl se nemění: Pavel je i dnes o 8 let starší.", "Tomášovi je t let, Pavlovi 2t let: 2t − t = 8, takže t = 8.", "Tomášovi je 8 let a Pavlovi 2 · 8 = 16 let."]);
P("SLO_062", "Součin dvou po sobě jdoucích přirozených čísel je 72. Která čísla to jsou?", [["Menší číslo", "8"], ["Větší číslo", "9"]], ["Hledáme dvě sousední čísla, jejichž součin je 72. Každé z nich je blízko odmocniny ze 72, tedy mezi 8 a 9.", "Vyzkoušíme: 7 · 8 = 56 je málo, 9 · 10 = 90 je moc.", "8 · 9 = 72, čísla jsou 8 a 9."]);
P("SLO_063", "Obdélník má obsah 60 cm². Jeho délka je o 7 cm větší než šířka. Jaké má rozměry?", [["Šířka", "5", "cm"], ["Délka", "12", "cm"]], ["Hledáme dvě čísla se součinem 60, která se liší o 7.", "Dvojice se součinem 60: 1 a 60, 2 a 30, 3 a 20, 4 a 15, 5 a 12, 6 a 10.", "O 7 se liší 5 a 12. Šířka je 5 cm a délka 12 cm."]);
C("SLO_074", "Otec má dnes 42 let a syn 12 let. Za kolik let bude otec 3× starší než syn?", "3 roky", null, ["42 let", "12 let", "3× starší"]);
P("SLO_079", "Tři čísla jsou v poměru 2:3:5 a mají součet 80. Která čísla to jsou?", [["Nejmenší číslo", "16"], ["Prostřední číslo", "24"], ["Největší číslo", "40"]], ["Poměr má 2 + 3 + 5 = 10 dílů, jeden díl je 80 : 10 = 8.", "Nejmenší číslo je 2 · 8 = 16, prostřední 3 · 8 = 24 a největší 5 · 8 = 40.", "Zkouška: 16 + 24 + 40 = 80."]);
T("GEO_023", "Rozhodni, zda je trojúhelník s danými délkami stran pravoúhlý.", [["6 cm, 8 cm, 10 cm", 6 ** 2 + 8 ** 2 === 10 ** 2], ["4 cm, 5 cm, 6 cm", 4 ** 2 + 5 ** 2 === 6 ** 2], ["9 cm, 12 cm, 15 cm", 9 ** 2 + 12 ** 2 === 15 ** 2]], ["6² + 8² = 36 + 64 = 100 a 10² = 100. První trojúhelník je pravoúhlý.", "4² + 5² = 16 + 25 = 41, ale 6² = 36. Druhý trojúhelník pravoúhlý není.", "9² + 12² = 81 + 144 = 225 a 15² = 225. Třetí trojúhelník je pravoúhlý."], ["délkami stran"]);
T("GEO_024", "Rozhodni, zda je trojúhelník s danými délkami stran pravoúhlý.", [["5 cm, 7 cm, 8 cm", 5 ** 2 + 7 ** 2 === 8 ** 2], ["7 cm, 24 cm, 25 cm", 7 ** 2 + 24 ** 2 === 25 ** 2], ["10 cm, 24 cm, 25 cm", 10 ** 2 + 24 ** 2 === 25 ** 2]], ["5² + 7² = 25 + 49 = 74, ale 8² = 64. První trojúhelník pravoúhlý není.", "7² + 24² = 49 + 576 = 625 a 25² = 625. Druhý trojúhelník je pravoúhlý.", "10² + 24² = 100 + 576 = 676, ale 25² = 625. Třetí trojúhelník pravoúhlý není."], ["délkami stran"]);
M("GEO_047", "Trojúhelník má strany dlouhé 3 cm, 4 cm a 5 cm. Jaký je to trojúhelník?", "pravoúhlý", ["ostroúhlý", "tupoúhlý", "rovnoramenný", "rovnostranný"], ["Porovnáme druhou mocninu nejdelší strany se součtem druhých mocnin zbylých stran.", "3² + 4² = 9 + 16 = 25 a 5² = 25.", "Obě hodnoty se rovnají, trojúhelník je tedy pravoúhlý."], ["3 cm, 4 cm a 5 cm"]);
P("GEO_051", "Obdélník má úhlopříčku dlouhou 13 cm a jednu stranu 5 cm.", [["Jak dlouhá je druhá strana?", "12", "cm"], ["Jaký je obsah obdélníku?", "60", "cm²"]], null, ["úhlopříčku dlouhou 13 cm", "jednu stranu 5 cm"]);
P("GEO_062", "Odvěsny pravoúhlého trojúhelníku jsou v poměru 3:4. Přepona je 15 cm. Jak dlouhé jsou odvěsny?", [["Kratší odvěsna", "9", "cm"], ["Delší odvěsna", "12", "cm"]]);
M("GEO_063", "Čtverec a kruh mají stejný obvod 40 cm. Který z nich má větší obsah a asi o kolik? Počítej s π ≈ 3,14.", "kruh, asi o 27 cm²", ["kruh, asi o 57 cm²", "čtverec, asi o 27 cm²", "čtverec, asi o 57 cm²", "oba mají stejný obsah"], ["Čtverec má stranu 40 : 4 = 10 cm a obsah 10 · 10 = 100 cm².", "Kruh má poloměr 40 : 6,28 ≈ 6,37 cm a obsah 3,14 · 6,37 · 6,37 ≈ 127 cm².", "Větší obsah má kruh, asi o 127 − 100 = 27 cm²."]);
P("GEO_065", "Úhly trojúhelníku jsou v poměru 1:2:3. Jak velké jsou?", [["Nejmenší úhel", "30", "°"], ["Prostřední úhel", "60", "°"], ["Největší úhel", "90", "°"]], ["Součet úhlů trojúhelníku je 180°. Poměr má 1 + 2 + 3 = 6 dílů.", "Jeden díl je 180 : 6 = 30, nejmenší úhel má tedy 30°.", "Další úhly jsou 2 · 30 = 60 a 3 · 30 = 90 stupňů. Trojúhelník je pravoúhlý."]);
P("KOM_026", "Jeden zlomek je o 1/4 větší než druhý. Jejich součet je 3/2. Které zlomky to jsou?", [["Větší zlomek", "7/8"], ["Menší zlomek", "5/8"]], ["Menší zlomek označíme y, větší je y + 1/4: 2y + 1/4 = 3/2.", "2y = 3/2 − 1/4 = 5/4, takže y = 5/8.", "Větší zlomek je 5/8 + 1/4 = 5/8 + 2/8 = 7/8."]);
M("KOM_037", "Čtverec a rovnostranný trojúhelník mají stejný obvod 24 cm. Který z nich má větší obsah a asi o kolik?", "čtverec, asi o 8 cm²", ["čtverec, asi o 20 cm²", "trojúhelník, asi o 8 cm²", "trojúhelník, asi o 20 cm²", "oba mají stejný obsah"], ["Čtverec má stranu 24 : 4 = 6 cm a obsah 6 · 6 = 36 cm².", "Trojúhelník má stranu 24 : 3 = 8 cm. Výška podle Pythagorovy věty: 8² − 4² = 64 − 16 = 48, výška je asi 6,9 cm.", "Obsah trojúhelníku je asi 8 · 6,9 : 2 = 27,6 cm². Čtverec má větší obsah, asi o 8 cm²."]);
P("KOM_054", "Dvě kladná čísla jsou v poměru 3:5 a jejich součin je 135. Která čísla to jsou?", [["Menší číslo", "9"], ["Větší číslo", "15"]], ["Čísla zapíšeme jako 3k a 5k. Jejich součin je 15k² = 135.", "k² = 135 : 15 = 9, takže k = 3.", "Čísla jsou 3 · 3 = 9 a 5 · 3 = 15."]);
P("t01_01", "Rozděl číslo 90 v poměru 2 : 3.", [["Menší část", "36"], ["Větší část", "54"]]);
P("t01_09", "Plán pokoje má měřítko 1 : 50. Pokoj na plánu má rozměry 6 cm × 4 cm. Jaké jsou skutečné rozměry pokoje?", [["Délka", "3", "m"], ["Šířka", "2", "m"]]);
P("t01_11", "Rozděl 360 Kč mezi Adama, Bořka a Cecílii v poměru 2 : 3 : 4.", [["Kolik dostane Adam?", "80", "Kč"], ["Kolik dostane Bořek?", "120", "Kč"], ["Kolik dostane Cecílie?", "160", "Kč"]]);
P("t01_14", "Poměr délky a šířky obdélníku je 5 : 3 a obvod je 80 cm. Urči rozměry obdélníku.", [["Délka", "25", "cm"], ["Šířka", "15", "cm"]]);
C("t01_18", "Pavel, Radek a Simona investovali do firmy v poměru 3 : 5 : 7. Firma vydělala 180 000 Kč a zisk si rozdělí ve stejném poměru. O kolik korun dostane Pavel méně než Simona?", "48 000 Kč");
P("t06_01", "Čtverec má stranu 9 cm. Vypočítej jeho obvod a obsah.", [["Obvod", "36", "cm"], ["Obsah", "81", "cm²"]], null, ["stranu 9 cm", "obvod a obsah"]);
P("t06_17", "Obdélník má obvod 60 cm a jeho délka je 1,5krát větší než šířka. Urči jeho rozměry.", [["Délka", "18", "cm"], ["Šířka", "12", "cm"]]);
P("t06_18", "Zahrada má tvar písmene L: z velkého obdélníku 15 × 8 m je v rohu odebraný obdélník 5 × 4 m. Vypočítej obvod a obsah zahrady.", [["Obvod", "46", "m"], ["Obsah", "100", "m²"]], ["Velký obdélník má 15 · 8 = 120 m², odebraný 5 · 4 = 20 m². Zbývá 120 − 20 = 100 m².", "Odebráním rohu se obvod nezmění, strany se jen posunou dovnitř.", "Obvod je stejný jako u velkého obdélníku: 2 · 23 = 46 m, protože 15 + 8 = 23."]);
P("t07_03", "Krychle má stranu 4 cm. Vypočítej její objem a povrch.", [["Objem", "64", "cm³"], ["Povrch", "96", "cm²"]], null, ["stranu 4 cm", "objem a povrch"]);
P("SOU_L1_02", "Obdélník má rozměry 6 cm a 4 cm. Vypočítej jeho obvod a obsah.", [["Obvod", "20", "cm"], ["Obsah", "24", "cm²"]]);
C("t08_02", "Vzdálenost dvou měst je 120 km. Auto jede rychlostí 80 km/h. Za kolik hodin dojede? (Zapiš desetinným číslem.)", "1,5 hodiny", ["Čas je dráha dělená rychlostí: 120 : 80 = 1,5.", "Auto dojede za 1,5 hodiny, to je 1 hodina a 30 minut."]);
C("t08_06", "Dva chodci vyrazí vstříc sobě ze vzdálenosti 24 km. Jeden jde 4 km/h, druhý 2 km/h. Za kolik hodin se setkají?", "4 hodiny");
C("t08_08", "Jedním kohoutkem se nádrž naplní za 4 hodiny, druhým za 3 hodiny. V jakém poměru jsou výkony prvního a druhého kohoutku?", "3 : 4", ["První kohoutek naplní za hodinu 1/4 nádrže, druhý 1/3 nádrže.", "Zlomky převedeme na společného jmenovatele: 3/12 a 4/12.", "Výkony jsou v poměru 3 : 4. Pomalejší kohoutek má menší výkon."]);
C("t08_09", "Chodec vyjde v 8:00 rychlostí 5 km/h. O hodinu později vyjede cyklista rychlostí 15 km/h týmž směrem. V kolik hodin cyklista chodce dohoní?", "9:30");
P("t08_11", "Vlak A jede 80 km/h, vlak B jede 60 km/h proti němu. Vyjedou zároveň z míst vzdálených 350 km.", [["Za kolik hodin se setkají?", "2,5", "h"], ["Jak daleko od místa výjezdu vlaku A se setkají?", "200", "km"]], ["Vlaky se k sobě blíží rychlostí 80 + 60 = 140 km/h.", "Setkají se za 350 : 140 = 2,5 h.", "Vlak A ujede 80 · 2,5 = 200 km."]);
C("t08_15", podle.get("t08_15")?.zadani, "12 hodin");
P("t08_18", "Dva chodci vyjdou ze stejného místa opačnými směry. Jeden jde 5 km/h, druhý 3 km/h. Časem budou od sebe 32 km.", [["Za kolik hodin to bude?", "4", "h"], ["Kolik kilometrů ujde rychlejší chodec?", "20", "km"], ["Kolik kilometrů ujde pomalejší chodec?", "12", "km"]]);
P("t09_01", "Dvě přímky se kříží. Jeden z úhlů je 65°. Jak velký je k němu úhel vrcholový a jak velký vedlejší?", [["Vrcholový úhel", "65", "°"], ["Vedlejší úhel", "115", "°"]], null, ["65°", "vrcholový", "vedlejší"]);
P("t09_11", "Rovnoběžník má jeden úhel 70°. Jak velké jsou ostatní úhly?", [["Protější úhel", "70", "°"], ["Každý ze sousedních úhlů", "110", "°"]]);
P("t09_12", "Přímky p ∥ q protíná příčka. Jeden z úhlů u přímky p měří 112°.", [["Jak velký je jeho vedlejší úhel?", "68", "°"], ["Jak velký je souhlasný úhel u přímky q?", "112", "°"], ["Kolik z osmi vzniklých úhlů je ostrých?", "4"]], ["Vedlejší úhly mají součet 180 stupňů: 180 − 112 = 68.", "Souhlasné úhly u rovnoběžek jsou stejně velké, u přímky q je tedy také úhel 112°.", "U každého průsečíku jsou dva úhly 112° a dva úhly 68°. Ostré jsou ty po 68°, celkem 2 · 2 = 4."]);
P("t09_14", "Kosočtverec má jeden úhel 54°. Jak velké jsou ostatní úhly?", [["Protější úhel", "54", "°"], ["Každý ze sousedních úhlů", "126", "°"]]);
P("t09_15", "Přímky p ∥ q. Příčka t svírá s p úhel (3x + 10)° a s q úhel (5x − 20)°. Tyto úhly jsou střídavé.", [["Kolik je x?", "15"], ["Jak velké jsou oba úhly?", "55", "°"]]);
C("t10_08", "Čísla 1 až 100 jsou napsaná za sebou: 12345678910111213… Jaká číslice je na 15. místě?", "2");

// ── Slovní závěr: nabídka ──
M("ZLO_065", null, "$\\frac{2}{3} < \\frac{7}{10} < \\frac{3}{4}$", ["$\\frac{3}{4} < \\frac{7}{10} < \\frac{2}{3}$", "$\\frac{7}{10} < \\frac{2}{3} < \\frac{3}{4}$", "$\\frac{2}{3} < \\frac{3}{4} < \\frac{7}{10}$", "$\\frac{7}{10} < \\frac{3}{4} < \\frac{2}{3}$"]);
M("t10_02", "Všichni žáci v kroužku hrají šachy nebo fotbal. Karel nehraje fotbal, ale do kroužku chodí. Co o něm určitě platí?", "Karel hraje šachy.", ["Karel nehraje šachy.", "Karel nehraje šachy ani fotbal.", "Karel hraje šachy i fotbal.", "Nejde to rozhodnout."]);
M("t10_04", null, "Cecil", ["Adam", "Bořek", "Nejde to rozhodnout."]);
M("t10_09", "V obchodě jsou 3 krabice: červená, modrá a zelená. V každé je jiný předmět: kniha, hračka a sešit. Kniha není v červené. Hračka je v modré. Co je v zelené krabici?", "kniha", ["hračka", "sešit", "Nejde to rozhodnout."]);
M("t10_18", "Do cíle doběhlo pět závodníků (A–E). Víme: (1) A skončil před B. (2) C skončil za D. (3) E skončil mezi A a B. (4) D skončil jako první. (5) C skončil poslední. V jakém pořadí doběhli?", "D, A, E, B, C", ["D, B, E, A, C", "D, A, B, E, C", "A, E, B, D, C", "C, B, E, A, D"]);

// ── Beze změny a mimo trénink ──
NIC("GEO_039", "poměr políčko čte spolehlivě"); NIC("t01_05", "poměr políčko čte spolehlivě"); NIC("t01_08", "poměr políčko čte spolehlivě"); NIC("t01_15", "měřítko políčko čte spolehlivě");
VEN("SLO_070", "stejná úloha jako společná práce za 4 a 6 hodin"); VEN("t05_20", "stejná úloha jako tři lichá čísla se součtem 51"); VEN("t09_16", "stejná úloha jako úhly v poměru 1 : 2 : 3");
VEN("KOM_058", "rovnice kružnice je učivo střední školy"); VEN("KOM_060", "kružnice vepsaná s odmocninou ze tří v testech není");

// ── Kontroly ──
const js = (s) => { let t = s.replace(/\$/g, "").replace(/\\left|\\right/g, "").replace(/−/g, "-").replace(/\^\{(\d+)\}/g, "^$1"); for (let i = 0; i < 4; i++) t = t.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))"); return t.replace(/\s+/g, "").replace(/([\dxyampk)])(?=[xyampk(])/g, "$1*").replace(/\^/g, "**").replace(/(\*\*\d+)(?=[xyampk(])/g, "$1*"); };
const hod = (s, v) => Function("x", "y", "a", "m", "p", "k", `return ${js(s)}`)(v, v, v, v, v, v), stejne = (a, b) => [-3, -1.5, 0.5, 2, 7].every((v) => Math.abs(hod(a, v) - hod(b, v)) < 1e-6);
export function nova(id) {
  const s = podle.get(id), n = navrh.get(id); if (!n || n.typ === "mimo" || n.typ === "beze") return null;
  const e = { ...s, zadani: n.zadani ?? s.zadani }, kroky = [...(n.kroky ?? s.reseni_kroky)];
  if (n.typ === "policka") { e.podulohy = n.casti.map(([otazka, odpoved, jednotka]) => ({ otazka, odpoved, ...(jednotka ? { jednotka } : {}) })); e.odpoved = n.casti.map((c) => c[1]).join(" ; "); }
  if (n.typ === "cislo") e.odpoved = n.odpoved;
  if (n.typ === "anone") { e.tvrzeni = n.tvrzeni.map(([text, pravda]) => ({ text, pravda })); e.odpoved = n.tvrzeni.map(([, p]) => (p ? "A" : "N")).join(" ; "); }
  if (n.typ === "nabidka") { const p = [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % (n.spatne.length + 1), m = [...n.spatne]; m.splice(p, 0, n.spravne); e.moznosti = m; e.spravna = p; e.odpoved = n.spravne; kroky[kroky.length - 1] = `${kroky.at(-1).replace(/([^.!])$/, "$1.")} Správně je ${"ABCDE"[p]}).`; }
  e.reseni_kroky = kroky; return e;
}
const soubory = fs.readdirSync("src/data/napovedy").filter((f) => f !== "kresleni.json").map((f) => ({ f: `src/data/napovedy/${f}`, z: JSON.parse(fs.readFileSync(`src/data/napovedy/${f}`, "utf8")) }));
for (const [id, n] of navrh) {
  const e = nova(id); if (!e) continue; const text = e.reseni_kroky.join(" ");
  if (n.typ === "policka") for (const [o, v] of n.casti) if (!new RegExp(`(^|[^\\d,])${v.replace("/", "\\/")}(?![\\d]|,\\d)`).test(text.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "$1/$2"))) zle(id, `v postupu není výsledek „${o}“ ${v}`);
  if (n.typ === "nabidka" && new Set(e.moznosti).size !== e.moznosti.length) zle(id, "možnosti se opakují");
  if (n.typ === "nabidka" && e.tema === "vyrazy") { const vz = e.zadani.match(/\$(.+)\$/)[1]; if (!stejne(vz, e.odpoved)) zle(id, "správná možnost se nerovná zadání"); for (const m of n.spatne) if (stejne(vz, m)) zle(id, `chybná možnost ${m} je také správně`); }
  if (n.kroky) for (const m of text.matchAll(/((?:\d[\d ]*(?:,\d+)?)(?: [+−·:] \d[\d ]*(?:,\d+)?)+) = (−?\d[\d ]*(?:,\d+)?)(?![\d/])/g)) { if (/\/\s*$/.test(text.slice(0, m.index))) continue; const c = (s) => s.replace(/(\d) (?=\d)/g, "$1").replace(/,/g, ".").replace(/−/g, "-").replace(/·/g, "*").replace(/:/g, "/"), v = Function(`return ${c(m[1])}`)(); if (Math.abs(v - Number(c(m[2]))) > 1e-6) zle(id, `v postupu ${m[0]} (je ${v})`); }
  const z = soubory.find((s) => s.z[id]); if (!z) continue; const h = z.z[id];
  if (n.svit) h.svit = n.svit; for (const s of h.svit ?? []) if (!e.zadani.includes(s)) zle(id, `nápověda rozsvěcí „${s}“, v novém zadání to není`);
  if (h.zkus && h.zkus.moznosti[h.zkus.spravna].replace(/\s/g, "") === e.odpoved.replace(/\s/g, "")) zle(id, "Zkus sám má stejný výsledek");
}
const pocet = {}; for (const n of navrh.values()) pocet[n.typ] = (pocet[n.typ] ?? 0) + 1;
if (process.argv[1]?.endsWith("uprav-odpovedi-2027-01.mjs")) {
  console.log(navrh.size, "úloh", pocet, chyb ? `${chyb} chyb` : "bez chyb");
  if (chyb) process.exit(1);
  if (process.argv[2] === "zapis") {
    for (const { f, db } of zdroje) { db.examples = db.examples.map((e) => nova(e.id) ?? e); fs.writeFileSync(f, JSON.stringify(db, null, 2)); }
    for (const s of soubory) fs.writeFileSync(s.f, JSON.stringify(s.z, null, 1) + "\n");
    console.log("zapsáno");
  }
}
