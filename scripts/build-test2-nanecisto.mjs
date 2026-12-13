// Úlohy z 2. testu nanečisto (Karel 13. 12. 2026: „zanes úlohy z nich do obsahu“), 9. i 5. třída.
// Zadání je z testu, u každé úlohy se výsledek v tomto skriptu nezávisle přepočítá a obrázek se kreslí ze souřadnic
// (scripts/build-test2-obrazky.mjs). Spuštění: node scripts/build-test2-nanecisto.mjs → přepíše TN2_* v databaze.json,
// P5_TN2_* v databaze-5.json, nápovědy k úlohám 9. třídy a obrázky v public/obrazky/test2.
import fs from "node:fs";
import { obrazky, cest, obrazekChyby, rad } from "./build-test2-obrazky.mjs";
const { checkAnswer } = await import("../src/lib/normalize.ts");

let chyb = obrazekChyby();
const ok = (n, p) => { if (!p) { chyb++; console.log("CHYBA:", n); } };
const bl = (a, b) => Math.abs(a - b) < 1e-9;
const r2 = (x) => Math.round(x * 100) / 100;
const vzd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pr = (a, b) => [a[0] + b[0], a[1] + b[1]], od = (a, b) => [a[0] - b[0], a[1] - b[1]];
/** Zlomky bez zaokrouhlování. */
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const F = (a, b = 1) => { const g = gcd(a, b) * Math.sign(b); return [a / g, b / g]; };
const plus = (p, q) => F(p[0] * q[1] + q[0] * p[1], p[1] * q[1]);
const minus = (p, q) => plus(p, [-q[0], q[1]]);
const krat = (p, q) => F(p[0] * q[0], p[1] * q[1]);
const deleno = (p, q) => krat(p, [q[1], q[0]]);

const L = ["A", "B", "C", "D", "E", "F"];
const A = (moznosti, spravna) => ({ moznosti, spravna, odpoved: moznosti[spravna] });
const pri = (nabidka, polozky) => ({ prirazeni: { nabidka, polozky: polozky.map(([text, spravna]) => ({ text, spravna })) }, odpoved: polozky.map(([, s], i) => `${i + 1}–${L[s]}`).join(" ; ") });
const podu = (a) => ({ podulohy: a.map(([otazka, odpoved, jednotka]) => ({ otazka, odpoved, jednotka })), odpoved: a.map((x) => x[1]).join(" ; ") });
const U9 = [], U5 = [], NAP = {};
const uloha = (kam, pref) => (tema, podtema, obtiznost, zadani, zbytek, reseni_kroky, cas_sekund, napoveda) => {
  const id = `${pref}${String(kam.length + 1).padStart(2, "0")}`;
  const { odpoved, ...ost } = zbytek;
  kam.push({ id, tema, podtema, obtiznost, dovednost: "testove", ...ost, zadani, odpoved, reseni_kroky, cas_sekund, sm2_interval: 1 });
  if (napoveda) (NAP[tema] ??= {})[id] = napoveda;
};
const d = uloha(U9, "TN2_"), p = uloha(U5, "P5_TN2_");
const zk = (otazka, moznosti, spravna, dobre, chyba) => ({ otazka, moznosti, spravna, ok: dobre, chyba });

// ═══ 9. třída ═══
ok("M9 1", bl(2 * 8 - 4, 3 * (8 / 2)));
d("rovnice", "slovni", 2, "Když od dvojnásobku neznámého čísla odečteme číslo 4, dostaneme číslo, které je třikrát větší než polovina neznámého čísla. Urči neznámé číslo.", { odpoved: "8" },
  ["Neznámé číslo označíme x. Dvojnásobek zmenšený o 4 je 2x − 4, trojnásobek poloviny je 3 · x/2.", "Sestavíme rovnici: 2x − 4 = 3 · x/2. Vynásobíme dvěma: 4x − 8 = 3x.", "Převedeme: x = 8. Zkouška: 2 · 8 − 4 = 12 a 3 · 4 = 12."], 150,
  { kam: "Označ číslo x a zapiš zvlášť levou a pravou stranu. Nakonec mezi ně dej rovnítko.", svit: ["od dvojnásobku neznámého čísla odečteme číslo 4", "třikrát větší než polovina"],
    zkus: zk("Číslo je dvakrát větší než třetina čísla x. Jak ho zapíšeš?", ["2 + x : 3", "2 · x : 3", "x : 3 − 2"], 1, "Ano: třetina je x : 3 a dvakrát větší znamená krát 2.", "„Dvakrát větší“ znamená krát 2, ne plus 2.") });

const v21 = deleno(plus(minus(F(2, 3), F(1)), F(5, 18)), krat(F(7, 6), minus(F(2, 7), F(1, 2))));
ok("M9 2.1", v21.join("/") === "2/9");
d("zlomky", "slozeny_zlomek", 3, "Vypočítej a výsledek zapiš zlomkem v základním tvaru: $\\dfrac{\\left(\\dfrac{2}{3} - 1\\right) + \\dfrac{5}{18}}{1\\dfrac{1}{6} \\cdot \\left(\\dfrac{2}{7} - \\dfrac{1}{2}\\right)}$", { odpoved: "2/9", latex: true },
  ["Čitatel: $\\dfrac{2}{3} - 1 = -\\dfrac{1}{3} = -\\dfrac{6}{18}$, takže $-\\dfrac{6}{18} + \\dfrac{5}{18} = -\\dfrac{1}{18}$.", "Jmenovatel: $1\\dfrac{1}{6} = \\dfrac{7}{6}$ a $\\dfrac{2}{7} - \\dfrac{1}{2} = -\\dfrac{3}{14}$, takže $\\dfrac{7}{6} \\cdot \\left(-\\dfrac{3}{14}\\right) = -\\dfrac{1}{4}$.", "Hlavní zlomková čára znamená dělení: $-\\dfrac{1}{18} : \\left(-\\dfrac{1}{4}\\right) = \\dfrac{1}{18} \\cdot 4 = \\dfrac{4}{18} = \\dfrac{2}{9}$."], 240,
  { kam: "Spočítej zvlášť celý čitatel a zvlášť celý jmenovatel. Smíšené číslo převeď na zlomek.", svit: ["1\\dfrac{1}{6}"],
    zkus: zk("Převeď na zlomek: $2\\dfrac{1}{5}$", ["$\\dfrac{3}{5}$", "$\\dfrac{11}{5}$", "$\\dfrac{21}{5}$"], 1, "Ano: 2 · 5 + 1 = 11 pětin.", "Celá čísla převeď na pětiny: 2 · 5 = 10 pětin, a přičti jednu.") });

const v22 = deleno(plus(krat(F(3, 5), F(5, 3)), F(1)), plus(F(2), deleno(F(5, 6), F(5, 12))));
ok("M9 2.2", v22.join("/") === "1/2" && bl(Math.sqrt(25 / 9), 5 / 3));
d("zlomky", "slozeny_zlomek", 3, "Vypočítej a výsledek zapiš zlomkem v základním tvaru: $\\dfrac{\\dfrac{3}{5} \\cdot \\sqrt{\\dfrac{25}{9}} + 1}{2 + \\dfrac{5}{6} \\mathbin{:} \\dfrac{5}{12}}$", { odpoved: "1/2", latex: true },
  ["Čitatel: $\\sqrt{\\dfrac{25}{9}} = \\dfrac{5}{3}$, takže $\\dfrac{3}{5} \\cdot \\dfrac{5}{3} + 1 = 1 + 1 = 2$.", "Jmenovatel: nejdřív dělení $\\dfrac{5}{6} : \\dfrac{5}{12} = \\dfrac{5}{6} \\cdot \\dfrac{12}{5} = 2$, potom $2 + 2 = 4$.", "Celý zlomek: $2 : 4 = \\dfrac{2}{4} = \\dfrac{1}{2}$."], 210,
  { kam: "Nejdřív odmocni zlomek a ve jmenovateli začni dělením, teprve potom sčítej.", svit: ["\\sqrt{\\dfrac{25}{9}}"],
    zkus: zk("Kolik je $\\sqrt{\\dfrac{49}{4}}$?", ["$\\dfrac{7}{2}$", "$\\dfrac{49}{2}$", "$\\dfrac{7}{4}$"], 0, "Ano: odmocní se čitatel i jmenovatel.", "Odmocni zvlášť čitatel a zvlášť jmenovatel.") });

const stejne = (f, g) => [-3, -1, 0.5, 2, 7].every((x) => [-2, 1, 4].every((y) => bl(f(x, y), g(x, y))));
/** Výběr výrazů: správný se rovná zadání pro všechna zkušební čísla, žádný jiný ne. */
const vyrazy = (n, zad, m, spravna) => { m.forEach(([t, f], i) => ok(`${n}: ${t}`, stejne(zad, f) === (i === spravna))); return A(m.map((x) => x[0]), spravna); };
d("vyrazy", "uprava_vyrazu", 2, "Umocni: (−3n + 4)²", vyrazy("M9 3.1", (n) => (-3 * n + 4) ** 2, [
  ["9n² + 24n + 16", (n) => 9 * n * n + 24 * n + 16], ["9n² + 16", (n) => 9 * n * n + 16], ["9n² − 24n + 16", (n) => 9 * n * n - 24 * n + 16], ["−9n² − 24n + 16", (n) => -9 * n * n - 24 * n + 16], ["9n² − 12n + 16", (n) => 9 * n * n - 12 * n + 16]], 2),
  ["Použijeme vzorec (a + b)² = a² + 2ab + b², kde a = −3n a b = 4.", "a² = (−3n)² = 9n², 2ab = 2 · (−3n) · 4 = −24n, b² = 16.", "(−3n + 4)² = 9n² − 24n + 16. Správně je C)."], 100,
  { kam: "Je to druhá mocnina dvojčlenu. Nezapomeň na prostřední člen a na jeho znaménko.", svit: ["−3n + 4"],
    zkus: zk("Jaký je prostřední člen v (−2n + 5)²?", ["10n", "−20n", "20n"], 1, "Ano: 2 · (−2n) · 5 = −20n.", "Prostřední člen je dvakrát první krát druhý, i se znaménkem.") });
d("vyrazy", "uprava_vyrazu", 2, "Rozlož na součin podle vzorce: 25x² − 9y²", vyrazy("M9 3.2", (x, y) => 25 * x * x - 9 * y * y, [
  ["(5x − 3y)²", (x, y) => (5 * x - 3 * y) ** 2], ["(25x − 9y)(25x + 9y)", (x, y) => (25 * x - 9 * y) * (25 * x + 9 * y)], ["(5x − 9y)(5x + y)", (x, y) => (5 * x - 9 * y) * (5 * x + y)], ["(5x − 3y)(5x + 3y)", (x, y) => (5 * x - 3 * y) * (5 * x + 3 * y)], ["(5x + 3y)²", (x, y) => (5 * x + 3 * y) ** 2]], 3),
  ["Je to rozdíl dvou druhých mocnin: 25x² = (5x)² a 9y² = (3y)².", "Vzorec: a² − b² = (a − b)(a + b), kde a = 5x a b = 3y.", "25x² − 9y² = (5x − 3y)(5x + 3y). Správně je D)."], 90,
  { kam: "Oba členy jsou druhé mocniny a je mezi nimi minus. Najdi vzorec, který tak vypadá.", svit: ["25x² − 9y²"],
    zkus: zk("Rozlož: 4x² − 49", ["(2x − 7)(2x + 7)", "(2x − 7)²", "(4x − 7)(4x + 7)"], 0, "Ano: 4x² = (2x)² a 49 = 7².", "Najdi, čeho je každý člen druhou mocninou, a použij a² − b² = (a − b)(a + b).") });
d("vyrazy", "uprava_vyrazu", 3, "Zjednoduš (výsledek bez závorek): (3x − 4)² − (2x + 1) · (4x − 3)", vyrazy("M9 3.3", (x) => (3 * x - 4) ** 2 - (2 * x + 1) * (4 * x - 3), [
  ["x² − 22x + 19", (x) => x * x - 22 * x + 19], ["x² − 26x + 19", (x) => x * x - 26 * x + 19], ["x² − 22x + 13", (x) => x * x - 22 * x + 13], ["17x² − 26x + 13", (x) => 17 * x * x - 26 * x + 13], ["x² − 2x + 19", (x) => x * x - 2 * x + 19]], 0),
  ["(3x − 4)² = 9x² − 24x + 16.", "(2x + 1)(4x − 3) = 8x² − 6x + 4x − 3 = 8x² − 2x − 3.", "Minus před závorkou změní všechna znaménka: 9x² − 24x + 16 − 8x² + 2x + 3 = x² − 22x + 19. Správně je A)."], 180,
  { kam: "Uprav zvlášť druhou mocninu a zvlášť součin. Součin nech v závorce, než před něj napíšeš minus.", svit: ["(3x − 4)²", "(2x + 1) · (4x − 3)"],
    zkus: zk("Odstraň závorku: 10 − (3x − 2)", ["8 − 3x", "12 − 3x", "12 + 3x"], 1, "Ano: 10 − 3x + 2 = 12 − 3x.", "Minus před závorkou změní znaménko u obou členů.") });

ok("M9 4.1", bl(0.4 * (5 - 2 * 4.2) + 1.2, 0.2 * 4.2 - 1));
d("rovnice", "linearni_se_zavorkou", 3, "Řešte rovnici: $0{,}4 \\cdot (5 - 2x) + 1{,}2 = 0{,}2x - 1$", { odpoved: "4,2", latex: true },
  ["Roznásobíme závorku: $2 - 0{,}8x + 1{,}2 = 0{,}2x - 1$, tedy $3{,}2 - 0{,}8x = 0{,}2x - 1$.", "Členy s $x$ dáme doprava, čísla doleva: $3{,}2 + 1 = 0{,}2x + 0{,}8x$, tedy $4{,}2 = x$.", "Řešení je $x = 4{,}2$. Zkouška: vlevo $0{,}4 \\cdot (-3{,}4) + 1{,}2 = -0{,}16$, vpravo $0{,}84 - 1 = -0{,}16$."], 180,
  { kam: "Nejdřív roznásob závorku. Pokud ti vadí desetinná čísla, vynásob obě strany deseti.", svit: ["0{,}4 \\cdot (5 - 2x)"],
    zkus: zk("Roznásob: $0{,}3 \\cdot (4 - 5x)$", ["$1{,}2 - 5x$", "$1{,}2 - 1{,}5x$", "$12 - 15x$"], 1, "Ano: číslem před závorkou se násobí oba členy.", "Násob 0,3 · 4 i 0,3 · 5x.") });
const rozdil = (x) => (3 * x - 1) / 3 - (2 * x - 3) / 2 - 1 / 6;
ok("M9 4.2 nemá řešení", bl(rozdil(0), rozdil(5)) && !bl(rozdil(0), 0));
d("rovnice", "linearni_se_zlomky", 3, "Řešte rovnici $\\dfrac{3x - 1}{3} - \\dfrac{2x - 3}{2} = \\dfrac{1}{6}$. Které tvrzení je pravdivé?", { ...A(["rovnice má řešení $x = 0$", "rovnice má řešení $x = 1$", "rovnice má nekonečně mnoho řešení", "rovnice nemá řešení", "rovnice má řešení $x = 7$"], 3), latex: true },
  ["Vynásobíme šesti, čitatele dáme do závorek: $2(3x - 1) - 3(2x - 3) = 1$.", "Roznásobíme, pozor na minus: $6x - 2 - 6x + 9 = 1$.", "Neznámá vypadne a zbude $7 = 1$. To neplatí nikdy, rovnice nemá řešení. Správně je D)."], 210,
  { kam: "Vynásob celou rovnici společným jmenovatelem. Sleduj, co se stane s neznámou.", svit: ["\\dfrac{2x - 3}{2}"],
    zkus: zk("Roznásob: $-4(3x - 2)$", ["$-12x - 8$", "$-12x + 8$", "$12x - 8$"], 1, "Ano: minus krát minus je plus.", "Číslem −4 násob oba členy. Minus krát minus je plus.") });

const Zkruh = "Z kruhu o průměru 20 cm vystřihneme obdélník, jehož kratší strana měří 12 cm. Vrcholy obdélníku leží na hranici kruhu (viz obrázek).";
ok("M9 5.1", bl(3.14 * 20, 62.8));
d("geometrie", "rovinne", 2, `${Zkruh} Vypočti obvod kruhu v cm. Pro π použij hodnotu 3,14.`, { image: obrazky.kruh, odpoved: "62,8 cm" },
  ["K obvodu kruhu stačí průměr: d = 20 cm. Strana obdélníku je tu navíc.", "Vzorec: o = π · d.", "o = 3,14 · 20 = 62,8 cm."], 90,
  { kam: "Ptáme se jen na obvod kruhu. Najdi v zadání údaj, který k němu stačí.", svit: ["průměru 20 cm"],
    zkus: zk("Jaký obvod má kruh o průměru 10 cm? (π = 3,14)", ["31,4 cm", "62,8 cm", "78,5 cm"], 0, "Ano: 3,14 · 10 = 31,4 cm.", "Obvod je π krát průměr. Když máš poloměr, je to 2 · π · r.") });
ok("M9 5.2", bl(Math.sqrt(400 - 144), 16) && bl(3.14 * 100 - 12 * 16, 122));
d("geometrie", "pythagorova_veta", 3, `${Zkruh} O kolik je obsah kruhu větší než obsah obdélníku? Výsledek uveď v cm². Pro π použij hodnotu 3,14.`, { image: obrazky.kruh, odpoved: "122 cm²" },
  ["Úhlopříčka obdélníku je průměr kruhu, 20 cm. Delší strana podle Pythagorovy věty: 20² − 12² = 400 − 144 = 256 a √256 = 16 cm.", "Obsah obdélníku: 12 · 16 = 192 cm². Obsah kruhu: 3,14 · 10² = 314 cm².", "Rozdíl: 314 − 192 = 122 cm²."], 210,
  { kam: "Druhou stranu obdélníku neznáš. Všimni si, co je úhlopříčka obdélníku v kruhu.", svit: ["průměru 20 cm", "kratší strana měří 12 cm"],
    zkus: zk("Obdélník má úhlopříčku 10 cm a jednu stranu 6 cm. Jak dlouhá je druhá?", ["4 cm", "8 cm", "16 cm"], 1, "Ano: 100 − 36 = 64 a √64 = 8.", "Úhlopříčka je přepona: odečti druhé mocniny a výsledek odmocni.") });

const Zbrig = "Petr, Jirka a Karel brigádničili na stavbě. Jirka odpracoval o 20 % více hodin než Petr. Karel odpracoval o 3 hodiny méně než Jirka.";
ok("M9 6", bl(15 + 1.2 * 15 + (1.2 * 15 - 3), 48));
d("rovnice", "slovni", 2, `${Zbrig} Počet hodin, které odpracoval Petr, označíme h. Kterým výrazem vyjádříš počet hodin, které odpracoval Jirka?`, A(["h + 20", "0,2h", "1,2h", "h + 0,2", "20h"], 2),
  ["Petr odpracoval h hodin, to je 100 %.", "Jirka odpracoval o 20 % více, tedy 120 % z h.", "120 % z h je 1,2 · h = 1,2h. Správně je C)."], 90,
  { kam: "Petr je základ, 100 %. Kolik procent z Petrových hodin má Jirka?", svit: ["o 20 % více hodin než Petr"],
    zkus: zk("Cena je c korun a zvýší se o 30 %. Nová cena je…", ["c + 30", "0,3c", "1,3c"], 2, "Ano: 130 % z c je 1,3c.", "O 30 % víc znamená 130 % z původní ceny.") });
d("rovnice", "slovni", 3, `${Zbrig} Počet hodin, které odpracoval Petr, označíme h. Kterým výrazem vyjádříš počet hodin, které odpracoval Karel?`, A(["h − 3", "1,2h + 3", "1,2 · (h − 3)", "1,2h − 3", "3 − 1,2h"], 3),
  ["Petr odpracoval h hodin.", "Jirka odpracoval o 20 % více, tedy 1,2h hodin.", "Karel o 3 hodiny méně než Jirka: 1,2h − 3. Správně je D)."], 100,
  { kam: "Karla porovnáváme s Jirkou, ne s Petrem. Zapiš tedy nejdřív Jirku.", svit: ["o 3 hodiny méně než Jirka"],
    zkus: zk("Eva má e korun, Jana dvakrát víc a Ota o 5 korun méně než Jana. Ota má…", ["2e − 5", "e − 5", "2(e − 5)"], 0, "Ano: Jana má 2e, Ota o 5 méně.", "Ota se porovnává s Janou: nejdřív zapiš Janu a od jejího výrazu odečti 5.") });
d("rovnice", "slovni", 3, `${Zbrig} Všichni tři dohromady odpracovali 48 hodin. Kolik hodin odpracoval Petr?`, { odpoved: "15 hodin" },
  ["Petr h hodin, Jirka 1,2h a Karel 1,2h − 3.", "Dohromady 48: h + 1,2h + 1,2h − 3 = 48, tedy 3,4h = 51.", "h = 51 : 3,4 = 15 hodin. Zkouška: 15 + 18 + 15 = 48."], 210,
  { kam: "Označ Petrovy hodiny h a vyjádři jimi Jirku i Karla. Součet všech tří se rovná celku.", svit: ["Všichni tři dohromady odpracovali 48 hodin"],
    zkus: zk("Adam má x kuliček, Filip o 4 víc, dohromady 30. Která rovnice platí?", ["x + 4 = 30", "x + x + 4 = 30", "4x = 30"], 1, "Ano: Adam x, Filip x + 4, součet 30.", "Sečti obě děti: x za Adama a x + 4 za Filipa.") });

const Zauta = "Z města A vyjelo v 8:00 nákladní auto průměrnou rychlostí 75 km/h. O 20 minut později, v 8:20, vyjelo z města A stejným směrem osobní auto průměrnou rychlostí 100 km/h a po nějaké době nákladní auto dostihlo.";
ok("M9 7", bl(75 * (1 + 20 / 60), 100 * 1));
d("slovni_ulohy", "pohyb", 3, `${Zauta} Kolik minut jelo osobní auto, než dostihlo nákladní auto?`, { odpoved: "60 minut" },
  ["Za 20 minut (třetinu hodiny) ujelo nákladní auto náskok 75 : 3 = 25 km.", "Osobní auto ho dojíždí rychlostí 100 − 75 = 25 km/h.", "25 km náskoku smaže za 25 : 25 = 1 hodinu, tedy za 60 minut."], 180,
  { kam: "Spočítej, jaký náskok má nákladní auto v 8:20 a o kolik km se k němu osobní auto přiblíží za hodinu.", svit: ["O 20 minut později", "75 km/h", "100 km/h"],
    zkus: zk("Náskok je 10 km, rychlejší jede o 20 km/h víc. Za jak dlouho dojede pomalejšího?", ["za 2 hodiny", "za 30 minut", "za 20 minut"], 1, "Ano: 10 : 20 = půl hodiny.", "Vyděl náskok rozdílem rychlostí.") });
d("slovni_ulohy", "pohyb", 3, `${Zauta} V jaké vzdálenosti od města A osobní auto dostihlo nákladní auto? Výsledek uveď v km.`, { odpoved: "100 km" },
  ["Osobní auto jelo t hodin, nákladní o třetinu hodiny déle. V místě setkání ujela obě stejnou dráhu: 100 · t = 75 · (t + 1/3).", "100t = 75t + 25, tedy 25t = 25 a t = 1 hodina.", "Vzdálenost od města A: 100 · 1 = 100 km. Zkouška: nákladní auto jelo 80 minut, 75 + 25 = 100 km."], 210,
  { kam: "V místě setkání ujela obě auta od města A stejně daleko. Z toho sestav rovnici.", svit: ["stejným směrem", "dostihlo"],
    zkus: zk("Auto jede t hodin, kolo vyjelo o 1 hodinu dřív. Jak dlouho jede kolo?", ["t − 1", "t + 1", "t"], 1, "Ano: kdo vyjel dřív, jede déle.", "Kdo vyjel dřív, je na cestě déle: k času auta hodinu přičti.") });

const kroky = (a) => a.map((s, i) => `${i + 1}. ${s.text}`);
const bodS = (z) => ({ x: r2(z[0]), y: r2(z[1]) });
const us = (a, b) => ({ x1: r2(a[0]), y1: r2(a[1]), x2: r2(b[0]), y2: r2(b[1]) });
{ // AB = 7 cm, výška 4 cm, těžnice 5 cm
  const S = [165, 180], x = Math.sqrt(150 ** 2 - 120 ** 2), C = [S[0] + x, S[1] - 120], C2 = [S[0] - x, S[1] - 120];
  ok("M9 8", bl(vzd([60, 180], [270, 180]), 7 * 30) && bl(vzd(S, C), 5 * 30) && bl(vzd(S, C2), 5 * 30) && 180 + Math.sqrt(120 ** 2 - 105 ** 2) < 245);
  const st = [
    { text: "Těžnice vede do středu strany. Najdi střed S úsečky AB: kružnice se středy A a B a poloměrem 4 cm protni a průsečíky spoj pravítkem.", draw: [{ t: "arc", cx: 60, cy: 180, r: 120, a1: -45, a2: 45 }, { t: "arc", cx: 270, cy: 180, r: 120, a1: 135, a2: 225 }, { t: "line", x1: 165, y1: 250, x2: 165, y2: 20 }, { t: "point", x: 165, y: 180, label: "S", dx: 8, dy: 18 }] },
    { text: "Výška 4 cm: bod C leží na rovnoběžce s AB. Na kolmici bodem S vyznač bod E, |SE| = 4 cm, a veď jím rovnoběžku s AB.", draw: [{ t: "arc", cx: 165, cy: 180, r: 120, a1: 250, a2: 290 }, { t: "point", x: 165, y: 60, label: "E", dx: 8, dy: -8 }, { t: "line", x1: 0, y1: 60, x2: 330, y2: 60 }] },
    { text: "Těžnice 5 cm: bod C je od S vzdálen 5 cm. Narýsuj kružnici k(S; 5 cm). Protne rovnoběžku ve dvou bodech, oba vyhovují.", draw: [{ t: "arc", cx: 165, cy: 180, r: 150, a1: 180, a2: 360 }, { t: "point", ...bodS(C), label: "C₁", dx: 8, dy: -8 }, { t: "point", ...bodS(C2), label: "C₂", dx: -24, dy: -8 }] },
  ];
  d("konstrukce", "trojuhelnik_vyska", 3, "V rovině leží úsečka AB. Výška na stranu c trojúhelníku ABC měří 4 cm a těžnice na stranu c měří 5 cm. Označ všechny vrcholy C, které leží nad přímkou AB.", {
    odpoved: "Dva body: průsečíky rovnoběžky s AB ve vzdálenosti 4 cm a kružnice k(S; 5 cm), kde S je střed AB.",
    konstrukce_scena: { width: 330, height: 250, cm: 30,
      given: [{ t: "line", x1: 0, y1: 180, x2: 330, y2: 180 }, { t: "point", x: 60, y: 180, label: "A", dx: -6, dy: 20 }, { t: "point", x: 270, y: 180, label: "B", dx: 2, dy: 20 }],
      radii: [{ label: "4 cm", r: 120 }, { label: "5 cm", r: 150 }], targets: [bodS(C), bodS(C2)], tolerance: 4, steps: st } }, kroky(st), 270);
}
d("uhly", "osa_uhlu", 3, "V obdélníku KLMN leží na straně MN bod Y. Přímka o₁ je osou úhlu KYL a přímka o₂ je osou úhlu LKY. Urči velikost úhlu α ve stupních (viz obrázek, je ilustrační).", { image: obrazky.uhel, odpoved: "26°" },
  ["Osa o₂ půlí úhel u vrcholu K: celý úhel LKY = 2 · 20° = 40°.", "V trojúhelníku, který tvoří bod K, bod Y a průsečík os, je 58° vnější úhel: 58° = 20° + polovina úhlu KYL. Polovina je 38°, celý úhel KYL = 76°.", "Úhel KLY = 180° − 40° − 76° = 64°. V rohu obdélníku je 90°, proto α = 90° − 64° = 26°."], 240,
  { kam: "Osa dělí úhel na dvě stejné části. Najdi trojúhelník s vrcholy K, Y a průsečíkem os a všimni si jeho vnějšího úhlu.", svit: ["o₁ je osou úhlu KYL", "o₂ je osou úhlu LKY"],
    zkus: zk("Vnější úhel trojúhelníku je 70° a jeden z protějších vnitřních úhlů 25°. Jak velký je druhý?", ["45°", "85°", "95°"], 0, "Ano: 70° − 25° = 45°.", "Vnější úhel se rovná součtu dvou protějších vnitřních úhlů.") });
{ // kosočtverec: AC = 4 cm, strana 5 cm
  const s = [165, 125], u = [Math.sin(rad(6)), Math.cos(rad(6))], h = Math.sqrt(150 ** 2 - 60 ** 2);
  const a = [s[0] - 60 * u[0], s[1] - 60 * u[1]], c = [s[0] + 60 * u[0], s[1] + 60 * u[1]], b = [s[0] + h * u[1], s[1] - h * u[0]], e = [s[0] - h * u[1], s[1] + h * u[0]];
  for (const z of [b, e]) ok("M9 10", bl(vzd(z, a), 150) && bl(vzd(z, c), 150) && z[0] > 15 && z[0] < 315);
  const st = [
    { text: "Všechny strany kosočtverce jsou stejně dlouhé. Vrchol B je tedy 5 cm od A i od C, a vrchol D také.", draw: [] },
    { text: "Narýsuj kružnici k se středem A a poloměrem 5 cm.", draw: [{ t: "circle", cx: r2(a[0]), cy: r2(a[1]), r: 150 }] },
    { text: "Narýsuj kružnici l se středem C a poloměrem 5 cm. Protne kružnici k ve dvou bodech: to jsou vrcholy B a D.", draw: [{ t: "circle", cx: r2(c[0]), cy: r2(c[1]), r: 150 }, { t: "point", ...bodS(b), label: "B", dx: 8, dy: 5 }, { t: "point", ...bodS(e), label: "D", dx: -20, dy: 5 }] },
  ];
  d("konstrukce", "kosoctverec", 2, "V rovině leží úsečka AC, která je úhlopříčkou kosočtverce ABCD. Strana kosočtverce měří 5 cm. Označ vrcholy B a D.", {
    odpoved: "Průsečíky kružnic k(A; 5 cm) a l(C; 5 cm).",
    konstrukce_scena: { width: 330, height: 250, cm: 30,
      given: [{ t: "segment", ...us(a, c) }, { t: "point", ...bodS(a), label: "A", dx: -4, dy: -10 }, { t: "point", ...bodS(c), label: "C", dx: -4, dy: 22 }],
      radii: [{ label: "5 cm", r: 150 }], targets: [bodS(b), bodS(e)], tolerance: 4, steps: st } }, kroky(st), 180);
}
ok("M9 11", 12 * 5 === 60 && 6 * 25 + 66 === 6 * 36 && 216 - 125 === 91);
d("geometrie", "prostorova", 3, "Součet délek všech dvanácti hran menší krychle je 60 cm. Povrch větší krychle je o 66 cm² větší než povrch menší krychle. O kolik cm³ se liší objem větší a menší krychle?", A(["o 61 cm³", "o 91 cm³", "o 116 cm³", "o 125 cm³", "o jiný objem"], 1),
  ["Hrana menší krychle: 60 : 12 = 5 cm. Její povrch: 6 · 5² = 150 cm², objem 5³ = 125 cm³.", "Povrch větší krychle: 150 + 66 = 216 cm². Jedna stěna: 216 : 6 = 36 cm², hrana tedy 6 cm.", "Objem větší krychle: 6³ = 216 cm³. Rozdíl: 216 − 125 = 91 cm³. Správně je B)."], 180,
  { kam: "Začni menší krychlí: z hran zjisti její hranu, pak povrch. Teprve potom přejdi k větší.", svit: ["dvanácti hran menší krychle je 60 cm", "o 66 cm²"],
    zkus: zk("Krychle má povrch 54 cm². Jak dlouhá je její hrana?", ["3 cm", "9 cm", "6 cm"], 0, "Ano: jedna stěna 54 : 6 = 9 cm², hrana 3 cm.", "Povrch tvoří 6 stejných stěn. Vyděl šesti a výsledek odmocni.") });
ok("M9 12", 8 * 4 + 14 * 2 === 60 && 8 + 14 === 22);
d("rovnice", "slovni", 2, "Na dvoře pobíhají slepice a ovce, dohromady 22 zvířat. Všechna zvířata mají dohromady 60 nohou. Kolik je na dvoře ovcí?", A(["6", "8", "10", "12", "14"], 1),
  ["Počet ovcí označíme x. Slepic je 22 − x.", "Ovce má 4 nohy, slepice 2: 4x + 2 · (22 − x) = 60.", "4x + 44 − 2x = 60, tedy 2x = 16 a x = 8 ovcí. Zkouška: 8 · 4 + 14 · 2 = 60. Správně je B)."], 150,
  { kam: "Označ počet ovcí x. Kolik je potom slepic? Rovnici sestav podle počtu nohou.", svit: ["dohromady 22 zvířat", "dohromady 60 nohou"],
    zkus: zk("Kol a aut je 10, z toho x aut. Kolik je kol?", ["x − 10", "10 − x", "10 + x"], 1, "Ano: od celku odečteš auta.", "Dohromady je jich 10. Když odečteš x aut, zbydou kola.") });
ok("M9 13", bl(1 / 6 + (10 / 3) * (1 / 6 + 1 / 12), 1));
d("slovni_ulohy", "spolecna_prace", 3, "Bazén se naplní prvním přívodem za 6 hodin, druhým přívodem za 12 hodin. V 8:00 se otevřel první přívod. V 9:00 se otevřel i druhý přívod a od té doby tekly oba přívody současně až do naplnění bazénu. V kolik hodin byl bazén zcela naplněn?", A(["v 11:20", "v 12:00", "v 12:20", "v 13:00", "v jiný čas"], 2),
  ["Od 8:00 do 9:00 naplní první přívod 1/6 bazénu. Zbývá 5/6.", "Oba přívody naplní za hodinu 1/6 + 1/12 = 3/12 = 1/4 bazénu.", "Zbytek: 5/6 : 1/4 = 20/6 hodiny = 3 hodiny 20 minut. Od 9:00 je to 12:20. Správně je C)."], 210,
  { kam: "Spočítej, jakou část bazénu naplní každý přívod za 1 hodinu. První hodinu teče jen jeden.", svit: ["za 6 hodin", "za 12 hodin", "V 9:00 se otevřel i druhý přívod"],
    zkus: zk("Dva stejné přívody naplní nádrž každý sám za 4 hodiny. Jakou část naplní oba za hodinu?", ["čtvrtinu", "polovinu", "osminu"], 1, "Ano: 1/4 + 1/4 = 1/2.", "Každý naplní za hodinu čtvrtinu. Obě části sečti.") });
ok("M9 14", bl(240 * (3 / 4) * (1 / 3), 60));
d("zlomky", "slovni_uloha", 3, "Pekařství ráno napeklo koláče. Do 10:00 prodalo čtvrtinu všech koláčů. Mezi 10:00 a 12:00 prodalo dvě třetiny zbývajících koláčů. V poledne zůstalo posledních 60 koláčů. Kolik koláčů pekařství ráno napeklo?", A(["160", "180", "200", "220", "240"], 4),
  ["Počítáme odzadu. Po 10:00 se prodaly dvě třetiny zbytku, takže 60 koláčů je jedna třetina zbytku.", "V 10:00 tedy zbývalo 3 · 60 = 180 koláčů.", "Do 10:00 se prodala čtvrtina, 180 koláčů jsou tři čtvrtiny. Čtvrtina je 60 a všech koláčů bylo 4 · 60 = 240. Správně je E)."], 180,
  { kam: "Jdi odzadu: jakou částí zbytku je posledních 60 koláčů?", svit: ["dvě třetiny zbývajících koláčů", "posledních 60 koláčů"],
    zkus: zk("Snědly se tři čtvrtiny bonbonů a zbylo jich 5. Kolik jich bylo?", ["15", "20", "25"], 1, "Ano: 5 bonbonů je čtvrtina, 4 · 5 = 20.", "Zbyla jedna čtvrtina. Celek jsou čtyři takové části.") });
{
  const tvrzeni = [{ text: "V nápoji je přesně o 2 litry více vody než koncentrátu.", pravda: 3 - 1 === 2 }, { text: "Koncentrát tvoří přesně 30 % objemu nápoje.", pravda: bl(1 / 4, 0.3) }, { text: "Když do nápoje dolijeme další 2 litry koncentrátu, bude poměr koncentrátu a vody 1 : 1.", pravda: 1 + 2 === 3 }];
  ok("M9 15", tvrzeni.map((x) => x.pravda).join() === "true,false,true");
  d("slovni_ulohy", "pomer_meritko", 2, "V nádobě jsou připraveny 4 litry ovocného nápoje. Nápoj vznikl smícháním ovocného koncentrátu a vody v poměru 1 : 3 (koncentrát : voda). Rozhodni o každém tvrzení, zda je pravdivé.", { tvrzeni, odpoved: "A ; N ; A" },
    ["Poměr 1 : 3 znamená 4 díly, jeden díl je 4 : 4 = 1 litr. V nápoji je 1 litr koncentrátu a 3 litry vody. Vody je o 2 litry více, první tvrzení platí.", "Koncentrát je 1 litr ze 4, to je čtvrtina = 25 %. Druhé tvrzení neplatí.", "Po dolití budou 3 litry koncentrátu a 3 litry vody, poměr 3 : 3 = 1 : 1. Třetí tvrzení platí."], 150,
    { kam: "Zjisti, na kolik dílů se nápoj dělí a kolik litrů je jeden díl. Pak ověř každé tvrzení zvlášť.", svit: ["4 litry", "v poměru 1 : 3"],
      zkus: zk("12 litrů se dělí v poměru 1 : 5. Kolik je jeden díl?", ["2 litry", "6 litrů", "2,4 litru"], 0, "Ano: dílů je 6 a 12 : 6 = 2.", "Nejdřív sečti díly: 1 + 5.") });
}
{
  const nab = ["22", "35", "54", "64", "104", "115"], svetle = (n) => 4 * n + 4;
  ok("M9 16", nab[3] === String(svetle(15)) && svetle(Number(nab[1])) === 144 && nab[4] === String(20 + svetle(20)));
  d("grafy_logika", "figuralni", 3, "První obrazec je tvořen jedním tmavým čtvercem a osmi světlými čtverečky, druhý obrazec dvěma tmavými čtverci a dvanácti světlými čtverečky, třetí obrazec třemi tmavými čtverci a šestnácti světlými čtverečky. Přiřaď ke každé otázce odpovídající výsledek (A–F).", { image: obrazky.rada, ...pri(nab, [["Kolik světlých čtverečků má 15. obrazec?", 3], ["Kolik tmavých čtverců má obrazec, který má 144 světlých čtverečků?", 1], ["Kolik čtverců a čtverečků (tmavých i světlých) má dohromady 20. obrazec?", 4]]) },
    ["S každým dalším obrazcem přibude 1 tmavý čtverec a 4 světlé čtverečky. Obrazec číslo n má n tmavých a 4 · n + 4 světlých. 15. obrazec: 4 · 15 + 4 = 64 (D).", "144 světlých: 4 · n + 4 = 144, tedy 4 · n = 140 a n = 35 tmavých (B).", "20. obrazec: 20 tmavých a 4 · 20 + 4 = 84 světlých, dohromady 104 (E)."], 240,
    { kam: "Zjisti, o kolik světlých čtverečků přibude s každým dalším obrazcem.", svit: ["osmi světlými čtverečky", "dvanácti světlými čtverečky", "šestnácti světlými čtverečky"],
      zkus: zk("Obrazce mají 5, 8, 11… čtverečků. Kolik jich má 10. obrazec?", ["30", "32", "35"], 1, "Ano: 5 + 9 · 3 = 32.", "Přibývají 3. Od prvního k desátému obrazci je 9 kroků: 5 + 9 · 3.") });
}

// ═══ 5. třída ═══
ok("M5 1", (12 + 21 * 4) / (2 * 3 - 15 * 120 * 0) + 2 === 18 && 5 * (770 - 220 * 3) - (2 * 160 - 150 / 3) === 280);
p("p5_pocitani", "poradi_operaci", 3, "Vypočítej: (12 + 21 · 4) : (2 · 3 − 15 · 120 · 0) + 2", { odpoved: "18" },
  ["První závorka, nejdřív násobení: 21 · 4 = 84, potom 12 + 84 = 96.", "Druhá závorka: 2 · 3 = 6 a 15 · 120 · 0 = 0, takže 6 − 0 = 6.", "Dělení má přednost před sčítáním: 96 : 6 = 16 a 16 + 2 = 18."], 120);
p("p5_pocitani", "poradi_operaci", 3, "Vypočítej: 5 · (770 − 220 · 3) − (2 · 160 − 150 : 3)", { odpoved: "280" },
  ["První závorka, nejdřív násobení: 220 · 3 = 660, potom 770 − 660 = 110.", "Druhá závorka: 2 · 160 = 320 a 150 : 3 = 50, takže 320 − 50 = 270.", "5 · 110 = 550 a 550 − 270 = 280."], 150);
ok("M5 2", 18 * 60 + 7 - (9 * 60 + 46) === 501);
p("p5_jednotky", "p5_cas", 3, "Petr přijel na výlet do Pardubic v 9:46. Ten samý den odjel z Pardubic zpátky domů v 18:07. Kolik minut byl Petr v Pardubicích?", { odpoved: "501 minut" },
  ["Od 9:46 do 10:00 je 14 minut.", "Od 10:00 do 18:00 je 8 hodin, to je 8 · 60 = 480 minut. Od 18:00 do 18:07 je 7 minut.", "Dohromady 14 + 480 + 7 = 501 minut."], 120);
ok("M5 3", 12 + 19 + (19 + 19) === 69);
p("p5_pocitani", "doplnit_cislo", 3, "V součtovém trojúhelníku je součet dvou sousedních čísel zapsán o řádek níže do rámečku, který s oběma čísly sousedí. Do obou šedých polí patří stejné číslo. Které?", { image: obrazky.troj, odpoved: "19" },
  ["Levé prázdné pole je 12 a k tomu šedé číslo. Pravé prázdné pole jsou dvě šedá čísla.", "Dole je jejich součet: 12 a k tomu třikrát šedé číslo, dohromady 69.", "Třikrát šedé číslo je 69 − 12 = 57, šedé číslo je 57 : 3 = 19. Zkouška: 31 + 38 = 69."], 150);
ok("M5 4.1", 24 + 39 === 63 && 39 - 24 === 15 && 39 / 3 - 24 / 4 === 7);
p("p5_slovni", "p5_dva_udaje", 3, "Karel koupil v papírnictví 4 tužky a 3 sešity a zaplatil celkem 63 korun. Za všechny sešity zaplatil o 15 korun více než za všechny tužky. O kolik korun je jeden sešit dražší než jedna tužka?", { odpoved: "7 korun" },
  ["Kdyby sešity stály stejně jako tužky, zaplatil by 63 − 15 = 48 korun. Tužky stály 48 : 2 = 24 korun, sešity 24 + 15 = 39 korun.", "Jedna tužka: 24 : 4 = 6 korun. Jeden sešit: 39 : 3 = 13 korun.", "Rozdíl: 13 − 6 = 7 korun."], 180);
ok("M5 4.2", ((450 - 450 / 5 - 450 / 3) / 6) * 12 === 420);
p("p5_zlomky", "p5_zbytek", 3, "Jan dostává kapesné 450 korun měsíčně. Pětinu utratí za svačiny a třetinu za hry. Ze zbytku ušetří šestinu a ostatní utratí za drobnosti. Kolik korun ušetří za rok?", { odpoved: "420 korun" },
  ["Svačiny: 450 : 5 = 90 korun. Hry: 450 : 3 = 150 korun.", "Zbytek: 450 − 90 − 150 = 210 korun. Ušetří šestinu: 210 : 6 = 35 korun měsíčně.", "Za rok (12 měsíců): 35 · 12 = 420 korun."], 180);
ok("M5 4.3", 26 + 23 + 20 + 17 + 14 === 100);
p("p5_slovni", "p5_dva_udaje", 3, "Pětidenní pochod měřil celkem 100 kilometrů. Každý další den byla trasa o 3 kilometry kratší než den předtím. Kolik kilometrů ušli výletníci první den?", { odpoved: "26 kilometrů" },
  ["Kdyby šli každý den stejně, ušli by 100 : 5 = 20 kilometrů denně. Tolik ušli prostřední, třetí den.", "Druhý den ušli o 3 kilometry více než třetí den: 23 kilometrů.", "První den ještě o 3 více: 26 kilometrů. Zkouška: 26 + 23 + 20 + 17 + 14 = 100."], 150);
ok("M5 5", 90 - 75 === 15 && 500 - 120 === 200 + 180);
p("p5_jednotky", "p5_prevody", 3, "Doplň místo □ takové číslo, aby platila rovnost.", podu([["jedna a půl hodiny − 75 minut = □ minut", "15", "minut"], ["půl kilometru − 120 metrů = pětina kilometru + □ metrů", "180", "metrů"]]),
  ["Jedna a půl hodiny je 60 + 30 = 90 minut. 90 − 75 = 15 minut.", "Půl kilometru je 500 metrů. Vlevo je 500 − 120 = 380 metrů.", "Pětina kilometru je 1 000 : 5 = 200 metrů. Chybí 380 − 200 = 180 metrů."], 150);
ok("M5 6", 15 + 13 - (28 - 5) === 5 && 13 - 5 === 8);
p("p5_slovni", "p5_dva_udaje", 3, "Ve třídě je 28 žáků. Bratra má 15 z nich, sestru má 13 žáků a 5 žáků nemá žádného sourozence.", podu([["Kolik žáků této třídy má bratra i sestru?", "5", "žáků"], ["Kolik žáků této třídy má sestru, ale nemá bratra?", "8", "žáků"]]),
  ["Aspoň jednoho sourozence má 28 − 5 = 23 žáků.", "Když sečteme 15 + 13 = 28, jsou žáci s bratrem i sestrou započítaní dvakrát. Je jich 28 − 23 = 5.", "Sestru, ale ne bratra, má 13 − 5 = 8 žáků."], 180);

{ // přímka t, bod T na ní a bod S mimo ni
  const u = [Math.cos(rad(8.06)), Math.sin(rad(8.06))], nn = [u[1], -u[0]], T = [40, 165];
  const bod = (t, h) => [T[0] + t * u[0] + h * nn[0], T[1] + t * u[1] + h * nn[1]];
  const S = bod(110, 70), V = bod(220, 0), U1 = bod(110, 0), U2 = bod((110 ** 2 + 70 ** 2) / 110, 0), W = od(pr(S, S), T), X = od(pr(S, S), V), R = r2(vzd(S, T));
  const kolme = (v, a, b) => Math.abs((a[0] - v[0]) * (b[0] - v[0]) + (a[1] - v[1]) * (b[1] - v[1])) < 1e-6;
  ok("M5 7.1 pravé úhly", kolme(U1, S, T) && kolme(S, T, U2));
  ok("M5 7.3 obdélník", kolme(T, V, X) && kolme(V, T, W) && [V, W, X].every(([x, y]) => x > 10 && x < 320 && y > 14 && y < 240));
  const given = [{ t: "line", ...us(bod(-38, 0), bod(290, 0)) }, { t: "point", ...bodS(T), label: "T", dx: -6, dy: 22 }, { t: "point", ...bodS(S), label: "S", dx: 8, dy: -8 }, { t: "text", x: 312, y: 222, text: "t" }];
  const scena = (targets, steps) => ({ width: 330, height: 250, cm: 30, given, targets: targets.map(bodS), tolerance: 4, steps });
  const kruznice = { t: "circle", cx: r2(S[0]), cy: r2(S[1]), r: R };
  const s1 = [
    { text: "Pravý úhel může být u vrcholu U. Nástrojem „Pravý úhel“ klepni na přímku t a na bod S: vznikne kolmice k t bodem S.", draw: [{ t: "line", ...us(bod(110, 110), bod(110, -55)) }] },
    { text: "Kolmice protne přímku t v bodě U₁. To je první řešení.", draw: [{ t: "point", ...bodS(U1), label: "U₁", dx: -22, dy: 18 }] },
    { text: "Pravý úhel může být i u vrcholu S. Spoj body S a T a v bodě S veď kolmici k úsečce ST. Protne přímku t v bodě U₂, to je druhé řešení.", draw: [{ t: "segment", ...us(T, S) }, { t: "line", ...us(S, U2) }, { t: "point", ...bodS(U2), label: "U₂", dx: 6, dy: 20 }] },
  ];
  p("p5_rysovani", "trojuhelnik", 3, "Body S a T jsou vrcholy pravoúhlého trojúhelníku STU, jehož vrchol U leží na přímce t. Označ vrchol U. Najdi všechna řešení.", { odpoved: "Dva body: průsečík přímky t s kolmicí k t vedenou bodem S a průsečík t s kolmicí k ST vedenou bodem S.", konstrukce_scena: scena([U1, U2], s1) }, kroky(s1), 240);
  const s2 = [
    { text: "Bod V má být od S stejně daleko jako bod T. Leží tedy na kružnici se středem S, která prochází bodem T.", draw: [] },
    { text: "Nástrojem „Nabrat délku“ klepni na S a T a narýsuj kružnici se středem S.", draw: [kruznice] },
    { text: "Kružnice protne přímku t v bodě T a ještě v jednom bodě. To je hledaný bod V.", draw: [{ t: "point", ...bodS(V), label: "V", dx: 6, dy: 20 }] },
  ];
  p("p5_rysovani", "kruznice", 2, "Na přímce t leží bod T, bod S na ní neleží. Na přímce t označ bod V různý od bodu T, který má od bodu S stejnou vzdálenost jako bod T.", { odpoved: "Druhý průsečík přímky t s kružnicí, která má střed S a prochází bodem T.", konstrukce_scena: scena([V], s2) }, kroky(s2), 150);
  const s3 = [
    { text: "Střed obdélníku je od všech čtyř vrcholů stejně daleko. Narýsuj kružnici se středem S, která prochází bodem T.", draw: [kruznice] },
    { text: "Kružnice protne přímku t podruhé v bodě V.", draw: [{ t: "point", ...bodS(V), label: "V", dx: 6, dy: 20 }] },
    { text: "Úhlopříčky procházejí středem S. Přímka TS protne kružnici v bodě W, přímka VS v bodě X.", draw: [{ t: "line", ...us(T, W) }, { t: "line", ...us(V, X) }, { t: "point", ...bodS(W), label: "W", dx: 8, dy: -6 }, { t: "point", ...bodS(X), label: "X", dx: -18, dy: -4 }] },
  ];
  p("p5_rysovani", "obdelnik", 3, "Bod S je střed obdélníku TVWX. Vrchol T je daný a vrchol V leží na přímce t. Označ vrcholy V, W a X.", { odpoved: "V je druhý průsečík přímky t s kružnicí k(S; |ST|), W a X jsou druhé průsečíky přímek TS a VS s touto kružnicí.", konstrukce_scena: scena([V, W, X], s3) }, kroky(s3), 240);
}
{
  const a = 16 / 4, troj = 3 * a, delsi = troj;
  const tvrzeni = [{ text: "Obvod obdélníku je o 4 cm větší než obvod jednoho trojúhelníku.", pravda: 2 * (delsi + a) === troj + 4 }, { text: "Obsah obdélníku je 48 cm².", pravda: delsi * a === 48 }, { text: "Obvod celého obrazce je 60 cm.", pravda: 2 * delsi + 2 * 3 * a + 2 * a === 60 }];
  ok("M5 8", tvrzeni.map((x) => x.pravda).join() === "false,true,false" && 2 * delsi + 8 * a === 56);
  p("p5_obsah", "p5_obvod", 3, "Obrazec se skládá ze dvou stejných čtverců, dvou rovnostranných trojúhelníků a jednoho obdélníku. Sousední útvary mají společnou stranu. Obvod jednoho čtverce je 16 cm. Delší strana obdélníku je stejně dlouhá jako obvod jednoho trojúhelníku. Rozhodni, zda jednotlivá tvrzení platí.", { image: obrazky.obrazec, tvrzeni, odpoved: "N ; A ; N" },
    ["Strana čtverce je 16 : 4 = 4 cm, stejně dlouhé jsou strany trojúhelníků i kratší strana obdélníku. Obvod trojúhelníku je 3 · 4 = 12 cm, to je delší strana obdélníku.", "Obvod obdélníku: 2 · (12 + 4) = 32 cm, to je o 20 cm více než 12 cm. První tvrzení neplatí. Obsah: 12 · 4 = 48 cm². Druhé tvrzení platí.", "Obvod obrazce tvoří 2 delší strany obdélníku (24 cm), 3 strany každého čtverce (6 · 4 = 24 cm) a 1 strana každého trojúhelníku (2 · 4 = 8 cm): 24 + 24 + 8 = 56 cm. Třetí tvrzení neplatí."], 240);
}
ok("M5 9", 2 * 60 === 3 * 40 && 6 * 60 + 3 * 40 === 480);
p("p5_slovni", "p5_dva_udaje", 3, "Dvě velké plechovky barvy stojí stejně jako tři malé plechovky téže barvy. Pan Hrubý koupil dvakrát více velkých plechovek než malých. Za všech 9 plechovek zaplatil 480 korun. Kolik korun stála jedna malá plechovka?", A(["40 korun", "48 korun", "60 korun", "80 korun", "jinou částku"], 0),
  ["Velkých je dvakrát více než malých, dohromady 9: malé jsou 3, velkých je 6.", "Dvě velké stojí jako tři malé, takže 6 velkých stojí jako 9 malých.", "Celý nákup stál jako 9 + 3 = 12 malých plechovek. Jedna malá: 480 : 12 = 40 korun. Správně je A)."], 180);
ok("M5 10", 60 * 2 + 60 === 180 && 60 * 2 === 2 * 60);
p("p5_slovni", "p5_dva_udaje", 3, "V hotelu jsou dvoulůžkové a třílůžkové pokoje, celkem pro 180 hostů. Když je hotel plně obsazen, je počet hostů na třílůžkových pokojích poloviční oproti počtu hostů na dvoulůžkových pokojích. Kolik dvoulůžkových pokojů má hotel?", A(["18", "30", "36", "60", "jiný počet"], 3),
  ["Na třílůžkových pokojích je 1 díl hostů, na dvoulůžkových 2 díly. Dohromady 3 díly.", "Jeden díl je 180 : 3 = 60 hostů. Na dvoulůžkových pokojích je 2 · 60 = 120 hostů.", "Dvoulůžkových pokojů je 120 : 2 = 60. Správně je D)."], 150);
p("p5_telesa", "p5_kvadr", 3, "Těžítko je vyrobeno ze skla, část je průhledná a část šedá. Na obrázcích jsou dva pohledy na těžítko: vlevo pohled shora, vpravo pohled zprava. Který popis těžítka odpovídá oběma pohledům?", { image: obrazky.tez, ...A(["Ve skleněné krychli je šedý jehlan.", "Ve skleněné krychli je šedý kužel.", "Ve skleněném kvádru je šedý válec.", "Ve skleněném kvádru je šedý kužel.", "Ve skleněné krychli je šedý válec."], 4) },
  ["Průhledná část vypadá shora i zprava jako stejně velký čtverec.", "Šedá část je shora kruh a zprava obdélník. Kužel by zprava vypadal jako trojúhelník, jehlan by shora nebyl kruh. Je to válec.", "Z nabídky odpovídá krychle, ve které je šedý válec. Správně je E)."], 90);
const Zvoda = "Při každé cestě pro vodu přivezou skauti 3 plné dvacetilitrové barely. Graf ukazuje, kolikrát jeli pro vodu v jednotlivých dnech tábora. Údaje za poslední dva dny v grafu chybí.";
const znamych = cest.reduce((a, b) => a + (b ?? 0), 0);
ok("M5 12", znamych === 20 && (cest[0] + cest[1]) * 3 * 20 === 540 && (znamych * 3) / 4 === 15 && (znamych * 3 + 15) / 5 === 15);
p("p5_grafy", "p5_sloupcovy", 2, `${Zvoda} Kolik litrů vody přivezli skauti za první dva dny?`, { image: obrazky.graf, ...A(["100", "180", "240", "300", "540"], 4) },
  ["Z grafu: v sobotu jeli 5krát, v neděli 4krát, dohromady 9 cest.", "Při každé cestě přivezou 3 · 20 = 60 litrů.", "9 · 60 = 540 litrů. Správně je E)."], 120);
p("p5_grafy", "p5_chybi_udaj", 3, `${Zvoda} Za poslední dva dny přivezli skauti pětinu veškeré vody, kterou za celý tábor přivezli. Kolik barelů vody přivezli za poslední dva dny?`, { image: obrazky.graf, ...A(["12", "15", "36", "45", "jiný počet"], 1) },
  ["Za prvních šest dnů jeli 5 + 4 + 2 + 3 + 4 + 2 = 20krát, to je 20 · 3 = 60 barelů.", "Poslední dva dny jsou pětina vody, takže prvních šest dnů jsou čtyři pětiny.", "Jedna pětina je 60 : 4 = 15 barelů. Správně je B)."], 180);
p("p5_grafy", "p5_chybi_udaj", 3, `${Zvoda} Za poslední dva dny přivezli pětinu veškeré vody. Kolikrát by skauti jeli pro vodu za celý tábor, kdyby při každé cestě vezli o 2 plné barely více? Celkové množství vody se nezmění.`, { image: obrazky.graf, ...A(["15krát", "25krát", "38krát", "48krát", "jiný počet cest"], 0) },
  ["Za prvních šest dnů přivezli 20 · 3 = 60 barelů. To jsou čtyři pětiny, jedna pětina je 15 barelů.", "Za celý tábor přivezli 60 + 15 = 75 barelů.", "Kdyby vezli 3 + 2 = 5 barelů najednou, jeli by 75 : 5 = 15krát. Správně je A)."], 210);
ok("M5 13", 24 / 8 === 3 && 10 + 14 === 24 && 14 - 10 === 4 && 14 + 2 - (10 + 1) === 5);
p("p5_slovni", "p5_dva_udaje", 3, "Ve třídě jsou nyní o 4 dívky méně než chlapci. Od příštího týdne přibudou do třídy 2 chlapci a 1 dívka. Počet dětí ve třídě se tím zvýší o osminu. Přiřaď ke každé otázce odpovídající výsledek (A–F).", pri(["5", "8", "10", "14", "24", "27"], [["Kolik dětí je nyní ve třídě?", 4], ["Kolik dívek je nyní ve třídě?", 2], ["O kolik bude od příštího týdne dívek méně než chlapců?", 0]]),
  ["Přibudou 3 děti a to je osmina třídy. Nyní je ve třídě 8 · 3 = 24 dětí (E).", "Bez 4 chlapců navíc by bylo 24 − 4 = 20 dětí, polovina jsou dívky: 10 dívek (C) a 14 chlapců.", "Od příštího týdne bude 16 chlapců a 11 dívek. Dívek bude o 5 méně (A)."], 210);
{
  const mo = (k) => 100 * k, ev = (k) => 400 * Math.floor(k / 3), pe = (k) => 500 * Math.floor(k / 4), km = Array.from({ length: 500 }, (_, i) => i + 1);
  ok("M5 14.1", pe(12) === 1500 && pe(11) < 1500 && ev(12) === 1600);
  ok("M5 14.2", km.filter((k) => pe(k) === mo(k)).at(-1) === 15);
  ok("M5 14.3", km.find((k) => mo(k) + ev(k) + pe(k) > 7000) === 21);
  p("p5_slovni", "p5_tempo", 3, "Monika, Eva a Petr běží charitativní běh na okruhu dlouhém 1 kilometr. Běží spolu, každý tedy uběhne stejný počet okruhů. Moničin sponzor dá 100 korun za každý uběhnutý okruh, Evin sponzor 400 korun vždy po uběhnutí 3 kilometrů a Petrův sponzor 500 korun vždy po uběhnutí 4 kilometrů.",
    podu([["Kolik korun dá Evin sponzor ve chvíli, kdy Petrův sponzor dá dohromady 1 500 korun?", "1600", "korun"], ["Po kolika uběhnutých kilometrech nastane naposledy situace, že Petrův sponzor dal dohromady stejně korun jako Moničin sponzor?", "15", "km"], ["Kolik okruhů musí každý z trojice uběhnout, aby všichni tři sponzoři dali dohromady více než 7 000 korun?", "21", "okruhů"]]),
    ["1 500 korun je 3krát 500, to je po 3 · 4 = 12 kilometrech. Evin sponzor do té doby zaplatil 12 : 3 = 4krát 400, tedy 1 600 korun.", "Po 12 km má Petrův sponzor 1 500 korun a další peníze dá až po 16 km. Moničin dá 1 500 korun po 15 km, tam jsou stejní. Od 16 km už je Petrův sponzor pořád napřed, naposledy to tedy nastane po 15 kilometrech.", "Po 20 okruzích: 2 000 + 2 400 + 2 500 = 6 900 korun, to nestačí. Po 21 okruzích: 2 100 + 2 800 + 2 500 = 7 400 korun. Stačí 21 okruhů."], 300);
}

// ═══ Kontroly a zápis ═══
for (const e of [...U9, ...U5]) {
  ok(`${e.id} odpověď`, typeof e.odpoved === "string" && e.odpoved.length > 0 && !/NaN|undefined/.test(JSON.stringify(e)));
  ok(`${e.id} aspoň 3 kroky`, e.reseni_kroky.length >= 3);
  if (e.moznosti) {
    ok(`${e.id} možnosti`, e.moznosti.length === 5 && new Set(e.moznosti).size === 5 && e.moznosti[e.spravna] === e.odpoved);
    ok(`${e.id} písmeno v řešení`, e.reseni_kroky.at(-1).includes(`Správně je ${L[e.spravna]})`));
  } else if (!e.podulohy && !e.tvrzeni && !e.prirazeni && !e.konstrukce_scena) ok(`${e.id} appka uzná výsledek`, checkAnswer(e.odpoved, e.odpoved) && checkAnswer(e.odpoved.split(" ")[0], e.odpoved));
  for (const x of e.podulohy ?? []) ok(`${e.id} podúloha`, checkAnswer(x.odpoved, x.odpoved));
}
for (const [tema, n] of Object.entries(NAP)) for (const [id, h] of Object.entries(n)) {
  const e = U9.find((x) => x.id === id);
  for (const s of h.svit ?? []) ok(`${id} rozsvítit „${s}“`, e.zadani.includes(s));
  ok(`${id} zkus`, h.zkus.moznosti.length === 3 && h.zkus.spravna < 3 && new Set(h.zkus.moznosti).size === 3 && e.tema === tema);
}
for (const e of U9) ok(`${e.id} má nápovědu`, e.tema === "konstrukce" || NAP[e.tema]?.[e.id]);
console.log(`9. třída ${U9.length}, 5. třída ${U5.length}, nápovědy ${Object.values(NAP).reduce((a, n) => a + Object.keys(n).length, 0)} | chyb: ${chyb}`);
if (chyb) process.exit(1);
const zapis = (soubor, uprav) => {
  const surovy = fs.readFileSync(soubor, "utf8");
  const odsad = /^\{\r?\n( +)/.exec(surovy)?.[1].length ?? 0;
  let out = JSON.stringify(uprav(JSON.parse(surovy)), null, odsad);
  if (surovy.endsWith("\n")) out += "\n";
  fs.writeFileSync(soubor, surovy.includes("\r\n") ? out.replace(/\n/g, "\r\n") : out);
};
zapis("src/data/databaze.json", (x) => ({ ...x, examples: [...x.examples.filter((e) => !e.id.startsWith("TN2_")), ...U9] }));
zapis("src/data/databaze-5.json", (x) => ({ ...x, examples: [...x.examples.filter((e) => !e.id.startsWith("P5_TN2_")), ...U5] }));
for (const [tema, n] of Object.entries(NAP)) zapis(`src/data/napovedy/${tema}.json`, (x) => ({ ...Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith("TN2_"))), ...n }));
console.log("zapsáno");
