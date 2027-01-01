// Chybějící učivo 5. třídy: záporná čísla, desetinná čísla na ose, zápis čísla. Bez počítání se zápornými a desetinnými čísly, to požadavky CERMATu 2027 nechtějí.
import { okruh, na, je, jen, line, pis, rect, SVETLA, NAVY, BLUE, ROZ, PRI } from "./nastroje.mjs";
import { osa, teplomery, svg } from "./kresleni.mjs";
const S = okruh("p5_pocitani"), OSA = "p5_ciselna_osa", CIF = "p5_velka_cisla", T = { testove: true }, D = { dovednost: "zaporna" }, DD = { dovednost: "zaporna" };
const m = (x) => String(x).replace("-", "−").replace(".", ",");

// ── zápis čísla v desítkové soustavě ──
const Z = { dovednost: "velka_cisla" };
{ const id = "P5_CIF_03", c = [0, 3, 5, 8], P = c.flatMap((a) => c.flatMap((b) => c.flatMap((d) => c.map((e) => [a, b, d, e])))).filter((x) => new Set(x).size === 4 && x[0]).map((x) => +x.join("")), max = Math.max(...P), min = Math.min(...P); je(S, id, "max,min", [max, min].join(), "8530,3058");
  S.pu(id, 2, CIF, "Ze čtyř kartiček s číslicemi 0, 3, 5 a 8 skládáme čtyřciferná čísla. Pokaždé použijeme všechny kartičky.", [["Jaké největší číslo složíme?", max], ["Jaké nejmenší číslo složíme?", min]],
    ["Největší číslo má číslice seřazené od největší: 8 530.", "Nejmenší číslo nesmí začínat nulou, nebylo by čtyřciferné. Začne tedy číslicí 3.", "Nula přijde hned na druhé místo a za ni 5 a 8. Nejmenší číslo je 3 058."], Z);
  na(id, "Rozhodni, která číslice patří na místo tisíců. Může tam být nula?", ["čtyřciferná čísla"], "Jaké nejmenší trojciferné číslo složíš z číslic 0, 4, 7?", "407", ["047", "470"], "Začíná čtyřkou, nula je hned za ní.", "Trojciferné číslo nesmí začínat nulou."); }
{ const id = "P5_CIF_05"; const r = []; for (let n = 10000; n < 100000; n++) { const [a, b, c, d, e] = String(n).split("").map(Number); if (a === 3 * e && b === 0 && c === a + e && d === e - 1 && a + b + c + d + e === 17) r.push(n); } je(S, id, "jediné řešení", r.join(), "60812");
  S.jedna(id, 3, CIF, "Pěticiferné číslo má na místě tisíců nulu. Číslice na místě desetitisíců je třikrát větší než číslice na místě jednotek. Číslice na místě stovek je součtem těchto dvou číslic. Číslice na místě desítek je o 1 menší než číslice na místě jednotek. Součet všech číslic je 17. Které číslo to je?", r[0],
    ["Začni číslicí na místě jednotek a zkoušej. Desetitisíce jsou její trojnásobek.", "Pro 1 vyjdou číslice 3, 0, 4, 0, 1 a jejich součet je 3 + 4 + 1 = 8. To je málo.", "Pro 2 vyjdou číslice 6, 0, 8, 1, 2 a jejich součet je 6 + 8 + 1 + 2 = 17. To sedí.", "Pro 3 by na místě stovek mělo být 9 + 3 = 12, a to není číslice. Hledané číslo je 60 812."], T);
  na(id, "Všechny číslice závisí na číslici na místě jednotek. Zkoušej 1, 2, 3.", ["třikrát větší"], "Která číslice je třikrát větší než 3?", "9", ["6", "12"], "3 · 3 = 9.", "Třikrát větší znamená krát 3."); }
{ const id = "P5_CIF_06"; const r = new Set(); for (let n = 100; n < 1000; n++) { const [a, b, c] = String(n).split("").map(Number); if (a === c + 4 && c > 0) r.add(n - (c * 100 + b * 10 + a)); } je(S, id, "jediný rozdíl", [...r].join(), "396");
  S.jedna(id, 3, CIF, "Karolína napsala trojciferné číslo bez nuly. Číslice na místě stovek je v něm o 4 větší než číslice na místě jednotek. Potom tyto dvě číslice navzájem vyměnila. O kolik se její číslo zmenšilo?", 396,
    ["Na místě stovek je teď číslice o 4 menší. Tím se číslo zmenšilo o 4 · 100 = 400.", "Na místě jednotek je teď číslice o 4 větší. Tím se číslo zvětšilo o 4.", "Číslice na místě desítek se nezměnila. Celkem se číslo zmenšilo o 400 − 4 = 396.", "Zkouška na příkladu: číslo 652 se změní na 256 a 652 − 256 = 396."], T);
  na(id, "Sleduj zvlášť, co udělá změna stovek a co změna jednotek.", ["o 4 větší"], "Číslici na místě desítek zmenšíme o 2. O kolik se zmenší číslo?", "o 20", ["o 2", "o 200"], "2 desítky jsou 20.", "Číslice na místě desítek znamená desítky."); }
