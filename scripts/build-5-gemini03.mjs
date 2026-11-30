// 5. třída, zadání pro Gemini 03 (docs/gemini/03-zacinam-a-tezke-5-pocitani-telesa-grafy.md): úrovně Začínám a Těžká
// v 10 dovednostech počítání, těles a grafů (P5_G03_01–64). Úlohy navrhla Gemini 30. 11. 2026, Claude přepočítal výsledky
// (u staveb, grafů a souměrnosti z dat obrázku), nahradil č. 28 (matoucí zadání, ve skutečnosti jen 17 − 12),
// přeřadil č. 21, 49 a 51 (jen dva kroky) do Střední a nakreslil obrázky ze stejných dat, ze kterých se počítá.
// Začínám = obtiznost 1 + zaklad: true. Spuštění: node scripts/build-5-gemini03.mjs
import fs from "node:fs";
import { NAVY, BLUE, text, line, makeWriter } from "./lib/svg.mjs";
import { voxel, place } from "./lib/voxel.mjs";

const { write } = makeWriter("p5");
const FILL = "#cfe3f7";
const RED = "#C0392B";
const f = (n) => Math.round(n * 100) / 100;
const bg = (w, h) => `  <rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>\n`;
const T = (x, y, s, o = {}) => text(x, y, s, { size: 13, fill: NAVY, ...o }) + "\n";
const L = (x1, y1, x2, y2, o = {}) => line(x1, y1, x2, y2, o) + "\n";
const R = (x, y, w, h, fill = "#ffffff", o = {}) => `  <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" stroke="${o.stroke ?? NAVY}" stroke-width="${o.w ?? 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>\n`;
const img = (name, w, h, alt) => ({ url: `/obrazky/p5/${name}`, width: Math.round(w), height: Math.round(h), alt });
let fail = 0;
const ok = (co, podminka) => { if (!podminka) { fail++; console.log("CHYBA:", co); } };

// ── Číselná osa ──
function osa(name, { od, doo, krok, popisky = [], body = [], alt }) {
  const w = 340, h = 86, x0 = 24, x1 = w - 24, y = 44;
  const X = (v) => x0 + ((v - od) / (doo - od)) * (x1 - x0);
  let b = bg(w, h) + L(x0 - 8, y, x1 + 10, y, { w: 2 }) + `  <polygon points="${x1 + 14},${y} ${x1 + 6},${y - 4} ${x1 + 6},${y + 4}" fill="${NAVY}"/>\n`;
  if (krok) for (let v = od; v <= doo + 1e-9; v += krok) b += L(X(v), y - 7, X(v), y + 7, { w: 1.6 });
  else for (const v of [od, doo]) b += L(X(v), y - 7, X(v), y + 7, { w: 1.6 });
  for (const v of popisky) { b += L(X(v), y - 9, X(v), y + 9, { w: 2.2 }); b += T(X(v), y + 26, String(v), { size: 14 }); }
  for (const p of body) { b += `  <circle cx="${f(X(p.v))}" cy="${y}" r="5" fill="${RED}"/>\n`; b += T(X(p.v), y - 14, p.t, { size: 15, fill: RED, weight: 800 }); if (p.pod) b += T(X(p.v), y + 26, p.pod, { size: 14 }); }
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}

// ── Plán stavby shora: čísla = kolik krychliček stojí na políčku; řada 1 je vzadu ──
function plan(name, rows, alt) {
  const c = 40, m = 16, W = rows[0].length, H = rows.length, w = W * c + 2 * m, h = H * c + 2 * m + 18;
  let b = bg(w, h);
  rows.forEach((r, y) => r.forEach((n, x) => { b += R(m + x * c, m + y * c, c, c, n ? FILL : "#ffffff", { w: 2 }); if (n) b += T(m + x * c + c / 2, m + y * c + c / 2 + 6, String(n), { size: 18, weight: 800 }); }));
  b += T(w / 2, h - 6, "vpředu", { size: 12, fill: "#5A6480", weight: 600 });
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}
const planBunky = (rows) => rows.flatMap((r, y) => r.flatMap((n, x) => Array.from({ length: n }, (_, k) => [x, rows.length - 1 - y, k])));
function stavba(name, cells, alt, u = 26) {
  const v = voxel(cells, { u, grid: true }), m = 14, W = Math.ceil(v.w + 2 * m), H = Math.ceil(v.h + 2 * m);
  write(name, W, H, bg(W, H) + place(v, m + v.origin[0], m + v.origin[1]), alt);
  return img(name, W, H, alt);
}
const kvadrBunky = (a, b, c) => { const o = []; for (let k = 0; k < c; k++) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) o.push([i, j, k]); return o; };
function obarvene(cells) {
  const s = new Set(cells.map((c) => c.join(",")));
  return cells.map(([i, j, k]) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].filter(([a, b, c]) => !s.has(`${i + a},${j + b},${k + c}`)).length);
}

// ── Kvádr jako drátěný model (kabinetní promítání), skryté hrany čárkovaně ──
function kvadr(name, a, b, c, { u = 30, popisky = [], tecky = false, alt }) {
  const dx = 0.45, dy = 0.3, m = 30, mx = popisky.some(([k]) => k === "c") ? 56 : 30;
  const P = (i, j, k) => [mx + i * u + j * u * dx, m + b * u * dy + c * u - k * u - j * u * dy];
  const V = [[0, 0, 0], [a, 0, 0], [a, 0, c], [0, 0, c], [0, b, 0], [a, b, 0], [a, b, c], [0, b, c]].map(([i, j, k]) => P(i, j, k));
  const w = mx + m + a * u + b * u * dx + 30, h = m * 2 + c * u + b * u * dy;
  let o = bg(w, h) + `  <polygon points="${[V[0], V[1], V[2], V[3]].map((p) => p.map(f).join(",")).join(" ")}" fill="#eef4fb"/>\n`;
  const hrana = (p, q, skryta) => L(V[p][0], V[p][1], V[q][0], V[q][1], { w: skryta ? 1.3 : 2.2, dash: skryta ? "5 4" : undefined });
  for (const [p, q] of [[4, 5], [4, 7], [0, 4]]) o += hrana(p, q, true);
  for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 0], [1, 5], [5, 6], [6, 7], [7, 3], [2, 6]]) o += hrana(p, q, false);
  if (tecky) for (const p of V) o += `  <circle cx="${f(p[0])}" cy="${f(p[1])}" r="4.5" fill="${RED}"/>\n`;
  for (const [kde, s] of popisky) {
    if (kde === "a") o += T((V[0][0] + V[1][0]) / 2, V[0][1] + 20, s);
    if (kde === "c") o += T(V[0][0] - 8, (V[0][1] + V[3][1]) / 2 + 4, s, { anchor: "end" });
    if (kde === "b") o += T((V[1][0] + V[5][0]) / 2 + 10, (V[1][1] + V[5][1]) / 2 + 12, s, { anchor: "start" });
  }
  write(name, w, h, o.trimEnd(), alt);
  return img(name, w, h, alt);
}

// ── Čtvercová síť s osou souměrnosti; bunky = [řádek, sloupec] od 1 ──
function sitOsa(name, sloupcu, radku, bunky, osy, alt) {
  const c = 34, m = 16, w = sloupcu * c + 2 * m, h = radku * c + 2 * m;
  const set = new Set(bunky.map(([r, s]) => `${r},${s}`));
  let b = bg(w, h);
  for (let r = 1; r <= radku; r++) for (let s = 1; s <= sloupcu; s++) b += R(m + (s - 1) * c, m + (r - 1) * c, c, c, set.has(`${r},${s}`) ? FILL : "#ffffff", { stroke: "#9fb4cc", w: 1 });
  for (const o of osy) {
    if (o.svisla !== undefined) b += L(m + o.svisla * c, m - 10, m + o.svisla * c, h - m + 10, { stroke: RED, w: 2.5, dash: "7 5" });
    if (o.vodorovna !== undefined) b += L(m - 10, m + o.vodorovna * c, w - m + 10, m + o.vodorovna * c, { stroke: RED, w: 2.5, dash: "7 5" });
    if (o.diagonala) b += L(m - 8, m - 8, w - m + 8, h - m + 8, { stroke: RED, w: 2.5, dash: "7 5" });
  }
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}
const zrcadli = (bunky, fn) => { const s = new Set(bunky.map((x) => x.join(","))); return bunky.map(fn).filter((x) => !s.has(x.join(","))); };
const chybi = (bunky, fns) => { const s = new Set(bunky.map((x) => x.join(","))); let z = true; while (z) { z = false; for (const fn of fns) for (const x of [...s].map((t) => t.split(",").map(Number))) { const y = fn(x).join(","); if (!s.has(y)) { s.add(y); z = true; } } } return s.size - bunky.length; };

// ── Sloupcový graf (null = chybějící sloupec s otazníkem) ──
function sloupce(name, { nadpis, popisky, hodnoty, max, krok, hodnotyNad = false, alt }) {
  const w = 340, h = 230, x0 = 48, y0 = 186, H = 140, bw = Math.min(46, (w - x0 - 20) / popisky.length - 14);
  const Y = (v) => y0 - (v / max) * H;
  let b = bg(w, h) + T(w / 2, 20, nadpis, { size: 14, weight: 800 });
  for (let v = 0; v <= max + 1e-9; v += krok) { b += L(x0, Y(v), w - 12, Y(v), { stroke: "#dbe3ee", w: 1 }); b += T(x0 - 8, Y(v) + 4, String(v), { size: 11, anchor: "end", weight: 600 }); }
  b += L(x0, y0, w - 12, y0, { w: 2 }) + L(x0, y0, x0, y0 - H - 8, { w: 2 });
  const sl = (w - x0 - 20) / popisky.length;
  popisky.forEach((p, i) => {
    const x = x0 + 10 + i * sl + (sl - bw) / 2, v = hodnoty[i];
    if (v === null) { b += R(x, y0 - 40, bw, 40, "#ffffff", { dash: "5 4", stroke: "#8a94aa" }); b += T(x + bw / 2, y0 - 14, "?", { size: 18, weight: 800, fill: RED }); }
    else { b += R(x, Y(v), bw, y0 - Y(v), FILL, { w: 1.6 }); if (hodnotyNad) b += T(x + bw / 2, Y(v) - 6, String(v), { size: 12, weight: 800 }); }
    b += T(x + bw / 2, y0 + 18, p, { size: 12, weight: 600 });
  });
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}

// ── Obrázkový graf: řádky s ikonami (půlka = poloviční ikona) ──
function piktogram(name, { nadpis, radky, legenda, ikona, alt }) {
  const w = 330, rh = 40, h = 52 + radky.length * rh + 34, x0 = 104, s = 30;
  let b = bg(w, h) + T(w / 2, 20, nadpis, { size: 14, weight: 800 });
  const kresli = (x, y, pul) => {
    const tvar = ikona === "jablko"
      ? `<circle cx="${x + s / 2}" cy="${y + s / 2 + 1}" r="${s / 2 - 2}" fill="#E8564A" stroke="#9b2a20" stroke-width="1.2"/><path d="M${x + s / 2} ${y + 4} q2 -5 6 -6" stroke="#5b3a1a" stroke-width="2" fill="none"/>`
      : `<circle cx="${x + s / 2}" cy="${y + s / 2}" r="${s / 2 - 2}" fill="#F7C948" stroke="#a37b00" stroke-width="1.2"/><circle cx="${x + s / 2 - 5}" cy="${y + s / 2 - 3}" r="2" fill="#3b2a00"/><circle cx="${x + s / 2 + 5}" cy="${y + s / 2 - 3}" r="2" fill="#3b2a00"/><path d="M${x + s / 2 - 6} ${y + s / 2 + 4} q6 6 12 0" stroke="#3b2a00" stroke-width="1.8" fill="none"/>`;
    return pul ? `  <clipPath id="pul${f(x)}${f(y)}"><rect x="${x}" y="${y}" width="${s / 2}" height="${s}"/></clipPath><g clip-path="url(#pul${f(x)}${f(y)})">${tvar}</g>\n` : `  ${tvar}\n`;
  };
  radky.forEach(([nazev, n], i) => {
    const y = 36 + i * rh;
    b += T(x0 - 10, y + 20, nazev, { anchor: "end", weight: 700 });
    for (let k = 0; k < Math.floor(n); k++) b += kresli(x0 + k * (s + 4), y, false);
    if (n % 1) b += kresli(x0 + Math.floor(n) * (s + 4), y, true);
  });
  b += kresli(18, h - 34, false) + T(56, h - 14, legenda, { anchor: "start", weight: 700 });
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}

// ── Tabulka ──
function tabulka(name, { nadpis, radky, sirky, alt }) {
  const rh = 30, w = sirky.reduce((s, x) => s + x, 0) + 24, h = (nadpis ? 30 : 8) + radky.length * rh + 12;
  let b = bg(w, h); const y0 = nadpis ? 30 : 8;
  if (nadpis) b += T(w / 2, 20, nadpis, { size: 14, weight: 800 });
  radky.forEach((r, i) => {
    let x = 12;
    r.forEach((bunka, j) => { b += R(x, y0 + i * rh, sirky[j], rh, i === 0 ? "#eef4fb" : "#ffffff", { stroke: "#9fb4cc", w: 1 }); b += T(x + sirky[j] / 2, y0 + i * rh + 20, bunka, { weight: i === 0 ? 800 : 600, fill: bunka === "?" ? RED : NAVY }); x += sirky[j]; });
  });
  write(name, w, h, b.trimEnd(), alt);
  return img(name, w, h, alt);
}

const U = [];
const add = (u) => U.push(u);
const ZAC = { obtiznost: 1, zaklad: true, cas_sekund: 45 };
const S2 = (cas = 120) => ({ obtiznost: 2, cas_sekund: cas });
const L3 = (cas = 180) => ({ obtiznost: 3, cas_sekund: cas });
const AE = (moznosti, spravna) => ({ moznosti, spravna, odpoved: moznosti[spravna] });
const poc = "p5_pocitani", tel = "p5_telesa", gra = "p5_grafy";

// ── 1 Pořadí počítání ──
add({ n: 1, tema: poc, podtema: "poradi_operaci", ...ZAC, latex: true, zadani: "Vypočítej: $5 + 3 \\cdot 4$", odpoved: String(5 + 3 * 4), reseni_kroky: ["Násobení má přednost: $3 \\cdot 4 = 12$.", "Potom sčítáme: $5 + 12 = 17$."] });
add({ n: 2, tema: poc, podtema: "poradi_operaci", ...ZAC, latex: true, zadani: "Vypočítej: $(12 - 4) \\cdot 3$", odpoved: String((12 - 4) * 3), reseni_kroky: ["Nejdřív závorka: $12 - 4 = 8$.", "Potom násobíme: $8 \\cdot 3 = 24$."] });
add({ n: 3, tema: poc, podtema: "poradi_operaci", ...ZAC, latex: true, zadani: "Vypočítej: $20 - 16 : 4$", odpoved: String(20 - 16 / 4), reseni_kroky: ["Dělení má přednost: $16 : 4 = 4$.", "Potom odčítáme: $20 - 4 = 16$."] });

// ── 2 Doplň chybějící číslo ──
add({ n: 4, tema: poc, podtema: "doplnit_cislo", ...ZAC, latex: true, zadani: "Které číslo patří do čtverečku? $\\square + 18 = 45$", odpoved: String(45 - 18), reseni_kroky: ["Opačná operace: $45 - 18 = 27$.", "Zkouška: $27 + 18 = 45$."] });
add({ n: 5, tema: poc, podtema: "doplnit_cislo", ...ZAC, latex: true, zadani: "Které číslo patří do čtverečku? $\\square \\cdot 6 = 42$", odpoved: String(42 / 6), reseni_kroky: ["Opačná operace: $42 : 6 = 7$.", "Zkouška: $7 \\cdot 6 = 42$."] });
{
  const w = 330, h = 80, y = 40;
  let b = bg(w, h);
  const kruh = (x, s) => `  <circle cx="${x}" cy="${y}" r="22" fill="${s === "?" ? "#fff3e0" : "#ffffff"}" stroke="${NAVY}" stroke-width="2"/>\n` + (s ? T(x, y + 6, s, { size: 17, weight: 800, fill: s === "?" ? RED : NAVY }) : "");
  const sipka = (x1, x2, s) => L(x1, y, x2 - 6, y, { w: 2 }) + `  <polygon points="${x2},${y} ${x2 - 9},${y - 5} ${x2 - 9},${y + 5}" fill="${NAVY}"/>\n` + T((x1 + x2) / 2, y - 12, s, { size: 15, weight: 800, fill: BLUE });
  b += kruh(40, "15") + sipka(62, 138, "+ 9") + kruh(160, "") + sipka(182, 268, ": 3") + kruh(290, "?");
  write("g03-sipky.svg", w, h, b.trimEnd(), "Řetězec: 15, šipka „+ 9“ do prázdného kroužku, šipka „: 3“ do kroužku s otazníkem");
  add({ n: 6, tema: poc, podtema: "p5_retezec", ...ZAC, image: img("g03-sipky.svg", w, h, "Řetězec: 15, šipka „+ 9“ do prázdného kroužku, šipka „: 3“ do kroužku s otazníkem"), zadani: "Které číslo vyjde na konci řetězce šipek?", odpoved: String((15 + 9) / 3), reseni_kroky: ["První šipka: 15 + 9 = 24.", "Druhá šipka: 24 : 3 = 8."] });
}
add({ n: 7, tema: poc, podtema: "p5_logika", ...L3(), zadani: "Petr myslí na číslo. Když ho vynásobí čtyřmi, přičte 15 a výsledek vydělí třemi, dostane 17. Na které číslo Petr myslí?", odpoved: String((17 * 3 - 15) / 4), reseni_kroky: ["Jdeme pozpátku: 17 · 3 = 51.", "Odečteme 15: 51 − 15 = 36.", "Vydělíme čtyřmi: 36 : 4 = 9."] });
{ let reseni = []; for (let a = 0; a <= 9; a++) if ((300 + a * 10 + 4) + (200 + a * 10 + 8) === 632) reseni.push(a); ok("8 hvězdička", reseni.length === 1 && reseni[0] === 6);
  add({ n: 8, tema: poc, podtema: "p5_hvezdicky", ...L3(), ...AE(["4", "5", "6", "7", "8"], 2), zadani: "V písemném sčítání jsou dvě stejné číslice nahrazené hvězdičkou: 3★4 + 2★8 = 632. Která číslice se skrývá pod hvězdičkou?", reseni_kroky: ["Jednotky: 4 + 8 = 12, píšeme 2 a 1 přenášíme.", "Desítky: ★ + ★ + 1 musí končit trojkou, tedy ★ + ★ = 12 a ★ = 6.", "Zkouška: 364 + 268 = 632. Správně je C)."] }); }

// ── 3 Číselná osa ──
add({ n: 9, tema: poc, podtema: "p5_ciselna_osa", ...ZAC, image: osa("g03-osa-16.svg", { od: 0, doo: 20, krok: 2, popisky: [0, 10, 20], body: [{ v: 16, t: "?" }], alt: "Číselná osa od 0 do 20 se značkami po 2, popsaná čísla 0, 10 a 20, otazník na třetí značce vpravo od 10" }), zadani: "Které číslo je na číselné ose u otazníku?", odpoved: "16", reseni_kroky: ["Mezi 0 a 10 je 5 dílků, jeden dílek je 10 : 5 = 2.", "Otazník je 3 dílky za číslem 10: 10 + 3 · 2 = 16."] });
add({ n: 10, tema: poc, podtema: "p5_ciselna_osa", ...ZAC, image: osa("g03-osa-30.svg", { od: 10, doo: 50, krok: 10, popisky: [20, 40], body: [{ v: 30, t: "?" }], alt: "Číselná osa od 10 do 50 se značkami po 10, popsaná čísla 20 a 40, otazník uprostřed mezi nimi" }), zadani: "Které číslo leží na číselné ose přesně uprostřed mezi 20 a 40?", odpoved: "30", reseni_kroky: ["Mezi 20 a 40 je vzdálenost 20, polovina je 10.", "20 + 10 = 30."] });
add({ n: 11, tema: poc, podtema: "p5_ciselna_osa", ...ZAC, image: osa("g03-osa-dilky.svg", { od: 0, doo: 50, krok: 5, popisky: [0, 15, 35, 50], alt: "Číselná osa od 0 do 50 se značkami po 5, popsaná čísla 0, 15, 35 a 50" }), zadani: "Kolik dílků je na ose mezi čísly 15 a 35?", odpoved: String((35 - 15) / 5), reseni_kroky: ["Jeden dílek je 5 (od 0 do 15 jsou 3 dílky).", "Rozdíl 35 − 15 = 20, to je 20 : 5 = 4 dílky."] });
add({ n: 12, tema: poc, podtema: "p5_ciselna_osa", ...L3(), image: osa("g03-osa-abc.svg", { od: 80, doo: 400, popisky: [], body: [{ v: 120, t: "A", pod: "120" }, { v: 200, t: "C" }, { v: 360, t: "B", pod: "360" }], alt: "Číselná osa s bodem A u čísla 120, bodem B u čísla 360 a bodem C mezi nimi, blíže k A" }), ...AE(["180", "200", "240", "280", "300"], 1), zadani: "Bod A je na čísle 120 a bod B na čísle 360. Bod C leží mezi nimi tak, že je od bodu A dvakrát blíž než od bodu B. Které číslo patří bodu C?", reseni_kroky: ["Vzdálenost A a B je 360 − 120 = 240.", "C dělí úsečku na 1 díl k A a 2 díly k B, celkem 3 díly: 240 : 3 = 80.", "C = 120 + 80 = 200. Správně je B)."] });
ok("12", 200 - 120 === (360 - 200) / 2);
add({ n: 13, tema: poc, podtema: "p5_ciselna_osa", ...L3(), image: osa("g03-osa-48.svg", { od: 48, doo: 132, krok: 12, popisky: [48, 132], body: [{ v: 96, t: "?" }], alt: "Číselná osa od 48 do 132 rozdělená na 7 stejných dílků, popsaná jen čísla 48 a 132, otazník na čtvrté značce zleva" }), zadani: "Úsek mezi čísly 48 a 132 je rozdělený na 7 stejných dílků. Které číslo je u otazníku?", odpoved: String(48 + 4 * ((132 - 48) / 7)), reseni_kroky: ["Rozdíl 132 − 48 = 84, jeden dílek je 84 : 7 = 12.", "Otazník je na 4. značce: 48 + 4 · 12 = 96."] });
add({ n: 14, tema: poc, podtema: "p5_ciselna_osa", ...L3(), zadani: "Klára vyznačila na číselné ose čísla 250 a 410. Přesně uprostřed mezi nimi vyznačila bod X. Uprostřed mezi bodem X a číslem 410 vyznačila bod Y. Které číslo patří bodu Y?", odpoved: String(((250 + 410) / 2 + 410) / 2), reseni_kroky: ["X je uprostřed: (250 + 410) : 2 = 330.", "Y je uprostřed mezi 330 a 410: (330 + 410) : 2 = 370."] });
add({ n: 15, tema: poc, podtema: "p5_ciselna_osa", ...L3(), image: osa("g03-osa-m.svg", { od: 80, doo: 200, krok: 15, popisky: [80, 200], body: [{ v: 155, t: "M" }], alt: "Číselná osa: od čísla 80 je 5 stejných dílků k bodu M a odtud 3 dílky k číslu 200" }), zadani: "Všechny dílky na ose jsou stejně dlouhé. Které číslo patří bodu M?", odpoved: String(80 + 5 * ((200 - 80) / 8)), reseni_kroky: ["Mezi 80 a 200 je 5 + 3 = 8 dílků.", "Jeden dílek je (200 − 80) : 8 = 15.", "M = 80 + 5 · 15 = 155."] });

// ── 4 Velká čísla a zaokrouhlování ──
const vc = { tema: poc, podtema: "p5_velka_cisla" }, zk = { tema: poc, podtema: "p5_zaokrouhlovani" };
add({ n: 16, ...vc, ...ZAC, zadani: "Zapiš číslicemi číslo osmdesát šest.", odpoved: "86", reseni_kroky: ["Osm desítek a šest jednotek: 86."] });
add({ n: 17, ...zk, ...ZAC, zadani: "Zaokrouhli číslo 67 na desítky.", odpoved: "70", reseni_kroky: ["Na místě jednotek je 7, zaokrouhlujeme nahoru: 70."] });
add({ n: 18, ...vc, ...ZAC, zadani: "Které z čísel 79, 97, 89, 78 je největší?", odpoved: "97", reseni_kroky: ["Porovnáme desítky: 7, 9, 8, 7. Nejvíc desítek má 97."] });
const zaokr = (x, r) => Math.round(x / r) * r;
{ let nej = 0; for (let x = 4000; x < 5000; x++) if (zaokr(x, 100) === 4500) nej = x; ok("19", nej === 4549);
  add({ n: 19, ...zk, ...L3(), ...AE(["4 499", "4 504", "4 549", "4 550", "4 599"], 2), zadani: "Číslo jsme zaokrouhlili na stovky a vyšlo 4 500. Jaké největší celé číslo to mohlo být?", reseni_kroky: ["Na 4 500 se zaokrouhlují čísla od 4 450 do 4 549.", "Číslo 4 550 by se už zaokrouhlilo na 4 600.", "Největší je 4 549. Správně je C)."] }); }
add({ n: 20, ...zk, ...L3(), zadani: "Z číslic 3, 0, 8, 5, 1 sestav nejmenší pěticiferné číslo (každou číslici použij jednou) a zaokrouhli ho na tisíce. Jaký je výsledek?", odpoved: String(zaokr(10358, 1000)), reseni_kroky: ["Nula nemůže být na začátku, nejmenší číslo je 10 358.", "Na místě stovek je 3, zaokrouhlujeme dolů: 10 000."] });
add({ n: 21, ...zk, ...S2(), zadani: "Stadion má 18 640 míst. Na zápas přišlo o 2 890 diváků méně, než je míst. Kolik diváků přišlo? Výsledek zaokrouhli na stovky.", odpoved: String(zaokr(18640 - 2890, 100)), reseni_kroky: ["Diváků přišlo 18 640 − 2 890 = 15 750.", "Na místě desítek je 5, zaokrouhlujeme nahoru: 15 800."] });
{ const cisla = []; for (let x = 6000; x < 8000; x++) if (zaokr(x, 100) === 7000) cisla.push(x); ok("22", Math.max(...cisla) - Math.min(...cisla) === 99);
  add({ n: 22, ...zk, ...L3(), zadani: "Jaký je rozdíl mezi největším a nejmenším celým číslem, které se po zaokrouhlení na stovky rovná 7 000?", odpoved: "99", reseni_kroky: ["Nejmenší takové číslo je 6 950, největší 7 049.", "Rozdíl: 7 049 − 6 950 = 99."] }); }

// ── 5 Stavby z krychliček ──
const PLANY = { 23: [[2, 1], [1, 1]], 24: [[1, 3, 2], [0, 2, 1]], 25: [[2, 0, 1], [1, 1, 0]], 26: [[3, 2, 1], [2, 1, 0], [1, 0, 1]] };
const soucet = (r) => r.flat().reduce((s, x) => s + x, 0);
const PLAN_TXT = "Na obrázku je plán stavby shora: číslo v políčku říká, kolik krychliček stojí na sobě.";
add({ n: 23, tema: tel, podtema: "p5_pudorys", ...ZAC, image: plan("g03-plan-23.svg", PLANY[23], "Plán stavby shora 2 × 2: vzadu 2 a 1, vpředu 1 a 1"), zadani: `${PLAN_TXT} Z kolika krychliček je stavba?`, odpoved: String(soucet(PLANY[23])), reseni_kroky: ["Sečteme čísla v plánu: 2 + 1 + 1 + 1 = 5 krychliček."] });
add({ n: 24, tema: tel, podtema: "p5_pudorys", ...ZAC, image: plan("g03-plan-24.svg", PLANY[24], "Plán stavby shora 2 × 3: vzadu 1, 3, 2, vpředu 0, 2, 1"), zadani: `${PLAN_TXT} Kolik krychliček má nejvyšší sloupec?`, odpoved: String(Math.max(...PLANY[24].flat())), reseni_kroky: ["Nejvyšší sloupec má největší číslo v plánu: 3."] });
add({ n: 25, tema: tel, podtema: "p5_pudorys", ...ZAC, image: plan("g03-plan-25.svg", PLANY[25], "Plán stavby shora 2 × 3: vzadu 2, 0, 1, vpředu 1, 1, 0"), zadani: `${PLAN_TXT} Na kolika políčkách stojí aspoň jedna krychlička?`, odpoved: String(PLANY[25].flat().filter((x) => x > 0).length), reseni_kroky: ["Spočítáme políčka, kde není nula: 2, 1, 1, 1.", "Jsou to 4 políčka."] });
add({ n: 26, tema: tel, podtema: "p5_pudorys", ...L3(), image: plan("g03-plan-26.svg", PLANY[26], "Plán stavby shora 3 × 3: vzadu 3, 2, 1, uprostřed 2, 1, 0, vpředu 1, 0, 1"), ...AE(["11", "14", "16", "18", "27"], 2), zadani: `${PLAN_TXT} Kolik krychliček musíme nejméně přidat, aby vznikla plná krychle 3 × 3 × 3?`, reseni_kroky: ["Plná krychle má 3 · 3 · 3 = 27 krychliček.", "Ve stavbě je 3 + 2 + 1 + 2 + 1 + 0 + 1 + 0 + 1 = 11 krychliček.", "Chybí 27 − 11 = 16. Správně je C)."] });
ok("26", 27 - soucet(PLANY[26]) === 16);
{
  const rows = [[2, 2, 2], [1, 1, 1]];
  const cells = planBunky(rows);
  const ctyri = obarvene(cells).filter((n) => n === 4).length;
  ok("27 čtyři stěny", ctyri === 4);
  add({ n: 27, tema: tel, podtema: "p5_krychlicky", ...L3(), image: stavba("g03-stavba-27.svg", cells, "Stavba z 9 krychliček: vzadu řada 3 sloupců po 2 krychličkách, vpředu řada 3 krychliček"), zadani: "Stavbu z krychliček na obrázku celou ponoříme do modré barvy, i se spodní stranou. Kolik krychliček bude mít obarvené právě 4 stěny?", odpoved: String(ctyri), reseni_kroky: ["Vzadu jsou dvě patra. Krajní krychličky nahoře se dotýkají jen soused vedle a krychličky pod sebou, mají tedy 4 obarvené stěny. Krajní dole vzadu se dotýkají souseda, krychličky nad sebou a krychličky vpředu, obarvené mají 3.", "Vpředu se krajní krychličky dotýkají souseda a krychličky vzadu, obarvené mají 4 stěny.", "Celkem 2 + 2 = 4 krychličky."] });
}
{
  const cells = kvadrBunky(3, 3, 3);
  const zbyde = 27 - 6 - 1;
  add({ n: 28, tema: tel, podtema: "p5_krychlicky", ...L3(), image: stavba("g03-krychle-333.svg", cells, "Krychle 3 × 3 × 3 slepená z 27 malých krychliček", 24), ...AE(["18", "20", "21", "23", "26"], 1), zadani: "Krychle na obrázku je slepená z 27 malých krychliček. Vyjmeme krychličku uprostřed každé stěny a také tu, která je úplně uprostřed krychle. Kolik krychliček zbude?", reseni_kroky: ["Krychle má 6 stěn, z každé vyjmeme 1 krychličku: 6 krychliček.", "K tomu ta úplně uprostřed: 6 + 1 = 7.", "Zbude 27 − 7 = 20. Správně je B)."] });
  ok("28", zbyde === 20);
}

// ── 6 Krychle a kvádr ──
const kv = { tema: tel, podtema: "p5_kvadr" };
add({ n: 29, ...kv, ...ZAC, image: kvadr("g03-krychle.svg", 3, 3, 3, { u: 36, alt: "Drátěný model krychle, skryté hrany čárkovaně" }), zadani: "Kolik stěn má krychle?", odpoved: "6", reseni_kroky: ["Krychle má dolní a horní stěnu a 4 boční: 6 stěn."] });
add({ n: 30, ...kv, ...ZAC, image: kvadr("g03-kvadr-vrcholy.svg", 4, 2, 2, { u: 34, tecky: true, alt: "Drátěný model kvádru s vrcholy vyznačenými tečkami" }), zadani: "Kolik vrcholů má kvádr?", odpoved: "8", reseni_kroky: ["Dole jsou 4 vrcholy a nahoře 4: celkem 8."] });
add({ n: 31, ...kv, ...ZAC, image: kvadr("g03-krychle-5.svg", 3, 3, 3, { u: 32, popisky: [["a", "5 cm"]], alt: "Krychle s hranou 5 cm" }), zadani: "Krychle má hranu 5 cm. Kolik centimetrů měří všechny její hrany dohromady?", odpoved: String(12 * 5), reseni_kroky: ["Krychle má 12 stejných hran.", "12 · 5 = 60 cm."] });
add({ n: 32, ...kv, ...S2(), image: stavba("g03-kvadr-432.svg", kvadrBunky(4, 3, 2), "Kvádr 4 × 3 × 2 složený z krychliček o hraně 1 cm"), zadani: "Kvádr na obrázku má rozměry 4 cm, 3 cm a 2 cm. Z kolika krychliček o hraně 1 cm je složený?", odpoved: String(4 * 3 * 2), reseni_kroky: ["V jedné vrstvě je 4 · 3 = 12 krychliček.", "Ve dvou vrstvách 12 · 2 = 24 krychliček."] });
add({ n: 33, ...kv, ...S2(), image: kvadr("g03-kvadr-854.svg", 8, 5, 4, { u: 22, popisky: [["a", "8 cm"], ["b", "5 cm"], ["c", "4 cm"]], alt: "Kvádr s hranami 8 cm, 5 cm a 4 cm" }), zadani: "Krabice tvaru kvádru má délku 8 cm, šířku 5 cm a výšku 4 cm. Kolik centimetrů drátu potřebuje Adam na její kostru (všechny hrany)?", odpoved: String(4 * (8 + 5 + 4)), reseni_kroky: ["Každá z délek se v kvádru opakuje čtyřikrát.", "8 + 5 + 4 = 17 cm, celkem 4 · 17 = 68 cm."] });
{
  // Síť kostky: svislý pruh 2, 6, ?, 1 (shora), vlevo od 6 je 3, vpravo od 6 je 4
  const c = 46, m = 16, w = 3 * c + 2 * m, h = 4 * c + 2 * m;
  const TECKY = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const stena = (sx, sy, n) => { let o = R(m + sx * c, m + sy * c, c, c, "#ffffff", { w: 2 }); const cx = m + sx * c + c / 2, cy = m + sy * c + c / 2; if (n === "?") o += T(cx, cy + 7, "?", { size: 22, weight: 800, fill: RED }); else for (const [a, b] of TECKY[n]) o += `  <circle cx="${cx + a * 12}" cy="${cy + b * 12}" r="4.2" fill="${NAVY}"/>\n`; return o; };
  let b = bg(w, h) + stena(1, 0, 2) + stena(1, 1, 6) + stena(1, 2, "?") + stena(1, 3, 1) + stena(0, 1, 3) + stena(2, 1, 4);
  write("g03-sit-kostky.svg", w, h, b.trimEnd(), "Síť hrací kostky tvaru kříže: ve svislém pruhu shora 2, 6, otazník, 1; vlevo od šestky 3, vpravo 4");
  ok("34 protější 6 a 1", 6 + 1 === 7);
  add({ n: 34, ...kv, ...L3(), image: img("g03-sit-kostky.svg", w, h, "Síť hrací kostky tvaru kříže: ve svislém pruhu shora 2, 6, otazník, 1; vlevo od šestky 3, vpravo 4"), ...AE(["1", "2", "3", "4", "5"], 4), zadani: "Na obrázku je síť hrací kostky. Na protějších stěnách je součet teček vždy 7. Kolik teček bude na stěně s otazníkem?", reseni_kroky: ["Ve svislém pruhu čtyř stěn jsou protější stěny ob jednu: 2 a otazník, 6 a 1.", "Otazník leží naproti dvojce: 7 − 2 = 5.", "Správně je E)."] });
}
add({ n: 35, ...kv, ...L3(), image: stavba("g03-krychle-444.svg", kvadrBunky(4, 4, 4), "Krychle 4 × 4 × 4 složená z malých krychliček", 20), zadani: "Velká krychle 4 × 4 × 4 je složená z bílých krychliček o hraně 1 cm. Celý povrch velké krychle natřeme červeně. Kolik malých krychliček zůstane úplně bílých?", odpoved: String(obarvene(kvadrBunky(4, 4, 4)).filter((x) => x === 0).length), reseni_kroky: ["Bílé zůstanou jen krychličky, které nejsou na povrchu.", "Uvnitř je krychle o hraně 4 − 2 = 2.", "2 · 2 · 2 = 8 krychliček."] });
ok("35", obarvene(kvadrBunky(4, 4, 4)).filter((x) => x === 0).length === 8);
add({ n: 36, ...kv, ...L3(), zadani: "Do krabice tvaru kvádru s vnitřními rozměry 12 cm, 8 cm a 6 cm skládáme kostky o hraně 2 cm. Kolik kostek se do krabice vejde?", odpoved: String((12 / 2) * (8 / 2) * (6 / 2)), reseni_kroky: ["Na délku se vejde 12 : 2 = 6 kostek, na šířku 8 : 2 = 4, na výšku 6 : 2 = 3.", "Celkem 6 · 4 · 3 = 72 kostek."] });
add({ n: 37, ...kv, ...L3(), zadani: "Součet délek všech hran kvádru je 96 cm. Jeho délka je 12 cm a šířka 7 cm. Jaká je výška kvádru v centimetrech?", odpoved: String(96 / 4 - 12 - 7), reseni_kroky: ["Každý rozměr je v kvádru čtyřikrát, délka + šířka + výška = 96 : 4 = 24 cm.", "Výška: 24 − 12 − 7 = 5 cm."] });

// ── 7 Osová souměrnost ──
const so = { tema: tel, podtema: "p5_soumernost" };
{ const w = 150, h = 150; write("g03-ctverec.svg", w, h, (bg(w, h) + R(25, 25, 100, 100, FILL, { w: 2.5 })).trimEnd(), "Čtverec");
  add({ n: 38, ...so, ...ZAC, image: img("g03-ctverec.svg", w, h, "Čtverec"), zadani: "Kolik os souměrnosti má čtverec?", odpoved: "4", reseni_kroky: ["Dvě osy vedou středy protějších stran (svislá a vodorovná).", "Dvě osy jsou úhlopříčky. Celkem 4."] }); }
{ const w = 220, h = 130; write("g03-obdelnik.svg", w, h, (bg(w, h) + R(20, 25, 180, 80, FILL, { w: 2.5 })).trimEnd(), "Obdélník, delší strana je dvakrát delší než kratší");
  add({ n: 39, ...so, ...ZAC, image: img("g03-obdelnik.svg", w, h, "Obdélník, delší strana je dvakrát delší než kratší"), zadani: "Kolik os souměrnosti má obdélník, který není čtverec?", odpoved: "2", reseni_kroky: ["Obdélník má jednu svislou a jednu vodorovnou osu.", "Úhlopříčky osami nejsou. Celkem 2."] }); }
{ const bunky = [[1, 1], [2, 2], [3, 1]]; const doplnit = zrcadli(bunky, ([r, s]) => [r, 5 - s]).length; ok("40", doplnit === 3);
  add({ n: 40, ...so, ...ZAC, image: sitOsa("g03-osa-svisla.svg", 4, 3, bunky, [{ svisla: 2 }], "Čtvercová síť 4 × 3 se svislou osou uprostřed; vlevo od osy jsou vybarvené 3 čtverečky, vpravo žádný"), zadani: "Kolik čtverečků musíš ještě vybarvit, aby byl obrázek souměrný podle vyznačené osy?", odpoved: String(doplnit), reseni_kroky: ["Vlevo od osy jsou vybarvené 3 čtverečky, vpravo žádný.", "Ke každému doplníme zrcadlový čtvereček vpravo: 3."] }); }
add({ n: 41, ...so, ...L3(150), ...AE(["písmeno T", "písmeno E", "písmeno H", "písmeno N", "písmeno M"], 2), zadani: "Které z velkých tiskacích písmen má právě dvě osy souměrnosti?", reseni_kroky: ["T a M mají jen svislou osu, E jen vodorovnou, N nemá žádnou.", "H má svislou i vodorovnou osu. Správně je C)."] });
{ const bunky = [[1, 2], [1, 3], [2, 1], [3, 2], [4, 4]]; const n = chybi(bunky, [([r, s]) => [s, r]]); ok("42", n === 2);
  add({ n: 42, ...so, ...L3(), image: sitOsa("g03-osa-sikma.svg", 4, 4, bunky, [{ diagonala: true }], "Čtvercová síť 4 × 4 se šikmou osou z levého horního do pravého dolního rohu a 5 vybarvenými čtverečky"), zadani: "Kolik nejméně čtverečků musíš ještě vybarvit, aby byl obrazec souměrný podle šikmé osy?", odpoved: String(n), reseni_kroky: ["Čtvereček vpravo dole leží na ose, ten je v pořádku. Dva čtverečky u levého horního rohu jsou zrcadlem jeden druhého.", "Zrcadlo chybí čtverečku v 1. řádku a 3. sloupci a čtverečku ve 3. řádku a 2. sloupci.", "Vybarvit musíme 2 čtverečky."] }); }
{ const bunky = [[1, 1], [1, 4], [2, 2], [4, 1], [4, 4]]; const n = chybi(bunky, [([r, s]) => [r, 5 - s], ([r, s]) => [5 - r, s]]); ok("43", n === 3);
  add({ n: 43, ...so, ...L3(), image: sitOsa("g03-osy-obe.svg", 4, 4, bunky, [{ svisla: 2 }, { vodorovna: 2 }], "Čtvercová síť 4 × 4 se svislou a vodorovnou osou uprostřed; vybarvené jsou 4 rohy a jeden čtvereček vlevo nahoře u středu"), zadani: "Kolik nejméně dalších čtverečků musíme vybarvit, aby byl obrazec souměrný podle obou vyznačených os?", odpoved: String(n), reseni_kroky: ["Čtyři rohy jsou souměrné podle obou os.", "Ke čtverečku u středu musíme doplnit jeho zrcadla: vpravo, dole a vpravo dole.", "Celkem 3 čtverečky."] }); }
{ const sym = new Set("0138"); let t = 12 * 60 + 51, kroky = 0; do { t++; kroky++; } while (![...`${String(Math.floor(t / 60) % 24).padStart(2, "0")}${String(t % 60).padStart(2, "0")}`].every((d) => sym.has(d))); ok("44", kroky === 9);
  add({ n: 44, ...so, ...L3(), zadani: "Digitální hodiny ukazují 12:51. Za kolik minut nejdřív ukážou čas, ve kterém jsou všechny číslice souměrné podle vodorovné osy? (Souměrné jsou číslice 0, 1, 3 a 8.)", odpoved: String(kroky), reseni_kroky: ["Dokud je hodina 12, nejde to, protože dvojka souměrná není.", "Nejbližší čas po 12:59 je 13:00 a číslice 1, 3, 0, 0 jsou všechny souměrné.", "Od 12:51 do 13:00 uběhne 9 minut."] }); }

// ── 8 Čtení z grafu a tabulky ──
const sl = { tema: gra, podtema: "p5_sloupcovy" }, tb = { tema: gra, podtema: "p5_tabulka" };
add({ n: 45, ...sl, ...ZAC, image: sloupce("g03-graf-knihy.svg", { nadpis: "Přečtené knihy za prázdniny", popisky: ["Eliška", "Matěj", "Sofie", "Jakub"], hodnoty: [7, 4, 9, 5], max: 10, krok: 1, alt: "Sloupcový graf přečtených knih: Eliška 7, Matěj 4, Sofie 9, Jakub 5" }), zadani: "Kolik knih přečetla Eliška?", odpoved: "7", reseni_kroky: ["Sloupec Elišky sahá na svislé ose k číslu 7."] });
add({ n: 46, ...sl, ...ZAC, image: piktogram("g03-pikto-krouzky.svg", { nadpis: "Kroužky v 5. A", radky: [["Fotbal", 4], ["Plavání", 3], ["Keramika", 5]], legenda: "= 2 děti", ikona: "smajlik", alt: "Obrázkový graf, jeden smajlík jsou 2 děti: fotbal 4 smajlíky, plavání 3, keramika 5" }), zadani: "Kolik dětí chodí na plavání?", odpoved: String(3 * 2), reseni_kroky: ["U plavání jsou 3 smajlíky, jeden znamená 2 děti.", "3 · 2 = 6 dětí."] });
add({ n: 47, ...tb, ...ZAC, image: tabulka("g03-tab-cukrarna.svg", { nadpis: "Ceník cukrárny", radky: [["Zboží", "Cena"], ["Větrník", "45 Kč"], ["Zmrzlina", "30 Kč"], ["Limonáda", "35 Kč"], ["Čaj", "25 Kč"]], sirky: [130, 90], alt: "Ceník cukrárny: větrník 45 Kč, zmrzlina 30 Kč, limonáda 35 Kč, čaj 25 Kč" }), zadani: "Kolik korun stojí jeden větrník a jedna limonáda dohromady?", odpoved: String(45 + 35), reseni_kroky: ["Větrník stojí 45 Kč, limonáda 35 Kč.", "45 + 35 = 80 Kč."] });
add({ n: 48, ...tb, ...L3(), image: tabulka("g03-tab-pekarna.svg", { nadpis: "Ceník pekárny", radky: [["Zboží", "Cena za kus"], ["Chléb", "48 Kč"], ["Rohlík", "4 Kč"], ["Koláč", "26 Kč"], ["Houska", "5 Kč"]], sirky: [130, 110], alt: "Ceník pekárny: chléb 48 Kč, rohlík 4 Kč, koláč 26 Kč, houska 5 Kč" }), ...AE(["196 Kč", "218 Kč", "228 Kč", "232 Kč", "248 Kč"], 2), zadani: "Kolik korun zaplatí paní Nováková za 3 chleby, 8 rohlíků a 2 koláče?", reseni_kroky: ["Chleby: 3 · 48 = 144 Kč, rohlíky: 8 · 4 = 32 Kč, koláče: 2 · 26 = 52 Kč.", "Celkem 144 + 32 + 52 = 228 Kč. Správně je C)."] });
ok("48", 3 * 48 + 8 * 4 + 2 * 26 === 228);
add({ n: 49, ...sl, ...S2(), image: sloupce("g03-graf-papir.svg", { nadpis: "Sběr papíru (kg)", popisky: ["5. A", "5. B", "5. C", "5. D"], hodnoty: [145, 180, 210, 165], max: 250, krok: 50, hodnotyNad: true, alt: "Sloupcový graf sběru papíru v kg: 5. A 145, 5. B 180, 5. C 210, 5. D 165" }), zadani: "O kolik kilogramů papíru nasbíraly třídy 5. A a 5. B dohromady víc než třída 5. C?", odpoved: String(145 + 180 - 210), reseni_kroky: ["5. A a 5. B dohromady: 145 + 180 = 325 kg.", "Rozdíl proti 5. C: 325 − 210 = 115 kg."] });
add({ n: 50, ...sl, ...L3(), image: piktogram("g03-pikto-jablka.svg", { nadpis: "Sklizeň jablek", radky: [["Pondělí", 3.5], ["Úterý", 4], ["Středa", 2.5]], legenda: "= 12 kg (půlka = 6 kg)", ikona: "jablko", alt: "Obrázkový graf sklizně, jedno jablko je 12 kg: pondělí 3 a půl jablka, úterý 4, středa 2 a půl" }), zadani: "Jeden celý obrázek jablka znamená 12 kg, půlka 6 kg. Kolik kilogramů jablek sklidili za všechny tři dny?", odpoved: String((3.5 + 4 + 2.5) * 12), reseni_kroky: ["Celých jablek je 3 + 4 + 2 = 9 a dvě půlky dají další celé: 10 jablek.", "10 · 12 = 120 kg."] });
add({ n: 51, ...tb, ...S2(), image: tabulka("g03-tab-beh.svg", { nadpis: "Běh na 1 km", radky: [["Běžec", "Čas"], ["Ondra", "4 min 15 s"], ["Tereza", "3 min 58 s"], ["Filip", "4 min 05 s"], ["Nela", "4 min 22 s"], ["David", "4 min 10 s"]], sirky: [110, 120], alt: "Tabulka časů na 1 km: Ondra 4 min 15 s, Tereza 3 min 58 s, Filip 4 min 05 s, Nela 4 min 22 s, David 4 min 10 s" }), zadani: "O kolik sekund byl nejrychlejší běžec rychlejší než třetí nejrychlejší?", odpoved: String((4 * 60 + 10) - (3 * 60 + 58)), reseni_kroky: ["Pořadí: Tereza 3:58, Filip 4:05, David 4:10.", "Od 3:58 do 4:10 je 2 + 10 = 12 sekund."] });

// ── 9 Chybějící údaj a tvrzení ──
const cu = { tema: gra, podtema: "p5_chybi_udaj" }, tv = { tema: gra, podtema: "p5_tvrzeni" };
add({ n: 52, ...cu, ...ZAC, image: tabulka("g03-tab-mazlicci.svg", { nadpis: "Domácí mazlíčci ve třídě", radky: [["Zvíře", "Počet žáků"], ["Pes", "10"], ["Kočka", "8"], ["Žádné", "?"], ["Celkem", "25"]], sirky: [120, 110], alt: "Tabulka: pes 10 žáků, kočka 8, žádné zvíře otazník, celkem 25" }), zadani: "Ve třídě je 25 žáků a každý má nejvýš jedno zvíře. Kolik žáků nemá žádné zvíře?", odpoved: String(25 - 10 - 8), reseni_kroky: ["Psa nebo kočku má 10 + 8 = 18 žáků.", "Bez zvířete je 25 − 18 = 7 žáků."] });
add({ n: 53, ...cu, ...ZAC, image: sloupce("g03-graf-vstupenky.svg", { nadpis: "Prodané vstupenky", popisky: ["Po", "Út", "St", "Čt"], hodnoty: [12, 8, 11, null], max: 14, krok: 2, alt: "Sloupcový graf prodaných vstupenek: pondělí 12, úterý 8, středa 11, čtvrtek chybí" }), zadani: "Za 4 dny se prodalo celkem 40 vstupenek. Sloupec za čtvrtek chybí. Kolik vstupenek se prodalo ve čtvrtek?", odpoved: String(40 - 12 - 8 - 11), reseni_kroky: ["Pondělí až středa: 12 + 8 + 11 = 31.", "Čtvrtek: 40 − 31 = 9 vstupenek."] });
add({ n: 54, ...tv, ...ZAC, image: sloupce("g03-graf-srazky.svg", { nadpis: "Srážky (mm)", popisky: ["Po", "Út", "St", "Čt"], hodnoty: [6, 10, 12, 8], max: 14, krok: 2, alt: "Sloupcový graf srážek v mm: pondělí 6, úterý 10, středa 12, čtvrtek 8" }), ...AE(["pondělí", "úterý", "středa", "čtvrtek", "žádný den"], 2), zadani: "Který den napršelo dvakrát víc než v pondělí?", reseni_kroky: ["V pondělí napršelo 6 mm, dvakrát víc je 12 mm.", "12 mm napršelo ve středu. Správně je C)."] });
add({ n: 55, ...cu, ...L3(), image: tabulka("g03-tab-soutez.svg", { nadpis: "Body v soutěži", radky: [["Chlapci", "Body", "Dívky", "Body"], ["Honza", "24", "Klára", "21"], ["Marek", "18", "Bára", "19"], ["Vojta", "22", "Aneta", "?"]], sirky: [80, 60, 80, 60], alt: "Tabulka bodů: chlapci Honza 24, Marek 18, Vojta 22; dívky Klára 21, Bára 19, Aneta otazník" }), zadani: "Chlapci získali dohromady stejně bodů jako dívky. Kolik bodů získala Aneta?", odpoved: String(24 + 18 + 22 - 21 - 19), reseni_kroky: ["Chlapci: 24 + 18 + 22 = 64 bodů.", "Klára a Bára: 21 + 19 = 40 bodů.", "Aneta: 64 − 40 = 24 bodů."] });
{ const v = { Pa: 120, So: 240, Ne: 180, Po: 60 };
  const tvrzeni = [v.So - v.Ne === 40, v.Pa + v.Po === v.Ne, v.So === 3 * v.Po, v.Pa + v.So + v.Ne + v.Po === 500, v.Ne === 2 * v.Pa];
  ok("56 jediné pravdivé", tvrzeni.filter(Boolean).length === 1 && tvrzeni[1]);
  add({ n: 56, ...tv, ...L3(), image: sloupce("g03-graf-kino.svg", { nadpis: "Návštěvníci kina", popisky: ["Pátek", "Sobota", "Neděle", "Pondělí"], hodnoty: [120, 240, 180, 60], max: 240, krok: 60, alt: "Sloupcový graf návštěvníků kina: pátek 120, sobota 240, neděle 180, pondělí 60" }), ...AE(["V neděli přišlo o 40 lidí méně než v sobotu.", "V pátek a v pondělí přišlo dohromady stejně lidí jako v neděli.", "V sobotu přišlo třikrát víc lidí než v pondělí.", "Za čtyři dny přišlo celkem 500 lidí.", "V neděli přišlo dvakrát víc lidí než v pátek."], 1), zadani: "Které tvrzení o grafu je pravdivé?", reseni_kroky: ["Pátek + pondělí = 120 + 60 = 180, to je přesně neděle.", "Ostatní neplatí: sobota − neděle = 60, sobota je 4× pondělí, celkem 600, neděle je 1,5× pátek.", "Správně je B)."] }); }
{ const zbyva = 190 - 35 - 40 - 25, ut = zbyva / 3; ok("57", ut === 30);
  add({ n: 57, ...cu, ...L3(), image: sloupce("g03-graf-zmrzliny.svg", { nadpis: "Prodej zmrzlin", popisky: ["Po", "Út", "St", "Čt", "Pá"], hodnoty: [35, null, 40, 25, null], max: 50, krok: 10, alt: "Sloupcový graf prodeje zmrzlin: pondělí 35, úterý chybí, středa 40, čtvrtek 25, pátek chybí" }), zadani: "Od pondělí do pátku se prodalo 190 zmrzlin. V pátek se prodalo dvakrát víc zmrzlin než v úterý. Kolik zmrzlin se prodalo v pátek?", odpoved: String(2 * ut), reseni_kroky: ["Pondělí, středa a čtvrtek: 35 + 40 + 25 = 100. Na úterý a pátek zbývá 90.", "Pátek jsou 2 díly, úterý 1 díl: 90 : 3 = 30 v úterý.", "V pátek 2 · 30 = 60 zmrzlin."] }); }
add({ n: 58, ...cu, ...L3(), zadani: "Náš tým dal ve 4 zápasech průměrně 5 gólů na zápas. V prvních třech zápasech dal 4, 7 a 3 góly. Kolik gólů dal ve čtvrtém zápase?", odpoved: String(4 * 5 - (4 + 7 + 3)), reseni_kroky: ["Průměr 5 gólů ve 4 zápasech znamená celkem 4 · 5 = 20 gólů.", "První tři zápasy: 4 + 7 + 3 = 14 gólů.", "Čtvrtý zápas: 20 − 14 = 6 gólů."] });

// ── 10 Vzory a řady ──
const vz = { tema: gra, podtema: "p5_vzory" };
add({ n: 59, ...vz, ...ZAC, zadani: "Které číslo pokračuje v řadě 4, 9, 14, 19, …?", odpoved: "24", reseni_kroky: ["Každé číslo je o 5 větší než předchozí.", "19 + 5 = 24."] });
add({ n: 60, ...vz, ...ZAC, zadani: "Které číslo pokračuje v řadě 2, 4, 8, 16, …?", odpoved: "32", reseni_kroky: ["Každé číslo je dvojnásobek předchozího.", "16 · 2 = 32."] });
{
  const c = 22, m = 14, gap = 30; let b = "", x = m; const H = 3 * c;
  for (let n = 1; n <= 3; n++) {
    const bunky = [...Array.from({ length: n }, (_, k) => [0, k]), ...Array.from({ length: n - 1 }, (_, k) => [k + 1, n - 1])];
    for (const [s, r] of bunky) b += R(x + s * c, m + (3 - n) * c + r * c, c, c, FILL, { w: 1.6 });
    b += T(x + (n * c) / 2, m + H + 22, `${n}. obrazec`, { size: 12 });
    ok(`61 obrazec ${n}`, bunky.length === 2 * n - 1);
    x += n * c + gap;
  }
  const w = x - gap + m, h = m + H + 32;
  write("g03-rada-l.svg", w, h, (bg(w, h) + b).trimEnd(), "První tři obrazce řady ze čtverečků tvaru L: 1, 3 a 5 čtverečků");
  add({ n: 61, ...vz, ...ZAC, image: img("g03-rada-l.svg", w, h, "První tři obrazce řady ze čtverečků tvaru L: 1, 3 a 5 čtverečků"), zadani: "Z kolika čtverečků bude 4. obrazec v řadě?", odpoved: "7", reseni_kroky: ["Obrazce mají 1, 3 a 5 čtverečků, pokaždé o 2 víc.", "4. obrazec: 5 + 2 = 7 čtverečků."] });
}
{
  const s = 30, m = 16, gap = 34; let b = "", x = m;
  const zapalka = (x1, y1, x2, y2) => L(x1, y1, x2, y2, { stroke: "#C9A06A", w: 4 }) + `  <circle cx="${x2}" cy="${y2}" r="3" fill="${RED}"/>\n`;
  for (let n = 1; n <= 3; n++) {
    for (let k = 0; k < n; k++) { const X = x + k * s; b += zapalka(X, m, X + s, m) + zapalka(X, m + s, X + s, m + s) + zapalka(X + s, m, X + s, m + s); }
    b += zapalka(x, m, x, m + s);
    b += T(x + (n * s) / 2, m + s + 24, `${n}. obrazec`, { size: 12 });
    x += n * s + gap;
  }
  const w = x - gap + m, h = m + s + 34;
  write("g03-zapalky.svg", w, h, (bg(w, h) + b).trimEnd(), "Řada čtverců ze zápalek vedle sebe: 1 čtverec ze 4 zápalek, 2 čtverce ze 7, 3 čtverce z 10");
  ok("62", 1 + 3 * 20 === 61);
  add({ n: 62, ...vz, ...L3(), image: img("g03-zapalky.svg", w, h, "Řada čtverců ze zápalek vedle sebe: 1 čtverec ze 4 zápalek, 2 čtverce ze 7, 3 čtverce z 10"), ...AE(["60", "61", "63", "77", "80"], 1), zadani: "Ze zápalek skládáme čtverce vedle sebe. Na 1. obrazec jsou potřeba 4 zápalky, na 2. obrazec 7 a na 3. obrazec 10. Kolik zápalek bude potřeba na 20. obrazec?", reseni_kroky: ["První čtverec má 4 zápalky, každý další přidá 3.", "Na 20. obrazec: 4 + 19 · 3 = 61 zápalek.", "Správně je B)."] });
}
{ const r = [2]; for (let i = 1; i < 8; i++) r.push(r[i - 1] + i); ok("63", r[7] === 30 && r.slice(0, 5).join(",") === "2,3,5,8,12");
  add({ n: 63, ...vz, ...L3(), zadani: "Najdi pravidlo řady a urči její 8. číslo: 2, 3, 5, 8, 12, …", odpoved: String(r[7]), reseni_kroky: ["Rozdíly rostou o 1: +1, +2, +3, +4.", "Dál: 12 + 5 = 17, 17 + 6 = 23, 23 + 7 = 30.", "8. číslo je 30."] }); }
{ const horni = [3, 5, 8, 10, 15], dolni = horni.map((x) => 2 * x + 2); ok("64", dolni.slice(0, 4).join(",") === "8,12,18,22");
  add({ n: 64, ...vz, ...L3(), image: tabulka("g03-tab-pravidlo.svg", { radky: [["3", "5", "8", "10", "15"], ["8", "12", "18", "22", "?"]], sirky: [52, 52, 52, 52, 52], alt: "Tabulka se dvěma řádky: nahoře 3, 5, 8, 10, 15; dole 8, 12, 18, 22, otazník" }), zadani: "Ve všech sloupcích tabulky platí stejné pravidlo, jak z horního čísla dostat dolní. Které číslo patří místo otazníku?", odpoved: String(dolni[4]), reseni_kroky: ["Zkoušíme: 3 · 2 + 2 = 8, 5 · 2 + 2 = 12, 8 · 2 + 2 = 18, 10 · 2 + 2 = 22.", "Pravidlo je „krát 2 a plus 2“: 15 · 2 + 2 = 32."] }); }

// ── Kontroly a zápis ──
ok("64 úloh", U.length === 64 && new Set(U.map((u) => u.n)).size === 64);
for (const u of U) {
  ok(`${u.n} odpověď`, typeof u.odpoved === "string" && u.odpoved.length > 0 && !/NaN|undefined/.test(u.odpoved));
  if (u.moznosti) ok(`${u.n} A–E`, u.moznosti.length === 5 && new Set(u.moznosti).size === 5 && u.moznosti[u.spravna] === u.odpoved);
}
const ex = U.map((u) => {
  const e = { id: `P5_G03_${String(u.n).padStart(2, "0")}`, tema: u.tema, podtema: u.podtema, obtiznost: u.obtiznost };
  if (u.zaklad) e.zaklad = true;
  if (u.latex) e.latex = true;
  if (u.image) e.image = { kind: "static", ...u.image };
  if (u.moznosti) { e.moznosti = u.moznosti; e.spravna = u.spravna; }
  Object.assign(e, { zadani: u.zadani, odpoved: u.odpoved, reseni_kroky: u.reseni_kroky, cas_sekund: u.cas_sekund, sm2_interval: 1 });
  return e;
});
const lv = (n, z) => ex.filter((e) => e.obtiznost === n && !!e.zaklad === z).length;
console.log(`úloh ${ex.length}: Začínám ${lv(1, true)}, Střední ${lv(2, false)}, Těžká ${lv(3, false)}; A–E ${ex.filter((e) => e.moznosti).length}; obrázky ${ex.filter((e) => e.image).length} | chyb: ${fail}`);
if (fail) process.exit(1);
const P = "src/data/databaze-5.json";
const surovy = fs.readFileSync(P, "utf8");
const db = JSON.parse(surovy);
db.examples = [...db.examples.filter((e) => !e.id.startsWith("P5_G03_")), ...ex];
let out = JSON.stringify(db, null, 2);
if (surovy.includes("\r\n")) out = out.replace(/\n/g, "\r\n");
fs.writeFileSync(P, out);
console.log("zapsáno do", P);
