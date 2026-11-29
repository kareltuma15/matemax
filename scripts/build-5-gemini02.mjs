// 5. třída, zadání pro Gemini 02 (docs/gemini/02-zacinam-a-tezke-5.md): úrovně Začínám a Těžká v 9 dovednostech
// jednotek, zlomků a obsahu s obvodem (P5_G02_01–63). Úlohy navrhla Gemini 29. 11. 2026, Claude přepočítal výsledky,
// opravil chyby (č. 7 dvojznačné zadání, č. 28 nesložitelná částka, č. 40 dvě stejné možnosti), přeřadil 7 úloh,
// které jsou jen na dva kroky, a nakreslil obrázky ze souřadnic, ze kterých se výsledky nezávisle přepočítají.
// Začínám = obtiznost 1 + zaklad: true (přizpůsobivý trénink je dá na úroveň Začínám přednostně).
// Spuštění: node scripts/build-5-gemini02.mjs → public/obrazky/p5/g02-*.svg a P5_G02_* v src/data/databaze-5.json.
import fs from "node:fs";
import { NAVY, text, line, makeWriter } from "./lib/svg.mjs";

const { write } = makeWriter("p5");
const FILL = "#cfe3f7";
const f = (n) => Math.round(n * 100) / 100;
const poly = (pts, o = {}) => `  <polygon points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(" ")}" fill="${o.fill ?? "#ffffff"}" stroke="${o.stroke ?? NAVY}" stroke-width="${o.w ?? 2.5}" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>\n`;
const rect = (x, y, w, h, o = {}) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o);
const bg = (w, h) => `  <rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>\n`;
const T = (x, y, s, o = {}) => text(x, y, s, { size: 14, fill: NAVY, ...o }) + "\n";
const shoelace = (pts) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const perim = (pts) => pts.reduce((s, p, i) => s + Math.hypot(p[0] - pts[(i + 1) % pts.length][0], p[1] - pts[(i + 1) % pts.length][1]), 0);
let fail = 0;
const ok = (co, podminka) => { if (!podminka) { fail++; console.log("CHYBA:", co); } };

// ── Čtvercová síť: rows = řádky znaků, # = vybarvený čtvereček ──
const cells = (rows) => rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === "#" ? [[x, y]] : [])));
const has = (rows, x, y) => rows[y]?.[x] === "#";
const gridPerim = (rows) => cells(rows).reduce((s, [x, y]) => s + [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !has(rows, x + dx, y + dy)).length, 0);
function sit(name, rows, alt) {
  const c = 30, m = 12, W = rows[0].length, H = rows.length, w = W * c + 2 * m, h = H * c + 2 * m;
  let b = bg(w, h);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) b += `  <rect x="${m + x * c}" y="${m + y * c}" width="${c}" height="${c}" fill="${has(rows, x, y) ? FILL : "#ffffff"}" stroke="#9fb4cc" stroke-width="1"/>\n`;
  for (const [x, y] of cells(rows)) {
    const X = m + x * c, Y = m + y * c;
    if (!has(rows, x, y - 1)) b += line(X, Y, X + c, Y, { w: 3 }) + "\n";
    if (!has(rows, x, y + 1)) b += line(X, Y + c, X + c, Y + c, { w: 3 }) + "\n";
    if (!has(rows, x - 1, y)) b += line(X, Y, X, Y + c, { w: 3 }) + "\n";
    if (!has(rows, x + 1, y)) b += line(X + c, Y, X + c, Y + c, { w: 3 }) + "\n";
  }
  write(name, w, h, b.trimEnd(), alt);
  return { url: `/obrazky/p5/${name}`, width: w, height: h, alt };
}

// ── Rozdělené obrazce pro zlomky: díly jako obdélníky nebo trojúhelníky v jednotkách ──
function dily(name, W, H, k, casti, alt) {
  // casti: [{ pts: [[x,y],...] v jednotkách, plna: bool }]
  const m = 14, w = W * k + 2 * m, h = H * k + 2 * m;
  let b = bg(w, h);
  for (const c of casti) b += poly(c.pts.map(([x, y]) => [m + x * k, m + y * k]), { fill: c.plna ? FILL : "#ffffff", w: 2 });
  b += rect(m, m, W * k, H * k, { fill: "none", w: 3 });
  write(name, w, h, b.trimEnd(), alt);
  const plocha = casti.filter((c) => c.plna).reduce((s, c) => s + shoelace(c.pts), 0);
  return { img: { url: `/obrazky/p5/${name}`, width: w, height: h, alt }, podil: plocha / (W * H), celkem: casti.reduce((s, c) => s + shoelace(c.pts), 0) };
}
const R = (x, y, w, h, plna) => ({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], plna });

// ── Obrazce s popisky v cm (obsah a obvod) ──
function obrazec(name, pts, k, popisky, alt, extra = "") {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const W = Math.max(...xs), H = Math.max(...ys), mx = 40, my = 28, w = W * k + mx + 44, h = H * k + my + 34;
  let b = bg(w, h) + poly(pts.map(([x, y]) => [mx + x * k, my + y * k]), { fill: FILL }) + extra.replaceAll("MX", mx).replaceAll("MY", my);
  for (const [x, y, s, kotva] of popisky) b += T(mx + x * k, my + y * k, s, { anchor: kotva ?? "middle" });
  write(name, w, h, b.trimEnd(), alt);
  return { url: `/obrazky/p5/${name}`, width: w, height: h, alt };
}

const U = []; // úlohy
const add = (u) => U.push(u);
const ZAC = { obtiznost: 1, zaklad: true, cas_sekund: 45 };
const L3 = (cas = 180) => ({ obtiznost: 3, cas_sekund: cas });
const L2 = (cas = 120) => ({ obtiznost: 2, cas_sekund: cas });
const L1 = (cas = 60) => ({ obtiznost: 1, cas_sekund: cas });
const CAS = "Napiš čas ve tvaru hodiny:minuty.";
const min = (h, m) => h * 60 + m;
const hm = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const AE = (moznosti, spravna) => ({ moznosti, spravna, odpoved: moznosti[spravna] });

// ── 1 Jednotky: čas a hodiny (p5_jednotky / p5_cas) ──
const cas = { tema: "p5_jednotky", podtema: "p5_cas" };
add({ n: 1, ...cas, ...ZAC, zadani: "Kolik minut má půl hodiny?", odpoved: String(60 / 2), reseni_kroky: ["Celá hodina má 60 minut.", "Polovina z 60 minut je 60 : 2 = 30 minut."] });
add({ n: 2, ...cas, ...ZAC, zadani: `Vlak vyjel v 8:15 a cesta trvala 40 minut. V kolik hodin vlak přijel? ${CAS}`, odpoved: hm(min(8, 15) + 40), reseni_kroky: ["K minutám přičteme 40: 15 + 40 = 55 minut.", "Hodina zůstává 8, vlak přijel v 8:55."] });
add({ n: 3, ...cas, ...ZAC, zadani: "Trénink začal v 16:00 a skončil v 17:30. Kolik minut trval?", odpoved: String(min(17, 30) - min(16, 0)), reseni_kroky: ["Od 16:00 do 17:00 je 60 minut, od 17:00 do 17:30 je 30 minut.", "Celkem 60 + 30 = 90 minut."] });
add({ n: 4, ...cas, ...L3(), zadani: `Autobus odjíždí ze zastávky každých 25 minut. První jel v 6:10. V kolik hodin pojede pátý autobus? ${CAS}`, odpoved: hm(min(6, 10) + 4 * 25), reseni_kroky: ["Mezi prvním a pátým autobusem jsou jen 4 mezery: 4 · 25 = 100 minut.", "100 minut je 1 hodina a 40 minut.", "6:10 + 1 h 40 min = 7:50."] });
add({ n: 5, ...cas, ...L3(), zadani: `Film skončil ve 20:15. Trval 1 hodinu a 50 minut a před ním běželo 15 minut reklam. V kolik hodin začal program i s reklamami? ${CAS}`, odpoved: hm(min(20, 15) - (110 + 15)), reseni_kroky: ["Film a reklamy dohromady: 1 h 50 min + 15 min = 2 h 5 min.", "Od 20:15 odečteme 2 hodiny: 18:15.", "Odečteme ještě 5 minut: 18:10."] });
add({ n: 6, ...cas, ...L3(), ...AE(["9:30", "9:50", "10:10", "10:20", "11:00"], 1), zadani: "Honza doběhl do cíle v 11:20. Běžel 45 minut, pak si 10 minut odpočinul a znovu běžel 35 minut. V kolik hodin vyběhl?", reseni_kroky: ["Celý čas od startu: 45 + 10 + 35 = 90 minut, tedy 1 hodina a 30 minut.", "11:20 − 1 h = 10:20, 10:20 − 30 min = 9:50.", "Správně je B)."] });
add({ n: 7, ...cas, ...L3(), zadani: `Rychlík měl podle jízdního řádu přijet ve 14:12. Z nádraží ale vyjel pozdě, a proto přijel o 18 minut později. Cesta mu trvala jako vždy 55 minut. V kolik hodin vyjel? ${CAS}`, odpoved: hm(min(14, 12) + 18 - 55), reseni_kroky: ["Skutečně přijel ve 14:12 + 18 min = 14:30.", "Od příjezdu odečteme dobu cesty: 14:30 − 30 min = 14:00, 14:00 − 25 min = 13:35.", "Rychlík vyjel ve 13:35."] });

// ── 2 Jednotky: peníze a ceny (p5_jednotky / p5_ceny) ──
const pen = { tema: "p5_jednotky", podtema: "p5_ceny" };
add({ n: 8, ...pen, ...ZAC, zadani: "Sešit stojí 18 korun. Kolik korun zaplatíš za 3 stejné sešity?", odpoved: String(18 * 3), reseni_kroky: ["Cenu jednoho sešitu vynásobíme počtem kusů: 18 · 3 = 54 korun."] });
add({ n: 9, ...pen, ...ZAC, zadani: "Klára platila nákup za 65 korun stokorunou. Kolik korun jí pokladní vrátí?", odpoved: String(100 - 65), reseni_kroky: ["Od zaplacené částky odečteme cenu nákupu: 100 − 65 = 35 korun."] });
add({ n: 10, ...pen, ...ZAC, zadani: "Čtyři stejné rohlíky stojí dohromady 24 korun. Kolik korun stojí jeden rohlík?", odpoved: String(24 / 4), reseni_kroky: ["Celkovou cenu vydělíme počtem rohlíků: 24 : 4 = 6 korun."] });
add({ n: 11, ...pen, ...L3(), zadani: "Mikina stojí 600 korun. V obchodě je na každou mikinu sleva 150 korun a při koupi dvou kusů dostaneš navíc slevu 100 korun na celý nákup. Kolik korun zaplatíš za 2 mikiny?", odpoved: String(2 * (600 - 150) - 100), reseni_kroky: ["Jedna mikina po slevě: 600 − 150 = 450 korun.", "Dvě mikiny: 2 · 450 = 900 korun.", "Sleva na celý nákup: 900 − 100 = 800 korun."] });
add({ n: 12, ...pen, ...L3(), zadani: "Petr koupil 3 stejná pera a 2 stejné bloky a zaplatil celkem 140 korun. Jeden blok stojí 40 korun. Kolik korun stojí jedno pero?", odpoved: String((140 - 2 * 40) / 3), reseni_kroky: ["Dva bloky stojí 2 · 40 = 80 korun.", "Tři pera stojí 140 − 80 = 60 korun.", "Jedno pero stojí 60 : 3 = 20 korun."] });
{ // 13: nejméně mincí 50 a 20 Kč na 170 Kč (a musí jít zaplatit 120 a zbýt 50)
  let nej = Infinity; for (let a = 0; a * 50 <= 170; a++) { const r = 170 - a * 50; if (r % 20 === 0) nej = Math.min(nej, a + r / 20); }
  ok("13 nejméně mincí", nej === 4);
  add({ n: 13, ...pen, ...L3(), ...AE(["3", "4", "5", "6", "7"], 1), zadani: "Eliška měla v peněžence jen padesátikoruny a dvacetikoruny. Zaplatila 120 korun a zbylo jí 50 korun. Kolik nejméně mincí mohla mít na začátku?", reseni_kroky: ["Na začátku měla 120 + 50 = 170 korun.", "Nejméně mincí bude, když vezme co nejvíc padesátikorun: 3 · 50 = 150 korun, zbylých 20 korun je jedna dvacetikoruna.", "Celkem 3 + 1 = 4 mince. Správně je B)."] });
}
add({ n: 14, ...pen, ...L3(), zadani: "Balení 6 jogurtů stojí 90 korun. Jeden jogurt samostatně stojí 18 korun. O kolik korun ušetříš, když koupíš 12 jogurtů v baleních místo po kusech?", odpoved: String(12 * 18 - 2 * 90), reseni_kroky: ["Dvě balení po 6 kusech: 2 · 90 = 180 korun.", "Dvanáct jogurtů po kusech: 12 · 18 = 216 korun.", "Ušetříš 216 − 180 = 36 korun."] });

// ── 3 Jednotky: převody (p5_jednotky / p5_prevody) ──
const pre = { tema: "p5_jednotky", podtema: "p5_prevody" };
add({ n: 15, ...pre, ...ZAC, zadani: "Kolik centimetrů mají 4 metry?", odpoved: String(4 * 100), reseni_kroky: ["Jeden metr má 100 centimetrů: 4 · 100 = 400 cm."] });
add({ n: 16, ...pre, ...ZAC, zadani: "Kolik gramů mají 2 kilogramy?", odpoved: String(2 * 1000), reseni_kroky: ["Jeden kilogram má 1000 gramů: 2 · 1000 = 2000 g."] });
add({ n: 17, ...pre, ...ZAC, zadani: "Kolik mililitrů mají 3 litry?", odpoved: String(3 * 1000), reseni_kroky: ["Jeden litr má 1000 mililitrů: 3 · 1000 = 3000 ml."] });
add({ n: 18, ...pre, ...L3(), zadani: "Nákladní auto vezlo 2 tuny a 350 kilogramů nákladu. Ve skladu vyložilo 800 kilogramů. Kolik gramů váží náklad, který zůstal v autě?", odpoved: String((2350 - 800) * 1000), reseni_kroky: ["Náklad na začátku: 2 t 350 kg = 2350 kg.", "Po vyložení zbývá 2350 − 800 = 1550 kg.", "Převedeme na gramy: 1550 · 1000 = 1 550 000 g."] });
add({ n: 19, ...pre, ...L3(), zadani: "Ze zahradní hadice teklo 2 hodiny vody, každou minutu 500 mililitrů. Kolik litrů vody vyteklo celkem?", odpoved: String((2 * 60 * 500) / 1000), reseni_kroky: ["2 hodiny jsou 2 · 60 = 120 minut.", "Vyteklo 120 · 500 = 60 000 ml.", "60 000 ml = 60 litrů."] });
add({ n: 20, ...pre, ...L3(), ...AE(["Matěj o 200 m", "Sofie o 200 m", "Matěj o 100 m", "Sofie o 100 m", "oba stejně"], 1), zadani: "Stezka měří 3 kilometry. Matěj ušel 1450 metrů a Sofie 1650 metrů. Kdo ušel dál a o kolik metrů?", reseni_kroky: ["Délka stezky tady není potřeba, porovnáme jen ušlé metry.", "Sofie ušla víc: 1650 − 1450 = 200 m.", "Správně je B)."] });
add({ n: 21, ...pre, ...L2(), zadani: "V kbelíku je 1 litr a 250 mililitrů vody. Kolik mililitrů vody musíme dolít, abychom měli přesně 2 litry?", odpoved: String(2000 - 1250), reseni_kroky: ["2 litry jsou 2000 ml, v kbelíku je 1250 ml.", "Dolít musíme 2000 − 1250 = 750 ml."] });

// ── 4 Zlomky: část celku (p5_zlomky / p5_cast_celku) ──
const cc = { tema: "p5_zlomky", podtema: "p5_cast_celku" };
add({ n: 22, ...cc, ...ZAC, zadani: "Kolik je polovina z 10 jablek?", odpoved: String(10 / 2), reseni_kroky: ["Polovina znamená vydělit dvěma: 10 : 2 = 5 jablek."] });
add({ n: 23, ...cc, ...ZAC, zadani: "Na stole leží 12 bonbonů. Třetina z nich je ovocných. Kolik je ovocných bonbonů?", odpoved: String(12 / 3), reseni_kroky: ["Třetina znamená vydělit třemi: 12 : 3 = 4 bonbony."] });
add({ n: 24, ...cc, ...ZAC, zadani: "Ve třídě je 20 žáků. Čtvrtina z nich dnes chybí. Kolik žáků chybí?", odpoved: String(20 / 4), reseni_kroky: ["Čtvrtina znamená vydělit čtyřmi: 20 : 4 = 5 žáků."] });
add({ n: 25, ...cc, ...L3(), zadani: "V krabici je 36 kuliček. Třetina z nich je červených. Ze zbývajících kuliček je čtvrtina modrých. Kolik je modrých kuliček?", odpoved: String((36 - 36 / 3) / 4), reseni_kroky: ["Červených je 36 : 3 = 12.", "Zbývá 36 − 12 = 24 kuliček.", "Modrých je čtvrtina ze zbytku: 24 : 4 = 6."] });
add({ n: 26, ...cc, ...L3(), zadani: "Na školní výlet jelo 48 dětí. Dvě šestiny dětí si vzaly kšiltovku. Kolik dětí si kšiltovku nevzalo?", odpoved: String(48 - 2 * (48 / 6)), reseni_kroky: ["Jedna šestina ze 48 je 48 : 6 = 8 dětí.", "Kšiltovku má 2 · 8 = 16 dětí.", "Bez kšiltovky je 48 − 16 = 32 dětí."] });
add({ n: 27, ...cc, ...L3(), ...AE(["24 stran", "48 stran", "72 stran", "80 stran", "96 stran"], 1), zadani: "Jakub přečetl tři pětiny knihy, která má 120 stran. Kolik stran mu ještě zbývá dočíst?", reseni_kroky: ["Jedna pětina ze 120 je 120 : 5 = 24 stran.", "Přečetl 3 · 24 = 72 stran, zbývá 120 − 72 = 48 stran.", "Správně je B)."] });
add({ n: 28, ...cc, ...L3(), zadani: "V pokladničce je 180 korun. Osm dvanáctin této částky je ve dvacetikorunách a zbytek v desetikorunách. Kolik je v pokladničce desetikorun?", odpoved: String((180 - 8 * (180 / 12)) / 10), reseni_kroky: ["Jedna dvanáctina ze 180 je 180 : 12 = 15 korun, osm dvanáctin je 8 · 15 = 120 korun.", "V desetikorunách je 180 − 120 = 60 korun.", "To je 60 : 10 = 6 desetikorun."] });
ok("28 dvacetikoruny jdou složit", (8 * (180 / 12)) % 20 === 0);

// ── 5 Zlomky: o zlomek víc, o zlomek míň (p5_zlomky / p5_o_zlomek) ──
const oz = { tema: "p5_zlomky", podtema: "p5_o_zlomek" };
add({ n: 29, ...oz, ...ZAC, zadani: "Které číslo je o polovinu větší než 10?", odpoved: String(10 + 10 / 2), reseni_kroky: ["Polovina z 10 je 5.", "O 5 větší než 10 je 10 + 5 = 15."] });
add({ n: 30, ...oz, ...ZAC, zadani: "Které číslo je o třetinu menší než 9?", odpoved: String(9 - 9 / 3), reseni_kroky: ["Třetina z 9 je 3.", "O 3 menší než 9 je 9 − 3 = 6."] });
add({ n: 31, ...oz, ...ZAC, zadani: "Kniha stála 20 korun. Zdražila o čtvrtinu. Kolik korun stojí teď?", odpoved: String(20 + 20 / 4), reseni_kroky: ["Čtvrtina z 20 je 5 korun.", "Kniha stojí 20 + 5 = 25 korun."] });
add({ n: 32, ...oz, ...L3(), zadani: "Číslo 80 nejdřív zvětšíme o jeho čtvrtinu. Výsledek pak zmenšíme o jeho čtvrtinu. Jaké číslo dostaneme?", odpoved: String((80 + 80 / 4) - (80 + 80 / 4) / 4), reseni_kroky: ["Čtvrtina z 80 je 20, po zvětšení máme 80 + 20 = 100.", "Čtvrtina ze 100 je 25, po zmenšení máme 100 − 25 = 75.", "Pozor: nevyjde zase 80, protože podruhé počítáme čtvrtinu z většího čísla."] });
add({ n: 33, ...oz, ...L3(), zadani: "Cena vstupenky se snížila o třetinu a teď stojí 240 korun. Kolik korun stála vstupenka před slevou?", odpoved: String((240 / 2) * 3), reseni_kroky: ["Po snížení o třetinu zbyly dvě třetiny původní ceny.", "Jedna třetina je 240 : 2 = 120 korun.", "Původní cena jsou tři třetiny: 3 · 120 = 360 korun."] });
add({ n: 34, ...oz, ...L3(), ...AE(["35 kg", "36 kg", "37 kg", "38 kg", "42 kg"], 1), zadani: "Balík vážil 36 kg. Jeho hmotnost se zvětšila o šestinu. Potom se nová hmotnost zmenšila o sedminu. Kolik kilogramů váží balík teď?", reseni_kroky: ["Šestina z 36 je 6, nová hmotnost je 36 + 6 = 42 kg.", "Sedmina ze 42 je 6, po zmenšení 42 − 6 = 36 kg.", "Správně je B)."] });
ok("34", 36 + 36 / 6 - (36 + 36 / 6) / 7 === 36);
add({ n: 35, ...oz, ...L3(), zadani: "Závodník dnes uběhl o čtvrtinu více kilometrů než včera. Dnes uběhl 15 km. Kolik kilometrů uběhl včera?", odpoved: String((15 / 5) * 4), reseni_kroky: ["Dnešní trasa je pět čtvrtin včerejší.", "Jedna čtvrtina je 15 : 5 = 3 km.", "Včera uběhl čtyři čtvrtiny: 4 · 3 = 12 km."] });

// ── 6 Zlomky: zlomek z obrázku (p5_zlomky / p5_zlomek_obrazku) ──
const zo = { tema: "p5_zlomky", podtema: "p5_zlomek_obrazku" };
const zlomek = (p) => { for (let d = 1; d <= 24; d++) { const c = Math.round(p * d); if (Math.abs(c / d - p) < 1e-9) return `${c}/${d}`; } return "?"; };
{
  const o = dily("g02-ctvrtina.svg", 4, 2, 40, [R(0, 0, 2, 1, true), R(2, 0, 2, 1, false), R(0, 1, 2, 1, false), R(2, 1, 2, 1, false)], "Obdélník rozdělený na 4 stejné díly, vybarvený je levý horní");
  ok("36", zlomek(o.podil) === "1/4");
  add({ n: 36, ...zo, ...ZAC, image: o.img, zadani: "Jaká část obdélníku je vybarvená? Napiš zlomek.", odpoved: "1/4", reseni_kroky: ["Obdélník má 4 stejné díly, vybarvený je 1.", "Vybarvená je 1/4 obdélníku."] });
}
{
  const o = dily("g02-tretiny.svg", 3, 3, 40, [R(0, 0, 1, 3, true), R(1, 0, 1, 3, true), R(2, 0, 1, 3, false)], "Čtverec rozdělený na 3 stejné svislé pruhy, vybarvené jsou 2 vlevo");
  ok("37", zlomek(o.podil) === "2/3");
  add({ n: 37, ...zo, ...ZAC, image: o.img, zadani: "Jaká část čtverce je vybarvená? Napiš zlomek.", odpoved: "2/3", reseni_kroky: ["Čtverec má 3 stejné pruhy, vybarvené jsou 2.", "Vybarvené jsou 2/3 čtverce."] });
}
{
  const o = dily("g02-petiny.svg", 5, 2, 36, [0, 1, 2, 3, 4].map((i) => R(i, 0, 1, 2, i >= 1 && i <= 3)), "Obdélník rozdělený na 5 stejných sloupců, vybarvené jsou 3 prostřední");
  ok("38", zlomek(o.podil) === "3/5");
  add({ n: 38, ...zo, ...ZAC, image: o.img, zadani: "Kolik pětin obdélníku je vybarveno? Napiš zlomek.", odpoved: "3/5", reseni_kroky: ["Obdélník má 5 stejných sloupců, vybarvené jsou 3.", "Vybarveny jsou 3/5 obdélníku."] });
}
{
  const o = dily("g02-tri-ctvrtiny.svg", 4, 4, 34, [R(0, 0, 2, 4, true), R(2, 0, 2, 2, true), R(2, 2, 2, 2, false)], "Čtverec: levá polovina vybarvená celá, pravá polovina rozdělená vodorovně na dvě části a vybarvená je horní");
  ok("39", zlomek(o.podil) === "3/4");
  add({ n: 39, ...zo, ...L3(150), image: o.img, zadani: "Jaká část celého čtverce je vybarvená? Napiš zlomek v základním tvaru.", odpoved: "3/4", reseni_kroky: ["Levou polovinu si rozdělíme také vodorovně, celý čtverec má pak 4 stejné čtvrtiny.", "Vybarvené jsou 2 čtvrtiny vlevo a 1 čtvrtina vpravo nahoře.", "Celkem 3/4."] });
}
{
  const casti = [];
  for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) {
    if (y === 0 && x < 2) { casti.push({ pts: [[x, 0], [x + 1, 0], [x, 1]], plna: true }); casti.push({ pts: [[x + 1, 0], [x + 1, 1], [x, 1]], plna: false }); }
    else casti.push(R(x, y, 1, 1, false));
  }
  const o = dily("g02-trojuhelniky.svg", 3, 2, 50, casti, "Obdélník ze 6 stejných čtverečků (2 řady po 3); dva čtverečky v horní řadě jsou rozdělené úhlopříčkou a vybarvený je u obou jen levý horní trojúhelník");
  ok("40", zlomek(o.podil) === "1/6");
  add({ n: 40, ...zo, ...L3(150), image: o.img, ...AE(["1/6", "1/3", "1/4", "1/12", "1/2"], 0), zadani: "Jaká část celého obdélníku je vybarvená?", reseni_kroky: ["Obdélník má 6 stejných čtverečků.", "Dva vybarvené trojúhelníky jsou poloviny čtverečků, dohromady tedy 1 celý čtvereček.", "To je 1 ze 6 čtverečků, tedy 1/6. Správně je A)."] });
}
{
  const casti = [{ pts: [[0, 0], [1, 0], [0.5, 0.5]], plna: true }, { pts: [[1, 0], [1, 1], [0.5, 0.5]], plna: false }, { pts: [[1, 1], [0, 1], [0.5, 0.5]], plna: false }, { pts: [[0, 1], [0, 0], [0.5, 0.5]], plna: false }, R(1, 0, 1, 1, false), R(0, 1, 1, 1, false), R(1, 1, 1, 1, false)];
  const o = dily("g02-sestnactina.svg", 2, 2, 80, casti, "Čtverec rozdělený na 4 menší čtverce; levý horní je rozdělený úhlopříčkami na 4 trojúhelníky a vybarvený je horní z nich");
  ok("41", zlomek(o.podil) === "1/16");
  add({ n: 41, ...zo, ...L3(150), image: o.img, zadani: "Jaká část velkého čtverce je vybarvená? Napiš zlomek.", odpoved: "1/16", reseni_kroky: ["Velký čtverec tvoří 4 malé čtverce.", "Každý malý čtverec by šel rozdělit na 4 takové trojúhelníky, celkem 4 · 4 = 16 trojúhelníků.", "Vybarvený je 1 z 16, tedy 1/16."] });
}
{
  const o = dily("g02-osminy.svg", 4, 2, 44, [R(0, 0, 1, 2, true), R(1, 0, 1, 1, true), R(1, 1, 1, 1, false), R(2, 0, 1, 2, false), R(3, 0, 1, 2, false)], "Obdélník ze 4 svislých pruhů: první celý vybarvený, druhý rozdělený na dvě části a vybarvená je horní, třetí a čtvrtý bílé");
  ok("42", zlomek(o.podil) === "3/8");
  add({ n: 42, ...zo, ...L3(150), image: o.img, zadani: "Jaká část celého obdélníku je vybarvená? Napiš zlomek.", odpoved: "3/8", reseni_kroky: ["Každý ze 4 pruhů rozdělíme na 2 části, celý obdélník má 8 stejných dílů.", "První pruh jsou 2 osminy, horní půlka druhého pruhu je 1 osmina.", "Celkem 3/8."] });
}

// ── 7 Obsah a obvod: obsah (p5_obsah / p5_obsah) ──
const ob = { tema: "p5_obsah", podtema: "p5_obsah" };
{
  const p = [[0, 0], [5, 0], [5, 3], [0, 3]];
  const img = obrazec("g02-obdelnik-5x3.svg", p, 30, [[2.5, -0.35, "5 cm"], [5.25, 1.6, "3 cm", "start"]], "Obdélník se stranami 5 cm a 3 cm");
  add({ n: 43, ...ob, ...ZAC, image: img, zadani: "Jaký je obsah obdélníku na obrázku v cm²?", odpoved: String(shoelace(p)), reseni_kroky: ["Obsah obdélníku je délka krát šířka: 5 · 3 = 15 cm²."] });
}
{
  const p = [[0, 0], [4, 0], [4, 4], [0, 4]];
  const img = obrazec("g02-ctverec-4.svg", p, 30, [[2, -0.35, "4 cm"]], "Čtverec se stranou 4 cm");
  add({ n: 44, ...ob, ...ZAC, image: img, zadani: "Jaký je obsah čtverce na obrázku v cm²?", odpoved: String(shoelace(p)), reseni_kroky: ["Obsah čtverce je strana krát strana: 4 · 4 = 16 cm²."] });
}
{
  const img = sit("g02-rady-2x6.svg", ["######", "######"], "Obdélník ze 2 řad po 6 čtverečcích o straně 1 cm");
  add({ n: 45, ...ob, ...ZAC, image: img, zadani: "Obdélník je složený ze čtverečků o straně 1 cm. Jaký je jeho obsah v cm²?", odpoved: "12", reseni_kroky: ["Obdélník má 2 řady po 6 čtverečcích: 2 · 6 = 12 čtverečků.", "Každý má obsah 1 cm², celkem 12 cm²."] });
}
{
  const p = [[0, 0], [3, 0], [3, 4], [8, 4], [8, 6], [0, 6]];
  const img = obrazec("g02-l-obsah.svg", p, 24, [[1.5, -0.35, "3 cm"], [-0.25, 3.2, "6 cm", "end"], [4, 6.75, "8 cm"], [8.25, 5.2, "2 cm", "start"]], "Obrazec tvaru L: levá strana 6 cm, horní strana 3 cm, spodní strana 8 cm, pravá strana 2 cm");
  ok("46", shoelace(p) === 28);
  add({ n: 46, ...ob, ...L3(), image: img, zadani: "Obrazec se skládá ze dvou obdélníků, všechny úhly jsou pravé. Jaký je jeho obsah v cm²?", odpoved: "28", reseni_kroky: ["Obrazec rozdělíme na spodní obdélník 8 cm × 2 cm a horní obdélník 3 cm × (6 − 2) cm.", "Spodní: 8 · 2 = 16 cm², horní: 3 · 4 = 12 cm².", "Celkem 16 + 12 = 28 cm²."] });
}
{
  const p = [[0, 0], [10, 0], [10, 6], [0, 6]];
  const vnitrni = `  <rect x="${f(40 + 3 * 22)}" y="${f(28 + 1 * 22)}" width="${4 * 22}" height="${4 * 22}" fill="#ffffff" stroke="${NAVY}" stroke-width="2" stroke-dasharray="6 4"/>\n`;
  const img = obrazec("g02-vyrez.svg", p, 22, [[5, -0.35, "10 cm"], [10.25, 3.2, "6 cm", "start"], [5, 3.2, "4 cm"]], "Obdélník 10 cm × 6 cm, uvnitř vyříznutý čtverec 4 cm × 4 cm; vybarvená je část mimo čtverec", vnitrni);
  add({ n: 47, ...ob, ...L3(150), image: img, ...AE(["16 cm²", "24 cm²", "44 cm²", "56 cm²", "60 cm²"], 2), zadani: "Z obdélníku 10 cm × 6 cm vyřízneme uprostřed čtverec o straně 4 cm. Jaký obsah má vybarvená část, která zůstala?", reseni_kroky: ["Obsah obdélníku: 10 · 6 = 60 cm².", "Obsah vyříznutého čtverce: 4 · 4 = 16 cm².", "Zůstalo 60 − 16 = 44 cm². Správně je C)."] });
  ok("47", 10 * 6 - 16 === 44);
}
add({ n: 48, ...ob, ...L2(), zadani: "Obdélník má obsah 36 cm² a jeho delší strana měří 9 cm. Jaký je obvod obdélníku v cm?", odpoved: String(2 * (9 + 36 / 9)), reseni_kroky: ["Kratší strana: 36 : 9 = 4 cm.", "Obvod: 2 · (9 + 4) = 26 cm."] });
{
  const p = [[0, 0], [5, 0], [5, 3], [8, 3], [8, 8], [0, 8]];
  const odstrizeny = `  <rect x="${40 + 5 * 18}" y="28" width="${3 * 18}" height="${3 * 18}" fill="none" stroke="${NAVY}" stroke-width="1.5" stroke-dasharray="5 4"/>\n`;
  const img = obrazec("g02-odstrizeny-roh.svg", p, 18, [[4, 8.85, "8 cm"], [-0.3, 4.3, "8 cm", "end"], [6.5, -0.35, "3 cm"], [8.3, 1.8, "3 cm", "start"]], "Čtverec 8 cm × 8 cm, v pravém horním rohu odstřižený čtverec 3 cm × 3 cm (čárkovaně); vybarvená je zbylá plocha", odstrizeny);
  ok("49", shoelace(p) === 55);
  add({ n: 49, ...ob, ...L3(150), image: img, zadani: "Ze čtverce o straně 8 cm odstřihneme v jednom rohu čtverec o straně 3 cm. Jaký obsah v cm² má obrazec, který zůstal?", odpoved: "55", reseni_kroky: ["Obsah velkého čtverce: 8 · 8 = 64 cm².", "Obsah odstřiženého čtverce: 3 · 3 = 9 cm².", "Zůstalo 64 − 9 = 55 cm²."] });
}

// ── 8 Obsah a obvod: obvod (p5_obsah / p5_obvod) ──
const ov = { tema: "p5_obsah", podtema: "p5_obvod" };
{
  const p = [[0, 0], [5, 0], [5, 5], [0, 5]];
  const img = obrazec("g02-ctverec-5.svg", p, 26, [[2.5, -0.35, "5 cm"]], "Čtverec se stranou 5 cm");
  add({ n: 50, ...ov, ...ZAC, image: img, zadani: "Jaký je obvod čtverce na obrázku v cm?", odpoved: String(perim(p)), reseni_kroky: ["Čtverec má 4 stejně dlouhé strany: 4 · 5 = 20 cm."] });
}
{
  const p = [[0, 0], [6, 0], [6, 2], [0, 2]];
  const img = obrazec("g02-obdelnik-6x2.svg", p, 30, [[3, -0.35, "6 cm"], [6.2, 1.2, "2 cm", "start"]], "Obdélník se stranami 6 cm a 2 cm");
  add({ n: 51, ...ov, ...ZAC, image: img, zadani: "Jaký je obvod obdélníku na obrázku v cm?", odpoved: String(perim(p)), reseni_kroky: ["Obvod je součet všech čtyř stran: 6 + 2 + 6 + 2 = 16 cm."] });
}
add({ n: 52, ...ov, ...ZAC, zadani: "Zahrada má tvar čtverce o straně 7 metrů. Kolik metrů plotu je potřeba kolem celé zahrady?", odpoved: String(4 * 7), reseni_kroky: ["Čtverec má 4 stejné strany: 4 · 7 = 28 m."] });
{
  const p = [[0, 0], [6, 0], [6, 5], [10, 5], [10, 8], [0, 8]];
  const img = obrazec("g02-schod.svg", p, 22, [[5, 8.8, "10 cm"], [-0.3, 4.3, "8 cm", "end"], [8, 4.6, "4 cm"], [10.25, 6.7, "3 cm", "start"]], "Obrazec tvaru schodu, všechny úhly pravé: spodní strana 10 cm, levá strana 8 cm, pravý schod je vysoký 3 cm a široký 4 cm");
  ok("53", perim(p) === 36);
  add({ n: 53, ...ov, ...L3(), image: img, zadani: "Obrazec tvaru schodu má všechny úhly pravé. Jaký je jeho obvod v cm?", odpoved: "36", reseni_kroky: ["Vodorovné úseky nahoře dají dohromady stejně jako spodní strana: 10 cm, takže vodorovně je to 10 + 10 = 20 cm.", "Svislé úseky vpravo dají dohromady stejně jako levá strana: 8 cm, svisle je to 8 + 8 = 16 cm.", "Obvod je 20 + 16 = 36 cm (jako u obdélníku 10 × 8)."] });
}
add({ n: 54, ...ov, ...L2(), zadani: "Obdélníkový rám obrazu je široký 30 cm a jeho obvod je 100 cm. Jak vysoký je rám v cm?", odpoved: String(100 / 2 - 30), reseni_kroky: ["Šířka a výška dohromady jsou polovina obvodu: 100 : 2 = 50 cm.", "Výška: 50 − 30 = 20 cm."] });
{
  const p = [[0, 0], [12, 0], [12, 6], [0, 6]];
  const stred = `  <line x1="${40 + 6 * 20}" y1="28" x2="${40 + 6 * 20}" y2="${28 + 6 * 20}" stroke="${NAVY}" stroke-width="1.5" stroke-dasharray="6 4"/>\n`;
  const img = obrazec("g02-dva-ctverce.svg", p, 20, [[3, -0.35, "6 cm"], [9, -0.35, "6 cm"], [12.25, 3.2, "6 cm", "start"]], "Dva čtverce o straně 6 cm přiložené vedle sebe; společná strana je čárkovaně", stred);
  ok("55", perim(p) === 36);
  add({ n: 55, ...ov, ...L3(150), image: img, ...AE(["24 cm", "30 cm", "36 cm", "48 cm", "72 cm"], 2), zadani: "Dva stejné čtverce o straně 6 cm přiložíme k sobě tak, že vznikne obdélník. Jaký je obvod tohoto obdélníku?", reseni_kroky: ["Společná strana uvnitř se do obvodu nepočítá.", "Obdélník má strany 6 + 6 = 12 cm a 6 cm.", "Obvod: 2 · (12 + 6) = 36 cm. Správně je C)."] });
}
add({ n: 56, ...ov, ...L2(), zadani: "Zahrada má tvar obdélníku 12 m × 8 m. Kolem celé zahrady má vést plot, jen brána široká 4 m bude bez plotu. Kolik metrů plotu je potřeba?", odpoved: String(2 * (12 + 8) - 4), reseni_kroky: ["Obvod zahrady: 2 · (12 + 8) = 40 m.", "Bez brány: 40 − 4 = 36 m."] });

// ── 9 Obsah a obvod: obrazce ve čtvercové síti (p5_obsah, dovednost sit) ──
const si = { tema: "p5_obsah", dovednost: "sit" };
{
  const rows = ["###..", "###..", ".....", "....."];
  const img = sit("g02-sit-obdelnik.svg", rows, "Čtvercová síť 5 × 4, vybarvený obdélník 3 × 2 čtverečky vlevo nahoře");
  add({ n: 57, ...si, podtema: "p5_obsah", ...ZAC, image: img, zadani: "Z kolika čtverečků sítě se skládá vybarvený obdélník?", odpoved: String(cells(rows).length), reseni_kroky: ["Obdélník má 2 řady po 3 čtverečcích: 2 · 3 = 6 čtverečků."] });
}
{
  const rows = ["...#", "...#", "...#", "...#"];
  const img = sit("g02-sit-sloupec.svg", rows, "Čtvercová síť 4 × 4, vybarvený je celý pravý sloupec");
  add({ n: 58, ...si, podtema: "p5_obsah", ...ZAC, image: img, zadani: "Kolik čtverečků sítě je vybarveno?", odpoved: String(cells(rows).length), reseni_kroky: ["Vybarvený je celý pravý sloupec a ten má 4 čtverečky."] });
}
{
  const rows = [".###.", "..#..", "..#..", "....."];
  const img = sit("g02-sit-t.svg", rows, "Čtvercová síť 5 × 4, obrazec tvaru T: nahoře 3 čtverečky, pod prostředním 2 čtverečky");
  add({ n: 59, ...si, podtema: "p5_obsah", ...ZAC, image: img, zadani: "Z kolika čtverečků sítě se skládá obrazec tvaru T?", odpoved: String(cells(rows).length), reseni_kroky: ["Nahoře jsou 3 čtverečky, dole 2.", "Celkem 3 + 2 = 5 čtverečků."] });
}
{
  const rows = ["......", "......", "##....", "##....", "#####."];
  const img = sit("g02-sit-l.svg", rows, "Čtvercová síť 6 × 5, obrazec tvaru L: spodní řada 5 čtverečků, nad dvěma levými ještě 2 řady po 2 čtverečcích");
  add({ n: 60, ...si, podtema: "p5_obsah", ...L2(90), image: img, zadani: "Kolik čtverečků sítě má vybarvený obrazec?", odpoved: String(cells(rows).length), reseni_kroky: ["Spodní řada má 5 čtverečků.", "Nad levými dvěma jsou ještě 2 řady po 2, tedy 4 čtverečky.", "Celkem 5 + 4 = 9 čtverečků."] });
  ok("60", cells(rows).length === 9);
}
{
  const rows = ["......", "#####.", "#####.", "......", "......"];
  const img = sit("g02-sit-pripojeny.svg", rows, "Čtvercová síť 6 × 5, vybarvený obdélník 5 × 2 čtverečky; jeho levou část tvoří čtverec 2 × 2");
  add({ n: 61, ...si, podtema: "p5_obsah", ...L2(90), image: img, ...AE(["4", "5", "6", "8", "10"], 2), zadani: "Vybarvený obrazec má 10 čtverečků. Skládá se ze čtverce 2 × 2 vlevo a připojeného obdélníku vpravo. Kolik čtverečků má připojený obdélník?", reseni_kroky: ["Čtverec 2 × 2 má 4 čtverečky.", "Připojený obdélník má 10 − 4 = 6 čtverečků. Správně je C)."] });
  ok("61", cells(rows).length === 10);
}
{
  const rows = ["###..", "###..", "###..", ".....", "....."];
  const img = sit("g02-sit-ctverec.svg", rows, "Čtvercová síť 5 × 5, vybarvený čtverec 3 × 3 v levém horním rohu");
  add({ n: 62, ...si, podtema: "p5_obvod", ...L1(60), image: img, zadani: "Strana jednoho čtverečku sítě měří 1 cm. Jaký je obvod vybarveného čtverce v cm?", odpoved: String(gridPerim(rows)), reseni_kroky: ["Strana vybarveného čtverce jsou 3 čtverečky, tedy 3 cm.", "Obvod: 4 · 3 = 12 cm."] });
  ok("62", gridPerim(rows) === 12);
}
{
  const rows = ["......", ".#.#..", ".#.#..", ".###..", "......"];
  const img = sit("g02-sit-u.svg", rows, "Čtvercová síť 6 × 5, obrazec tvaru U ze 7 čtverečků: dvě ramena vysoká 3 čtverečky spojená dole řadou 3 čtverečků");
  add({ n: 63, ...si, podtema: "p5_obvod", ...L3(), image: img, zadani: "Strana jednoho čtverečku sítě měří 1 cm. Jaký je obvod vybarveného obrazce tvaru U v cm?", odpoved: String(gridPerim(rows)), reseni_kroky: ["Kdyby výřez uprostřed nebyl, byl by to čtverec 3 × 3 s obvodem 12 cm.", "Výřez přidá dvě vnitřní svislé stěny po 2 cm: 2 + 2 = 4 cm (vodorovná strana výřezu nahrazuje chybějící horní kus).", "Obvod je 12 + 4 = 16 cm."] });
  ok("63", gridPerim(rows) === 16);
}

// ── Kontroly ──
ok("63 úloh", U.length === 63 && new Set(U.map((u) => u.n)).size === 63);
for (const u of U) {
  ok(`${u.n} odpověď`, typeof u.odpoved === "string" && u.odpoved.length > 0);
  if (u.moznosti) ok(`${u.n} A–E`, u.moznosti.length === 5 && new Set(u.moznosti).size === 5 && u.moznosti[u.spravna] === u.odpoved);
  ok(`${u.n} celé číslo`, !/^-|[.,]\d/.test(u.odpoved));
}
const DOV = { p5_cas: "cas", p5_ceny: "penize", p5_prevody: "prevody", p5_cast_celku: "cast_celku", p5_o_zlomek: "o_zlomek", p5_zlomek_obrazku: "obrazek" };

const ex = U.map((u) => {
  const id = `P5_G02_${String(u.n).padStart(2, "0")}`;
  const e = { id, tema: u.tema, podtema: u.podtema, obtiznost: u.obtiznost };
  if (u.zaklad) e.zaklad = true;
  if (u.image) e.image = { kind: "static", ...u.image };
  if (u.moznosti) { e.moznosti = u.moznosti; e.spravna = u.spravna; }
  Object.assign(e, { zadani: u.zadani, odpoved: u.odpoved, reseni_kroky: u.reseni_kroky, cas_sekund: u.cas_sekund, sm2_interval: 1 });
  if (u.dovednost) e.dovednost = u.dovednost;
  return e;
});
const lv = (n, z) => ex.filter((e) => e.obtiznost === n && !!e.zaklad === z).length;
console.log(`úloh ${ex.length}: Začínám ${lv(1, true)}, Lehká ${lv(1, false)}, Střední ${lv(2, false)}, Těžká ${lv(3, false)}; A–E ${ex.filter((e) => e.moznosti).length}; obrázky ${ex.filter((e) => e.image).length} | chyb: ${fail}`);
if (fail) process.exit(1);

const P = "src/data/databaze-5.json";
const surovy = fs.readFileSync(P, "utf8");
const db = JSON.parse(surovy);
db.examples = [...db.examples.filter((e) => !e.id.startsWith("P5_G02_")), ...ex];
let out = JSON.stringify(db, null, 2);
if (surovy.includes("\r\n")) out = out.replace(/\n/g, "\r\n");
fs.writeFileSync(P, out);
console.log("zapsáno do", P);
void DOV;
