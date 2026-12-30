// 9. třída: 30 testových úloh z rovinné geometrie (Pythagorova věta, kruh, obvod a obsah), leden 2027.
// Obrázky se kreslí ze souřadnic v centimetrech. Ze stejných souřadnic se výsledky nezávisle přepočítají (kontrola), postup je počítá jinak.
// Spuštění: node scripts/build-9-rovinna-2027-01.mjs          … jen kontrola a obrázky
//           node scripts/build-9-rovinna-2027-01.mjs nahled   … dávka ke schválení na /nahled
//           node scripts/build-9-rovinna-2027-01.mjs zapis    … do databáze i s nápovědami (až po schválení)
import fs from "node:fs";
import { sada } from "./lib/ulohy.mjs";
import { zapisSvg, TMAVA, SVETLA } from "./lib/obrazky-siti.mjs";
import { NAVY, BLUE, f, text } from "./lib/svg.mjs";

const PY = "pythagorova_veta", RO = "rovinne", ROZ = "Rozhodni o každém tvrzení, zda je pravdivé.";
const S = sada("geometrie"), napovedy = {}, kontroly = [];
const SEDA = "#C9DDF0";

// ── Výpočty ze souřadnic ──
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const obsah = (b) => Math.abs(b.reduce((s, p, i) => { const q = b[(i + 1) % b.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const obvod = (b) => b.reduce((s, p, i) => s + d(p, b[(i + 1) % b.length]), 0);
/** Body oblouku od úhlu a1 do a2 (stupně). Obrazec s obloukem se počítá jako mnohoúhelník s mnoha vrcholy. */
const obl = (c, r, a1, a2, n = 4000) => Array.from({ length: n + 1 }, (_, i) => { const u = ((a1 + ((a2 - a1) * i) / n) * Math.PI) / 180; return [c[0] + r * Math.cos(u), c[1] + r * Math.sin(u)]; });
const kruh = (c, r) => obl(c, r, 0, 360).slice(0, -1);
/** Vzdálenost bodu od přímky. */
const odP = (p, a, b) => Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / d(a, b);
/** dvojice [co, uložený výsledek, výpočet ze souřadnic]; u kruhu je dovolený rozdíl z π ≈ 3,14 */
const over = (id, ...dvojice) => { for (const [co, v, model, kr] of dvojice) { kontroly.push(id); if (!(Math.abs(v - model) <= (kr ? Math.abs(model) * 0.0011 : 1e-6))) S.zle(id, `${co}: ${v}, ze souřadnic ${model}`); } };

// ── Kreslení ──
function obr(id, [x0, y0, x1, y1], m, kresli, alt, okraj = 22) {
  const X = (x) => okraj + (x - x0) * m, Y = (y) => okraj + (y1 - y) * m, t = [];
  const cesta = (b) => b.map((p, i) => `${i ? "L" : "M"}${f(X(p[0]))} ${f(Y(p[1]))}`).join(" ") + " Z";
  const hust = (b) => (b.length > 200 ? b.filter((_, i) => i % 40 === 0 || i === b.length - 1) : b);
  const k = {
    /** plocha, případně s otvory */
    pl: (b, fill = SVETLA, diry = [], o = {}) => t.push(`  <path d="${[b, ...diry].map((x) => cesta(hust(x))).join(" ")}" fill="${fill}" fill-rule="evenodd" stroke="${o.barva ?? NAVY}" stroke-width="${o.w ?? 2}" stroke-linejoin="round"/>`),
    us: (a, b, o = {}) => t.push(`  <line x1="${f(X(a[0]))}" y1="${f(Y(a[1]))}" x2="${f(X(b[0]))}" y2="${f(Y(b[1]))}" stroke="${o.barva ?? NAVY}" stroke-width="${o.w ?? 2}"${o.car ? ' stroke-dasharray="5 4"' : ""}/>`),
    /** popisek úsečky ab, posunutý kolmo o p px (kladné = vlevo od směru a → b) */
    ko: (a, b, s, p = 14, o = {}) => { const ux = X(b[0]) - X(a[0]), uy = Y(b[1]) - Y(a[1]), l = Math.hypot(ux, uy); t.push(text((X(a[0]) + X(b[0])) / 2 + (uy / l) * p, (Y(a[1]) + Y(b[1])) / 2 - (ux / l) * p + 5, s, { size: 15, ...o })); },
    bod: (a, s, dx, dy) => t.push(text(X(a[0]) + dx, Y(a[1]) + dy + 5, s, { size: 15, fill: NAVY, weight: 700 })),
    tecka: (a) => t.push(`  <circle cx="${f(X(a[0]))}" cy="${f(Y(a[1]))}" r="3" fill="${NAVY}"/>`),
    /** značka pravého úhlu ve vrcholu v, ramena k bodům a, b */
    pr: (v, a, b) => { const j = (q) => { const l = Math.hypot(X(q[0]) - X(v[0]), Y(q[1]) - Y(v[1])); return [(X(q[0]) - X(v[0])) / l * 10, (Y(q[1]) - Y(v[1])) / l * 10]; }, u = j(a), w = j(b), x = X(v[0]), y = Y(v[1]); t.push(`  <path d="M${f(x + u[0])} ${f(y + u[1])} L${f(x + u[0] + w[0])} ${f(y + u[1] + w[1])} L${f(x + w[0])} ${f(y + w[1])}" fill="none" stroke="${NAVY}" stroke-width="1.4"/>`); },
    sit: (a, b, c, e) => { for (let i = a; i <= c; i++) k.us([i, b], [i, e], { barva: "#B7C4DA", w: 1 }); for (let i = b; i <= e; i++) k.us([a, i], [c, i], { barva: "#B7C4DA", w: 1 }); },
  };
  kresli(k);
  const w = okraj * 2 + (x1 - x0) * m, h = okraj * 2 + 4 + (y1 - y0) * m;
  if (w > 262) S.zle(id, "obrázek je širší než 262 px: " + w);
  return { image: zapisSvg("rovinna9", id.toLowerCase().replace(/_/g, "-"), w, h, t.join("\n"), alt), testove: true };
}
/** Nápověda: kam se dívat, co rozsvítit, Zkus sám (otázka, správně, dvě chybně, ok, chyba). */
const na = (id, kam, svit, otazka, spravne, spatne, ok, chyba) => { napovedy[id] = { kam, svit, otazka, spravne, spatne, ok, chyba }; };

// ═════════ Pythagorova věta ═════════
{ const id = "ROG_01", A = [0, 0], B = [40, 0], C = [40, 30], D = [0, 30], u = 32 / 50 /* podíl AP : AC */, P = [40 * u, 30 * u];
  S.pu(id, 3, PY, "Obdélníková zahrada je dlouhá 40 m a široká 30 m. Z rohu A do rohu C vede přímá cestička. Z rohu B k ní vede nejkratší možný chodníček BP (viz obrázek).",
    [["Jak dlouhá je cestička AC?", 50, "m"], ["O kolik metrů je cesta z A do C po cestičce kratší než chůze podél plotu přes roh B?", 20, "m"], ["Jak dlouhý je chodníček BP?", 24, "m"]],
    ["Trojúhelník ABC je pravoúhlý: AC² = 40² + 30² = 1 600 + 900 = 2 500, takže AC = 50 m.", "Podél plotu je to 40 + 30 = 70 m a 70 − 50 = 20 m.", "Obsah trojúhelníku ABC je 40 · 30 : 2 = 600 m². Stejný obsah je i AC · BP : 2, tedy 50 · BP : 2 = 600 a BP = 24 m."],
    obr(id, [0, 0, 44, 30], 4.8, (k) => { k.pl([A, B, C, D]); k.us(A, C); k.us(B, P, { barva: BLUE }); k.pr(P, A, B); k.ko(A, B, "40 m", -16); k.ko(B, C, "30 m", -22); k.bod(A, "A", -11, 6); k.bod(B, "B", 11, 6); k.bod(C, "C", 11, -6); k.bod(D, "D", -11, -6); k.bod(P, "P", -6, -13); }, "Obdélník ABCD 40 m krát 30 m s úhlopříčkou AC a kolmicí BP z bodu B na úhlopříčku"));
  over(id, ["AC", 50, d(A, C)], ["zkratka", 20, d(A, B) + d(B, C) - d(A, C)], ["BP", 24, d(B, P)], ["BP kolmo", 24, odP(B, A, C)]);
  na(id, "Cestička dělí zahradu na dva pravoúhlé trojúhelníky. Chodníček BP je výška jednoho z nich.", ["40 m", "30 m"], "Pravoúhlý trojúhelník má odvěsny 6 cm a 8 cm. Jak dlouhá je přepona?", "10 cm", ["14 cm", "48 cm"], "36 + 64 = 100 a odmocnina ze 100 je 10.", "Odvěsny se nesčítají. Sečti jejich druhé mocniny a výsledek odmocni."); }

{ const id = "ROG_02", A = [0, 0], B = [20, 0], C = [14, 8], D = [6, 8];
  S.ae(id, 3, PY, "Rovnoramenný lichoběžník má základny 20 cm a 8 cm a výšku 8 cm (viz obrázek). Jaký je jeho obvod?", "48 cm", ["44 cm", "42 cm", "56 cm", "112 cm"],
    ["Základny se liší o 20 − 8 = 12 cm. Na každé straně tedy zbývá 12 : 2 = 6 cm.", "Rameno je přepona pravoúhlého trojúhelníku s odvěsnami 6 cm a 8 cm: 6² + 8² = 36 + 64 = 100, rameno měří 10 cm.", "Obvod je 20 + 8 + 2 · 10 = 48 cm."],
    obr(id, [0, 0, 20, 8], 10.5, (k) => { k.pl([A, B, C, D]); k.us(D, [6, 0], { car: true }); k.pr([6, 0], B, D); k.ko(A, B, "20 cm", -16); k.ko(D, C, "8 cm", 10); k.ko([6, 0], D, "8 cm", -26); }, "Rovnoramenný lichoběžník se základnami 20 cm a 8 cm a výškou 8 cm"));
  over(id, ["obvod", 48, obvod([A, B, C, D])]);
  na(id, "Rameno neznáš. Spusť výšku z horního vrcholu a hledej pravoúhlý trojúhelník u kraje.", ["20 cm a 8 cm", "výšku 8 cm"], "Rovnoramenný lichoběžník má základny 16 cm a 10 cm. Kolik centimetrů přečnívá delší základna na každé straně?", "3 cm", ["6 cm", "13 cm"], "Rozdíl 6 cm se rozdělí na dvě stejné části.", "Rozdíl základen je 6 cm, na každou stranu připadne polovina."); }

{ const id = "ROG_03", q = [[3, 0], [7, 3], [4, 7], [0, 4]];
  S.pu(id, 3, PY, "Ve čtvercové síti je nakreslený čtverec (viz obrázek). Strana jednoho čtverečku sítě měří 1 cm.", [["Jak dlouhá je strana nakresleného čtverce?", 5, "cm"], ["Jaký je jeho obsah?", 25, "cm²"], ["Kolik centimetrů čtverečních má dohromady bílá část sítě kolem něj?", 24, "cm²"]],
    ["Strana je přepona pravoúhlého trojúhelníku s odvěsnami 4 cm a 3 cm: 4² + 3² = 16 + 9 = 25, strana měří 5 cm.", "Obsah čtverce je 5 · 5 = 25 cm².", "Celá síť má 7 · 7 = 49 cm² a 49 − 25 = 24 cm². Zkouška: čtyři trojúhelníky mají 4 · 4 · 3 : 2 = 24 cm²."],
    obr(id, [0, 0, 7, 7], 28, (k) => { k.pl(q, SEDA); k.sit(0, 0, 7, 7); for (let i = 0; i < 4; i++) k.us(q[i], q[(i + 1) % 4], { w: 2.4 }); }, "Čtvercová síť 7 krát 7 čtverečků, v ní šikmo položený čtverec s vrcholy na obvodu sítě", 14));
  over(id, ["strana", 5, d(q[0], q[1])], ["obsah", 25, obsah(q)], ["zbytek", 24, 49 - obsah(q)], ["je to čtverec", 0, (q[1][0] - q[0][0]) * (q[2][0] - q[1][0]) + (q[1][1] - q[0][1]) * (q[2][1] - q[1][1])]);
  na(id, "Strana čtverce vede šikmo. Najdi v rohu sítě pravoúhlý trojúhelník a spočítej, kolik čtverečků měří jeho odvěsny.", ["1 cm"], "Úsečka v síti vede o 5 čtverečků doprava a o 12 nahoru. Jak je dlouhá?", "13 cm", ["17 cm", "12 cm"], "25 + 144 = 169 a odmocnina ze 169 je 13.", "Je to přepona: sečti 5² a 12² a výsledek odmocni."); }

{ const id = "ROG_04", A = [0, 0], C = [25, 0], B = [49 / 25, -(7 * 24) / 25], D = [9, 12];
  S.ae(id, 3, PY, "Čtyřúhelník ABCD má pravé úhly u vrcholů B a D (viz obrázek). Strany mají délky |AB| = 7 cm, |BC| = 24 cm a |AD| = 15 cm. Jaký je obsah čtyřúhelníku ABCD?", "234 cm²", ["66 cm²", "264 cm²", "384 cm²", "468 cm²"],
    ["V trojúhelníku ABC je AC přepona: 7² + 24² = 49 + 576 = 625, takže |AC| = 25 cm.", "V trojúhelníku ACD je AC také přepona: |CD|² = 625 − 225 = 400, takže |CD| = 20 cm.", "Obsah je součet obsahů obou trojúhelníků: 7 · 24 : 2 = 84 a 15 · 20 : 2 = 150, dohromady 84 + 150 = 234 cm²."],
    obr(id, [-1.4, -7, 25, 12], 7.5, (k) => { k.pl([A, B, C, D]); k.us(A, C, { car: true }); k.pr(B, A, C); k.pr(D, A, C); k.ko(A, B, "7 cm", -24); k.ko(B, C, "24 cm", -18); k.ko(A, D, "15 cm", 24); k.bod(A, "A", -12, 0); k.bod(B, "B", -2, 14); k.bod(C, "C", 12, 0); k.bod(D, "D", 0, -14); }, "Čtyřúhelník ABCD s pravými úhly u vrcholů B a D, |AB| = 7 cm, |BC| = 24 cm, |AD| = 15 cm, úhlopříčka AC čárkovaně", 30));
  over(id, ["AB", 7, d(A, B)], ["BC", 24, d(B, C)], ["AD", 15, d(A, D)], ["CD", 20, d(C, D)], ["obsah", 234, obsah([A, B, C, D])]);
  na(id, "Úhlopříčka AC rozdělí obrazec na dva pravoúhlé trojúhelníky a je přeponou obou.", ["pravé úhly u vrcholů B a D"], "Pravoúhlý trojúhelník má přeponu 13 cm a jednu odvěsnu 12 cm. Jak dlouhá je druhá odvěsna?", "5 cm", ["1 cm", "25 cm"], "169 − 144 = 25 a odmocnina z 25 je 5.", "Od druhé mocniny přepony odečti druhou mocninu odvěsny a výsledek odmocni."); }

{ const id = "ROG_05", A = [0, 0], B = [14, 0], P = [5, 0], C = [5, 12], a = d(B, C), b = d(A, C);
  S.tv(id, 3, PY, `Pata P výšky z vrcholu C dělí stranu AB trojúhelníku ABC na úseky 5 cm a 9 cm. Výška měří 12 cm (viz obrázek). ${ROZ}`, [["Strana AC měří 13 cm.", Math.abs(b - 13) < 1e-9], ["Obvod trojúhelníku ABC je 42 cm.", Math.abs(a + b + 14 - 42) < 1e-9], ["Trojúhelník ABC je pravoúhlý.", Math.abs(a * a - b * b - 196) < 1e-9]],
    ["V trojúhelníku APC je AC přepona: 5² + 12² = 25 + 144 = 169, takže |AC| = 13 cm. První tvrzení platí.", "V trojúhelníku PBC je 9² + 12² = 81 + 144 = 225, takže |BC| = 15 cm. Obvod je 14 + 15 + 13 = 42 cm. Druhé tvrzení platí.", "Nejdelší strana měří 15 cm a 15² = 225. Druhé mocniny zbylých stran dají 13² + 14² = 169 + 196 = 365, to není 225. Třetí tvrzení neplatí."],
    obr(id, [0, 0, 14, 12], 14, (k) => { k.pl([A, B, C]); k.us(C, P); k.pr(P, B, C); k.ko(A, P, "5 cm", -16); k.ko(P, B, "9 cm", -16); k.ko(P, C, "12 cm", -27); k.bod(A, "A", -11, 6); k.bod(B, "B", 11, 6); k.bod(C, "C", 0, -13); k.bod(P, "P", 0, 13); }, "Trojúhelník ABC s výškou CP, úseky AP = 5 cm a PB = 9 cm, výška 12 cm", 24));
  na(id, "Výška rozdělí trojúhelník na dva pravoúhlé. Strany AC a BC jsou jejich přepony.", ["5 cm a 9 cm", "12 cm"], "Má trojúhelník se stranami 7 cm, 24 cm a 25 cm pravý úhel?", "má, 49 + 576 = 625", ["nemá, 7 + 24 není 25", "nejde to určit"], "Součet druhých mocnin kratších stran se rovná druhé mocnině nejdelší.", "Porovnávej druhé mocniny stran, ne samotné délky."); }

{ const id = "ROG_06", A = [0, 0], B = [12, 0], C = [12, 4], D = [0, 9];
  S.jedna(id, 2, PY, "Dva svislé sloupy vysoké 9 m a 4 m stojí na rovné zemi 12 m od sebe. Mezi jejich vrcholy je napnuté rovné lano (viz obrázek). Jak dlouhé je lano?", "13 m",
    ["Vodorovná čára z vrcholu nižšího sloupu vytvoří s lanem a vyšším sloupem pravoúhlý trojúhelník.", "Jeho odvěsny jsou 12 m a rozdíl výšek 9 − 4 = 5 m.", "Lano je přepona: 12² + 5² = 144 + 25 = 169, takže měří 13 m."],
    obr(id, [0, 0, 12, 9], 16, (k) => { k.us([-0.8, 0], [12.8, 0], { w: 1.5 }); k.us(A, D, { w: 5 }); k.us(B, C, { w: 5 }); k.us(D, C, { barva: BLUE, w: 2.5 }); k.ko(A, D, "9 m", -24); k.ko(B, C, "4 m", 24); k.ko(A, B, "12 m", -16); }, "Dva svislé sloupy vysoké 9 m a 4 m, 12 m od sebe, jejich vrcholy spojuje lano"));
  over(id, ["lano", 13, d(C, D)]);
  na(id, "Lano vede šikmo. Rozhoduje, o kolik je jeden sloup vyšší než druhý.", ["9 m a 4 m", "12 m"], "Sloupy jsou vysoké 10 m a 7 m. O kolik metrů leží konec lana na jednom sloupu výš než na druhém?", "3 m", ["17 m", "7 m"], "Počítá se rozdíl výšek.", "Výšky odečti, nesčítej je."); }

{ const id = "ROG_07", s = Math.sqrt(18), q = [[0, 0], [s, 0], [s, s], [0, s]];
  S.ae(id, 3, PY, "Čtverec má obsah 18 cm² (viz obrázek). Jak dlouhá je jeho úhlopříčka?", "6 cm", ["9 cm", "4,5 cm", "3 cm", "36 cm"],
    ["Strana čtverce není celé číslo, vystačíme ale s její druhou mocninou: a² = 18.", "Úhlopříčka je přepona pravoúhlého trojúhelníku, jehož odvěsny jsou dvě strany čtverce: u² = a² + a² = 18 + 18 = 36.", "Odmocnina ze 36 je 6, úhlopříčka tedy měří 6 cm."],
    obr(id, [0, 0, s, s], 34, (k) => { k.pl(q); k.us(q[0], q[2], { barva: BLUE, w: 2.5 }); k.ko(q[0], q[2], "?", 14); k.ko([0, s * 0.25], [s, s * 0.25], "18 cm²", 0, { fill: NAVY }); }, "Čtverec s vyznačenou úhlopříčkou a obsahem 18 cm²", 12));
  over(id, ["obsah", 18, obsah(q)], ["úhlopříčka", 6, d(q[0], q[2])]);
  na(id, "Stranu čtverce vůbec nepotřebuješ znát. Do Pythagorovy věty se dosazují druhé mocniny stran.", ["obsah 18 cm²"], "Čtverec má obsah 50 cm². Jaká je druhá mocnina délky jeho úhlopříčky?", "100", ["50", "2 500"], "50 + 50 = 100.", "Sečti druhé mocniny obou stran: každá se rovná obsahu čtverce."); }

{ const id = "ROG_08", t1 = [[0, 0], [9, 0], [0, 12]], ko = [[5, 0], [0, 12], [-5, 0], [0, -12]], t3 = [[-8, 0], [8, 0], [0, 15]];
  S.af(id, 3, PY, "Přiřaď ke každému útvaru jeho obvod (A–F).", ["34 cm", "36 cm", "46 cm", "50 cm", "52 cm", "68 cm"], [["pravoúhlý trojúhelník s odvěsnami 9 cm a 12 cm", "36 cm"], ["kosočtverec s úhlopříčkami 10 cm a 24 cm", "52 cm"], ["rovnoramenný trojúhelník se základnou 16 cm a výškou na základnu 15 cm", "50 cm"]],
    ["Přepona: 9² + 12² = 81 + 144 = 225, měří 15 cm. Obvod je 9 + 12 + 15 = 36 cm", "Úhlopříčky kosočtverce se půlí v pravém úhlu. Strana je přepona trojúhelníku s odvěsnami 5 cm a 12 cm: 25 + 144 = 169, měří 13 cm. Obvod je 4 · 13 = 52 cm", "Výška půlí základnu na 8 cm. Rameno: 8² + 15² = 64 + 225 = 289, měří 17 cm. Obvod je 16 + 2 · 17 = 50 cm"], { testove: true });
  over(id, ["1", 36, obvod(t1)], ["2", 52, obvod(ko)], ["3", 50, obvod(t3)]);
  na(id, "V každém útvaru najdi pravoúhlý trojúhelník a dopočítej chybějící stranu. Pomůže náčrtek.", [], "Úhlopříčky kosočtverce měří 6 cm a 8 cm. Jak dlouhá je jeho strana?", "5 cm", ["10 cm", "7 cm"], "Odvěsny jsou poloviny úhlopříček: 3 cm a 4 cm.", "Do pravoúhlého trojúhelníku patří poloviny úhlopříček, ne celé."); }

{ const id = "ROG_09", q = [[12, 0], [0, 9], [-12, 0], [0, -9]];
  S.pu(id, 3, PY, "Kosočtverec má stranu dlouhou 15 cm a jeho kratší úhlopříčka měří 18 cm (viz obrázek).", [["Jak dlouhá je druhá úhlopříčka?", 24, "cm"], ["Jaký je obsah kosočtverce?", 216, "cm²"], ["Jak velká je výška kosočtverce (vzdálenost rovnoběžných stran)?", 14.4, "cm"]],
    ["Úhlopříčky se půlí v pravém úhlu. Polovina kratší je 9 cm, polovina delší: 15² − 9² = 225 − 81 = 144, tedy 12 cm. Celá měří 2 · 12 = 24 cm.", "Úhlopříčky dělí kosočtverec na čtyři shodné pravoúhlé trojúhelníky: 4 · 9 · 12 : 2 = 216 cm².", "Obsah je také strana krát výška, výška je tedy 216 : 15 = 14,4 cm."],
    obr(id, [-12, -9, 12, 9], 9, (k) => { k.pl(q); k.us(q[0], q[2], { car: true, w: 1.5 }); k.us(q[1], q[3], { w: 1.8 }); k.pr([0, 0], q[0], q[1]); k.ko(q[1], q[0], "15 cm", 26); k.ko([0, -5], [0, 0], "18 cm", 26); }, "Kosočtverec se stranou 15 cm a kratší úhlopříčkou 18 cm", 14));
  over(id, ["strana", 15, d(q[0], q[1])], ["úhlopříčka", 24, d(q[0], q[2])], ["obsah", 216, obsah(q)], ["výška", 14.4, odP(q[2], q[0], q[1])]);
  na(id, "Úhlopříčky kosočtverce jsou na sebe kolmé a navzájem se půlí. Strana je přepona malého trojúhelníku.", ["15 cm", "18 cm"], "Přepona měří 10 cm a jedna odvěsna 6 cm. Jak dlouhá je druhá odvěsna?", "8 cm", ["4 cm", "16 cm"], "100 − 36 = 64 a odmocnina z 64 je 8.", "Odečti druhé mocniny, 100 − 36, a teprve potom odmocni."); }

{ const id = "ROG_10", C = [0, 0], A = [8, 0], B = [0, 6], E = [14, 8], F = [6, 14];
  S.jedna(id, 3, PY, "Obrazec na obrázku se skládá z pravoúhlého trojúhelníku s odvěsnami 6 cm a 8 cm a ze čtverce, který má s trojúhelníkem společnou nejdelší stranu. Jaký je obsah celého obrazce?", "124 cm²",
    ["Obsah trojúhelníku je 6 · 8 : 2 = 24 cm².", "Obsah čtverce je druhá mocnina přepony. Podle Pythagorovy věty je to 6² + 8² = 36 + 64 = 100 cm².", "Celý obrazec má obsah 24 + 100 = 124 cm²."],
    obr(id, [-2, 0, 14, 14], 12.2, (k) => { k.pl([A, E, F, B], SEDA); k.pl([C, A, B]); k.pr(C, A, B); k.ko(C, A, "8 cm", -16); k.ko(C, B, "6 cm", 26); }, "Pravoúhlý trojúhelník s odvěsnami 6 cm a 8 cm, nad přeponou je sestrojený čtverec", 32));
  over(id, ["obsah", 124, obsah([C, A, E, F, B])], ["čtverec", 100, obsah([A, E, F, B])], ["strana", 10, d(E, F)]);
  na(id, "Obsah čtverce je druhá mocnina jeho strany. Tou stranou je přepona trojúhelníku.", ["6 cm a 8 cm"], "Odvěsny měří 5 cm a 12 cm. Jaký obsah má čtverec sestrojený nad přeponou?", "169 cm²", ["289 cm²", "60 cm²"], "25 + 144 = 169, odmocňovat není potřeba.", "Nejdřív umocni každou odvěsnu, potom výsledky sečti."); }

// ═════════ Kruh a kružnice ═════════
{ const id = "ROG_11", vel = obl([6, 0], 6, 180, 0), m2 = obl([9, 0], 3, 0, 180), m1 = obl([3, 0], 3, 0, 180), tvar = [...vel, ...m2.slice(1), ...m1.slice(1, -1)];
  const o = obvod(tvar) / Math.PI, p = obsah(tvar) / Math.PI, bl = (a, b) => Math.abs(a - b) < 1e-3;
  S.tv(id, 3, RO, `Z půlkruhu s průměrem 12 cm jsou vystřižené dva půlkruhy s průměrem 6 cm (viz obrázek). ${ROZ}`, [["Vybarvený obrazec má obsah 9π cm².", bl(p, 9)], ["Obvod vybarveného obrazce je stejný jako obvod kruhu s průměrem 12 cm.", bl(o, 12)], ["Vystřižené půlkruhy tvoří třetinu velkého půlkruhu.", bl(18 - p, 6)]],
    ["Velký půlkruh má obsah 36π : 2 = 18π cm², oba malé dohromady 9π cm². Zbývá 18π − 9π = 9π cm². První tvrzení platí.", "Obvod tvoří velká půlkružnice 6π cm a dvě malé po 3π cm, dohromady 12π cm. Kruh s průměrem 12 cm má obvod také 12π cm. Druhé tvrzení platí.", "Malé půlkruhy mají 9π cm² z 18π cm², to je polovina. Třetí tvrzení neplatí."],
    obr(id, [0, 0, 12, 6], 17, (k) => { k.pl(tvar, SEDA); k.us([0, 0], [12, 0], { car: true, w: 1 }); k.ko([0, 0], [12, 0], "12 cm", -16); }, "Půlkruh s průměrem 12 cm, z něhož jsou zdola vystřižené dva stejné menší půlkruhy", 24));
  na(id, "Obsahy odečítej, ale obvod projdi prstem po čáře: tvoří ho jen oblouky, žádná rovná část.", ["průměrem 12 cm", "průměrem 6 cm"], "Jak dlouhá je půlkružnice s průměrem 10 cm?", "5π cm", ["10π cm", "25π cm"], "Celá kružnice měří 10π cm, polovina 5π cm.", "Délka celé kružnice je π krát průměr. Tady chceš jen polovinu."); }

{ const id = "ROG_12", ov = (r) => [...obl([50, 0], r, -90, 90), ...obl([0, 0], r, 90, 270)];
  S.pu(id, 3, RO, "Vnitřní okraj běžecké dráhy tvoří dva rovné úseky dlouhé 50 m a dvě půlkružnice s průměrem 40 m (viz obrázek). Počítej s π ≈ 3,14.", [["Jak dlouhý je vnitřní okraj dráhy?", 225.6, "m"], ["Jaký obsah má plocha uvnitř dráhy?", 3256, "m²"], ["O kolik metrů víc uběhne za jedno kolo ten, kdo běží stále 1 m od vnitřního okraje?", 6.28, "m"]],
    ["Dvě půlkružnice dají celou kružnici: 3,14 · 40 = 125,6 m. S rovnými úseky je to 125,6 + 2 · 50 = 225,6 m.", "Plocha se skládá z obdélníku 50 · 40 = 2 000 m² a z kruhu 3,14 · 20 · 20 = 1 256 m². Dohromady 2 000 + 1 256 = 3 256 m².", "Rovné úseky zůstanou stejné, jen průměr kružnice bude o 2 m větší. Rozdíl je 3,14 · 2 = 6,28 m."],
    obr(id, [-20, -20, 70, 20], 2.35, (k) => { k.pl(ov(20)); k.us([0, 20], [0, -20], { car: true, w: 1.2 }); k.us([50, 20], [50, -20], { car: true, w: 1.2 }); k.ko([0, 20], [50, 20], "50 m", 10); k.ko([0, -20], [0, 20], "40 m", -26); }, "Ovál ze dvou rovných úseků dlouhých 50 m a dvou půlkružnic s průměrem 40 m"));
  over(id, ["okraj", 225.6, obvod(ov(20)), 1], ["obsah", 3256, obsah(ov(20)), 1], ["rozdíl", 6.28, obvod(ov(21)) - obvod(ov(20)), 1]);
  na(id, "Dvě půlkružnice dají dohromady jednu celou kružnici. Rovné úseky počítej zvlášť.", ["50 m", "40 m"], "Průměr kružnice zvětšíme o 5 cm. O kolik se prodlouží kružnice (π ≈ 3,14)?", "o 15,7 cm", ["o 5 cm", "o 78,5 cm"], "Délka kružnice je π krát průměr, roste tedy o 3,14 · 5.", "Stačí vynásobit přírůstek průměru číslem π."); }

{ const id = "ROG_13", kr = kruh([0, 0], 10), q = [[10, 0], [0, 10], [-10, 0], [0, -10]];
  S.ae(id, 3, RO, "Do kruhu s poloměrem 10 cm je vepsaný čtverec (viz obrázek). Jaký je obsah vybarvené části kruhu mimo čtverec? Počítej s π ≈ 3,14.", "114 cm²", ["214 cm²", "86 cm²", "264 cm²", "28,5 cm²"],
    ["Obsah kruhu je 3,14 · 10 · 10 = 314 cm².", "Úhlopříčka čtverce je průměr kruhu, 20 cm. Úhlopříčky dělí čtverec na čtyři pravoúhlé trojúhelníky s odvěsnami 10 cm: 4 · 10 · 10 : 2 = 200 cm².", "Vybarvená část má obsah 314 − 200 = 114 cm²."],
    obr(id, [-10, -10, 10, 10], 9.5, (k) => { k.pl(kr, SEDA); k.pl(q, "#ffffff"); k.us([0, 0], q[0]); k.tecka([0, 0]); k.ko([0, 0], q[0], "10 cm", 10); }, "Kruh s poloměrem 10 cm a do něho vepsaný čtverec, části kruhu mimo čtverec jsou vybarvené", 10));
  over(id, ["kruh", 314, obsah(kr), 1], ["čtverec", 200, obsah(q)]);
  na(id, "Stranu čtverce nehledej. Rozděl čtverec úhlopříčkami na čtyři trojúhelníky, jejich odvěsny znáš.", ["poloměrem 10 cm"], "Do kruhu s poloměrem 4 cm je vepsaný čtverec. Jaký má obsah?", "32 cm²", ["16 cm²", "64 cm²"], "Čtyři trojúhelníky po 8 cm².", "Každý ze čtyř trojúhelníků má obsah 4 · 4 : 2 = 8 cm²."); }

{ const id = "ROG_14", v = kruh([0, 0], 5), m = kruh([0, 0], 4);
  S.jedna(id, 2, RO, "Kruhový bazén má průměr 8 m. Kolem dokola je dlážděný chodník široký 1 m (viz obrázek). Kolik metrů čtverečních má chodník? Počítej s π ≈ 3,14.", "28,26 m²",
    ["Poloměr bazénu je 8 : 2 = 4 m, poloměr bazénu s chodníkem 4 + 1 = 5 m.", "Od obsahu velkého kruhu odečteme obsah bazénu: 3,14 · (25 − 16) = 3,14 · 9.", "Vyjde 3,14 · 9 = 28,26 m²."],
    obr(id, [-5, -5, 5, 5], 18, (k) => { k.pl(v, SEDA, [m]); k.us([-4, 0], [4, 0], { barva: BLUE, w: 1.6 }); k.ko([-4, 0], [4, 0], "8 m", 9); k.us([0, -4], [0, -5], { w: 1.6 }); k.ko([-1, -3.4], [1, -3.4], "1 m", 0); }, "Kruhový bazén s průměrem 8 m, kolem něj chodník široký 1 m", 10));
  over(id, ["chodník", 28.26, obsah(v) - obsah(m), 1]);
  na(id, "Chodník je velký kruh bez malého. Dej pozor, jestli máš zadaný průměr, nebo poloměr.", ["průměr 8 m", "široký 1 m"], "Rybník má průměr 20 m, cesta kolem je široká 2 m. Jaký je poloměr rybníka i s cestou?", "12 m", ["22 m", "11 m"], "10 m a k tomu 2 m cesty.", "Z průměru nejdřív udělej poloměr a potom přičti šířku cesty."); }

{ const id = "ROG_15", vy = [[0, 0], ...obl([0, 0], 6, 30, 150)], pl = obsah(vy) / Math.PI, ob = obvod(vy);
  S.tv(id, 2, RO, `Z kruhu s poloměrem 6 cm je vyříznutá výseč se středovým úhlem 120° (viz obrázek). ${ROZ}`, [["Výseč má obsah 12π cm².", Math.abs(pl - 12) < 1e-3], ["Obvod výseče je 4π cm.", Math.abs(ob - 4 * Math.PI) < 1e-3], ["Zbylá část kruhu má dvakrát větší obsah než výseč.", Math.abs((36 - pl) / pl - 2) < 1e-3]],
    ["Úhel 120° je třetina z 360°, výseč je tedy třetina kruhu: 36π : 3 = 12π cm². První tvrzení platí.", "Oblouk měří 12π : 3 = 4π cm, k obvodu výseče ale patří i dva poloměry. Obvod je 4π + 12 cm. Druhé tvrzení neplatí.", "Zbývají dvě třetiny kruhu, 36π − 12π = 24π cm², a to je dvakrát 12π. Třetí tvrzení platí."],
    obr(id, [-6, -6, 6, 6], 15, (k) => { k.pl(kruh([0, 0], 6), "#ffffff"); k.pl(vy, SEDA); k.ko([0, 0], vy[1], "6 cm", -15); k.ko([0, 1.1], [0.001, 1.1], "120°", 5, { fill: NAVY }); }, "Kruh s poloměrem 6 cm a vybarvenou výsečí se středovým úhlem 120°", 10));
  na(id, "Zjisti, jakou část plného úhlu výseč zabírá. U obvodu projdi po čáře celý okraj výseče.", ["120°", "poloměrem 6 cm"], "Jakou část kruhu tvoří výseč se středovým úhlem 90°?", "čtvrtinu", ["třetinu", "devítinu"], "90 je čtvrtina ze 360.", "Porovnej 90° s plným úhlem 360°."); }

{ const id = "ROG_16";
  S.pu(id, 3, RO, "Dětské kolo má kola s průměrem 50 cm. Počítej s π ≈ 3,14.", [["Kolik centimetrů ujede při jednom otočení kola?", 157, "cm"], ["Kolikrát se kolo otočí na cestě dlouhé 785 m?", 500], ["Průměr kola pro dospělé je o 10 % větší. O kolik metrů dál dojede při 500 otočeních než dětské?", 78.5, "m"]],
    ["Při jednom otočení ujede délku kružnice: 3,14 · 50 = 157 cm.", "785 m je 78 500 cm a 78 500 : 157 = 500 otočení.", "Obvod většího kola je také o 10 % větší, ujede tedy o 10 % delší cestu. Deset procent ze 785 m je 785 : 10 = 78,5 m."], { testove: true });
  over(id, ["otočení", 157, obvod(kruh([0, 0], 25)), 1], ["počet", 500, 78500 / 157], ["o kolik dál", 78.5, (500 * (3.14 * 55 - 3.14 * 50)) / 100]);
  na(id, "Při jednom otočení ujede kolo přesně délku svého obvodu. Hlídej metry a centimetry.", ["průměrem 50 cm"], "Průměr kruhu se zvětší o 30 %. O kolik procent se zvětší jeho obvod?", "o 30 %", ["o 69 %", "o 94,2 %"], "Obvod je π krát průměr, roste tedy stejně.", "O 69 % by vzrostl obsah. Obvod roste stejně jako průměr."); }

{ const id = "ROG_17", hv = [...obl([0, 0], 5, 0, 90), ...obl([0, 10], 5, -90, 0).slice(1), ...obl([10, 10], 5, 180, 270).slice(1), ...obl([10, 0], 5, 90, 180).slice(1, -1)];
  S.ae(id, 3, RO, "Ve čtverci se stranou 10 cm jsou kolem všech vrcholů narýsované čtvrtkružnice s poloměrem 5 cm (viz obrázek). Jaký je obvod vybarvené části? Počítej s π ≈ 3,14.", "31,4 cm", ["15,7 cm", "21,5 cm", "40 cm", "71,4 cm"],
    ["Obvod vybarvené části tvoří jen čtyři čtvrtkružnice, strany čtverce k němu nepatří.", "Čtyři čtvrtkružnice dají dohromady celou kružnici s poloměrem 5 cm.", "Její délka je 2 · 3,14 · 5 = 31,4 cm."],
    obr(id, [0, 0, 10, 10], 18, (k) => { k.pl([[0, 0], [10, 0], [10, 10], [0, 10]], "#ffffff"); k.pl(hv, SEDA); k.ko([0, 0], [10, 0], "10 cm", -16); k.ko([0, 0], [0, 5], "5 cm", -25); }, "Čtverec se stranou 10 cm, kolem vrcholů čtvrtkruhy s poloměrem 5 cm, prostřední část je vybarvená"));
  over(id, ["obvod", 31.4, obvod(hv), 1]);
  na(id, "Projdi prstem po okraji vybarvené části: tvoří ho čtyři stejné oblouky.", ["poloměrem 5 cm", "obvod vybarvené části"], "Kolik celých kruhů složíš z osmi stejných čtvrtkruhů?", "dva", ["čtyři", "osm"], "Čtyři čtvrtkruhy dají jeden celý.", "Na jeden celý kruh potřebuješ čtyři čtvrtkruhy."); }

{ const id = "ROG_18", pk = [...obl([0, 0], 10, 0, 180)], ck = [[0, 0], ...obl([0, 0], 10, 0, 90)], ce = kruh([0, 0], 5);
  S.af(id, 3, RO, "Přiřaď ke každému obrazci jeho obvod (A–F). Počítej s π ≈ 3,14.", ["15,7 cm", "31,4 cm", "35,7 cm", "41,4 cm", "51,4 cm", "62,8 cm"], [["půlkruh s poloměrem 10 cm", "51,4 cm"], ["čtvrtkruh s poloměrem 10 cm", "35,7 cm"], ["celý kruh s poloměrem 5 cm", "31,4 cm"]],
    ["Celá kružnice má délku 2 · 3,14 · 10 = 62,8 cm, půlkružnice 62,8 : 2 = 31,4 cm. K tomu patří průměr: 31,4 + 20 = 51,4 cm", "Čtvrtkružnice měří 62,8 : 4 = 15,7 cm. K tomu patří dva poloměry: 15,7 + 20 = 35,7 cm", "Celý kruh nemá žádnou rovnou část: 2 · 3,14 · 5 = 31,4 cm"], { testove: true });
  over(id, ["půlkruh", 51.4, obvod(pk), 1], ["čtvrtkruh", 35.7, obvod(ck), 1], ["kruh", 31.4, obvod(ce), 1]);
  na(id, "Obvod je celá hranice obrazce. U půlkruhu a čtvrtkruhu k oblouku patří i rovné části.", [], "Které rovné části patří k obvodu čtvrtkruhu?", "dva poloměry", ["jeden průměr", "žádné"], "Od středu vedou k oblouku dva poloměry.", "Nakresli si čtvrtku pizzy: kromě oblouku má dva rovné okraje."); }

{ const id = "ROG_19", pas = [...obl([20, 0], 10, -90, 90), ...obl([0, 0], 10, 90, 270)];
  S.jedna(id, 3, RO, "Dvě stejné trubky s vnějším průměrem 20 cm leží těsně vedle sebe a jsou stažené napnutým páskem (viz obrázek). Jak dlouhý je pásek? Počítej s π ≈ 3,14.", "102,8 cm",
    ["Pásek obepíná každou trubku z vnější strany po půlkružnici. Dvě půlkružnice dají celou kružnici: 3,14 · 20 = 62,8 cm.", "Nahoře a dole je pásek rovný. Každá rovná část je dlouhá jako vzdálenost středů trubek, 10 + 10 = 20 cm.", "Celý pásek měří 62,8 + 2 · 20 = 102,8 cm."],
    obr(id, [-10, -10, 30, 10], 5.2, (k) => { k.pl(kruh([0, 0], 10), SVETLA); k.pl(kruh([20, 0], 10), SVETLA); k.pl(pas, "none", [], { barva: BLUE, w: 4 }); k.us([-10, 0], [10, 0], { barva: BLUE, w: 1.6 }); k.ko([-10, 0], [10, 0], "20 cm", 10); }, "Dva stejné kruhy s průměrem 20 cm vedle sebe, obepnuté páskem", 14));
  over(id, ["pásek", 102.8, obvod(pas), 1]);
  na(id, "Pásek je místy rovný a místy zahnutý. Rozděl ho na dvě rovné části a dva oblouky.", ["průměrem 20 cm"], "Středy dvou trubek jsou od sebe 12 cm. Jak dlouhá je jedna rovná část pásku?", "12 cm", ["6 cm", "24 cm"], "Rovná část je stejně dlouhá jako vzdálenost středů.", "Rovná část vede od úrovně jednoho středu k úrovni druhého."); }

{ const id = "ROG_20";
  S.ae(id, 3, RO, "Terč tvoří tři kruhy se společným středem a poloměry 1 dm, 2 dm a 3 dm (viz obrázek). Kolikrát větší obsah má vnější pás než prostřední kruh?", "5krát", ["2krát", "3krát", "8krát", "9krát"],
    ["Prostřední kruh má obsah π · 1² = π dm².", "Vnější pás je největší kruh bez kruhu s poloměrem 2 dm: 9π − 4π = 5π dm².", "Porovnáme 5π a π: vnější pás má obsah pětkrát větší."],
    obr(id, [-3, -3, 3, 3], 32, (k) => { k.pl(kruh([0, 0], 3), SEDA); k.pl(kruh([0, 0], 2), "#ffffff"); k.pl(kruh([0, 0], 1), TMAVA); }, "Terč ze tří soustředných kruhů, vnější pás a prostřední kruh jsou vybarvené", 8));
  over(id, ["poměr", 5, (obsah(kruh([0, 0], 3)) - obsah(kruh([0, 0], 2))) / obsah(kruh([0, 0], 1))]);
  na(id, "Vnější pás je největší kruh bez toho prostředně velkého. Číslo π se při porovnání zkrátí.", ["1 dm, 2 dm a 3 dm"], "Kolikrát větší obsah má kruh s poloměrem 4 cm než kruh s poloměrem 1 cm?", "16krát", ["4krát", "8krát"], "Porovnávají se druhé mocniny poloměrů, 16 a 1.", "Obsah roste s druhou mocninou poloměru."); }

// ═════════ Obvod a obsah ═════════
{ const id = "ROG_21", o = [[0, 0], [9, 0], [9, 6], [0, 6]];
  S.pu(id, 3, RO, "Obdélník je rozdělený na jeden velký a dva stejné malé čtverce (viz obrázek). Obvod jednoho malého čtverce je 12 cm.", [["Jaký je obvod celého obdélníku?", 30, "cm"], ["Jaký je obsah celého obdélníku?", 54, "cm²"], ["Jakou část obdélníku tvoří oba malé čtverce dohromady? (Zapiš zlomkem.)", "1/3"]],
    ["Strana malého čtverce je 12 : 4 = 3 cm, velkého 2 · 3 = 6 cm. Obdélník má strany 6 + 3 = 9 cm a 6 cm, obvod 2 · (9 + 6) = 30 cm.", "Obsah je 9 · 6 = 54 cm².", "Malé čtverce mají dohromady 2 · 9 = 18 cm². Z 54 cm² je to 18/54, zkráceně 1/3."],
    obr(id, [0, 0, 9, 6], 22, (k) => { k.pl(o, "#ffffff"); k.pl([[6, 0], [9, 0], [9, 6], [6, 6]], SEDA); k.us([6, 3], [9, 3]); k.us([6, 0], [6, 6]); }, "Obdélník rozdělený na velký čtverec vlevo a dva stejné malé čtverce nad sebou vpravo", 12));
  over(id, ["obvod", 30, obvod(o)], ["obsah", 54, obsah(o)], ["část", 1 / 3, 18 / obsah(o)]);
  na(id, "Dva malé čtverce nad sebou jsou stejně vysoké jako jeden velký.", ["Obvod jednoho malého čtverce je 12 cm"], "Obvod čtverce je 20 cm. Jak dlouhá je jeho strana?", "5 cm", ["4 cm", "10 cm"], "Čtverec má čtyři stejné strany, 20 : 4 = 5.", "Obvod rozděl na čtyři stejné strany."); }

{ const id = "ROG_22", A = [0, 0], B = [12, 0], C = [12, 8], D = [0, 8], E = [12, 4], F = [6, 8];
  S.ae(id, 3, RO, "Obdélník ABCD má strany |AB| = 12 cm a |BC| = 8 cm. Bod E je střed strany BC a bod F střed strany CD (viz obrázek). Jaký je obsah trojúhelníku AEF?", "36 cm²", ["24 cm²", "32 cm²", "48 cm²", "60 cm²"],
    ["Kolem trojúhelníku AEF zbývají tři pravoúhlé trojúhelníky, odečteme je od obdélníku. Ten má 12 · 8 = 96 cm².", "Trojúhelník ABE: 12 · 4 : 2 = 24 cm². Trojúhelník ECF: 4 · 6 : 2 = 12 cm². Trojúhelník AFD: 6 · 8 : 2 = 24 cm².", "Trojúhelník AEF má obsah 96 − 24 − 12 − 24 = 36 cm²."],
    obr(id, [0, 0, 12, 8], 16, (k) => { k.pl([A, B, C, D], "#ffffff"); k.pl([A, E, F], SEDA); k.ko(A, B, "12 cm", -16); k.bod(A, "A", -11, 6); k.bod(B, "B", 11, 6); k.bod(C, "C", 11, -6); k.bod(D, "D", -11, -6); k.bod(E, "E", 11, 0); k.bod(F, "F", 0, -13); }, "Obdélník ABCD, body E a F jsou středy stran BC a CD, trojúhelník AEF je vybarvený"));
  over(id, ["obsah", 36, obsah([A, E, F])]);
  na(id, "Strany trojúhelníku AEF vedou šikmo a výšku neznáš. Zkus od obdélníku odečíst to, co je kolem.", ["12 cm", "8 cm"], "Pravoúhlý trojúhelník má odvěsny 10 cm a 6 cm. Jaký je jeho obsah?", "30 cm²", ["60 cm²", "16 cm²"], "Je to polovina obdélníku 10 cm × 6 cm.", "Trojúhelník je jen polovina obdélníku se stranami 10 cm a 6 cm."); }

{ const id = "ROG_23", a = [8, 5], b = [8 * 0.75, 5 * 1.4], bl = (x, y) => Math.abs(x - y) < 1e-9;
  S.tv(id, 2, RO, `Obdélník má strany dlouhé 8 cm a 5 cm. Delší stranu zkrátíme o 25 % a kratší stranu prodloužíme o 40 %. ${ROZ}`, [["Obvod nového obdélníku je stejný jako obvod původního.", bl(a[0] + a[1], b[0] + b[1])], ["Nový obdélník je čtverec.", bl(b[0], b[1])], ["Obsah se zvětší o 5 %.", bl((b[0] * b[1]) / (a[0] * a[1]), 1.05)]],
    ["Nové strany jsou 8 − 2 = 6 cm a 5 + 2 = 7 cm. Obvod před změnou je 2 · 13 = 26 cm, po změně také 2 · 13 = 26 cm. První tvrzení platí.", "Strany 6 cm a 7 cm nejsou stejně dlouhé. Druhé tvrzení neplatí.", "Obsah se změní ze 40 cm² na 6 · 7 = 42 cm², tedy o 2 cm². A 2 : 40 = 0,05, to je 5 %. Třetí tvrzení platí."], { testove: true });
  na(id, "Každé procento se počítá z jiné strany. Nejdřív si vypočítej nové rozměry v centimetrech.", ["o 25 %", "o 40 %"], "Stranu dlouhou 20 cm zkrátíme o 25 %. Kolik centimetrů bude měřit?", "15 cm", ["5 cm", "19,75 cm"], "Čtvrtina z 20 cm je 5 cm a ta ubude.", "25 % je čtvrtina. Vypočítej ji a odečti."); }

{ const id = "ROG_24", A = [0, 0], B = [15, 0], C = [12, 6], D = [3, 6];
  S.ae(id, 3, RO, "Lichoběžník ABCD má základny |AB| = 15 cm a |CD| = 9 cm a výšku 6 cm. Úhlopříčka AC ho dělí na dva trojúhelníky (viz obrázek). V jakém poměru jsou obsahy trojúhelníků ABC a ACD?", "5 : 3", ["1 : 1", "2 : 1", "3 : 2", "25 : 9"],
    ["Oba trojúhelníky mají stejnou výšku: vzdálenost základen, 6 cm.", "Trojúhelník ABC má obsah 15 · 6 : 2 = 45 cm², trojúhelník ACD 9 · 6 : 2 = 27 cm².", "Poměr 45 : 27 zkrátíme devíti na 5 : 3. Stejný poměr mají i délky základen."],
    obr(id, [0, 0, 15, 6], 13.5, (k) => { k.pl([A, B, C]); k.pl([A, C, D], SEDA); k.ko(A, B, "15 cm", -16); k.ko(D, C, "9 cm", 10); k.bod(A, "A", -11, 6); k.bod(B, "B", 11, 6); k.bod(C, "C", 11, -6); k.bod(D, "D", -11, -6); }, "Lichoběžník ABCD se základnami 15 cm a 9 cm rozdělený úhlopříčkou AC na dva trojúhelníky"));
  over(id, ["poměr", 5 / 3, obsah([A, B, C]) / obsah([A, C, D])]);
  na(id, "Vezmi za základnu trojúhelníků strany AB a CD. Jakou výšku má pak každý z nich?", ["15 cm", "9 cm"], "Dva trojúhelníky mají stejnou výšku a základny 8 cm a 6 cm. V jakém poměru jsou jejich obsahy?", "4 : 3", ["16 : 9", "1 : 1"], "Při stejné výšce rozhodují jen základny.", "Výška je stejná, poměr obsahů je tedy poměr základen 8 : 6."); }

{ const id = "ROG_25", A = [0, 0], B = [25, 0], C = [25, 20], E = [20, 20], D1 = [20, 0];
  S.pu(id, 3, RO, "List papíru tvaru obdélníku se stranami 25 cm a 20 cm přeložíme tak, že celá kratší strana AD padne na delší stranu AB. Vznikne lichoběžník ABCE (viz obrázek).", [["Jak dlouhá je strana CE?", 5, "cm"], ["Jaký je obsah lichoběžníku ABCE?", 300, "cm²"], ["O kolik procent je jeho obsah menší než obsah celého listu?", 40, "%"]],
    ["Přeložená část je pravoúhlý trojúhelník, jehož obě odvěsny měří 20 cm. Na straně CD zbývá 25 − 20 = 5 cm.", "Lichoběžník má základny 25 cm a 5 cm a výšku 20 cm. Součet základen je 25 + 5 = 30 cm a obsah 30 · 20 : 2 = 300 cm².", "Celý list má 25 · 20 = 500 cm². Ubylo 500 − 300 = 200 cm² a 200 : 500 = 0,4, tedy 40 %."],
    obr(id, [0, 0, 28.4, 20], 7.4, (k) => { k.pl([A, B, C, E]); k.pl([A, D1, E], SEDA); k.us(A, [0, 20], { car: true, w: 1.4 }); k.us([0, 20], E, { car: true, w: 1.4 }); k.ko(A, B, "25 cm", -17); k.ko(B, C, "20 cm", -25); k.bod(A, "A", -11, 6); k.bod(B, "B", 11, 6); k.bod(C, "C", 11, -6); k.bod([0, 20], "D", -11, -6); k.bod(E, "E", 0, -13); }, "Obdélník 25 cm krát 20 cm, roh D je přeložený na stranu AB, vznikl lichoběžník ABCE"));
  over(id, ["CE", 5, d(C, E)], ["obsah", 300, obsah([A, B, C, E])], ["procenta", 40, 100 - obsah([A, B, C, E]) / 5], ["přeložená strana", 20, d(A, D1)], ["bod D padne na AB", d([0, 20], E), d(D1, E)]);
  na(id, "Přeložením se délky nemění: strana AD je po přeložení část strany AB. Zkus si to s papírem.", ["25 cm a 20 cm"], "Lichoběžník má základny 8 cm a 4 cm a výšku 5 cm. Jaký je jeho obsah?", "30 cm²", ["60 cm²", "17 cm²"], "(8 + 4) · 5 : 2 = 30.", "Součet základen vynásob výškou a výsledek vyděl dvěma."); }

{ const id = "ROG_26", o = [[0, 0], [30, 0], [30, 20], [0, 20]];
  S.ae(id, 2, RO, "Obdélníkový pozemek má obvod 100 m a jeho strany jsou v poměru 3 : 2. Plot rovnoběžný s kratší stranou ho rozdělí na dvě stejné části (viz obrázek). Jaký je obvod jedné části?", "70 m", ["50 m", "60 m", "75 m", "80 m"],
    ["Délka a šířka mají dohromady 100 : 2 = 50 m. Pět dílů je 50 m, jeden díl je 50 : 5 = 10 m.", "Pozemek měří 3 · 10 = 30 m a 2 · 10 = 20 m, jedna část tedy 15 m a 20 m.", "Obvod jedné části je 2 · (15 + 20) = 70 m. Není to polovina ze 100 m, protože přibyl dělicí plot."],
    obr(id, [0, 0, 30, 20], 6.6, (k) => { k.pl(o); k.pl([[0, 0], [15, 0], [15, 20], [0, 20]], SEDA); }, "Obdélníkový pozemek rozdělený plotem rovnoběžným s kratší stranou na dvě stejné části", 10));
  over(id, ["celý obvod", 100, obvod(o)], ["část", 70, obvod([[0, 0], [15, 0], [15, 20], [0, 20]])]);
  na(id, "Obvod se rozdělením pozemku nepůlí. Nejdřív z poměru vypočítej obě strany.", ["obvod 100 m", "3 : 2"], "Obdélník má obvod 28 cm a strany v poměru 4 : 3. Jak dlouhá je delší strana?", "8 cm", ["16 cm", "4 cm"], "Délka a šířka mají dohromady 14 cm, jeden díl jsou 2 cm.", "Poměr rozděluje polovinu obvodu, tedy délku a šířku dohromady."); }

{ const id = "ROG_27", s = Math.sqrt(64 - 36), A = [0, 0], B = [12, 0], C = [12 + s, 6], D = [s, 6];
  S.pu(id, 2, RO, "Rovnoběžník ABCD má strany dlouhé 12 cm a 8 cm. Výška na delší stranu měří 6 cm (viz obrázek).", [["Jaký je obsah rovnoběžníku?", 72, "cm²"], ["Jak velká je výška na kratší stranu?", 9, "cm"], ["Jaký obsah má trojúhelník ABD?", 36, "cm²"]],
    ["Obsah je strana krát výška k ní: 12 · 6 = 72 cm².", "Stejný obsah dostaneme i z kratší strany: 8 krát výška je 72, výška je tedy 72 : 8 = 9 cm.", "Úhlopříčka BD dělí rovnoběžník na dva shodné trojúhelníky: 72 : 2 = 36 cm²."],
    obr(id, [0, 0, 12 + s, 6], 11, (k) => { k.pl([A, B, C, D]); k.us(D, [s, 0], { car: true }); k.pr([s, 0], B, D); k.ko(A, B, "12 cm", -16); k.ko(B, C, "8 cm", -26); k.ko([s, 0], D, "6 cm", -24); k.bod(A, "A", -11, 6); k.bod(B, "B", 9, 10); k.bod(C, "C", 11, -4); k.bod(D, "D", -9, -8); }, "Rovnoběžník ABCD se stranami 12 cm a 8 cm a výškou 6 cm na delší stranu"));
  over(id, ["strana", 8, d(B, C)], ["obsah", 72, obsah([A, B, C, D])], ["výška", 9, odP(A, B, C)], ["trojúhelník", 36, obsah([A, B, D])]);
  na(id, "Obsah můžeš vypočítat z kterékoli strany, vždy ale s výškou k ní. Šikmá strana není výška.", ["12 cm", "6 cm"], "Rovnoběžník má obsah 40 cm² a jednu stranu dlouhou 5 cm. Jaká je výška na tuto stranu?", "8 cm", ["35 cm", "200 cm"], "40 : 5 = 8.", "Obsah je strana krát výška. Výšku tedy získáš dělením."); }

{ const id = "ROG_28", a = [[0, 5], [6, 5], [3, 9]], r = [[6, 6], [10, 6], [11, 9], [7, 9]], l = [[2, 0], [7, 0], [6, 3], [3, 3]];
  const bl = (x, y) => Math.abs(x - y) < 1e-9;
  S.tv(id, 3, PY, `Ve čtvercové síti jsou nakreslené obrazce A, B a C (viz obrázek). Strana jednoho čtverečku sítě měří 1 cm. ${ROZ}`, [["Obrazce A a B mají stejný obsah.", bl(obsah(a), obsah(r))], ["Obrazec C má obsah 15 cm².", bl(obsah(l), 15)], ["Obvod obrazce A je 16 cm.", bl(obvod(a), 16)]],
    ["Trojúhelník A má základnu 6 cm a výšku 4 cm: 6 · 4 : 2 = 12 cm². Rovnoběžník B má stranu 4 cm a výšku 3 cm: 4 · 3 = 12 cm². První tvrzení platí.", "Lichoběžník C má základny 5 cm a 3 cm a výšku 3 cm: součet základen je 8 cm a 8 · 3 : 2 = 12 cm². Druhé tvrzení neplatí.", "Rameno trojúhelníku A je přepona s odvěsnami 3 cm a 4 cm, měří tedy 5 cm. Obvod je 6 + 5 + 5 = 16 cm. Třetí tvrzení platí."],
    obr(id, [0, 0, 11, 9], 20, (k) => { for (const q of [a, r, l]) k.pl(q, SEDA); k.sit(0, 0, 11, 9); for (const q of [a, r, l]) k.pl(q, "none"); k.ko([2, 6.2], [4, 6.2], "A", 0, { fill: NAVY, size: 17 }); k.ko([7.5, 7.5], [9.5, 7.5], "B", 0, { fill: NAVY, size: 17 }); k.ko([3.5, 1.5], [5.5, 1.5], "C", 0, { fill: NAVY, size: 17 }); }, "Čtvercová síť s trojúhelníkem A (základna 6, výška 4), rovnoběžníkem B (strana 4, výška 3) a lichoběžníkem C (základny 5 a 3, výška 3)", 10));
  na(id, "Základny a výšky přečti ze sítě. Šikmé strany podél čtverečků počítat nejde, na ty je Pythagorova věta.", ["1 cm"], "Šikmá úsečka v síti vede o 6 čtverečků doprava a o 8 nahoru. Jak je dlouhá?", "10 cm", ["14 cm", "8 cm"], "36 + 64 = 100 a odmocnina ze 100 je 10.", "Je to přepona pravoúhlého trojúhelníku s odvěsnami 6 cm a 8 cm."); }

{ const id = "ROG_29", q = [[1, 0], [2, 0], [2, 1], [3, 1], [3, 2], [2, 2], [2, 3], [1, 3], [1, 2], [0, 2], [0, 1], [1, 1]].map((p) => p.map((x) => x * 5));
  S.jedna(id, 3, RO, "Kříž se skládá z pěti shodných čtverců (viz obrázek). Obvod kříže je 60 cm. Jaký je jeho obsah?", "125 cm²",
    ["Obvod kříže tvoří strany čtverců. Prostřední čtverec k obvodu nepatří, každý ze čtyř krajních má na obvodu tři strany: 4 · 3 = 12 stran.", "Jedna strana měří 60 : 12 = 5 cm.", "Obsah kříže je 5 · 5 · 5 = 125 cm², protože má pět čtverců po 25 cm²."],
    obr(id, [0, 0, 15, 15], 12, (k) => { k.pl(q); for (const [x, y, X, Y] of [[5, 5, 10, 5], [10, 5, 10, 10], [10, 10, 5, 10], [5, 10, 5, 5]]) k.us([x, y], [X, Y], { w: 1.4 }); }, "Kříž složený z pěti shodných čtverců", 10));
  over(id, ["obvod", 60, obvod(q)], ["obsah", 125, obsah(q)]);
  na(id, "Spočítej, kolik stran čtverců leží na obvodu. Strany uvnitř kříže se nepočítají.", ["Obvod kříže je 60 cm"], "Dva shodné čtverce leží vedle sebe a mají společnou stranu. Kolik stran čtverců tvoří obvod obdélníku?", "6", ["8", "7"], "Z osmi stran ubude společná strana u obou čtverců.", "Společná strana je uvnitř a chybí oběma čtvercům."); }

{ const id = "ROG_30", A = [0, 0], B = [16, 0], C = [5, 11], K = [2.5, 5.5], L = [10.5, 5.5];
  S.ae(id, 3, RO, "Trojúhelník ABC má obsah 48 cm². Bod K je střed strany AC a bod L střed strany BC (viz obrázek). Jaký je obsah čtyřúhelníku ABLK?", "36 cm²", ["12 cm²", "24 cm²", "32 cm²", "40 cm²"],
    ["Úsečka KL je střední příčka: je poloviční než strana AB a rovnoběžná s ní.", "Trojúhelník KLC má poloviční základnu i poloviční výšku, jeho obsah je tedy čtvrtina: 48 : 4 = 12 cm².", "Čtyřúhelníku ABLK zbývá 48 − 12 = 36 cm²."],
    obr(id, [0, 0, 16, 11], 12, (k) => { k.pl([A, B, C], "#ffffff"); k.pl([A, B, L, K], SEDA); k.bod(A, "A", -11, 6); k.bod(B, "B", 11, 6); k.bod(C, "C", 0, -13); k.bod(K, "K", -12, -4); k.bod(L, "L", 12, -4); }, "Trojúhelník ABC, body K a L jsou středy stran AC a BC, čtyřúhelník ABLK je vybarvený", 24));
  over(id, ["podíl", 36 / 48, obsah([A, B, L, K]) / obsah([A, B, C])], ["K je střed", 0, d(K, [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2])], ["L je střed", 0, d(L, [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2])]);
  na(id, "Porovnej malý trojúhelník KLC s celým: jakou má základnu a jakou výšku?", ["48 cm²", "střed strany AC"], "Trojúhelník zmenšíme tak, že má poloviční základnu i výšku. Jakou část obsahu bude mít?", "čtvrtinu", ["polovinu", "osminu"], "Polovina krát polovina je čtvrtina.", "Zmenšila se základna i výška, obsah se půlí dvakrát."); }

// ── Nápovědy: stejné kontroly jako u prosincové dávky ──
const zapisNapoved = {};
for (const e of S.out) {
  const h = napovedy[e.id]; if (!h) { S.zle(e.id, "chybí nápověda"); continue; }
  for (const s of h.svit) { const i = e.zadani.indexOf(s); if (i < 0) S.zle(e.id, `v zadání není „${s}“`); else if ((/^\d/.test(s) && /[\d,]/.test(e.zadani[i - 1] ?? "")) || (/\d$/.test(s) && /\d/.test(e.zadani[i + s.length] ?? ""))) S.zle(e.id, "rozsvícení chytí kus čísla " + s); if (e.zadani.indexOf(s, i + 1) >= 0) S.zle(e.id, `„${s}“ je v zadání víckrát`); }
  const m = [...h.spatne], posun = [...e.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 3; m.splice(posun, 0, h.spravne);
  if (new Set(m).size !== 3) S.zle(e.id, "Zkus sám: možnosti");
  if (h.spravne.replace(/\s/g, "") === e.odpoved.replace(/\s/g, "")) S.zle(e.id, "Zkus sám má stejný výsledek jako úloha");
  if (/^(Ano|Ne|Pozor)\b/.test(h.ok) || /^(Ano|Ne|Pozor)\b/.test(h.chyba)) S.zle(e.id, "začátek ok/chyba");
  if (e.reseni_kroky.length < 3) S.zle(e.id, "postup má méně než tři kroky");
  zapisNapoved[e.id] = { kam: h.kam, ...(h.svit.length ? { svit: h.svit } : {}), zkus: { otazka: h.otazka, moznosti: m, spravna: posun, ok: h.ok, chyba: h.chyba } };
}
console.log(`přepočteno ze souřadnic: ${kontroly.length} výsledků`);
const rezim = process.argv[2];
await S.hotovo("src/data/databaze.json"); // u „zapis“ zapíše úlohy
if (rezim === "nahled") fs.writeFileSync("src/data/nahled-batch.json", JSON.stringify({ nazev: "9. třída: rovinná geometrie, 30 testových úloh", examples: S.out }, null, 2));
if (rezim === "zapis") { const s = "src/data/napovedy/geometrie.json", z = JSON.parse(fs.readFileSync(s, "utf8")); fs.writeFileSync(s, JSON.stringify({ ...z, ...zapisNapoved }, null, 1) + "\n"); }
export { zapisNapoved };
export const ulohy = S.out;
