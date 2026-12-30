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

{ const id = "P5_POT_08", dvoj = Array.from({ length: 90 }, (_, i) => i + 10), ob = (n) => (n % 10) * 10 + Math.floor(n / 10), c = (n) => (n % 10) + Math.floor(n / 10); je(S, id, "součet 9", dvoj.filter((n) => c(n) === 9).length, 9); je(S, id, "prohození", dvoj.filter((n) => c(n) === 9 && n - ob(n) === 27).join(), "63"); je(S, id, "o 4", [...new Set(dvoj.filter((n) => Math.floor(n / 10) - (n % 10) === 4).map((n) => n - ob(n)))].join(), "36");
  S.pu(id, 3, LO, "Hrajeme si s dvojcifernými čísly a s jejich číslicemi.", [["Kolik dvojciferných čísel má součet číslic 9?", 9], ["Číslo má součet číslic 9. Když jeho číslice prohodíme, dostaneme číslo o 27 menší. Které číslo to je?", 63], ["Jiné číslo má na místě desítek o 4 větší číslici než na místě jednotek. O kolik se zmenší, když číslice prohodíme?", 36]],
    ["Vypiš je: 18, 27, 36, 45, 54, 63, 72, 81 a 90. Je jich 9.", "Zkoušej čísla ze seznamu, která se prohozením zmenší: 54 − 45 = 9, 63 − 36 = 27. Hledané číslo je 63.", "Vyzkoušej třeba 51 a 15: 51 − 15 = 36. Stejně vyjde 62 − 26 = 36 i 95 − 59 = 36."], T);
  na(id, "Čísla se součtem číslic 9 si vypiš po řadě od nejmenšího.", [], "Kolik dvojciferných čísel má součet číslic 3?", "3", ["2", "4"], "Jsou to 12, 21 a 30.", "Nezapomeň na číslo s nulou."); }

{ const id = "P5_POT_09"; jen(S, id, 84, (a, b) => a + b === 84 && a === 3 * b, [63, 21]); jen(S, id, 200, (a) => a - a / 4 === 45, [60]);
  S.pu(id, 3, LO, "Najdi hledaná čísla.", [["Součet dvou čísel je 84, jedno je třikrát větší než druhé. Které je menší z nich?", 21], ["Rozdíl dvou čísel je 45, jedno je čtyřikrát větší než druhé. Které je větší z nich?", 60]],
    ["Menší číslo je jeden díl, větší tři díly. Součet má 4 díly, menší číslo je 84 : 4 = 21.", "Ve druhé dvojici je menší číslo jeden díl a větší čtyři díly. Rozdíl jsou 3 díly, jeden díl je 45 : 3 = 15.", "Větší číslo je 4 · 15 = 60. Zkouška: 60 − 15 = 45."], T);
  na(id, "Menší číslo si nakresli jako jeden díl. Kolik dílů má pak součet a kolik rozdíl?", [], "Součet dvou čísel je 20, jedno je čtyřikrát větší. Které je menší?", "4", ["5", "16"], "Součet má 5 dílů a 20 : 5 = 4.", "K čtyřem dílům většího přidej ještě díl menšího."); }

{ const id = "P5_POT_10"; jen(S, id, 9, (x) => 30 + x + 10 * x + 5 === 79, [4]); jen(S, id, 9, (x) => (10 * x + 2) * 3 === 106 + 10 * x, [5]); jen(S, id, 9, (x) => 601 + 10 * x - (10 * x + 8) === 503 + 10 * x, [9]);
  S.pu(id, 3, DO, "V každém příkladu je pod všemi znaky □ schovaná jedna stejná číslice. Která to je?", [["3□ + □5 = 79", 4], ["□2 · 3 = 1□6", 5], ["6□1 − □8 = 5□3", 9]],
    ["Na místě jednotek je □ + 5 = 9, takže □ = 4. Zkouška: 34 + 45 = 79.", "Trojnásobek čísla □2 je mezi 100 a 200, na místě desítek proto může být 4, 5 nebo 6. 42 · 3 = 126, 52 · 3 = 156, 62 · 3 = 186. Stejná číslice vyšla jen u 5.", "Od čísla 6□1 odečítáme dvojciferné číslo a výsledek začíná pětkou. Číslice □ proto musí být velká. Když zkusíš 9, vyjde 691 − 98 = 593 a to sedí. Pro 8 by bylo 681 − 88 = 593, ale uprostřed výsledku by musela být 8."], T);
  na(id, "Začni místem jednotek. Když nestačí, zkoušej číslice jednu po druhé.", ["jedna stejná číslice"], "Která číslice patří místo □? 2□ + □1 = 54", "3", ["2", "4"], "23 + 31 = 54.", "Jednotky: □ + 1 = 4."); }

// ═════════ Jednotky, čas, peníze ═════════
const J = okruh("p5_jednotky"), CA = "p5_cas", CE = "p5_ceny", MI = "p5_mince";
{ const id = "P5_JET_01"; je(J, id, "cíl", cas(8, 35 + 300 + 25 + 40), "14:40"); je(J, id, "do přestávky", 10 * 60 + 50 - (8 * 60 + 35), 135);
  J.pu(id, 3, CA, "Turisté vyšli z chaty v 8:35. Celkem šli přesně 5 hodin a cestou měli dvě přestávky, první trvala 25 minut a druhá 40 minut. První přestávka začala v 10:50.", [["V kolik hodin došli do cíle? Napiš čas ve tvaru hodiny:minuty.", "14:40"], ["Kolik minut šli od chaty k první přestávce?", 135, "minut"], ["Kolik minut chůze jim zbývalo po první přestávce?", 165, "minut"]],
    ["Cesta i s přestávkami trvala 5 hodin a 25 + 40 = 65 minut, to je 6 hodin a 5 minut. Od 8:35 to je do 14:40.", "Od 8:35 do 10:35 jsou 2 hodiny, do 10:50 ještě 15 minut. To je 120 + 15 = 135 minut.", "Celkem šli 5 hodin, tedy 5 · 60 = 300 minut. Zbývalo 300 − 135 = 165 minut."], T);
  na(id, "Do 5 hodin chůze se přestávky nepočítají. Přičti je zvlášť.", ["8:35", "5 hodin", "25 minut", "40 minut"], "Film začal v 17:40 a s desetiminutovou přestávkou trval 1 hodinu 30 minut. V kolik skončil?", "19:10", ["19:20", "18:70"], "Přestávka je v celkové době už započítaná.", "Přičti 1 hodinu a pak 30 minut. Hodina má 60 minut."); }

{ const id = "P5_JET_02", c = 17 * 60 + 10 - (15 * 60 + 40); je(J, id, "celkem", c, 90); je(J, id, "soutěž", c - 15 - 30, 45); je(J, id, "začátek soutěže", 15 * 60 + 40 + 45, 16 * 60 + 25);
  J.pu(id, 3, CA, "Atletický kroužek začíná v 15:40 a končí v 17:10. Nejdřív je rozcvička, která trvá 15 minut. Potom se dvakrát déle trénuje skok a zbytek času patří běhu.", [["Kolik minut trvá celý kroužek?", 90, "minut"], ["V kolik hodin začíná běh? Napiš čas ve tvaru hodiny:minuty.", cas(16, 25)], ["Kolik minut trvá běh?", 45, "minut"]],
    ["Od 15:40 do 17:10 uplyne hodina a 30 minut, to je 90 minut.", "Skok trvá 2 · 15 = 30 minut. S rozcvičkou je to 15 + 30 = 45 minut. Běh začíná 45 minut po 15:40, tedy v 16:25.", "Na běh zbývá 90 − 45 = 45 minut."], T);
  na(id, "Nakresli si čas jako úsečku a rozděl ji na rozcvičku, skok a běh.", ["trvá 15 minut", "dvakrát déle"], "Film začal v 18:50 a trval 80 minut. V kolik skončil?", "20:10", ["19:30", "20:30"], "Hodina je do 19:50 a dalších 20 minut do 20:10.", "80 minut je hodina a 20 minut."); }

{ const id = "P5_JET_03", t = (k) => 10 * 60 + 2 + (k - 1) * 3; je(J, id, "3. sloup", t(3), 608); je(J, id, "7. sloup", t(7), 620); jen(J, id, 20, (m) => (7 - 3) * m === 20 - 8, [3]);
  J.pu(id, 3, CA, "Lanovka jede nahoru pořád stejně rychle a cestou míjí sloupy. Sloupů je 9 a mezi sousedními je vždy stejná vzdálenost. První sloup stojí v dolní stanici, poslední v horní stanici. Třetí sloup minula lanovka v 10:08 a sedmý v 10:20.", [["Kolik minut jede lanovka od jednoho sloupu k dalšímu?", 3, "minuty"], ["V kolik hodin vyjela z dolní stanice? Napiš čas ve tvaru hodiny:minuty.", cas(10, 2)], ["V kolik hodin dojede do horní stanice? Napiš čas ve tvaru hodiny:minuty.", cas(10, 26)]],
    ["Od třetího sloupu k sedmému jsou 4 mezery. Trvaly 20 − 8 = 12 minut, jedna mezera trvá 12 : 4 = 3 minuty.", "Od prvního sloupu ke třetímu jsou 2 mezery, to je 2 · 3 = 6 minut. Lanovka vyjela 6 minut před 10:08, tedy v 10:02.", "Od sedmého sloupu k devátému jsou také 2 mezery, to je 6 minut. Lanovka dojede v 10:26."], T);
  na(id, "Nakresli si sloupy a počítej mezery mezi nimi, ne sloupy.", ["Třetí sloup", "sedmý v 10:20"], "Kolik mezer je mezi druhým a pátým sloupem?", "3", ["4", "5"], "Od druhého ke třetímu, ke čtvrtému a k pátému.", "Počítej mezery, ne sloupy."); }

{ const id = "P5_JET_04";
  J.tv(id, 3, CA, `Jeden díl seriálu trvá 35 minut. ${ROZ}`, [["Za 2 hodiny se dají zhlédnout 4 celé díly.", 4 * 35 <= 120], ["Šest dílů trvá dohromady přesně 3 a půl hodiny.", 6 * 35 === 210], ["Když začnu v 18:50 a pustím si dva díly hned za sebou, skončím ve 20:00.", cas(18, 50 + 70) === "20:00"]],
    ["Čtyři díly trvají 4 · 35 = 140 minut, 2 hodiny mají jen 120 minut. První tvrzení neplatí.", "Šest dílů trvá 6 · 35 = 210 minut. Tři a půl hodiny je 180 + 30 = 210 minut. Druhé tvrzení platí.", "Dva díly trvají 2 · 35 = 70 minut, tedy 1 hodinu a 10 minut. Od 18:50 to je do 20:00. Třetí tvrzení platí."], T);
  na(id, "Převeď hodiny na minuty, potom porovnávej.", ["35 minut"], "Kolik minut je 2 a půl hodiny?", "150", ["250", "130"], "2 · 60 = 120 a půl hodiny je 30.", "Hodina má 60 minut, půlhodina 30 minut."); }

{ const id = "P5_JET_05"; je(J, id, "metr", 360 / 3, 120); je(J, id, "2 a půl metru", 2 * 120 + 120 / 2, 300); je(J, id, "cm", (90 / 30) * 25, 75); je(J, id, "čtvrt metru", 120 / 4, 30);
  J.pu(id, 3, CE, "Tři metry látky stojí 360 korun. Prodavačka odměří každému přesně tolik látky, kolik chce, a cena se počítá podle délky.", [["Kolik korun stojí 1 metr látky?", 120, "korun"], ["Kolik korun stojí 2 metry a 50 centimetrů látky?", 300, "korun"], ["Kolik centimetrů látky koupíš za 90 korun?", 75, "cm"]],
    ["Jeden metr stojí 360 : 3 = 120 korun.", "Padesát centimetrů je půl metru a stojí 120 : 2 = 60 korun. Dva metry stojí 240 korun, dohromady 240 + 60 = 300 korun.", "Čtvrt metru je 25 cm a stojí 120 : 4 = 30 korun. Za 90 korun jsou to 3 takové díly: 3 · 25 = 75 cm."], T);
  na(id, "Začni cenou jednoho metru. Pak hledej, kolik stojí půl metru a čtvrt metru.", ["Tři metry", "360 korun"], "Metr stuhy stojí 20 korun. Kolik stojí 50 centimetrů?", "10 korun", ["50 korun", "40 korun"], "50 centimetrů je půl metru a 20 : 2 = 10.", "Jakou část metru tvoří 50 centimetrů?"); }

{ const id = "P5_JET_06"; je(J, id, "dárek", 8 * 60, 480); je(J, id, "víc", 480 / 6 - 60, 20); jen(J, id, 40, (k) => k * 60 + 120 === 480, [6]);
  J.pu(id, 3, CE, "Osm kamarádů se skládá na společný dárek. Každý má dát 60 korun. Dva z nich ale onemocněli a nedali nic, a tak se ostatní o celou cenu dárku podělili stejným dílem.", [["Kolik korun stál dárek?", 480, "korun"], ["O kolik korun dal každý z ostatních víc, než měl dát původně?", 20, "korun"]],
    ["Dárek stál 8 · 60 = 480 korun.", "Platilo jen 8 − 2 = 6 kamarádů, každý dal 480 : 6 = 80 korun.", "Původně měl každý dát 60 korun. Dal tedy o 80 − 60 = 20 korun víc."], T);
  na(id, "Cena dárku se nezměnila. Změnil se jen počet těch, kdo platí.", ["Osm kamarádů", "Dva z nich"], "Pět dětí si mělo rozdělit bonbony po 4. Jedno odešlo. Kolik dostane každé ze zbylých?", "5", ["4", "6"], "Bonbonů je 5 · 4 = 20 a 20 : 4 = 5.", "Nejdřív spočítej všechny bonbony."); }

{ const id = "P5_JET_07"; je(J, id, "úspora", 2 * 180 + 3 * 90 - 540, 90); je(J, id, "dospělý a 4 děti", 180 + 4 * 90, 540); jen(J, id, 20, (n) => 180 + 90 * n <= 500 && 180 + 90 * (n + 1) > 500, [3]);
  J.pu(id, 3, CE, "Vstupné do zoo stojí pro dospělého 180 korun, dítě platí polovinu. Rodinná vstupenka pro 2 dospělé a 3 děti stojí 540 korun.", [["Kolik korun ušetří 2 dospělí a 3 děti, když si koupí rodinnou vstupenku?", 90, "Kč"], ["Kolik nejvíc dětí může jít do zoo s jedním dospělým, když mají 500 korun?", 3]],
    ["Dítě platí 180 : 2 = 90 korun.", "Jednotlivě by zaplatili 2 · 180 + 3 · 90 = 630 korun. Ušetří 630 − 540 = 90 korun.", "Po zaplacení dospělého zbude 500 − 180 = 320 korun. Tři děti stojí 3 · 90 = 270 korun, čtyři už 4 · 90 = 360 korun. Mohou jít nejvíc 3 děti."], T);
  na(id, "Nejdřív zjisti cenu pro dítě a spočítej, kolik by rodina zaplatila bez rodinné vstupenky.", ["dítě platí polovinu", "540 korun"], "Lístek stojí 40 korun, pět lístků v balíčku 170 korun. Kolik korun ušetříš na balíčku?", "30", ["130", "40"], "Jednotlivě 5 · 40 = 200 a 200 − 170 = 30.", "Spočítej pět lístků jednotlivě a porovnej s balíčkem."); }

{ const id = "P5_JET_08", m = []; for (let p = 0; 5 * p <= 41; p++) if ((41 - 5 * p) % 2 === 0) m.push(p + (41 - 5 * p) / 2); je(J, id, "nejméně", Math.min(...m), 10); je(J, id, "nejvíc", Math.max(...m), 19); je(J, id, "způsobů", m.length, 4);
  J.pu(id, 3, MI, "Eda má v kapse hodně dvoukorun a hodně pětikorun, jiné mince nemá. Chce zaplatit přesně 41 korun, aby mu prodavač nemusel nic vracet.", [["Kolik nejméně mincí může Eda použít?", 10, "mincí"], ["Kolik nejvíc mincí může Eda použít?", 19, "mincí"], ["Kolika různými způsoby může Eda zaplatit?", 4]],
    ["Dvoukoruny dají vždy sudou částku, 41 je liché číslo. Pětikorun proto musí být lichý počet: 1, 3, 5 nebo 7.", "Nejméně mincí je, když použije co nejvíc pětikorun: 7 · 5 = 35 a zbylých 6 korun zaplatí 3 dvoukorunami. To je 7 + 3 = 10 mincí.", "Nejvíc mincí je s jednou pětikorunou: 41 − 5 = 36 korun je 18 dvoukorun. To je 1 + 18 = 19 mincí.", "Pětikorun může být 1, 3, 5 nebo 7, zbytek vždy doplatí dvoukorunami. Způsoby jsou 4."], T);
  na(id, "Zkoušej po řadě: jedna pětikoruna, dvě, tři… Kdy zbytek zaplatíš dvoukorunami?", ["přesně 41 korun"], "Kolik nejméně mincí potřebuješ na 11 korun, když máš jen dvoukoruny a pětikoruny?", "4", ["3", "5"], "Jedna pětikoruna a tři dvoukoruny: 5 + 6 = 11.", "Dvě pětikoruny nejdou, jedna koruna by chyběla."); }

{ const id = "P5_JET_09", m = [2, 2, 5, 5, 10, 10], c = new Set(); m.forEach((a, i) => m.forEach((b, j) => { if (j > i) c.add(a + b); }));
  J.tv(id, 3, MI, `V kapse jsou dvě dvoukoruny, dvě pětikoruny a dvě desetikoruny. Vytáhneš z ní najednou dvě mince. ${ROZ}`, [["Můžeš vytáhnout přesně 12 korun.", c.has(12)], ["Nejvíc můžeš vytáhnout 15 korun.", Math.max(...c) === 15], ["Vytáhnout můžeš právě 6 různých částek.", c.size === 6]],
    ["Desetikoruna a dvoukoruna dají 10 + 2 = 12 korun. První tvrzení platí.", "Dvě desetikoruny dají 10 + 10 = 20 korun, to je víc než 15. Druhé tvrzení neplatí.", "Možné částky: 2 + 2 = 4, 2 + 5 = 7, 5 + 5 = 10, 2 + 10 = 12, 5 + 10 = 15 a 10 + 10 = 20. Je jich 6. Třetí tvrzení platí."], T);
  na(id, "Vypiš si všechny dvojice mincí. Dvojice může být i ze dvou stejných mincí.", ["dvě mince"], "V kapse jsou dvě koruny a dvě pětikoruny. Kolik různých částek můžeš vytáhnout dvěma mincemi?", "3", ["2", "4"], "Částky 2, 6 a 10 korun.", "Vypiš dvojice: dvě koruny, koruna s pětikorunou, dvě pětikoruny."); }

{ const id = "P5_JET_10"; je(J, id, "cm", 300 - 80, 220); je(J, id, "g", 1200 - 500, 700); je(J, id, "min", 300 - 260, 40);
  J.pu(id, 3, "p5_prevody", "Doplň místo □ taková čísla, aby platily rovnosti.", [["3 m − 80 cm = □ cm", 220], ["půl kilogramu + □ g = 1 kg 200 g", 700], ["5 hodin − □ minut = 4 hodiny 20 minut", 40]],
    ["3 metry jsou 300 centimetrů a 300 − 80 = 220.", "Půl kilogramu je 500 gramů, 1 kg 200 g je 1 200 gramů. Chybí 1 200 − 500 = 700 gramů.", "Od 4 hodin 20 minut do 5 hodin chybí 60 − 20 = 40 minut."], T);
  na(id, "V každé rovnosti převeď všechno na stejnou, menší jednotku.", [], "Které číslo patří místo □? 2 m − □ cm = 150 cm", "50", ["148", "350"], "2 metry jsou 200 centimetrů a 200 − 150 = 50.", "Nejdřív převeď metry na centimetry."); }
