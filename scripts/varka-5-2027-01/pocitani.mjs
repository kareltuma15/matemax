import { okruh, na, je, jen, hodnota, cas, obr, rect, pis, T, ROZ } from "./spolecne.mjs";
const S = okruh("p5_pocitani"), PO = "poradi_operaci", DO = "doplnit_cislo", LO = "p5_logika";
/** Tři příklady na pořadí operací; výsledek se počítá z textu výrazu. */
const priklady = (id, vyrazy, kroky) => S.pu(id, 3, PO, "Vypočítej.", vyrazy.map((v) => [`${v} =`, hodnota(v)]), kroky, T);

priklady("P5_POT_01", ["60 − 24 : 3 + 35 : (9 − 4)", "30 · 500 − 1 500 : 3 + 50", "8 · (45 − 5 · 7) − 30"],
  ["Nejdřív závorka: 9 − 4 = 5. Pak dělení: 24 : 3 = 8 a 35 : 5 = 7. Nakonec zleva: 60 − 8 + 7 = 59.", "Násobení a dělení mají přednost: 30 · 500 = 15 000 a 1 500 : 3 = 500. Pak 15 000 − 500 + 50 = 14 550.", "V závorce má přednost násobení: 5 · 7 = 35 a 45 − 35 = 10. Pak 8 · 10 − 30 = 50."]);
na("P5_POT_01", "V každém příkladu si nejdřív podtrhni závorku, potom násobení a dělení. Sčítání a odčítání přijdou nakonec.", [], "Kolik je 20 − 12 : 4?", "17", ["2", "5"], "Nejdřív 12 : 4 = 3, potom 20 − 3 = 17.", "Dělení má přednost před odčítáním.");
priklady("P5_POT_02", ["(3 · 3 000 + 20 · 50) : 100", "90 − (6 · 12 − 36 : 4)", "2 000 − 5 · (420 − 20 · 6)"],
  ["V závorce: 3 · 3 000 = 9 000 a 20 · 50 = 1 000, součet je 9 000 + 1 000 = 10 000. Pak 10 000 : 100 = 100.", "V závorce: 6 · 12 = 72 a 36 : 4 = 9, tedy 72 − 9 = 63. Pak 90 − 63 = 27.", "V závorce: 20 · 6 = 120 a 420 − 120 = 300. Pak 5 · 300 = 1 500 a 2 000 − 1 500 = 500."]);
na("P5_POT_02", "Celou závorku spočítej jako samostatný příklad. I v ní má násobení a dělení přednost.", [], "Kolik je 30 − (4 · 5 − 6)?", "16", ["4", "36"], "V závorce je 20 − 6 = 14 a 30 − 14 = 16.", "Nejdřív dopočítej celou závorku, teprve pak odečítej.");
priklady("P5_POT_03", ["48 : 6 · 2 − (15 − 3 · 4)", "7 · (81 : 9 + 1) − 64 : 8", "1 000 − 10 · (100 − 45 : 5)"],
  ["Závorka: 3 · 4 = 12 a 15 − 12 = 3. Dělení a násobení počítej zleva: 48 : 6 = 8 a 8 · 2 = 16. Pak 16 − 3 = 13.", "Závorka: 81 : 9 = 9 a 9 + 1 = 10. Pak 7 · 10 = 70 a 64 : 8 = 8, tedy 70 − 8 = 62.", "Závorka: 45 : 5 = 9 a 100 − 9 = 91. Pak 10 · 91 = 910 a 1 000 − 910 = 90."]);
na("P5_POT_03", "Když stojí dělení a násobení vedle sebe, počítej je zleva doprava.", [], "Kolik je 24 : 4 · 3?", "18", ["2", "8"], "Zleva: 24 : 4 = 6 a 6 · 3 = 18.", "Nenásob nejdřív 4 · 3, postupuj zleva.");

{ const id = "P5_POT_04", h = hodnota;
  S.tv(id, 3, PO, ROZ, [["Výrazy 20 − 4 · 3 a (20 − 4) · 3 mají stejnou hodnotu.", h("20 − 4 · 3") === h("(20 − 4) · 3")], ["Když ve výrazu 40 : 8 − 3 dáme do závorky 8 − 3, výsledek se zvětší.", h("40 : (8 − 3)") > h("40 : 8 − 3")], ["Hodnota výrazu 100 − (30 − 20) je o 40 větší než hodnota výrazu 100 − 30 − 20.", h("100 − (30 − 20)") - h("100 − 30 − 20") === 40]],
    ["První výraz: 20 − 4 · 3 = 8. Druhý výraz: 16 · 3 = 48. První tvrzení neplatí.", "Bez závorky: 40 : 8 − 3 = 2. Se závorkou: 40 : 5 = 8. Druhé tvrzení platí.", "Se závorkou: 100 − 10 = 90. Bez závorky: 100 − 30 − 20 = 50. Rozdíl je 90 − 50 = 40. Třetí tvrzení platí."], T);
  na(id, "Spočítej u každého tvrzení oba výrazy zvlášť a teprve potom je porovnej.", [], "Kolik je (12 − 2) · 3?", "30", ["6", "36"], "V závorce je 10 a 10 · 3 = 30.", "Závorka má přednost před násobením."); }

{ const id = "P5_POT_05", v = ["36 : 6 + 3 · 2", "36 : (6 + 3) · 2", "(36 : 6 + 3) · 2"].map((x) => [x, String(hodnota(x))]);
  S.af(id, 3, PO, "Závorky mění výsledek. Ke každému výrazu přiřaď jeho hodnotu (A–F).", ["2", "8", "12", "15", "18", "36"], v,
    ["Bez závorek nejdřív 36 : 6 = 6 a 3 · 2 = 6, potom 6 + 6 = 12", "Nejdřív závorka 6 + 3 = 9, potom zleva 36 : 9 = 4 a 4 · 2 = 8", "V závorce 36 : 6 = 6 a 6 + 3 = 9, potom 9 · 2 = 18"], T);
  na(id, "Čísla a znaménka jsou všude stejná, liší se jen závorky. Začni vždy tím, co je v závorce.", [], "Kolik je 20 : (2 + 3) · 2?", "8", ["2", "26"], "Závorka je 5, potom zleva 20 : 5 = 4 a 4 · 2 = 8.", "Po závorce počítej dělení a násobení zleva doprava."); }

{ const id = "P5_POT_06"; jen(S, id, 200, (x) => x / 7 - 5 === 4, [63]); jen(S, id, 200, (x) => (x + 16) / 5 === 8, [24]); jen(S, id, 200, (x) => 90 - 6 * x === 48, [7]);
  S.pu(id, 3, DO, "Doplň místo □ taková čísla, aby platily rovnosti.", [["□ : 7 − 5 = 4", 63], ["(□ + 16) : 5 = 8", 24], ["90 − 6 · □ = 48", 7]],
    ["Od podílu jsme odečetli 5 a vyšlo 4, podíl je tedy 4 + 5 = 9. Číslo je 9 · 7 = 63.", "Závorka dělená pěti je 8, závorka je tedy 8 · 5 = 40. Číslo je 40 − 16 = 24.", "Od 90 jsme odečetli 90 − 48 = 42. To je 6 · □, číslo je 42 : 6 = 7."], T);
  na(id, "Postupuj od výsledku pozpátku. Místo dělení násob, místo odčítání přičítej.", [], "Které číslo patří místo □? □ : 3 + 1 = 6", "15", ["21", "17"], "Pozpátku: 6 − 1 = 5 a 5 · 3 = 15.", "Nejdřív odečti 1, potom násob třemi."); }

{ const id = "P5_POT_07"; const r = []; for (let a = 1; a < 50; a++) for (let b = 1; b < 50; b++) for (let c = 1; c < 50; c++) if (a * c === 24 && 40 % a === 0 && b * (40 / a) === 35) r.push(b * c); je(S, id, "různé výsledky", new Set(r).size, 1); je(S, id, "výsledek", r[0], 21);
  const c = 52, x0 = 14, y0 = 12, bunka = (i, j, s, fill) => [rect(x0 + j * c, y0 + i * 40, c, 40, fill), pis(x0 + j * c + c / 2, y0 + i * 40 + 26, s, { size: 17 })];
  S.jedna(id, 3, DO, "V tabulce je v každém bílém poli součin čísla na začátku řádku a čísla nahoře ve sloupci. Čísla v tmavších polích někdo smazal, všechna byla celá a kladná. Které číslo patří místo otazníku?", 21,
    ["Čísla 40 a 35 jsou ve stejném sloupci, obě vznikla násobením stejným číslem nahoře. Může to být 5 (nebo 1).", "Kdyby nahoře byla 1, byl by první řádek 40 a součin 24 by nevyšel. Nahoře je tedy 5, řádky jsou 40 : 5 = 8 a 35 : 5 = 7.", "První sloupec má nahoře 24 : 8 = 3. Místo otazníku patří 7 · 3 = 21."],
    obr(S, id, x0 * 2 + 3 * c, y0 * 2 + 120, [...bunka(0, 0, "·", "#C9DDF0"), ...bunka(0, 1, "", "#C9DDF0"), ...bunka(0, 2, "", "#C9DDF0"), ...bunka(1, 0, "", "#C9DDF0"), ...bunka(1, 1, "24", "#ffffff"), ...bunka(1, 2, "40", "#ffffff"), ...bunka(2, 0, "", "#C9DDF0"), ...bunka(2, 1, "?", "#ffffff"), ...bunka(2, 2, "35", "#ffffff")], "Tabulka násobení se smazanými čísly na okrajích, v poli jsou součiny 24, 40, otazník a 35"));
  na(id, "Hledej číslo nad druhým sloupcem. Musí jím jít vydělit 40 i 35.", ["všechna byla celá a kladná"], "V jednom sloupci jsou součiny 12 a 18, nahoře není 1, 2 ani 3. Které číslo je nahoře?", "6", ["4", "9"], "Číslem 6 jde vydělit 12 i 18.", "Zkus, zda tvým číslem jde vydělit 12 i 18."); }

{ const id = "P5_POT_08"; let n = 0; for (let i = 1; i <= 60; i++) n += [...String(i)].filter((c) => c === "5").length; je(S, id, "pětky", n, 16);
  S.ae(id, 3, LO, "Domy v ulici mají čísla od 1 do 60. Na každém domě je tabulka s jeho číslem. Kolikrát je na všech tabulkách dohromady číslice 5?", "16krát", ["6krát", "10krát", "15krát", "17krát"],
    ["Na místě jednotek je pětka u čísel 5, 15, 25, 35, 45 a 55. To je 6krát.", "Na místě desítek je pětka u čísel 50 až 59. To je 10krát.", "Číslo 55 má pětky dvě, počítá se v obou skupinách. Dohromady je to 6 + 10 = 16."], T);
  na(id, "Počítej zvlášť pětky na místě jednotek a zvlášť na místě desítek.", ["od 1 do 60"], "Kolikrát napíšeš číslici 1, když napíšeš čísla od 1 do 12?", "5krát", ["4krát", "3krát"], "Čísla 1, 10, 11 a 12: v čísle 11 je jednička dvakrát.", "V čísle 11 jsou jedničky dvě."); }

{ const id = "P5_POT_09"; jen(S, id, 84, (a, b) => a + b === 84 && a === 3 * b, [63, 21]); jen(S, id, 200, (a) => a - a / 4 === 45, [60]);
  S.pu(id, 3, LO, "Najdi hledaná čísla.", [["Součet dvou čísel je 84, jedno je třikrát větší než druhé. Které je menší z nich?", 21], ["Rozdíl dvou čísel je 45, jedno je čtyřikrát větší než druhé. Které je větší z nich?", 60]],
    ["Menší číslo je jeden díl, větší tři díly. Součet má 4 díly, menší číslo je 84 : 4 = 21.", "Ve druhé dvojici je menší číslo jeden díl a větší čtyři díly. Rozdíl jsou 3 díly, jeden díl je 45 : 3 = 15.", "Větší číslo je 4 · 15 = 60. Zkouška: 60 − 15 = 45."], T);
  na(id, "Menší číslo si nakresli jako jeden díl. Kolik dílů má pak součet a kolik rozdíl?", [], "Součet dvou čísel je 20, jedno je čtyřikrát větší. Které je menší?", "4", ["5", "16"], "Součet má 5 dílů a 20 : 5 = 4.", "K čtyřem dílům většího přidej ještě díl menšího."); }

{ const id = "P5_POT_10"; const s = (a, b, k = 1) => { let v = 0; for (let i = a; i <= b; i += k) v += i; return v; }; je(S, id, "1–20", s(1, 20), 210); je(S, id, "21–40", s(21, 40), 610); je(S, id, "sudá", s(2, 40, 2), 420);
  S.pu(id, 3, LO, "Součet všech celých čísel od 1 do 20 je 210. Využij to a najdi výsledky co nejrychleji.", [["Jaký je součet všech celých čísel od 21 do 40?", 610], ["Jaký je součet všech sudých čísel od 2 do 40?", 420]],
    ["Čísla od 21 do 40 jsou stejná jako čísla od 1 do 20, jen je každé o 20 větší. Čísel je 20, přibude tedy 20 · 20 = 400.", "Součet je 210 + 400 = 610.", "Sudá čísla 2, 4, 6, …, 40 jsou dvojnásobky čísel 1, 2, 3, …, 20. Součet je také dvojnásobný: 2 · 210 = 420."], T);
  na(id, "Nesčítej všechno znovu. Porovnej 21 s 1, 22 s 2 a tak dál. O kolik je každé číslo větší?", ["je 210"], "Součet 1 + 2 + 3 je 6. Kolik je 11 + 12 + 13?", "36", ["16", "66"], "Každé ze tří čísel je o 10 větší: 6 + 30 = 36.", "O deset vzrostla všechna tři čísla, ne jen jedno."); }

// ═════════ Jednotky, čas, peníze ═════════
const J = okruh("p5_jednotky"), CA = "p5_cas", CE = "p5_ceny", MI = "p5_mince";
{ const id = "P5_JET_01"; je(J, id, "cíl", cas(8, 35 + 300 + 25 + 40), "14:40"); je(J, id, "do přestávky", 10 * 60 + 50 - (8 * 60 + 35), 135);
  J.pu(id, 3, CA, "Turisté vyšli z chaty v 8:35. Celkem šli přesně 5 hodin a cestou měli dvě přestávky, první trvala 25 minut a druhá 40 minut. První přestávka začala v 10:50.", [["V kolik hodin došli do cíle? Napiš čas ve tvaru hodiny:minuty.", "14:40"], ["Kolik minut šli od chaty k první přestávce?", 135, "minut"], ["Kolik minut chůze jim zbývalo po první přestávce?", 165, "minut"]],
    ["Cesta i s přestávkami trvala 5 hodin a 25 + 40 = 65 minut, to je 6 hodin a 5 minut. Od 8:35 to je do 14:40.", "Od 8:35 do 10:35 jsou 2 hodiny, do 10:50 ještě 15 minut. To je 120 + 15 = 135 minut.", "Celkem šli 5 hodin, tedy 5 · 60 = 300 minut. Zbývalo 300 − 135 = 165 minut."], T);
  na(id, "Do 5 hodin chůze se přestávky nepočítají. Přičti je zvlášť.", ["8:35", "5 hodin", "25 minut", "40 minut"], "Film začal v 17:40 a s desetiminutovou přestávkou trval 1 hodinu 30 minut. V kolik skončil?", "19:10", ["19:20", "18:70"], "Přestávka je v celkové době už započítaná.", "Přičti 1 hodinu a pak 30 minut. Hodina má 60 minut."); }

{ const id = "P5_JET_02"; jen(J, id, 120, (b, k) => b + k === 4 * 25 + 20 && k === b + 30, [45, 75]);
  J.pu(id, 3, CA, "Tereza a Vojta trénovali stejně dlouho. Tereza plavala čtyřikrát 25 minut a pak ještě 20 minut posilovala. Vojta nejdřív běhal a pak jel na kole. Na kole jel o 30 minut déle, než běhal.", [["Kolik hodin trénovala Tereza?", 2, "hodiny"], ["Kolik minut Vojta běhal?", 45, "minut"], ["Kolik minut jel Vojta na kole?", 75, "minut"]],
    ["Tereza plavala 4 · 25 = 100 minut. S posilováním to je 100 + 20 = 120 minut, tedy 2 hodiny.", "Vojta trénoval také 120 minut. Bez 30 minut navíc zbývá 120 − 30 = 90 minut na dvě stejné části. Běhal 90 : 2 = 45 minut.", "Na kole jel 45 + 30 = 75 minut. Zkouška: 45 + 75 = 120."], T);
  na(id, "Tereza ti prozradí, jak dlouho trénoval i Vojta. Jeho čas pak rozděl na dvě části.", ["stejně dlouho", "o 30 minut déle"], "Dvě části mají dohromady 50 minut, druhá je o 10 minut delší. Jak dlouhá je první?", "20 minut", ["25 minut", "15 minut"], "50 − 10 = 40 a polovina je 20.", "Nejdřív odečti rozdíl, potom teprve děl dvěma."); }

{ const id = "P5_JET_03"; const A = [], B = []; for (let t = 0; t <= 180; t += 12) A.push(t); for (let t = 0; t <= 180; t += 20) B.push(t); const sp = A.filter((t) => B.includes(t)); je(J, id, "první", sp[1], 60); je(J, id, "počet", sp.length, 4); je(J, id, "A mezi", A.filter((t) => t > 0 && t < 60).length, 4);
  J.pu(id, 3, CA, "Autobus číslo 1 odjíždí z náměstí každých 12 minut, autobus číslo 2 každých 20 minut. V 7:00 odjely oba zároveň.", [["V kolik hodin odjedou oba autobusy zase zároveň? Napiš čas ve tvaru hodiny:minuty.", "8:00"], ["Kolikrát odjedou oba zároveň od 7:00 do 10:00? Započítej i odjezdy v 7:00 a v 10:00.", 4]],
    ["Autobus 1 jede za 12, 24, 36, 48 a 60 minut. Autobus 2 za 20, 40 a 60 minut.", "Poprvé se sejdou za 60 minut, tedy v 8:00.", "Zároveň odjíždějí vždy po hodině: v 7:00, 8:00, 9:00 a 10:00. To je 4krát."], T);
  na(id, "Vypiš si odjezdy obou autobusů po 7:00 a hledej první stejný čas.", ["každých 12 minut", "každých 20 minut"], "Jeden zvon zvoní každé 3 minuty, druhý každých 5 minut. Teď zvonily oba. Za kolik minut zase zazvoní spolu?", "za 15", ["za 8", "za 30"], "3, 6, 9, 12, 15 a 5, 10, 15: poprvé společně za 15.", "Vypiš si násobky tří a násobky pěti."); }

{ const id = "P5_JET_04";
  J.tv(id, 3, CA, `Jeden díl seriálu trvá 35 minut. ${ROZ}`, [["Za 2 hodiny se dají zhlédnout 4 celé díly.", 4 * 35 <= 120], ["Šest dílů trvá dohromady přesně 3 a půl hodiny.", 6 * 35 === 210], ["Když začnu v 18:50 a pustím si dva díly hned za sebou, skončím ve 20:00.", cas(18, 50 + 70) === "20:00"]],
    ["Čtyři díly trvají 4 · 35 = 140 minut, 2 hodiny mají jen 120 minut. První tvrzení neplatí.", "Šest dílů trvá 6 · 35 = 210 minut. Tři a půl hodiny je 180 + 30 = 210 minut. Druhé tvrzení platí.", "Dva díly trvají 2 · 35 = 70 minut, tedy 1 hodinu a 10 minut. Od 18:50 to je do 20:00. Třetí tvrzení platí."], T);
  na(id, "Převeď hodiny na minuty, potom porovnávej.", ["35 minut"], "Kolik minut je 2 a půl hodiny?", "150", ["250", "130"], "2 · 60 = 120 a půl hodiny je 30.", "Hodina má 60 minut, půlhodina 30 minut."); }

{ const id = "P5_JET_05"; je(J, id, "400 g", (320 * 400) / 1000, 128); je(J, id, "80 Kč", (80 * 1000) / 320, 250);
  J.pu(id, 3, CE, "Jeden kilogram sýra stojí 320 korun.", [["Kolik korun zaplatíš za 400 gramů sýra?", 128, "Kč"], ["Kolik gramů sýra koupíš za 80 korun?", 250, "g"]],
    ["Kilogram má 1 000 gramů, 100 gramů je desetina. Stojí 320 : 10 = 32 korun.", "400 gramů stojí 4 · 32 = 128 korun.", "80 korun je čtvrtina z 320, protože 4 · 80 = 320. Koupíš čtvrtinu kilogramu: 1 000 : 4 = 250 gramů."], T);
  na(id, "Zjisti cenu 100 gramů. U druhé otázky porovnej 80 korun s cenou celého kilogramu.", ["kilogram sýra", "320 korun"], "Kilogram ořechů stojí 200 korun. Kolik korun stojí 300 gramů?", "60", ["600", "20"], "100 gramů stojí 20 korun, 300 gramů třikrát víc.", "Nejdřív najdi cenu 100 gramů, je to desetina ceny kilogramu."); }

{ const id = "P5_JET_06"; je(J, id, "podíl", ((65 / 10) * 40) / 5, 52);
  J.ae(id, 3, CE, "Vytištění 10 fotek stojí 65 korun, cena každé fotky je stejná. Pět kamarádů si nechalo vytisknout 40 fotek a zaplatili je rovným dílem. Kolik korun dal každý?", "52 korun", ["65 korun", "26 korun", "50 korun", "130 korun"],
    ["40 fotek je 4krát po 10 fotkách.", "Tisk stál 4 · 65 = 260 korun.", "Každý z pěti kamarádů dal 260 : 5 = 52 korun."], T);
  na(id, "Cenu jedné fotky počítat nemusíš. Kolikrát je 10 fotek ve 40 fotkách?", ["10 fotek stojí 65 korun", "40 fotek"], "Tucet vajec stojí 60 korun. Kolik stojí tři tucty?", "180", ["20", "63"], "Třikrát víc vajec stojí třikrát víc: 3 · 60 = 180.", "Kolikrát víc kusů, tolikrát vyšší cena."); }

{ const id = "P5_JET_07"; je(J, id, "úspora", 2 * 180 + 3 * 90 - 540, 90); je(J, id, "dospělý a 4 děti", 180 + 4 * 90, 540); jen(J, id, 20, (n) => 180 + 90 * n <= 500 && 180 + 90 * (n + 1) > 500, [3]);
  J.pu(id, 3, CE, "Vstupné do zoo stojí pro dospělého 180 korun, dítě platí polovinu. Rodinná vstupenka pro 2 dospělé a 3 děti stojí 540 korun.", [["Kolik korun ušetří 2 dospělí a 3 děti, když si koupí rodinnou vstupenku?", 90, "Kč"], ["Kolik nejvíc dětí může jít do zoo s jedním dospělým, když mají 500 korun?", 3]],
    ["Dítě platí 180 : 2 = 90 korun.", "Jednotlivě by zaplatili 2 · 180 + 3 · 90 = 630 korun. Ušetří 630 − 540 = 90 korun.", "Po zaplacení dospělého zbude 500 − 180 = 320 korun. Tři děti stojí 3 · 90 = 270 korun, čtyři už 4 · 90 = 360 korun. Mohou jít nejvíc 3 děti."], T);
  na(id, "Nejdřív zjisti cenu pro dítě a spočítej, kolik by rodina zaplatila bez rodinné vstupenky.", ["dítě platí polovinu", "540 korun"], "Lístek stojí 40 korun, pět lístků v balíčku 170 korun. Kolik korun ušetříš na balíčku?", "30", ["130", "40"], "Jednotlivě 5 · 40 = 200 a 200 − 170 = 30.", "Spočítej pět lístků jednotlivě a porovnej s balíčkem."); }

{ const id = "P5_JET_08"; jen(J, id, 60, (n) => 2 * n + 5 * n + 20 * n === 135, [5]);
  J.pu(id, 3, MI, "Jakub má v kasičce stejný počet dvoukorun, pětikorun a dvacetikorun. Jiné mince tam nejsou. Celkem má 135 korun.", [["Kolik mincí má Jakub celkem?", 15], ["Kolik korun má Jakub ve dvacetikorunách?", 100, "Kč"]],
    ["Vezmeme od každého druhu jednu minci: 2 + 5 + 20 = 27 korun.", "Takových trojic musí být tolik, aby daly 135 korun. Protože 5 · 27 = 135, je jich 5. Mincí je 5 · 3 = 15.", "Dvacetikorun je 5, to je 5 · 20 = 100 korun."], T);
  na(id, "Skládej mince do stejných skupin, v každé je jedna od každého druhu. Jakou má skupina hodnotu?", ["stejný počet", "135 korun"], "Eva má stejně korun a pětikorun, celkem 24 korun. Kolik má pětikorun?", "4", ["6", "5"], "Dvojice má hodnotu 6 korun a 4 · 6 = 24.", "Spoj jednu korunu a jednu pětikorunu. Kolik takových dvojic dá 24?"); }

{ const id = "P5_JET_09", m = [2, 2, 5, 5, 10, 10], c = new Set(); m.forEach((a, i) => m.forEach((b, j) => { if (j > i) c.add(a + b); }));
  J.tv(id, 3, MI, `V kapse jsou dvě dvoukoruny, dvě pětikoruny a dvě desetikoruny. Vytáhneš z ní najednou dvě mince. ${ROZ}`, [["Můžeš vytáhnout přesně 12 korun.", c.has(12)], ["Nejvíc můžeš vytáhnout 15 korun.", Math.max(...c) === 15], ["Vytáhnout můžeš právě 6 různých částek.", c.size === 6]],
    ["Desetikoruna a dvoukoruna dají 10 + 2 = 12 korun. První tvrzení platí.", "Dvě desetikoruny dají 10 + 10 = 20 korun, to je víc než 15. Druhé tvrzení neplatí.", "Možné částky: 2 + 2 = 4, 2 + 5 = 7, 5 + 5 = 10, 2 + 10 = 12, 5 + 10 = 15 a 10 + 10 = 20. Je jich 6. Třetí tvrzení platí."], T);
  na(id, "Vypiš si všechny dvojice mincí. Dvojice může být i ze dvou stejných mincí.", ["dvě mince"], "V kapse jsou dvě koruny a dvě pětikoruny. Kolik různých částek můžeš vytáhnout dvěma mincemi?", "3", ["2", "4"], "Částky 2, 6 a 10 korun.", "Vypiš dvojice: dvě koruny, koruna s pětikorunou, dvě pětikoruny."); }

{ const id = "P5_JET_10"; je(J, id, "dm", 30 - 8, 22); je(J, id, "g", 1200 - 500, 700); je(J, id, "min", 300 - 260, 40);
  J.pu(id, 3, "p5_prevody", "Doplň místo □ taková čísla, aby platily rovnosti.", [["3 m − 8 dm = □ dm", 22], ["půl kilogramu + □ g = 1 kg 200 g", 700], ["5 hodin − □ minut = 4 hodiny 20 minut", 40]],
    ["3 metry jsou 30 decimetrů a 30 − 8 = 22.", "Půl kilogramu je 500 gramů, 1 kg 200 g je 1 200 gramů. Chybí 1 200 − 500 = 700 gramů.", "Od 4 hodin 20 minut do 5 hodin chybí 60 − 20 = 40 minut."], T);
  na(id, "V každé rovnosti převeď všechno na stejnou, menší jednotku.", [], "Které číslo patří místo □? 2 m − □ dm = 15 dm", "5", ["13", "35"], "2 metry jsou 20 decimetrů a 20 − 15 = 5.", "Nejdřív převeď metry na decimetry."); }
