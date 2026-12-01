// 9. třída, zadání pro Gemini 08 (docs/gemini/08-zacinam-a-tezke-9-posloupnosti-uhly-souhrnne.md): Začínám v posloupnostech,
// zákonitostech, slovních úlohách na rovnice a zlomcích, těžké úlohy v úhlech, kruhu a souhrnných úlohách (G08_01–35).
// Úlohy navrhla Gemini 1. 12. 2026, Claude přepočítal výsledky a opravil:
// - č. 26 (lichoběžník): Gemini uvedla výsledek 65°, správně je 108° (úhly u ramene AD dávají 180°),
// - č. 19 (zmatené zadání, výsledek šel opsat) → tři přímky jedním bodem, úhel přes vrcholový úhel,
// - č. 11 (obrázek nesouhlasil s počty zápalek 5, 9, 13) → tečky do kříže, pravidlo už není v zadání,
// - č. 7 (kříž ze 4 čtverečků bez středu) → čtvercové rámečky 2 × 2, 3 × 3, 4 × 4,
// - č. 4 a 5: obrázek ukazoval hledaný obrazec → hledaný obrazec je otazník,
// - těžké úlohy jen na dva kroky přestavěné: č. 12 (kolik druhých mocnin je menších než 200), č. 21 (lomená čára mezi
//   rovnoběžkami), č. 25 (vnitřní úhel osmiúhelníku místo vnějšího), č. 32 (kniha: zlomek a pak procento ze zbytku),
//   č. 34 (vstupenky a programy, dvě neznámé ceny v jedné rovnici).
// Obrázky se kreslí ze souřadnic a úhly se z nakreslených bodů znovu spočítají (jinak skript skončí chybou).
// Začínám = obtiznost 1 + zaklad: true. Spuštění: node scripts/build-9-gemini08.mjs
import fs from "node:fs";
import { NAVY, BLUE, f, text, line, makeWriter } from "./lib/svg.mjs";

const { write } = makeWriter("g08");
const ACC = "#d9480f", FILL = "#eef4fb", SHADE = "#cfdff1";
let fail = 0;
const ok = (co, podminka) => { if (!podminka) { fail++; console.log("CHYBA:", co); } };

// ── geometrie ──
const P = (x, y) => ({ x, y });
const sub = (a, b) => P(a.x - b.x, a.y - b.y);
const add = (a, b) => P(a.x + b.x, a.y + b.y);
const mul = (a, k) => P(a.x * k, a.y * k);
const len = (a) => Math.hypot(a.x, a.y);
const dist = (a, b) => len(sub(a, b));
const unit = (a) => mul(a, 1 / len(a));
const polar = (c, r, deg) => P(c.x + r * Math.cos((deg * Math.PI) / 180), c.y + r * Math.sin((deg * Math.PI) / 180));
const ang = (V, A, B) => { const a = sub(A, V), b = sub(B, V); return (Math.acos((a.x * b.x + a.y * b.y) / (len(a) * len(b))) * 180) / Math.PI; };
const must = (co, got, want, tol = 0.05) => ok(`obrázek ${co}: vyšlo ${got.toFixed(2)}, má být ${want}`, Math.abs(got - want) < tol);
const inter = (A, B, C, D) => { const r = sub(B, A), s = sub(D, C), d = r.x * s.y - r.y * s.x; const t = ((C.x - A.x) * s.y - (C.y - A.y) * s.x) / d; return add(A, mul(r, t)); };
const centroid = (pts) => P(pts.reduce((s, p) => s + p.x, 0) / pts.length, pts.reduce((s, p) => s + p.y, 0) / pts.length);

/** Uniformně přeškáluje a vycentruje body (úhly i poměry délek se nemění). */
function fit(pts, W, H, m = 30) {
  const v = Object.values(pts);
  const x0 = Math.min(...v.map((p) => p.x)), x1 = Math.max(...v.map((p) => p.x));
  const y0 = Math.min(...v.map((p) => p.y)), y1 = Math.max(...v.map((p) => p.y));
  const s = Math.min((W - 2 * m) / (x1 - x0 || 1), (H - 2 * m) / (y1 - y0 || 1));
  const ox = (W - s * (x1 - x0)) / 2 - s * x0, oy = (H - s * (y1 - y0)) / 2 - s * y0;
  return { s, p: Object.fromEntries(Object.entries(pts).map(([k, p]) => [k, P(p.x * s + ox, p.y * s + oy)])) };
}

// ── kreslení ──
const bg = (w, h) => `  <rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>`;
const L = (a, b, o = {}) => line(a.x, a.y, b.x, b.y, { w: 2.2, ...o });
const poly = (pts, o = {}) => `  <polygon points="${pts.map((p) => `${f(p.x)},${f(p.y)}`).join(" ")}" fill="${o.fill ?? FILL}" stroke="${o.stroke ?? NAVY}" stroke-width="${o.w ?? 2.2}" stroke-linejoin="round"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>`;
const T = (p, s, o = {}) => text(p.x, p.y + 5, s, { size: 14, weight: 700, fill: NAVY, ...o }).replace("<text ", '<text paint-order="stroke" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round" ');
const vlabel = (p, s, c, d = 16) => T(add(p, mul(unit(sub(p, c)), d)), s, { size: 15 });
/** Popisek strany AB uprostřed, odsazený od středu útvaru c. */
const slabel = (A, B, s, c, d = 16, o = {}) => { const m = mul(add(A, B), 0.5), dir = unit(sub(B, A)); let n = P(-dir.y, dir.x); if ((m.x - c.x) * n.x + (m.y - c.y) * n.y < 0) n = mul(n, -1); return T(add(m, mul(n, d)), s, { size: 13, ...o }); };
function angle(V, A, B, r, s, unkn = s === "?") {
  const a = unit(sub(A, V)), b = unit(sub(B, V));
  const S = add(V, mul(a, r)), E = add(V, mul(b, r));
  const sweep = a.x * b.y - a.y * b.x > 0 ? 1 : 0;
  const bis = unit(add(a, b));
  const col = unkn ? ACC : BLUE;
  const lp = add(V, mul(bis, r + 15));
  return `  <path d="M ${f(S.x)} ${f(S.y)} A ${r} ${r} 0 0 ${sweep} ${f(E.x)} ${f(E.y)}" fill="none" stroke="${col}" stroke-width="2"/>\n` + T(lp, s, { size: unkn ? 16 : 13, weight: 800, fill: unkn ? ACC : NAVY });
}
const rightMark = (V, A, B, s = 10) => { const a = mul(unit(sub(A, V)), s), b = mul(unit(sub(B, V)), s); const p1 = add(V, a), p2 = add(add(V, a), b), p3 = add(V, b); return `  <polyline points="${[p1, p2, p3].map((p) => `${f(p.x)},${f(p.y)}`).join(" ")}" fill="none" stroke="${BLUE}" stroke-width="1.8"/>`; };
const dashed = (a, b, c = BLUE) => L(a, b, { stroke: c, w: 1.8, dash: "6 4" });
function ticks(A, B, n = 1) { const m = mul(add(A, B), 0.5), d = unit(sub(B, A)), nrm = P(-d.y, d.x); let out = []; for (let i = 0; i < n; i++) { const c = add(m, mul(d, (i - (n - 1) / 2) * 6)); out.push(L(add(c, mul(nrm, 6)), add(c, mul(nrm, -6)), { w: 1.8 })); } return out.join("\n"); }
const chevron = (p, dir = 1) => `  <path d="M ${f(p.x - 5 * dir)} ${f(p.y - 5)} L ${f(p.x + 3 * dir)} ${f(p.y)} L ${f(p.x - 5 * dir)} ${f(p.y + 5)}" fill="none" stroke="${NAVY}" stroke-width="2"/>`;
const img = (name, w, h, alt) => ({ kind: "static", url: `/obrazky/g08/${name}`, width: w, height: h, alt });
function save(name, w, h, parts, alt) { write(name, w, h, [bg(w, h), ...parts].join("\n"), alt); return img(name, w, h, alt); }
const par = (diagram) => ({ kind: "parametric", diagram });

/** Dvě vodorovné rovnoběžky a příčka; dirUp = směr příčky vzhůru (stupně, záporné = nahoru). */
function rovnobezky(name, dirUp, popisky, labs, alt) {
  const y1 = 70, y2 = 170, X1 = P(170, y1), down = polar(P(0, 0), 1, dirUp + 180);
  const X2 = add(X1, mul(down, (y2 - y1) / down.y));
  const T2 = add(X2, mul(down, 60 / Math.abs(down.y)));
  const top = add(X1, mul(down, -55 / Math.abs(down.y)));
  const parts = [L(P(20, y1), P(320, y1)), L(P(20, y2), P(320, y2)), L(top, T2), chevron(P(300, y1)), chevron(P(300, y2)), T(P(330, y1), labs[0], { size: 15, italic: true }), T(P(330, y2), labs[1], { size: 15, italic: true })];
  if (labs[2]) parts.push(T(add(T2, P(12, 4)), labs[2], { size: 15, italic: true }));
  for (const u of popisky) { const V = u.u === 1 ? X1 : X2; parts.push(angle(V, add(V, polar(P(0, 0), 10, u.a)), add(V, polar(P(0, 0), 10, u.b)), u.r ?? 30, u.s, u.unkn)); must(name + " " + u.s, ang(V, add(V, polar(P(0, 0), 10, u.a)), add(V, polar(P(0, 0), 10, u.b))), u.chk); }
  return save(name, 350, 240, parts, alt);
}

// ═══════════════ Obrázky ═══════════════
const IMG = {};
const WOOD = "#C8913A", HEAD = "#C0392B", DOT = "#2E6DA4", SQ = "#9AC2EA";
/** Obrázková řada: panely vedle sebe, pod každým popisek „n. obrazec“; panel s otazníkem = hledaný obrazec. */
function rada(name, panely, alt, H = 150) {
  const gap = 24, m = 16, W = panely.reduce((s, p) => s + p.w, 0) + gap * (panely.length - 1) + 2 * m;
  const parts = []; let x = m;
  for (const p of panely) {
    const y0 = H - 34 - p.h;
    if (p.otaznik) parts.push(`  <rect x="${f(x)}" y="${f(y0)}" width="${p.w}" height="${p.h}" rx="10" fill="#f4f6fb" stroke="#9aa5b8" stroke-width="1.5" stroke-dasharray="6 4"/>`, T(P(x + p.w / 2, y0 + p.h / 2 - 4), "?", { size: 28, fill: ACC, weight: 800 }));
    else parts.push(p.kresli(x, y0));
    parts.push(T(P(x + p.w / 2, H - 14), p.popis, { size: 13, weight: 600 }));
    x += p.w + gap;
  }
  return save(name, Math.round(W), H, parts, alt);
}
const zapalka = (a, b) => { const d = unit(sub(b, a)), a2 = add(a, mul(d, 3)), b2 = add(b, mul(d, -3)); return L(a2, b2, { stroke: WOOD, w: 5 }) + "\n" + `  <circle cx="${f(b2.x)}" cy="${f(b2.y)}" r="3.6" fill="${HEAD}"/>`; };
/** n trojúhelníků ze zápalek v pásu (střídavě špičkou nahoru a dolů): 2n + 1 zápalek. */
function pasTrojuhelniku(n, s = 40) {
  const h = (s * Math.sqrt(3)) / 2, sirka = s * Math.ceil((n + 1) / 2) + (n % 2 === 0 ? s / 2 : 0);
  return { w: sirka, h: h + 6, kresli: (ox, oy) => {
    const b = (j) => P(ox + j * s, oy + h + 3), t = (j) => P(ox + s / 2 + j * s, oy + 3);
    const e = [];
    for (let k = 0; k <= n; k++) e.push(k % 2 === 0 ? [b(k / 2), t(k / 2)] : [t((k - 1) / 2), b((k + 1) / 2)]);
    for (let j = 0; j < Math.ceil(n / 2); j++) e.push([b(j), b(j + 1)]);
    for (let j = 0; j < Math.floor(n / 2); j++) e.push([t(j), t(j + 1)]);
    ok(`pás ${n} trojúhelníků má ${2 * n + 1} zápalek`, e.length === 2 * n + 1);
    return e.map(([p, q]) => zapalka(p, q)).join("\n");
  } };
}
const tecka = (p) => `  <circle cx="${f(p.x)}" cy="${f(p.y)}" r="7" fill="${DOT}"/>`;
/** Rámeček ze čtverečků m × m (jen okraj): 4(m − 1) čtverečků. */
function ramecek(m, c = 18) {
  return { w: m * c, h: m * c, kresli: (ox, oy) => { const out = []; for (let r = 0; r < m; r++) for (let s = 0; s < m; s++) if (r === 0 || s === 0 || r === m - 1 || s === m - 1) out.push(`  <rect x="${ox + s * c}" y="${oy + r * c}" width="${c}" height="${c}" fill="${SQ}" stroke="${NAVY}" stroke-width="1.5"/>`); ok(`rámeček ${m}×${m}`, out.length === 4 * (m - 1)); return out.join("\n"); } };
}
/** Kříž z teček: střed a čtyři ramena po n tečkách = 4n + 1 teček. */
function krizTecek(n, d = 18) {
  const w = 2 * n * d + 14;
  return { w, h: w, kresli: (ox, oy) => { const c = P(ox + w / 2, oy + w / 2), out = [tecka(c)]; for (let k = 1; k <= n; k++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) out.push(tecka(P(c.x + dx * k * d, c.y + dy * k * d))); ok(`kříž ${n}`, out.length === 4 * n + 1); return out.join("\n"); } };
}
IMG[4] = rada("zapalky-trojuhelniky.svg", [{ ...pasTrojuhelniku(1), popis: "1. obrazec" }, { ...pasTrojuhelniku(2), popis: "2. obrazec" }, { w: 90, h: 50, otaznik: true, popis: "3. obrazec" }], "Obrazce ze zápalek: 1. obrazec je jeden trojúhelník ze 3 zápalek, 2. obrazec jsou dva trojúhelníky vedle sebe z 5 zápalek, 3. obrazec je otazník");
IMG[5] = rada("tecky-rada.svg", [{ w: 54, h: 20, popis: "1. obrazec", kresli: (ox, oy) => [tecka(P(ox + 10, oy + 10)), tecka(P(ox + 44, oy + 10))].join("\n") }, { w: 110, h: 50, otaznik: true, popis: "2. obrazec" }], "1. obrazec tvoří 2 tečky vedle sebe, 2. obrazec je otazník", 110);
IMG[7] = rada("ramecky-ctverecky.svg", [{ ...ramecek(2), popis: "1. obrazec" }, { ...ramecek(3), popis: "2. obrazec" }, { ...ramecek(4), popis: "3. obrazec" }], "Rámečky ze čtverečků: 1. obrazec 2 × 2 (4 čtverečky), 2. obrazec 3 × 3 bez středu (8 čtverečků), 3. obrazec 4 × 4 bez vnitřku (12 čtverečků)", 120);
IMG[11] = rada("krize-tecky.svg", [{ ...krizTecek(1), popis: "1. obrazec" }, { ...krizTecek(2), popis: "2. obrazec" }, { ...krizTecek(3), popis: "3. obrazec" }], "Kříže z teček: 1. obrazec má střed a 4 tečky kolem (5 teček), 2. obrazec má ramena po 2 tečkách (9 teček), 3. obrazec ramena po 3 tečkách (13 teček)", 170);

// 18: přímka a polopřímka, vlevo α = 70°, vpravo β = ?
{ const V = P(160, 140), Lp = P(20, 140), Rp = P(300, 140), Ray = polar(V, 120, 180 + 70);
  must("18 α", ang(V, Lp, Ray), 70); must("18 β", ang(V, Ray, Rp), 110);
  IMG[18] = save("vedlejsi-alfa-beta.svg", 320, 170, [L(Lp, Rp), L(V, Ray), angle(V, Lp, Ray, 34, "α", false), angle(V, Ray, Rp, 28, "β = ?", true)], "Přímka a polopřímka ze společného vrcholu: vlevo ostrý úhel α, vpravo tupý úhel označený β = ?"); }
// 19: tři přímky jedním bodem ve směrech 0°, 40° a 115°; vyznačeno 40°, 75° (vrcholový k úhlu mezi 40° a 115°) a ?
{ const O = P(170, 125), R = 115, dir = [0, -40, -115], ends = dir.flatMap((d) => [polar(O, R, d), polar(O, R, d + 180)]);
  const r = (d) => polar(O, 10, d);
  must("19 40°", ang(O, r(0), r(-40)), 40); must("19 75°", ang(O, r(65), r(140)), 75); must("19 ?", ang(O, r(-115), r(-180)), 65);
  IMG[19] = save("tri-primky.svg", 340, 250, [L(ends[0], ends[1]), L(ends[2], ends[3]), L(ends[4], ends[5]), angle(O, r(0), r(-40), 50, "40°"), angle(O, r(65), r(140), 34, "75°"), angle(O, r(-115), r(-180), 38, "?")], "Tři přímky procházejí jedním bodem a tvoří šest úhlů. Vpravo nahoře je vyznačený úhel 40°, dole úhel 75°, vlevo nahoře úhel označený otazníkem"); }
// 20: rovnoběžky q (nahoře) a p (dole), příčka t; u p vlevo dole 52°, u q vpravo nahoře γ
IMG[20] = rovnobezky("rovnobezky-52.svg", -52, [{ u: 2, a: 180, b: 128, s: "52°", chk: 52 }, { u: 1, a: 0, b: -52, s: "γ = ?", chk: 52, unkn: true }], ["q", "p", "t"], "Vodorovné rovnoběžky q (nahoře) a p (dole) protnuté přímkou t; u přímky p vlevo dole úhel 52°, u přímky q vpravo nahoře úhel označený γ = ?");
// 21: lomená čára mezi rovnoběžkami a, b; úhly 35° a 50°, u bodu V δ = 85°
{ const A = P(60, 50), B = P(90, 210), V = inter(A, polar(A, 1, 35), B, polar(B, 1, -50));
  must("21 A", ang(A, add(A, P(1, 0)), V), 35); must("21 B", ang(B, add(B, P(1, 0)), V), 50); must("21 δ", ang(V, A, B), 85);
  IMG[21] = save("lomena-cara.svg", 360, 260, [L(P(20, A.y), P(330, A.y)), L(P(20, B.y), P(330, B.y)), chevron(P(310, A.y)), chevron(P(310, B.y)), T(P(342, A.y), "a", { size: 15, italic: true }), T(P(342, B.y), "b", { size: 15, italic: true }), L(A, V, { w: 2.6 }), L(V, B, { w: 2.6 }), angle(A, add(A, P(1, 0)), V, 46, "35°"), angle(B, add(B, P(1, 0)), V, 46, "50°"), angle(V, A, B, 32, "δ = ?", true), vlabel(V, "V", P(0, V.y))], "Vodorovné rovnoběžky a (nahoře) a b (dole). Lomená čára vede z přímky a do bodu V mezi rovnoběžkami a odtud na přímku b. U přímky a je mezi ní a čarou úhel 35°, u přímky b úhel 50°, úhel u bodu V je označený δ = ?"); }
// 22: trojúhelník ABC, přímka vrcholem C rovnoběžná s AB, úhly 45° a 60°
{ const A = P(0, 0), B = P(10, 0), C = inter(A, polar(A, 1, -45), B, polar(B, 1, -120));
  const { p } = fit({ A, B, C, Lp: add(C, P(-4.5, 0)), Rp: add(C, P(4.5, 0)) }, 340, 220); const c = centroid([p.A, p.B, p.C]);
  must("22 45°", ang(p.C, p.Lp, p.A), 45); must("22 60°", ang(p.C, p.Rp, p.B), 60); must("22 γ", ang(p.C, p.A, p.B), 75);
  IMG[22] = save("trojuhelnik-rovnobezka.svg", 340, 220, [poly([p.A, p.B, p.C]), L(p.Lp, p.Rp, { stroke: BLUE }), chevron(add(p.Rp, P(-14, 0))), vlabel(p.A, "A", c), vlabel(p.B, "B", c), T(add(p.C, P(0, -18)), "C", { size: 15 }), angle(p.C, p.Lp, p.A, 34, "45°"), angle(p.C, p.Rp, p.B, 34, "60°"), angle(p.C, p.A, p.B, 24, "γ = ?", true)], "Trojúhelník ABC se základnou AB dole. Vrcholem C prochází přímka rovnoběžná s AB; mezi ní a stranou AC je úhel 45°, mezi ní a stranou BC úhel 60°. Vnitřní úhel u C je označený γ = ?"); }
// 23: pravoúhlý trojúhelník, pravý úhel u C, u A 33° (x), u B 57° (x + 24°)
{ const C = P(0, 0), A = P(10, 0), B = P(0, -10 * Math.tan((33 * Math.PI) / 180)); const { p } = fit({ A, B, C }, 300, 200); const c = centroid([p.A, p.B, p.C]);
  must("23 A", ang(p.A, p.B, p.C), 33); must("23 B", ang(p.B, p.A, p.C), 57);
  IMG[23] = save("pravouhly-x.svg", 300, 200, [poly([p.A, p.B, p.C]), rightMark(p.C, p.A, p.B, 12), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), angle(p.A, p.B, p.C, 44, "x", false), angle(p.B, p.A, p.C, 46, "x + 24°", true)], "Pravoúhlý trojúhelník ABC s pravým úhlem u C; ostrý úhel u A je x, ostrý úhel u B je x + 24°"); }
// 24: rovnoběžník, u A 60° (2x), u B 120° (4x)
{ const A = P(0, 0), B = P(9, 0), D = polar(A, 6, -60), C = add(B, D); const { p } = fit({ A, B, C, D }, 330, 190); const c = centroid(Object.values(p));
  must("24 A", ang(p.A, p.B, p.D), 60); must("24 B", ang(p.B, p.A, p.C), 120);
  IMG[24] = save("rovnobeznik-2x-4x.svg", 330, 190, [poly([p.A, p.B, p.C, p.D]), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), vlabel(p.D, "D", c), angle(p.A, p.B, p.D, 30, "2x", false), angle(p.B, p.A, p.C, 24, "4x", true)], "Rovnoběžník ABCD s ostrým úhlem 2x u vrcholu A a tupým úhlem 4x u vrcholu B"); }
// 25: pravidelný osmiúhelník, vnitřní úhel ?
{ const v = Array.from({ length: 8 }, (_, k) => polar(P(0, 0), 100, 22.5 + 45 * k)); const { p } = fit(Object.fromEntries(v.map((q, i) => ["V" + i, q])), 240, 230); const q = v.map((_, i) => p["V" + i]);
  must("25 vnitřní", ang(q[0], q[7], q[1]), 135);
  IMG[25] = save("osmiuhelnik.svg", 240, 230, [poly(q), angle(q[0], q[7], q[1], 22, "?")], "Pravidelný osmiúhelník, jeden vnitřní úhel je označený otazníkem"); }
// 26: lichoběžník ABCD, AB ∥ CD, u A 72°, u C 115°, u D δ = 108°
{ const A = P(0, 0), B = P(12, 0), D = polar(A, 6, -72), C = inter(B, polar(B, 1, 245), D, add(D, P(1, 0))); const { p } = fit({ A, B, C, D }, 330, 200); const c = centroid(Object.values(p));
  must("26 A", ang(p.A, p.B, p.D), 72); must("26 C", ang(p.C, p.B, p.D), 115); must("26 D", ang(p.D, p.A, p.C), 108); must("26 B", ang(p.B, p.A, p.C), 65);
  IMG[26] = save("lichobeznik-72-115.svg", 330, 200, [poly([p.A, p.B, p.C, p.D]), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), vlabel(p.D, "D", c), angle(p.A, p.B, p.D, 30, "72°"), angle(p.C, p.B, p.D, 26, "115°"), angle(p.D, p.A, p.C, 24, "δ = ?", true)], "Lichoběžník ABCD se základnami AB (dole) a CD (nahoře); úhel u vrcholu A je 72°, u vrcholu C 115°, úhel u vrcholu D je označený δ = ?"); }
// 27: kruh r = 10 cm bez čtvrtiny vpravo nahoře
{ const W = 260, H = 250, r = 100, c = P(130, 128);
  IMG[27] = save("kruh-bez-ctvrtiny.svg", W, H, [`  <path d="M ${c.x} ${c.y} L ${c.x + r} ${c.y} A ${r} ${r} 0 1 1 ${c.x} ${c.y - r} Z" fill="${SHADE}" stroke="${NAVY}" stroke-width="2.2" stroke-linejoin="round"/>`, `  <path d="M ${c.x + r} ${c.y} A ${r} ${r} 0 0 0 ${c.x} ${c.y - r}" fill="none" stroke="#9aa5b8" stroke-width="1.6" stroke-dasharray="6 4"/>`, rightMark(c, P(c.x + 1, c.y), P(c.x, c.y - 1), 12), L(c, P(c.x - r, c.y), { stroke: BLUE, w: 1.8 }), T(P(c.x - r / 2, c.y - 12), "r = 10 cm", { size: 13 }), `  <circle cx="${c.x}" cy="${c.y}" r="3" fill="${NAVY}"/>`, T(P(c.x + 10, c.y + 16), "S", { size: 13 }), T(P(c.x - 34, c.y + 52), "S = ?", { size: 16, fill: ACC, weight: 800 })], "Kruh se středem S a poloměrem 10 cm, ze kterého je vyříznutá čtvrtina vpravo nahoře (čárkovaně); zbylé tři čtvrtiny jsou vybarvené a označené S = ?"); }
// 28: čtverec 8 cm se čtyřmi vnějšími půlkruhy
{ const W = 290, H = 290, a = 130, x0 = 80, y0 = 80, r = a / 2;
  const TL = P(x0, y0), TR = P(x0 + a, y0), BR = P(x0 + a, y0 + a), BL = P(x0, y0 + a);
  IMG[28] = save("ctverec-4-pulkruhy.svg", W, H, [`  <path d="M ${TL.x} ${TL.y} A ${r} ${r} 0 0 1 ${TR.x} ${TR.y} A ${r} ${r} 0 0 1 ${BR.x} ${BR.y} A ${r} ${r} 0 0 1 ${BL.x} ${BL.y} A ${r} ${r} 0 0 1 ${TL.x} ${TL.y} Z" fill="${SHADE}" stroke="${NAVY}" stroke-width="2.2"/>`, poly([TL, TR, BR, BL], { fill: "none", stroke: BLUE, w: 1.6, dash: "6 4" }), T(P(x0 + a / 2, y0 + a - 14), "8 cm", { size: 13 }), T(P(x0 + a / 2, y0 + a / 2 - 4), "S = ?", { size: 16, fill: ACC, weight: 800 })], "Čtverec o straně 8 cm (čárkovaně), nad každou jeho stranou je zvenku půlkruh; obsah celého obrazce je označený S = ?"); }

// ═══════════════ Úlohy ═══════════════
const U = [];
const put = (u) => U.push(u);
const ZAC = { obtiznost: 1, zaklad: true, cas_sekund: 45 };
const L1 = { obtiznost: 1, cas_sekund: 75 };
const L3 = (cas = 240) => ({ obtiznost: 3, cas_sekund: cas });
const AE = (moznosti, spravna) => ({ moznosti, spravna, odpoved: moznosti[spravna] });
const X = (tema, podtema, dovednost) => ({ tema, podtema, ...(dovednost ? { dovednost } : {}) });
const cs = (n) => String(Math.round(n * 1000) / 1000).replace(".", ",");
const PI = 3.14;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const zl = (c, j) => { const d = gcd(c, j); return `${c / d}/${j / d}`; };

// ── 1 Posloupnosti (Začínám) ──
const pos = X("grafy_logika", "aritmeticka_posloupnost");
ok("1", 14 + 3 === 17);
put({ n: 1, ...pos, ...ZAC, zadani: "Jaké číslo následuje v posloupnosti 5, 8, 11, 14, …?", odpoved: "17", reseni_kroky: ["Každé další číslo je o 3 větší: 8 − 5 = 3, 11 − 8 = 3.", "14 + 3 = 17."] });
ok("2", 2 * 2 ** 4 === 32);
put({ n: 2, ...X("grafy_logika", "geometricka_posloupnost"), ...ZAC, zadani: "Posloupnost začíná čísly 2, 4, 8, 16, … Jaké číslo bude na pátém místě?", odpoved: "32", reseni_kroky: ["Každé další číslo je dvojnásobek předchozího: 2 · 2 = 4, 4 · 2 = 8, 8 · 2 = 16.", "Páté číslo: 16 · 2 = 32."] });
put({ n: 3, ...pos, ...ZAC, zadani: "První člen řady je 10 a každý další je o 2 menší. Jaké číslo je třetí v řadě?", odpoved: "6", reseni_kroky: ["Druhý člen: 10 − 2 = 8.", "Třetí člen: 8 − 2 = 6."] });

// ── 2 Zákonitosti a logika ──
const fig = X("grafy_logika", "figuralni"), cis = X("grafy_logika", "ciselne_zakonitosti"), ded = X("grafy_logika", "logicka_dedukce");
put({ n: 4, ...fig, ...ZAC, image: IMG[4], zadani: "První obrazec má 3 zápalky a každý další má o 2 zápalky víc. Kolik zápalek má třetí obrazec?", odpoved: "7", reseni_kroky: ["Druhý obrazec: 3 + 2 = 5 zápalek.", "Třetí obrazec: 5 + 2 = 7 zápalek."] });
put({ n: 5, ...fig, ...ZAC, image: IMG[5], zadani: "První obrazec má 2 tečky a každý další má o 3 tečky víc. Kolik teček má druhý obrazec?", odpoved: "5", reseni_kroky: ["K tečkám prvního obrazce přičteme 3.", "2 + 3 = 5 teček."] });
ok("6", 8 * 2 + 1 === 17 && 4 * 2 + 1 === 9 && 6 * 2 + 1 === 13);
put({ n: 6, ...cis, ...ZAC, zadani: "Každé číslo se mění podle stejného pravidla: 4 → 9, 6 → 13, 8 → ? Které číslo patří místo otazníku?", odpoved: "17", reseni_kroky: ["Pravidlo: číslo vynásob dvěma a přičti 1 (4 · 2 + 1 = 9, 6 · 2 + 1 = 13).", "8 · 2 + 1 = 17."] });
ok("7", 4 * 5 === 20);
put({ n: 7, ...fig, ...L1, image: IMG[7], zadani: "Rámečky ze čtverečků rostou podle obrázku: každý další má o 4 čtverečky víc. Kolik čtverečků má pátý obrazec?", odpoved: "20", reseni_kroky: ["Obrazce mají 4, 8, 12, … čtverečků, tedy n-tý obrazec má 4 · n čtverečků.", "Pátý obrazec: 4 · 5 = 20 čtverečků."] });
ok("8", 3 + 6 * 4 === 27);
put({ n: 8, ...X("grafy_logika", "aritmeticka_posloupnost"), ...L1, zadani: "V řadě čísel 3, 7, 11, 15, … je každé další číslo o 4 větší. Jaké číslo bude na sedmém místě?", odpoved: "27", reseni_kroky: ["Z prvního na sedmé místo je to 6 kroků po 4: 6 · 4 = 24.", "3 + 24 = 27."] });
ok("9", 5 * 2 === 10);
put({ n: 9, ...cis, ...L1, image: { kind: "tabulka", nazev: "Lavice a židle ve třídě", hlavicka: ["Počet lavic", "Počet židlí"], radky: [[1, 2], [2, 4], [3, 6], [5, null]] }, zadani: "Tabulka ukazuje, kolik židlí patří k lavicím. Kolik židlí patří k 5 lavicím?", odpoved: "10", reseni_kroky: ["Ke každé lavici patří 2 židle (1 → 2, 2 → 4, 3 → 6).", "5 · 2 = 10 židlí."] });
put({ n: 10, ...ded, ...L1, zadani: "Ve skříňce je 12 modrých, 8 červených a 10 zelených míčků. Kolik míčků nejméně musí Adéla vytáhnout poslepu, aby měla jistotu, že má aspoň dva míčky stejné barvy?", odpoved: "4", reseni_kroky: ["Barvy jsou 3. Při smůle má po třech tazích každý míček jinou barvu.", "Čtvrtý míček už musí mít barvu některého z předchozích: 4 míčky."] });
ok("11", 4 * 20 + 1 === 81 && [1, 2, 3].every((n) => 4 * n + 1 === [5, 9, 13][n - 1]));
put({ n: 11, ...fig, ...L3(), image: IMG[11], ...AE(["80", "81", "84", "85", "25"], 1), zadani: "Na obrázku jsou první tři obrazce z teček. Obrazce pokračují stejným způsobem. Kolik teček bude mít 20. obrazec?", reseni_kroky: ["Obrazce mají 5, 9, 13 teček: uprostřed je 1 tečka a čtyři ramena se pokaždé prodlouží o 1 tečku.", "n-tý obrazec má 4 ramena po n tečkách a střed: 4 · n + 1.", "20. obrazec: 4 · 20 + 1 = 81 teček. Správně je B)."] });
ok("12", 14 ** 2 < 200 && 15 ** 2 > 200);
put({ n: 12, ...X("grafy_logika", "posloupnosti"), ...L3(), zadani: "Posloupnost 1, 4, 9, 16, 25, … tvoří druhé mocniny čísel 1, 2, 3, 4, 5, … Kolik členů této posloupnosti je menších než 200?", odpoved: "14", reseni_kroky: ["Hledáme největší číslo, jehož druhá mocnina je menší než 200.", "14² = 196 je menší než 200, ale 15² = 225 už je větší.", "Menší než 200 jsou členy 1², 2², …, 14², tedy 14 členů."] });
ok("13", ((3 - 1 + 15) % 12) + 1 === 6);
put({ n: 13, ...ded, ...L3(), zadani: "Na turistickém okruhu je 12 rozcestníků očíslovaných 1 až 12 za sebou, po 12 následuje znovu 1. Jakub vyšel od rozcestníku 3 a ušel 15 rozcestníků po směru číslování. U kterého rozcestníku skončil?", odpoved: "6", reseni_kroky: ["Po 12 rozcestnících je Jakub zpátky u rozcestníku 3 (jedno celé kolo).", "Zbývá ujít 15 − 12 = 3 rozcestníky.", "3 + 3 = 6, Jakub skončil u rozcestníku 6."] });

// ── 3 Slovní úlohy na rovnice (Začínám) ──
const rs = X("rovnice", "slovni");
put({ n: 14, ...rs, ...ZAC, zadani: "Když k neznámému číslu x přičteš 9, dostaneš 20. Jaké je číslo x?", odpoved: "11", reseni_kroky: ["Rovnice: x + 9 = 20.", "x = 20 − 9 = 11."] });
put({ n: 15, ...rs, ...ZAC, zadani: "Čtyřnásobek čísla x je 28. Urči x.", odpoved: "7", reseni_kroky: ["Rovnice: 4x = 28.", "x = 28 : 4 = 7."] });

// ── 4 Zlomky – delší výpočty (Začínám) ──
ok("16", zl(2 + 1, 4) === "3/4"); ok("17", zl(3 * 2, 4 * 1) === "3/2");
put({ n: 16, ...X("zlomky", "kombinovane"), ...ZAC, latex: true, zadani: "\\dfrac{1}{2} + \\dfrac{1}{4} = ?", odpoved: "3/4", reseni_kroky: ["Rozšíříme první zlomek na čtvrtiny: $\\frac{1}{2} = \\frac{2}{4}$.", "$\\frac{2}{4} + \\frac{1}{4} = \\frac{3}{4}$."] });
put({ n: 17, ...X("zlomky", "slozeny_zlomek"), ...ZAC, latex: true, zadani: "\\frac{\\dfrac{3}{4}}{\\dfrac{1}{2}} = ?", odpoved: "3/2", reseni_kroky: ["Složený zlomek je dělení: $\\frac{3}{4} : \\frac{1}{2}$. Dělit zlomkem znamená násobit převráceným zlomkem.", "$\\frac{3}{4} \\cdot \\frac{2}{1} = \\frac{6}{4} = \\frac{3}{2}$."] });

// ── 5 Vedlejší a vrcholové úhly (Těžká) ──
ok("18", (180 - 40) / 2 + 40 === 110);
put({ n: 18, ...X("uhly", "vedlejsi_uhly"), ...L3(), image: IMG[18], ...AE(["70°", "110°", "140°", "100°", "80°"], 1), zadani: "Úhly α a β na obrázku jsou vedlejší. Úhel β je o 40° větší než úhel α. Jakou velikost má úhel β?", reseni_kroky: ["Vedlejší úhly mají dohromady 180°: α + β = 180°, a navíc β = α + 40°.", "α + α + 40° = 180°, tedy 2α = 140° a α = 70°.", "β = 70° + 40° = 110°. Správně je B)."] });
ok("19", 180 - 40 - 75 === 65);
put({ n: 19, ...X("uhly", "vrcholove_uhly"), ...L3(), image: IMG[19], zadani: "Tři přímky procházejí jedním bodem. Na obrázku jsou vyznačeny úhly 40° a 75°. Jakou velikost má úhel označený otazníkem?", odpoved: "65°", reseni_kroky: ["Úhel 75° má vrcholový úhel stejně velký: leží nahoře mezi úhlem 40° a otazníkem.", "Úhly 40°, 75° a ? leží vedle sebe na jedné straně přímky, dohromady tedy 180°.", "? = 180° − (40° + 75°) = 65°."] });

// ── 6 Úhly u rovnoběžek (Těžká) ──
put({ n: 20, ...X("uhly", "rovnobezky"), ...L3(), image: IMG[20], ...AE(["52°", "128°", "38°", "142°", "65°"], 0), zadani: "Rovnoběžky p a q jsou protnuty přímkou t. Jakou velikost má úhel γ na obrázku?", reseni_kroky: ["Úhel 52° u přímky p má vrcholový úhel vpravo nahoře, také 52°.", "Ten je souhlasný s úhlem γ u přímky q (rovnoběžky), proto mají stejnou velikost.", "γ = 52°. Správně je A)."] });
ok("21", 35 + 50 === 85);
put({ n: 21, ...X("uhly", "rovnobezky"), ...L3(), image: IMG[21], zadani: "Přímky a a b jsou rovnoběžné. Lomená čára se mezi nimi láme v bodě V tak, jak ukazuje obrázek. Jakou velikost má úhel δ?", odpoved: "85°", reseni_kroky: ["Vedeme bodem V pomocnou přímku rovnoběžnou s a i b. Rozdělí úhel δ na dvě části.", "Horní část je střídavý úhel k úhlu 35°, dolní část střídavý úhel k úhlu 50°.", "δ = 35° + 50° = 85°."] });

// ── 7 Úhly v trojúhelníku (Těžká) ──
ok("22", 180 - 45 - 60 === 75);
put({ n: 22, ...X("uhly", "vnitrni_uhly"), ...L3(), image: IMG[22], ...AE(["45°", "60°", "75°", "105°", "120°"], 2), zadani: "Vrcholem C trojúhelníku ABC prochází přímka rovnoběžná se základnou AB. Jakou velikost má vnitřní úhel γ při vrcholu C?", reseni_kroky: ["Na rovnoběžce u vrcholu C leží vedle sebe úhly 45°, γ a 60°. Dohromady tvoří přímý úhel 180°.", "γ = 180° − (45° + 60°) = 75°.", "Kontrola: úhly u A a B jsou střídavé, 45° a 60°, a 45° + 60° + 75° = 180°. Správně je C)."] });
ok("23", (90 - 24) / 2 + 24 === 57);
put({ n: 23, ...X("uhly", "vnitrni_uhly"), ...L3(), image: IMG[23], zadani: "V pravoúhlém trojúhelníku má jeden ostrý úhel velikost x a druhý ostrý úhel je o 24° větší. Jakou velikost má větší ostrý úhel?", odpoved: "57°", reseni_kroky: ["Ostré úhly pravoúhlého trojúhelníku mají dohromady 90°: x + (x + 24°) = 90°.", "2x = 66°, tedy x = 33°.", "Větší ostrý úhel: 33° + 24° = 57°."] });

// ── 8 Úhly ve čtyřúhelnících a mnohoúhelnících (Těžká) ──
const mn = (p) => X("uhly", p);
ok("24", (180 / 6) * 4 === 120);
put({ n: 24, ...mn("rovnobeznik"), ...L3(), image: IMG[24], ...AE(["30°", "60°", "90°", "120°", "150°"], 3), zadani: "V rovnoběžníku ABCD mají sousední vnitřní úhly velikost 2x a 4x. Jakou velikost má větší z nich?", reseni_kroky: ["Sousední úhly rovnoběžníku mají dohromady 180°: 2x + 4x = 180°.", "6x = 180°, tedy x = 30°.", "Větší úhel: 4 · 30° = 120°. Správně je D)."] });
ok("25", 180 - 360 / 8 === 135 && ((8 - 2) * 180) / 8 === 135);
put({ n: 25, ...mn("pravidelny_mnohouhelnik"), ...L3(), image: IMG[25], zadani: "Jakou velikost má jeden vnitřní úhel pravidelného osmiúhelníku?", odpoved: "135°", reseni_kroky: ["Vnější úhly libovolného mnohoúhelníku mají dohromady 360°. U pravidelného osmiúhelníku je každý 360° : 8 = 45°.", "Vnitřní a vnější úhel u jednoho vrcholu jsou vedlejší: 180° − 45° = 135°.", "Kontrola: součet vnitřních úhlů (8 − 2) · 180° = 1 080°, 1 080° : 8 = 135°."] });
ok("26", 180 - 72 === 108);
put({ n: 26, ...mn("lichobeznik"), ...L3(), image: IMG[26], zadani: "V lichoběžníku ABCD se základnami AB a CD je vnitřní úhel u vrcholu A 72° a u vrcholu C 115°. Jakou velikost má vnitřní úhel u vrcholu D?", odpoved: "108°", reseni_kroky: ["Úhly u vrcholů A a D leží u stejného ramene AD mezi rovnoběžkami, proto mají dohromady 180°.", "δ = 180° − 72° = 108°.", "Úhel 115° u C sem nepatří, ten se doplňuje s úhlem u B (65°). Kontrola: 72° + 65° + 115° + 108° = 360°."] });

// ── 9 Kruh a kružnice (Těžká) ──
const kr = X("geometrie", "rovinne", "kruh");
ok("27", Math.abs(0.75 * PI * 100 - 235.5) < 1e-9);
put({ n: 27, ...kr, ...L3(), image: IMG[27], ...AE(["78,5 cm²", "235,5 cm²", "314 cm²", "157 cm²", "62,8 cm²"], 1), zadani: "Z kruhu o poloměru 10 cm je vyříznuta čtvrtina tak, jak ukazuje obrázek. Jaký obsah má zbývající obrazec (π ≈ 3,14)?", reseni_kroky: ["Obsah celého kruhu: S = π · r² = 3,14 · 10² = 314 cm².", "Zbývají tři čtvrtiny kruhu.", "3/4 · 314 = 235,5 cm². Správně je B)."] });
ok("28", Math.abs(64 + 2 * PI * 16 - 164.48) < 1e-9);
put({ n: 28, ...kr, ...L3(), image: IMG[28], zadani: "Ke každé straně čtverce o straně 8 cm je zvenku připojen půlkruh s průměrem rovným straně čtverce. Jaký je obsah celého obrazce (π ≈ 3,14)?", odpoved: `${cs(64 + 2 * PI * 16)} cm²`, reseni_kroky: ["Obsah čtverce: 8 · 8 = 64 cm².", "Čtyři půlkruhy o poloměru 4 cm dají dohromady 2 celé kruhy: 2 · 3,14 · 4² = 100,48 cm².", "Celkem 64 + 100,48 = 164,48 cm²."] });

// ── 10 Souhrnné: procenta, zlomky a čísla (Těžká) ──
ok("29", 800 * 0.8 * 1.1 === 704);
put({ n: 29, ...X("souhrnne", "procenta_slovni"), ...L3(), ...AE(["720 Kč", "704 Kč", "880 Kč", "640 Kč", "736 Kč"], 1), zadani: "Mikina stála 800 Kč. Nejprve byla zlevněna o 20 % a potom byla nová cena zvýšena o 10 %. Kolik korun stojí mikina po obou úpravách?", reseni_kroky: ["Po slevě 20 %: 800 − 160 = 640 Kč.", "Zdražení o 10 % se počítá z nové ceny: 10 % ze 640 Kč je 64 Kč.", "640 + 64 = 704 Kč. Správně je B)."] });
ok("30", 600 - 200 - 100 === 300);
put({ n: 30, ...X("souhrnne", "zlomky_slovni"), ...L3(), zadani: "Kamil měl 600 Kč. Nejdříve utratil třetinu peněz a ze zbytku pak utratil čtvrtinu. Kolik korun mu nakonec zbylo?", odpoved: "300 Kč", reseni_kroky: ["Třetina z 600 Kč je 200 Kč, zbývá 400 Kč.", "Čtvrtina ze zbytku: 400 : 4 = 100 Kč.", "Zbylo 400 − 100 = 300 Kč."] });
ok("31", 450 / 0.75 === 600);
put({ n: 31, ...X("souhrnne", "procenta_cisla"), ...L3(), zadani: "Ve školní knihovně tvoří beletrie 25 % všech knih. Zbylých 450 knih jsou knihy naučné. Kolik knih je v knihovně celkem?", odpoved: "600", reseni_kroky: ["Naučné knihy tvoří 100 % − 25 % = 75 %, tedy 3/4 všech knih.", "Čtvrtina knih: 450 : 3 = 150.", "Celkem 4 · 150 = 600 knih."] });
ok("32", Math.abs(300 * (3 / 5) * 0.7 - 126) < 1e-9);
put({ n: 32, ...X("souhrnne", "zlomky_procenta"), ...L3(), zadani: "Eva přečetla první týden 2/5 knihy a druhý týden 30 % zbytku. Zbývá jí přečíst 126 stran. Kolik stran má kniha?", odpoved: "300", reseni_kroky: ["Po prvním týdnu zbývají 3/5 knihy.", "Druhý týden přečetla 30 % zbytku, zůstalo 70 % zbytku: 0,7 · 3/5 = 0,42 knihy.", "0,42 knihy = 126 stran, celá kniha 126 : 0,42 = 300 stran."] });

// ── 11 Souhrnné: rovnice v úlohách (Těžká) ──
ok("33", 12 * 20 === 240 && 2 * (12 + 20) === 64);
put({ n: 33, ...X("souhrnne", "rovnice_slovni"), ...L3(), ...AE(["192 m²", "240 m²", "256 m²", "128 m²", "320 m²"], 1), zadani: "Obdélníkový pozemek má obvod 64 m a jeho délka je o 8 m větší než šířka. Jaký je obsah pozemku?", reseni_kroky: ["Šířka x, délka x + 8. Obvod: 2 · (x + x + 8) = 64.", "4x + 16 = 64, 4x = 48, x = 12 m. Délka je 20 m.", "Obsah: 12 · 20 = 240 m². Správně je B)."] });
ok("34", 4 * 170 + 2 * (170 - 90) === 840);
put({ n: 34, ...X("souhrnne", "rovnice_slovni"), ...L3(), zadani: "Zuzka koupila 4 vstupenky na koncert a 2 programy. Program byl o 90 Kč levnější než vstupenka. Celkem zaplatila 840 Kč. Kolik korun stála jedna vstupenka?", odpoved: "170 Kč", reseni_kroky: ["Vstupenka stojí x Kč, program x − 90 Kč.", "4x + 2 · (x − 90) = 840, tedy 6x − 180 = 840.", "6x = 1 020, x = 170 Kč. Kontrola: 4 · 170 + 2 · 80 = 840 Kč."] });
ok("35", 2 * 30 === 3 * (30 - 10));
put({ n: 35, ...X("souhrnne", "rovnice_slovni"), ...L3(), zadani: "Cyklista jel z města A do města B 2 hodiny rychlostí x km/h. Zpět jel stejnou trasu 3 hodiny rychlostí o 10 km/h menší. Jakou rychlostí jel tam?", odpoved: "30 km/h", reseni_kroky: ["Dráha tam i zpět je stejná: 2x = 3 · (x − 10).", "2x = 3x − 30, tedy x = 30.", "Tam jel 30 km/h. Kontrola: 2 · 30 = 60 km a 3 · 20 = 60 km."] });

// ── Kontroly a zápis ──
ok("35 úloh", U.length === 35 && new Set(U.map((u) => u.n)).size === 35);
for (const u of U) {
  ok(`${u.n} odpověď`, typeof u.odpoved === "string" && u.odpoved.length > 0 && !/NaN|undefined/.test(u.odpoved));
  if (u.moznosti) ok(`${u.n} možnosti`, u.moznosti.length === 5 && new Set(u.moznosti).size === 5 && u.moznosti[u.spravna] === u.odpoved);
}
const ex = U.sort((a, b) => a.n - b.n).map((u) => {
  const e = { id: `G08_${String(u.n).padStart(2, "0")}`, tema: u.tema, podtema: u.podtema, obtiznost: u.obtiznost };
  if (u.zaklad) e.zaklad = true;
  if (u.dovednost) e.dovednost = u.dovednost;
  if (u.image) e.image = u.image;
  if (u.moznosti) { e.moznosti = u.moznosti; e.spravna = u.spravna; }
  Object.assign(e, { zadani: u.zadani, odpoved: u.odpoved, reseni_kroky: u.reseni_kroky, cas_sekund: u.cas_sekund, sm2_interval: 1 });
  if (u.latex) e.latex = true;
  return e;
});
const lv = (n, z) => ex.filter((e) => e.obtiznost === n && !!e.zaklad === z).length;
console.log(`úloh ${ex.length}: Začínám ${lv(1, true)}, Lehká ${lv(1, false)}, Těžká ${lv(3, false)}; A–E ${ex.filter((e) => e.moznosti).length}; obrázky ${ex.filter((e) => e.image).length} | chyb: ${fail}`);
if (fail) process.exit(1);
const DB = "src/data/databaze.json";
const surovy = fs.readFileSync(DB, "utf8");
const db = JSON.parse(surovy);
db.examples = [...db.examples.filter((e) => !e.id.startsWith("G08_")), ...ex];
let out = JSON.stringify(db, null, 2);
if (surovy.includes("\r\n")) out = out.replace(/\n/g, "\r\n");
if (!surovy.endsWith("\n")) out = out.trimEnd();
fs.writeFileSync(DB, out);
console.log("zapsáno do", DB);
