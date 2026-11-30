// 9. třída, zadání pro Gemini 05 (docs/gemini/05-zacinam-a-tezke-9-zlomky-vyrazy-rovnice.md): úrovně Začínám a Těžká
// ve zlomcích, výrazech a rovnicích (G05_01–67). Úlohy navrhla Gemini 30. 11. 2026, Claude přepočítal výsledky zlomkovou aritmetikou,
// opravil č. 51 (rovnice nevycházela, Gemini ji „opravovala“ v postupu) a č. 60 (soustava neměla celočíselné řešení),
// č. 59 změnil, aby nevycházelo stejné řešení jako č. 58, nahradil č. 20 (nebyla to úloha, jen výčet) úlohou na střed mezi zlomky,
// přidal 2 těžké (pořadí zlomků, slovní úloha s předáním peněz), přeřadil č. 6, 14, 19 a 64 (jen dva kroky) do Střední a č. 63 do Lehké.
// Odpovědi s mocninou nebo odmocninou (x⁷, 2√2) jsou výběr A–E, protože se na klávesnici špatně píšou.
// Začínám = obtiznost 1 + zaklad: true. Spuštění: node scripts/build-9-gemini05.mjs
import fs from "node:fs";
import { NAVY, text, line, makeWriter } from "./lib/svg.mjs";

const { write } = makeWriter("zlomky");
const BLUE_F = "#9AC2EA", RED_F = "#F4A3A3", GREEN_F = "#8FD0A6", ORANGE_F = "#F7C77A", YELLOW_F = "#F7E07A", GREY_F = "#C7CCD9";
const RED = "#C0392B";
const f = (n) => Math.round(n * 100) / 100;
const bg = (w, h) => `  <rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>\n`;
const T = (x, y, s, o = {}) => text(x, y, s, { size: 13, fill: NAVY, ...o }) + "\n";
const L = (x1, y1, x2, y2, o = {}) => line(x1, y1, x2, y2, o) + "\n";
const R = (x, y, w, h, fill = "#ffffff", o = {}) => `  <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" stroke="${o.stroke ?? NAVY}" stroke-width="${o.w ?? 1.8}"/>\n`;
const img = (name, w, h, alt) => ({ url: `/obrazky/zlomky/${name}`, width: Math.round(w), height: Math.round(h), alt });
let fail = 0;
const ok = (co, podminka) => { if (!podminka) { fail++; console.log("CHYBA:", co); } };

// ── Zlomky přesně ──
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const Q = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return { n: n / g, d: d / g }; };
const add = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => Q(a.n * b.n, a.d * b.d);
const div = (a, b) => Q(a.n * b.d, a.d * b.n);
const S = (q) => (q.d === 1 ? String(q.n) : `${q.n}/${q.d}`);
const fr = (s) => { const m = s.match(/^(-?)(?:(\d+) )?(\d+)\/(\d+)$/); if (!m) return Q(Number(s)); const w = Number(m[2] ?? 0), v = Q(w * Number(m[4]) + Number(m[3]), Number(m[4])); return m[1] ? Q(-v.n, v.d) : v; };
const lt = (q) => q.d === 1 ? String(q.n) : `${q.n < 0 ? "-" : ""}\\frac{${Math.abs(q.n)}}{${q.d}}`;

// ── Obrázky ──
function pruh(name, dily, barvy, alt, { nad } = {}) {
  const c = 52, m = 16, top = nad ? 34 : 16, w = dily * c + 2 * m, h = top + 50 + 16;
  let b = bg(w, h);
  for (let i = 0; i < dily; i++) b += R(m + i * c, top, c, 50, barvy[i] ?? "#ffffff");
  if (nad) { b += L(m, top - 10, m + dily * c, top - 10, { w: 1.5 }) + L(m, top - 16, m, top - 4) + L(m + dily * c, top - 16, m + dily * c, top - 4) + T(m + (dily * c) / 2, top - 16, nad, { size: 14, weight: 800 }); }
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}
function kruh(name, dily, plne, barva, alt) {
  const r = 70, cx = 90, cy = 90, w = 180, h = 180;
  let b = bg(w, h);
  for (let i = 0; i < dily; i++) {
    const a1 = (-90 + (360 / dily) * i) * Math.PI / 180, a2 = (-90 + (360 / dily) * (i + 1)) * Math.PI / 180;
    b += `  <path d="M${cx} ${cy} L${f(cx + r * Math.cos(a1))} ${f(cy + r * Math.sin(a1))} A${r} ${r} 0 0 1 ${f(cx + r * Math.cos(a2))} ${f(cy + r * Math.sin(a2))} Z" fill="${i < plne ? barva : "#ffffff"}" stroke="${NAVY}" stroke-width="1.8"/>\n`;
  }
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}
function mrizka(name, sloupcu, radku, barevne, barva, alt) {
  const c = 40, m = 16, w = sloupcu * c + 2 * m, h = radku * c + 2 * m;
  let b = bg(w, h);
  for (let r = 0; r < radku; r++) for (let s = 0; s < sloupcu; s++) b += R(m + s * c, m + r * c, c, c, barevne(r, s) ? barva : "#ffffff");
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}
function osa(name, { od, doo, dilku, popisky, bod, alt }) {
  const w = 340, h = 90, x0 = 30, x1 = w - 30, y = 46;
  const X = (k) => x0 + (k / dilku) * (x1 - x0);
  let b = bg(w, h) + L(x0 - 10, y, x1 + 12, y, { w: 2 }) + `  <polygon points="${x1 + 16},${y} ${x1 + 8},${y - 4} ${x1 + 8},${y + 4}" fill="${NAVY}"/>\n`;
  for (let k = 0; k <= dilku; k++) b += L(X(k), y - 7, X(k), y + 7, { w: 1.6 });
  for (const [k, s] of popisky) b += L(X(k), y - 9, X(k), y + 9, { w: 2.4 }) + T(X(k), y + 27, s, { size: 15, weight: 800 });
  b += `  <circle cx="${f(X(bod))}" cy="${y}" r="6" fill="${RED}"/>\n` + T(X(bod), y - 15, "?", { size: 16, fill: RED, weight: 800 });
  write(name, w, h, b.trimEnd(), alt);
  void od; void doo;
  return img(name, w, h, alt);
}

const U = [];
const put = (u) => U.push(u);
const ZAC = { obtiznost: 1, zaklad: true, cas_sekund: 40 };
const L1 = { obtiznost: 1, cas_sekund: 75 };
const S2 = (cas = 150) => ({ obtiznost: 2, cas_sekund: cas });
const L3 = (cas = 240) => ({ obtiznost: 3, cas_sekund: cas });
const AE = (moznosti, spravna) => ({ moznosti, spravna, odpoved: moznosti[spravna] });
const X = (tema, podtema) => ({ tema, podtema, latex: true });

// ════ 1 Zlomky – sčítání a odčítání ════
const sc = X("zlomky", "scitani_odcitani");
{ const v = add(Q(1, 5), Q(2, 5)); ok("1", S(v) === "3/5");
  put({ n: 1, ...sc, ...ZAC, image: pruh("g05-pruh-5.svg", 5, [BLUE_F, RED_F, RED_F], "Pruh rozdělený na 5 stejných dílů: 1 díl modrý, 2 díly červené, 2 bílé"), zadani: "Kolik je dohromady modrá a červená část pruhu? Sečti $\\frac{1}{5} + \\frac{2}{5}$.", odpoved: S(v), reseni_kroky: ["Modrá část je $\\frac{1}{5}$, červená $\\frac{2}{5}$.", "Jmenovatel je stejný, sečteme čitatele: $\\frac{1}{5} + \\frac{2}{5} = \\frac{3}{5}$."] }); }
{ const v = sub(Q(3, 4), Q(1, 4)); ok("2", S(v) === "1/2");
  put({ n: 2, ...sc, ...ZAC, image: kruh("g05-kruh-4.svg", 4, 3, GREEN_F, "Kruh rozdělený na 4 stejné výseče, 3 výseče zelené, 1 bílá"), zadani: "Vypočítej $\\frac{3}{4} - \\frac{1}{4}$. Výsledek zapiš v základním tvaru.", odpoved: S(v), reseni_kroky: ["Odečteme čitatele: $\\frac{3}{4} - \\frac{1}{4} = \\frac{2}{4}$.", "Zkrátíme dvěma: $\\frac{2}{4} = \\frac{1}{2}$."] }); }
{ const v = sub(Q(5, 6), Q(1, 6)); ok("3", S(v) === "2/3");
  put({ n: 3, ...sc, ...ZAC, zadani: "Který zlomek patří do čtverečku, aby platilo $\\frac{1}{6} + \\square = \\frac{5}{6}$? Zapiš ho v základním tvaru.", odpoved: S(v), reseni_kroky: ["Chybějící zlomek: $\\frac{5}{6} - \\frac{1}{6} = \\frac{4}{6}$.", "Zkrátíme dvěma: $\\frac{2}{3}$."] }); }
{ const v = add(sub(fr("2 1/3"), fr("1 5/6")), Q(3, 4)); ok("4", S(v) === "5/4");
  put({ n: 4, ...sc, ...L3(), ...AE(["1/4", "5/4", "11/12", "17/12", "5/6"], 1), zadani: "Vypočítej: $2\\frac{1}{3} - 1\\frac{5}{6} + \\frac{3}{4}$", reseni_kroky: ["Převedeme na nepravé zlomky: $\\frac{7}{3} - \\frac{11}{6} + \\frac{3}{4}$.", "Společný jmenovatel 12: $\\frac{28}{12} - \\frac{22}{12} + \\frac{9}{12} = \\frac{15}{12}$.", "Zkrátíme třemi: $\\frac{5}{4}$. Správně je B)."] }); }
{ const v = sub(Q(1, 4), Q(-3, 5)); ok("5", S(v) === "17/20");
  put({ n: 5, ...sc, ...L3(), zadani: "Jaké číslo musíš přičíst k číslu $-\\frac{3}{5}$, abys dostal $\\frac{1}{4}$?", odpoved: S(v), reseni_kroky: ["Hledané číslo je rozdíl: $\\frac{1}{4} - \\left(-\\frac{3}{5}\\right) = \\frac{1}{4} + \\frac{3}{5}$.", "Společný jmenovatel 20: $\\frac{5}{20} + \\frac{12}{20} = \\frac{17}{20}$."] }); }
{ const v = sub(add(Q(5, 6), Q(7, 12)), Q(1, 3)); ok("6", S(v) === "13/12");
  put({ n: 6, ...sc, ...S2(), zadani: "Vypočítej: $\\frac{5}{6} + \\frac{7}{12} - \\frac{1}{3}$", odpoved: S(v), reseni_kroky: ["Společný jmenovatel je 12: $\\frac{10}{12} + \\frac{7}{12} - \\frac{4}{12}$.", "Sečteme a odečteme čitatele: $\\frac{13}{12}$."] }); }
{ const v = sub(add(Q(3, 8), Q(1, 2)), sub(Q(5, 6), Q(1, 3))); ok("7", S(v) === "3/8");
  put({ n: 7, ...sc, ...L3(), zadani: "Od součtu zlomků $\\frac{3}{8}$ a $\\frac{1}{2}$ odečti rozdíl zlomků $\\frac{5}{6}$ a $\\frac{1}{3}$.", odpoved: S(v), reseni_kroky: ["Součet: $\\frac{3}{8} + \\frac{4}{8} = \\frac{7}{8}$.", "Rozdíl: $\\frac{5}{6} - \\frac{2}{6} = \\frac{3}{6} = \\frac{1}{2}$.", "Odečteme: $\\frac{7}{8} - \\frac{4}{8} = \\frac{3}{8}$."] }); }

// ════ 2 Zlomky – násobení a dělení ════
const nd = X("zlomky", "nasobeni_deleni");
{ const v = mul(Q(1, 2), Q(3, 5)); ok("8", S(v) === "3/10");
  put({ n: 8, ...nd, ...ZAC, image: mrizka("g05-obdelnik-2x5.svg", 2, 5, (r, s) => s === 0 && r < 3, BLUE_F, "Obdélník rozdělený na 2 sloupce a 5 řádků (10 dílků), v levém sloupci jsou modré 3 horní dílky"), zadani: "Vypočítej $\\frac{1}{2} \\cdot \\frac{3}{5}$.", odpoved: S(v), reseni_kroky: ["Násobíme čitatel čitatelem a jmenovatel jmenovatelem: $\\frac{1 \\cdot 3}{2 \\cdot 5}$.", "Výsledek je $\\frac{3}{10}$, na obrázku 3 dílky z 10."] }); }
{ const v = div(Q(3, 4), Q(1, 2)); ok("9", S(v) === "3/2");
  put({ n: 9, ...nd, ...ZAC, image: pruh("g05-pruh-4.svg", 4, [ORANGE_F, ORANGE_F, ORANGE_F], "Pruh rozdělený na 4 stejné díly, 3 díly oranžové"), zadani: "Vypočítej $\\frac{3}{4} : \\frac{1}{2}$.", odpoved: S(v), reseni_kroky: ["Dělit zlomkem znamená násobit převráceným zlomkem: $\\frac{3}{4} \\cdot \\frac{2}{1}$.", "$\\frac{6}{4} = \\frac{3}{2}$."] }); }
{ const v = mul(Q(2, 7), Q(7)); ok("10", S(v) === "2");
  put({ n: 10, ...nd, ...ZAC, zadani: "Vypočítej $\\frac{2}{7} \\cdot 7$.", odpoved: S(v), reseni_kroky: ["Sedmička v čitateli a ve jmenovateli se zkrátí.", "Zbude $2$."] }); }
{ const v = div(mul(Q(14, 15), Q(25, 21)), Q(5, 9)); ok("11", S(v) === "2");
  put({ n: 11, ...nd, ...L3(), ...AE(["2/9", "6/5", "10/9", "2", "25/18"], 3), zadani: "Vypočítej: $\\left(\\frac{14}{15} \\cdot \\frac{25}{21}\\right) : \\frac{5}{9}$", reseni_kroky: ["V závorce zkrátíme 14 a 21 na 2 a 3, 25 a 15 na 5 a 3: $\\frac{10}{9}$.", "Dělíme převráceným zlomkem: $\\frac{10}{9} \\cdot \\frac{9}{5} = 2$.", "Správně je D)."] }); }
{ const v = mul(div(Q(-3, 4), Q(9, 8)), Q(-6, 5)); ok("12", S(v) === "4/5");
  put({ n: 12, ...nd, ...L3(), zadani: "Vypočítej: $\\left(-\\frac{3}{4}\\right) : \\frac{9}{8} \\cdot \\left(-\\frac{6}{5}\\right)$", odpoved: S(v), reseni_kroky: ["Dělení převedeme na násobení: $\\left(-\\frac{3}{4}\\right) \\cdot \\frac{8}{9} \\cdot \\left(-\\frac{6}{5}\\right)$.", "Dvě záporná čísla dají kladný výsledek.", "Zkrátíme a vynásobíme: $\\frac{144}{180} = \\frac{4}{5}$."] }); }
{ const v = div(Q(4, 9), Q(8, 15)); ok("13", S(v) === "5/6");
  put({ n: 13, ...nd, ...L3(), zadani: "Jakým zlomkem musíš vynásobit $\\frac{8}{15}$, aby vyšlo $\\frac{4}{9}$? Zapiš ho v základním tvaru.", odpoved: S(v), reseni_kroky: ["Hledaný zlomek je podíl: $\\frac{4}{9} : \\frac{8}{15} = \\frac{4}{9} \\cdot \\frac{15}{8}$.", "Zkrátíme 4 a 8 na 1 a 2, 15 a 9 na 5 a 3.", "Vyjde $\\frac{5}{6}$."] }); }
{ const v = div(fr("1 3/5"), fr("2 2/5")); ok("14", S(v) === "2/3");
  put({ n: 14, ...nd, ...S2(), zadani: "Vypočítej: $1\\frac{3}{5} : 2\\frac{2}{5}$", odpoved: S(v), reseni_kroky: ["Nepravé zlomky: $\\frac{8}{5} : \\frac{12}{5}$.", "Násobíme převráceným: $\\frac{8}{5} \\cdot \\frac{5}{12} = \\frac{8}{12} = \\frac{2}{3}$."] }); }

// ════ 3 Zlomky – krácení, porovnávání, smíšená čísla ════
{ const v = Q(6, 9); ok("15", S(v) === "2/3");
  put({ n: 15, ...X("zlomky", "zkracovani"), ...ZAC, image: mrizka("g05-mrizka-3x3.svg", 3, 3, (r, s) => r * 3 + s < 6, BLUE_F, "Čtverec rozdělený na 9 stejných čtverečků (3 × 3), 6 čtverečků modrých"), zadani: "Zkrať zlomek $\\frac{6}{9}$ na základní tvar.", odpoved: S(v), reseni_kroky: ["Čitatel i jmenovatel vydělíme třemi: $6 : 3 = 2$, $9 : 3 = 3$.", "Základní tvar je $\\frac{2}{3}$."] }); }
put({ n: 16, ...X("zlomky", "ciselna_osa"), ...ZAC, image: osa("g05-osa-ctvrtiny.svg", { dilku: 4, popisky: [[0, "0"], [4, "1"]], bod: 3, alt: "Číselná osa od 0 do 1 rozdělená na 4 stejné dílky, bod s otazníkem na třetí značce za nulou" }), zadani: "Jaký zlomek patří na číselné ose k bodu s otazníkem?", odpoved: "3/4", reseni_kroky: ["Úsek od 0 do 1 má 4 stejné dílky, každý je $\\frac{1}{4}$.", "Bod je 3 dílky za nulou: $\\frac{3}{4}$."] });
ok("17", 1 / 2 < 2 / 3);
put({ n: 17, ...X("zlomky", "porovnavani"), ...ZAC, ...AE(["1/2", "2/3"], 1), zadani: "Který ze zlomků $\\frac{1}{2}$ a $\\frac{2}{3}$ je větší?", reseni_kroky: ["Převedeme na šestiny: $\\frac{1}{2} = \\frac{3}{6}$ a $\\frac{2}{3} = \\frac{4}{6}$.", "Větší je $\\frac{4}{6}$, tedy $\\frac{2}{3}$."] });
{ const z = ["-3/4", "-2/3", "-5/6", "-1/2", "-7/12"].map(fr); const min = z.reduce((a, b) => (a.n * b.d < b.n * a.d ? a : b)); ok("18", S(min) === "-5/6");
  put({ n: 18, ...X("zlomky", "porovnavani"), ...L3(), ...AE(["−3/4", "−2/3", "−5/6", "−1/2", "−7/12"], 2), zadani: "Který ze zlomků je nejmenší?", reseni_kroky: ["Převedeme na dvanáctiny: $-\\frac{9}{12}, -\\frac{8}{12}, -\\frac{10}{12}, -\\frac{6}{12}, -\\frac{7}{12}$.", "U záporných čísel je nejmenší to, které je nejdál od nuly: $-\\frac{10}{12} = -\\frac{5}{6}$.", "Správně je C)."] }); }
put({ n: 19, ...X("zlomky", "smisena_cisla"), ...S2(), image: osa("g05-osa-tretiny.svg", { dilku: 6, popisky: [[0, "1"], [3, "2"], [6, "3"]], bod: 2, alt: "Číselná osa od 1 do 3, každý celek rozdělený na 3 stejné dílky, bod s otazníkem na druhé značce za číslem 1" }), zadani: "Jaké číslo patří k bodu s otazníkem? Zapiš ho jako smíšené číslo.", odpoved: "1 2/3", reseni_kroky: ["Mezi 1 a 2 jsou 3 stejné dílky, každý je $\\frac{1}{3}$.", "Bod je 2 dílky za jedničkou: $1\\frac{2}{3}$."] });
{ const v = div(add(Q(2, 3), Q(3, 4)), Q(2)); ok("20", S(v) === "17/24");
  put({ n: 20, ...X("zlomky", "ciselna_osa"), ...L3(), zadani: "Které číslo leží na číselné ose přesně uprostřed mezi $\\frac{2}{3}$ a $\\frac{3}{4}$?", odpoved: S(v), reseni_kroky: ["Střed je průměr obou čísel: $\\left(\\frac{2}{3} + \\frac{3}{4}\\right) : 2$.", "Součet: $\\frac{8}{12} + \\frac{9}{12} = \\frac{17}{12}$.", "Polovina: $\\frac{17}{24}$."] }); }
{ const z = ["5/8", "3/5", "7/12"].map(fr).sort((a, b) => a.n * b.d - b.n * a.d); ok("66", S(z[1]) === "3/5");
  put({ n: 66, ...X("zlomky", "porovnavani"), ...L3(200), zadani: "Seřaď zlomky $\\frac{5}{8}$, $\\frac{3}{5}$ a $\\frac{7}{12}$ od nejmenšího po největší. Který zlomek bude uprostřed?", odpoved: S(z[1]), reseni_kroky: ["Společný jmenovatel 120: $\\frac{75}{120}$, $\\frac{72}{120}$, $\\frac{70}{120}$.", "Pořadí: $\\frac{7}{12} < \\frac{3}{5} < \\frac{5}{8}$.", "Uprostřed je $\\frac{3}{5}$."] }); }

// ════ 4 Zlomky – delší výpočty ════
const vy = X("zlomky", "kombinovane");
{ const v = add(Q(1, 2), mul(Q(1, 4), Q(2))); ok("21", S(v) === "1");
  put({ n: 21, ...vy, ...ZAC, zadani: "Vypočítej $\\frac{1}{2} + \\frac{1}{4} \\cdot 2$.", odpoved: S(v), reseni_kroky: ["Násobení má přednost: $\\frac{1}{4} \\cdot 2 = \\frac{1}{2}$.", "Sečteme: $\\frac{1}{2} + \\frac{1}{2} = 1$."] }); }
{ const v = mul(add(Q(1, 3), Q(1, 6)), Q(6)); ok("22", S(v) === "3");
  put({ n: 22, ...vy, ...ZAC, zadani: "Vypočítej $\\left(\\frac{1}{3} + \\frac{1}{6}\\right) \\cdot 6$.", odpoved: S(v), reseni_kroky: ["Nejdřív závorka: $\\frac{2}{6} + \\frac{1}{6} = \\frac{3}{6} = \\frac{1}{2}$.", "Vynásobíme: $\\frac{1}{2} \\cdot 6 = 3$."] }); }
{ const v = div(sub(Q(3, 4), Q(1, 6)), add(Q(1, 2), Q(1, 3))); ok("23", S(v) === "7/10");
  put({ n: 23, ...vy, ...S2(), zadani: "Vypočítej: $\\left(\\frac{3}{4} - \\frac{1}{6}\\right) : \\left(\\frac{1}{2} + \\frac{1}{3}\\right)$", odpoved: S(v), reseni_kroky: ["První závorka: $\\frac{9}{12} - \\frac{2}{12} = \\frac{7}{12}$.", "Druhá závorka: $\\frac{3}{6} + \\frac{2}{6} = \\frac{5}{6}$.", "Dělíme: $\\frac{7}{12} \\cdot \\frac{6}{5} = \\frac{7}{10}$."] }); }
{ const v = div(add(Q(2, 3), Q(1, 4)), Q(11, 12)); ok("24", S(v) === "1");
  put({ n: 24, ...X("zlomky", "slozeny_zlomek"), ...S2(), zadani: "Vypočítej hodnotu složeného zlomku: $\\dfrac{\\frac{2}{3} + \\frac{1}{4}}{\\frac{11}{12}}$", odpoved: S(v), reseni_kroky: ["Čitatel: $\\frac{8}{12} + \\frac{3}{12} = \\frac{11}{12}$.", "Čitatel i jmenovatel jsou stejné, podíl je $1$."] }); }
{ const v = sub(Q(2), mul(Q(3, 5), add(Q(1, 2), Q(5, 6)))); ok("25", S(v) === "6/5");
  put({ n: 25, ...vy, ...S2(), zadani: "Vypočítej: $2 - \\frac{3}{5} \\cdot \\left(\\frac{1}{2} + \\frac{5}{6}\\right)$", odpoved: S(v), reseni_kroky: ["Závorka: $\\frac{3}{6} + \\frac{5}{6} = \\frac{8}{6} = \\frac{4}{3}$.", "Násobení: $\\frac{3}{5} \\cdot \\frac{4}{3} = \\frac{4}{5}$.", "Odečteme: $2 - \\frac{4}{5} = \\frac{6}{5}$."] }); }

// ════ 5 Zlomky ve slovních úlohách ════
const sl = X("zlomky", "slovni_uloha");
{ const v = sub(Q(1), Q(1, 4)); ok("26", S(v) === "3/4");
  put({ n: 26, ...sl, ...ZAC, image: mrizka("g05-cokolada.svg", 4, 1, (r, s) => s === 0, GREY_F, "Tabulka čokolády ze 4 stejných dílků vedle sebe, první dílek šedý (snědený)"), zadani: "Tomáš snědl $\\frac{1}{4}$ tabulky čokolády. Jaká část čokolády mu zbyla?", odpoved: S(v), reseni_kroky: ["Celá čokoláda je $\\frac{4}{4}$.", "Zbylo $\\frac{4}{4} - \\frac{1}{4} = \\frac{3}{4}$."] }); }
{ const v = mul(Q(20), Q(2, 5)); ok("27", S(v) === "8");
  put({ n: 27, ...sl, ...ZAC, image: pruh("g05-pruh-zaci.svg", 5, [YELLOW_F, YELLOW_F], "Pruh rozdělený na 5 stejných dílů, nad ním nápis 20 žáků, 2 díly žluté", { nad: "20 žáků" }), zadani: "Ve třídě je 20 žáků a $\\frac{2}{5}$ z nich chodí na atletiku. Kolik žáků chodí na atletiku?", odpoved: S(v), reseni_kroky: ["Jedna pětina z 20 je $20 : 5 = 4$ žáci.", "Dvě pětiny jsou $2 \\cdot 4 = 8$ žáků."] }); }
{ const v = add(Q(1, 3), Q(1, 6)); ok("28", S(v) === "1/2");
  put({ n: 28, ...sl, ...ZAC, zadani: "Lucie ušla na výletě dopoledne $\\frac{1}{3}$ trasy a odpoledne $\\frac{1}{6}$ trasy. Jakou část trasy ušla dohromady?", odpoved: S(v), reseni_kroky: ["Převedeme na šestiny: $\\frac{1}{3} = \\frac{2}{6}$.", "Sečteme: $\\frac{2}{6} + \\frac{1}{6} = \\frac{3}{6} = \\frac{1}{2}$."] }); }
{ const po1 = 24 - 24 / 4, v = po1 - po1 / 3; ok("29", v === 12);
  put({ n: 29, ...sl, ...S2(), zadani: "V nádobě bylo 24 litrů vody. Nejdřív se odlila $\\frac{1}{4}$ vody a potom ještě $\\frac{1}{3}$ ze zbývající vody. Kolik litrů vody zůstalo v nádobě?", odpoved: `${v} l`, reseni_kroky: ["Čtvrtina z 24 je 6, zbylo $24 - 6 = 18$ litrů.", "Třetina z 18 je 6, zůstalo $18 - 6 = 12$ litrů."] }); }
{ const zbyva = sub(Q(1), add(Q(2, 5), Q(1, 3))), v = mul(zbyva, Q(180)); ok("30", S(v) === "48");
  put({ n: 30, ...sl, ...S2(), zadani: "Kniha má 180 stran. Klára přečetla první den $\\frac{2}{5}$ knihy a druhý den $\\frac{1}{3}$ knihy. Kolik stran jí ještě zbývá dočíst?", odpoved: S(v), reseni_kroky: ["Přečetla $\\frac{2}{5} + \\frac{1}{3} = \\frac{6}{15} + \\frac{5}{15} = \\frac{11}{15}$ knihy.", "Zbývá $\\frac{4}{15}$ knihy.", "$180 : 15 \\cdot 4 = 48$ stran."] }); }

// ════ 6 Výrazy – mocniny ════
ok("31", 4 ** 3 === 64);
put({ n: 31, ...X("vyrazy", "mocniny"), ...ZAC, zadani: "Vypočítej $4^3$.", odpoved: "64", reseni_kroky: ["Třetí mocnina: základ vynásobíme třikrát sám sebou.", "$4 \\cdot 4 \\cdot 4 = 64$."] });
put({ n: 32, ...X("vyrazy", "zakony_mocnin"), ...ZAC, ...AE(["x³", "x⁷", "x¹⁰", "2x⁷"], 1), zadani: "Který zápis je součin $x^2 \\cdot x^5$ jako jedna mocnina?", reseni_kroky: ["Při násobení mocnin se stejným základem exponenty sečteme: $2 + 5 = 7$.", "$x^2 \\cdot x^5 = x^7$. Správně je B)."] });
ok("33", (-5) ** 2 === 25);
put({ n: 33, ...X("vyrazy", "mocniny"), ...ZAC, zadani: "Vypočítej $(-5)^2$.", odpoved: "25", reseni_kroky: ["$(-5)^2 = (-5) \\cdot (-5)$.", "Mínus krát mínus je plus: $25$."] });

// ════ 7 Výrazy – odmocniny ════
const od = X("vyrazy", "odmocniny");
put({ n: 34, ...od, ...ZAC, zadani: "Vypočítej $\\sqrt{49}$.", odpoved: "7", reseni_kroky: ["Hledáme nezáporné číslo, jehož druhá mocnina je 49.", "$7^2 = 49$, proto $\\sqrt{49} = 7$."] });
ok("35", 2 * 2 * 2 === 8);
put({ n: 35, ...od, ...ZAC, ...AE(["4√2", "2√2", "2√4", "√4 + √2"], 1), zadani: "Částečně odmocni $\\sqrt{8}$. Který zápis je správný?", reseni_kroky: ["Rozložíme $8 = 4 \\cdot 2$.", "$\\sqrt{4 \\cdot 2} = \\sqrt{4} \\cdot \\sqrt{2} = 2\\sqrt{2}$. Správně je B)."] });
ok("36", 10 - 6 === 4);
put({ n: 36, ...od, ...ZAC, zadani: "Vypočítej $\\sqrt{100} - \\sqrt{36}$.", odpoved: "4", reseni_kroky: ["$\\sqrt{100} = 10$ a $\\sqrt{36} = 6$.", "$10 - 6 = 4$."] });
ok("37", 36 * 2 === 72);
put({ n: 37, ...od, ...S2(), ...AE(["2√18", "3√8", "6√2", "8√3", "36√2"], 2), zadani: "Částečně odmocni $\\sqrt{72}$ tak, aby pod odmocninou zůstalo co nejmenší číslo.", reseni_kroky: ["Největší druhá mocnina, která dělí 72, je 36: $72 = 36 \\cdot 2$.", "$\\sqrt{36 \\cdot 2} = 6\\sqrt{2}$. Správně je C)."] });
ok("38", 9 * 2 === 18 && 25 * 2 === 50 && 3 + 5 === 8);
put({ n: 38, ...od, ...S2(), ...AE(["√68", "8√2", "15√2", "2√17", "8√4"], 1), zadani: "Vypočítej $\\sqrt{18} + \\sqrt{50}$.", reseni_kroky: ["$\\sqrt{18} = \\sqrt{9 \\cdot 2} = 3\\sqrt{2}$ a $\\sqrt{50} = \\sqrt{25 \\cdot 2} = 5\\sqrt{2}$.", "$3\\sqrt{2} + 5\\sqrt{2} = 8\\sqrt{2}$. Správně je B)."] });

// ════ 8 Výrazy – dosazování ════
const ds = X("vyrazy", "dosazovani");
put({ n: 39, ...ds, ...ZAC, zadani: "Dosaď $x = 4$ do výrazu $3x + 2$. Jakou má výraz hodnotu?", odpoved: String(3 * 4 + 2), reseni_kroky: ["$3 \\cdot 4 + 2$.", "$12 + 2 = 14$."] });
put({ n: 40, ...ds, ...ZAC, zadani: "Vypočítej hodnotu výrazu $10 - x$ pro $x = -3$.", odpoved: String(10 - -3), reseni_kroky: ["$10 - (-3)$.", "Odečíst záporné číslo je totéž jako přičíst: $10 + 3 = 13$."] });
put({ n: 41, ...ds, ...ZAC, zadani: "Jakou hodnotu má výraz $x^2$ pro $x = -2$?", odpoved: String((-2) ** 2), reseni_kroky: ["$(-2)^2 = (-2) \\cdot (-2)$.", "Výsledek je $4$."] });

// ════ 9 Výrazy – úpravy ════
const uv = X("vyrazy", "uprava_vyrazu");
put({ n: 42, ...uv, ...ZAC, zadani: "Zjednoduš výraz $5x + 3 - 2x + 7$.", odpoved: "3x + 10", reseni_kroky: ["Členy s x: $5x - 2x = 3x$.", "Čísla: $3 + 7 = 10$. Výsledek $3x + 10$."] });
put({ n: 43, ...uv, ...ZAC, zadani: "Roznásob závorku: $4(x + 2)$", odpoved: "4x + 8", reseni_kroky: ["Číslem 4 vynásobíme každý člen v závorce.", "$4 \\cdot x + 4 \\cdot 2 = 4x + 8$."] });
put({ n: 44, ...uv, ...ZAC, zadani: "Vytkni společné číslo z výrazu $6x + 9$.", odpoved: "3(2x + 3)", reseni_kroky: ["Čísla 6 a 9 jsou obě násobky 3.", "$6x : 3 = 2x$, $9 : 3 = 3$, tedy $3(2x + 3)$."] });
put({ n: 45, ...uv, ...S2(), ...AE(["x² + 9", "x² + 3x + 9", "x² + 6x + 9", "x² + 6x + 6", "2x + 6"], 2), zadani: "Uprav výraz $(x + 3)^2$ na součet.", reseni_kroky: ["Vzorec $(a + b)^2 = a^2 + 2ab + b^2$ pro $a = x$, $b = 3$.", "$x^2 + 2 \\cdot x \\cdot 3 + 3^2 = x^2 + 6x + 9$. Správně je C)."] });
{ const e = (x) => 3 * (2 * x - 1) - 2 * (x - 4); ok("46", [0, 1, 5].every((x) => e(x) === 4 * x + 5));
  put({ n: 46, ...uv, ...S2(), zadani: "Zjednoduš výraz $3(2x - 1) - 2(x - 4)$.", odpoved: "4x + 5", reseni_kroky: ["Roznásobíme: $6x - 3 - 2x + 8$.", "Sečteme: $6x - 2x = 4x$ a $-3 + 8 = 5$. Výsledek $4x + 5$."] }); }

// ════ 10 Rovnice – klasické ════
const rk = X("rovnice", "linearni");
const res = (fn, z = -50, k = 50) => { const r = []; for (let x = z; x <= k; x += 0.5) if (Math.abs(fn(x)) < 1e-9) r.push(x); return r; };
ok("47", res((x) => x + 7 - 15).join() === "8");
put({ n: 47, ...rk, ...ZAC, zadani: "Vyřeš rovnici $x + 7 = 15$.", odpoved: "8", reseni_kroky: ["Od obou stran odečteme 7: $x = 15 - 7$.", "$x = 8$."] });
ok("48", res((x) => 4 * x - 20).join() === "5");
put({ n: 48, ...rk, ...ZAC, zadani: "Vyřeš rovnici $4x = 20$.", odpoved: "5", reseni_kroky: ["Obě strany vydělíme čtyřmi.", "$x = 20 : 4 = 5$."] });
ok("49", res((x) => 2 * x - 3 - 7).join() === "5");
put({ n: 49, ...rk, ...ZAC, zadani: "Vyřeš rovnici $2x - 3 = 7$.", odpoved: "5", reseni_kroky: ["K oběma stranám přičteme 3: $2x = 10$.", "Vydělíme dvěma: $x = 5$."] });
const rz = X("rovnice", "linearni_se_zavorkou");
ok("50", res((x) => 3 * (2 * x - 1) - (4 * (x + 2) + 1)).join() === "6");
put({ n: 50, ...rz, ...L3(), ...AE(["2", "4", "6", "−6", "12"], 2), zadani: "Vyřeš rovnici $3(2x - 1) = 4(x + 2) + 1$.", reseni_kroky: ["Roznásobíme: $6x - 3 = 4x + 8 + 1$, tedy $6x - 3 = 4x + 9$.", "Odečteme $4x$ a přičteme 3: $2x = 12$.", "$x = 6$. Správně je C)."] });
ok("51", res((x) => 5 - 2 * (3 * x + 4) + 27).join() === "4");
put({ n: 51, ...rz, ...L3(), zadani: "Vyřeš rovnici $5 - 2(3x + 4) = -27$.", odpoved: "4", reseni_kroky: ["Roznásobíme se znaménkem mínus: $5 - 6x - 8 = -27$.", "Upravíme levou stranu: $-3 - 6x = -27$, tedy $-6x = -24$.", "$x = 4$."] });
ok("52", res((x) => 8 - (4 * x - 10) - (2 * x + 6)).join() === "2");
put({ n: 52, ...rz, ...L3(), zadani: "Vyřeš rovnici $8 - (4x - 10) = 2x + 6$.", odpoved: "2", reseni_kroky: ["Mínus před závorkou otočí znaménka: $8 - 4x + 10 = 2x + 6$.", "$18 - 4x = 2x + 6$, přičteme $4x$ a odečteme 6: $12 = 6x$.", "$x = 2$."] });
ok("53", res((x) => 7 * (x - 2) - 3 * (2 * x - 5) - 4).join() === "3");
put({ n: 53, ...rz, ...L3(), zadani: "Vyřeš rovnici $7(x - 2) - 3(2x - 5) = 4$.", odpoved: "3", reseni_kroky: ["Roznásobíme: $7x - 14 - 6x + 15 = 4$.", "Upravíme: $x + 1 = 4$.", "$x = 3$."] });

// ════ 11 Rovnice se zlomky ════
const rf = X("rovnice", "linearni_se_zlomky");
ok("54", res((x) => x / 3 - 6, -50, 50).join() === "18");
put({ n: 54, ...rf, ...ZAC, zadani: "Vyřeš rovnici $\\frac{x}{3} = 6$.", odpoved: "18", reseni_kroky: ["Obě strany vynásobíme třemi.", "$x = 6 \\cdot 3 = 18$."] });
ok("55", res((x) => (2 * x) / 5 - 4).join() === "10");
put({ n: 55, ...rf, ...ZAC, zadani: "Vyřeš rovnici $\\frac{2x}{5} = 4$.", odpoved: "10", reseni_kroky: ["Vynásobíme pěti: $2x = 20$.", "Vydělíme dvěma: $x = 10$."] });
ok("56", res((x) => x / 2 + 1 - 5).join() === "8");
put({ n: 56, ...rf, ...ZAC, zadani: "Vyřeš rovnici $\\frac{x}{2} + 1 = 5$.", odpoved: "8", reseni_kroky: ["Odečteme 1: $\\frac{x}{2} = 4$.", "Vynásobíme dvěma: $x = 8$."] });

// ════ 12 Soustavy ════
const so = X("rovnice", "soustava");
const sous = (r1, r2) => { const o = []; for (let x = -20; x <= 20; x++) for (let y = -20; y <= 20; y++) if (r1(x, y) && r2(x, y)) o.push(`${x},${y}`); return o; };
ok("57", 4 + 2 === 6 && 4 - 2 === 2);
put({ n: 57, ...so, ...ZAC, ...AE(["ANO", "NE"], 0), zadani: "Je dvojice $x = 4$, $y = 2$ řešením soustavy $x + y = 6$ a $x - y = 2$?", reseni_kroky: ["První rovnice: $4 + 2 = 6$, platí.", "Druhá rovnice: $4 - 2 = 2$, platí. Odpověď je ANO."] });
ok("58", sous((x, y) => x + y === 7, (x, y) => x - y === 1).join() === "4,3");
put({ n: 58, ...so, ...ZAC, zadani: "Vyřeš soustavu rovnic $x + y = 7$ a $x - y = 1$.", odpoved: "x = 4, y = 3", reseni_kroky: ["Sečteme obě rovnice: $2x = 8$, tedy $x = 4$.", "Dosadíme do první: $4 + y = 7$, tedy $y = 3$."] });
ok("59", sous((x, y) => y === 3, (x, y) => 2 * x + y === 13).join() === "5,3");
put({ n: 59, ...so, ...ZAC, zadani: "Vyřeš soustavu rovnic $y = 3$ a $2x + y = 13$.", odpoved: "x = 5, y = 3", reseni_kroky: ["Dosadíme $y = 3$ do druhé rovnice: $2x + 3 = 13$.", "$2x = 10$, tedy $x = 5$."] });
{ const r1 = (x, y) => 2 * (x + 1) - y === 6, r2 = (x, y) => x + 3 * (y - 1) === 6; ok("60", sous(r1, r2).join() === "3,2");
  const moz = [[2, 3], [3, 2], [4, 2], [1, 4], [5, 2]]; ok("60 jen B", moz.filter(([x, y]) => r1(x, y) && r2(x, y)).length === 1);
  put({ n: 60, ...so, ...L3(), ...AE(moz.map(([x, y]) => `x = ${x}, y = ${y}`), 1), zadani: "Vyřeš soustavu rovnic $2(x + 1) - y = 6$ a $x + 3(y - 1) = 6$.", reseni_kroky: ["Upravíme rovnice: $2x - y = 4$ a $x + 3y = 9$.", "Z první $y = 2x - 4$, dosadíme do druhé: $x + 6x - 12 = 9$, tedy $7x = 21$ a $x = 3$.", "$y = 2 \\cdot 3 - 4 = 2$. Správně je B)."] }); }

// ════ 13 Slovní úlohy na rovnice ════
const ss = X("rovnice", "slovni");
put({ n: 61, ...ss, ...ZAC, zadani: "Jakub koupil sešit a propisku. Propiska stála 15 Kč a celkem zaplatil 42 Kč. Kolik korun stál sešit?", odpoved: `${42 - 15} Kč`, reseni_kroky: ["Rovnice: $x + 15 = 42$.", "$x = 42 - 15 = 27$ Kč."] });
ok("62", res((x) => 3 * x - 6 - 18).join() === "8");
put({ n: 62, ...ss, ...ZAC, zadani: "Trojnásobek neznámého čísla zmenšený o 6 je 18. Které je to číslo?", odpoved: "8", reseni_kroky: ["Rovnice: $3x - 6 = 18$.", "$3x = 24$, tedy $x = 8$."] });
ok("63", res((x) => 2 * x + 2 * (x + 4) - 24).join() === "4");
put({ n: 63, ...ss, ...L1, zadani: "Obdélník má šířku $x$ cm a délku o 4 cm větší. Jeho obvod je 24 cm. Jaká je šířka obdélníku?", odpoved: "4 cm", reseni_kroky: ["Obvod: $2x + 2(x + 4) = 24$, tedy $4x + 8 = 24$.", "$4x = 16$, šířka je $x = 4$ cm."] });
ok("64", res((x) => 240 + 3 * x - 330).join() === "30");
put({ n: 64, ...ss, ...S2(), ...AE(["20 Kč", "25 Kč", "30 Kč", "35 Kč", "90 Kč"], 2), zadani: "Sofie koupila knihu za 240 Kč a 3 stejné záložky. Za celý nákup zaplatila 330 Kč. Kolik stála jedna záložka?", reseni_kroky: ["Rovnice: $240 + 3x = 330$.", "$3x = 90$, tedy $x = 30$ Kč. Správně je C)."] });
ok("65", res((x) => 26 + x - 2 * (12 + x)).join() === "2");
put({ n: 65, ...ss, ...L3(), zadani: "Tereze je 12 let a jejímu bratrovi Martinovi 26 let. Za kolik let bude Martin dvakrát starší než Tereza?", odpoved: "2", reseni_kroky: ["Za $x$ let bude Tereze $12 + x$ a Martinovi $26 + x$ let.", "Rovnice: $26 + x = 2(12 + x)$, tedy $26 + x = 24 + 2x$.", "$x = 2$. Zkouška: $28 = 2 \\cdot 14$."] });
{ const j = res((J) => (J + 25) - 2 * (J + 18 - 25), 0, 200); ok("67", j.join() === "39");
  put({ n: 67, ...ss, ...L3(), zadani: "Petr má o 18 Kč víc než Jana. Kdyby dal Petr Janě 25 Kč, měla by Jana dvakrát víc peněz než Petr. Kolik korun má Jana?", odpoved: `${j[0]} Kč`, reseni_kroky: ["Jana má $x$ Kč, Petr $x + 18$ Kč. Po předání: Jana $x + 25$, Petr $x + 18 - 25 = x - 7$.", "Rovnice: $x + 25 = 2(x - 7)$, tedy $x + 25 = 2x - 14$.", "$x = 39$ Kč. Zkouška: Jana 64 Kč, Petr 32 Kč."] }); }

// ── Kontroly a zápis ──
ok("67 úloh", U.length === 67 && new Set(U.map((u) => u.n)).size === 67);
for (const u of U) {
  ok(`${u.n} odpověď`, typeof u.odpoved === "string" && u.odpoved.length > 0 && !/NaN|undefined/.test(u.odpoved));
  if (u.moznosti) ok(`${u.n} možnosti`, u.moznosti.length >= 2 && new Set(u.moznosti).size === u.moznosti.length && u.moznosti[u.spravna] === u.odpoved);
}
const ex = U.sort((a, b) => a.n - b.n).map((u) => {
  const e = { id: `G05_${String(u.n).padStart(2, "0")}`, tema: u.tema, podtema: u.podtema, obtiznost: u.obtiznost };
  if (u.zaklad) e.zaklad = true;
  if (u.image) e.image = { kind: "static", ...u.image };
  if (u.moznosti) { e.moznosti = u.moznosti; e.spravna = u.spravna; }
  Object.assign(e, { zadani: u.zadani, odpoved: u.odpoved, reseni_kroky: u.reseni_kroky, cas_sekund: u.cas_sekund, sm2_interval: 1 });
  if (u.latex) e.latex = true;
  return e;
});
const lv = (n, z) => ex.filter((e) => e.obtiznost === n && !!e.zaklad === z).length;
console.log(`úloh ${ex.length}: Začínám ${lv(1, true)}, Lehká ${lv(1, false)}, Střední ${lv(2, false)}, Těžká ${lv(3, false)}; A–E ${ex.filter((e) => e.moznosti).length}; obrázky ${ex.filter((e) => e.image).length} | chyb: ${fail}`);
if (fail) process.exit(1);
const P = "src/data/databaze.json";
const surovy = fs.readFileSync(P, "utf8");
const db = JSON.parse(surovy);
db.examples = [...db.examples.filter((e) => !e.id.startsWith("G05_")), ...ex];
let out = JSON.stringify(db, null, 2);
if (surovy.includes("\r\n")) out = out.replace(/\n/g, "\r\n");
if (!surovy.endsWith("\n")) out = out.trimEnd();
fs.writeFileSync(P, out);
console.log("zapsáno do", P);
