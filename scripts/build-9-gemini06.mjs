// 9. třída, zadání pro Gemini 06 (docs/gemini/06-zacinam-a-tezke-9-geometrie-uhly-slovni.md): úrovně Začínám a Těžká
// v geometrii, úhlech, slovních úlohách a grafech (G06_01–63). Úlohy navrhla Gemini 30. 11. 2026, Claude přepočítal výsledky a:
// - č. 41 opravil (úhly u ramene lichoběžníku dávaly 185°, ne 180°) a nahradil úlohou „úhel u D je o 30° větší než u A“,
// - č. 56 nahradil (čerpadla nevycházela, Gemini výsledek „opravovala“ v postupu),
// - č. 30 přestavěl (úhel se dal opsat bez výpočtu) na dvě příčky s průsečíkem na rovnoběžce,
// - č. 37 prodloužil o krok (vnější úhel u C místo vnitřního γ),
// - č. 14 doplnil o možnosti A–E (zápis vzorce se do pole nenapíše),
// - č. 5, 10, 36 a 42 přeřadil do Střední (jen dva kroky nebo jedna poučka),
// - č. 50 bez matoucí věty o zápisu času, č. 61 „za tyto tři dny“ (tabulka má jen tři dny), č. 52 překlep.
// Obrázky geometrie a úhlů se kreslí ze souřadnic a úhly i délky se z nakreslených bodů znovu spočítají (jinak skript skončí chybou).
// Grafy a tabulky kreslí appka sama (parametrické obrázky). Začínám = obtiznost 1 + zaklad: true. Spuštění: node scripts/build-9-gemini06.mjs
import fs from "node:fs";
import { NAVY, BLUE, f, text, line, makeWriter } from "./lib/svg.mjs";

const { write } = makeWriter("g06");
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
const img = (name, w, h, alt) => ({ kind: "static", url: `/obrazky/g06/${name}`, width: w, height: h, alt });
function save(name, w, h, parts, alt) { write(name, w, h, [bg(w, h), ...parts].join("\n"), alt); return img(name, w, h, alt); }
const par = (diagram) => ({ kind: "parametric", diagram });

// ═══════════════ Obrázky ═══════════════
const IMG = {};
// 2: trojúhelník se základnou 8 cm a výškou 5 cm
{ const { p, s } = fit({ A: P(0, 0), B: P(8, 0), C: P(3, -5), F: P(3, 0) }, 300, 200); const c = centroid([p.A, p.B, p.C]);
  must("2 výška", dist(p.C, p.F) / s, 5); must("2 základna", dist(p.A, p.B) / s, 8);
  IMG[2] = save("trojuhelnik-vyska.svg", 300, 200, [poly([p.A, p.B, p.C]), dashed(p.C, p.F), rightMark(p.F, p.B, p.C), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), slabel(p.A, p.B, "8 cm", c), T(add(mul(add(p.C, p.F), 0.5), P(34, 0)), "v = 5 cm", { size: 13 })], "Trojúhelník ABC se základnou AB 8 cm a čárkovanou výškou 5 cm z vrcholu C"); }
// 4: obdélník 12 × 8 cm s vyříznutým čtvercem 5 cm v pravém horním rohu
{ const { p, s } = fit({ a: P(0, 0), b: P(7, 0), c: P(7, 5), d: P(12, 5), e: P(12, 8), g: P(0, 8), r: P(12, 0) }, 330, 240, 44); const ct = P((p.a.x + p.b.x) / 2, (p.a.y + p.g.y) / 2);
  must("4 šířka", dist(p.g, p.e) / s, 12); must("4 výška", dist(p.a, p.g) / s, 8); must("4 čtverec", dist(p.b, p.c) / s, 5);
  IMG[4] = save("obdelnik-vyrez.svg", 330, 240, [poly([p.a, p.b, p.c, p.d, p.e, p.g], { fill: SHADE }), poly([p.b, p.r, p.d, p.c], { fill: "none", stroke: BLUE, w: 1.6, dash: "6 4" }), slabel(p.g, p.e, "12 cm", ct, 16), slabel(p.a, p.g, "8 cm", ct, 22), slabel(p.c, p.d, "5 cm", P(p.d.x, p.e.y), 14), slabel(p.b, p.c, "5 cm", P(p.a.x, p.c.y), 22), T(P(ct.x, (p.a.y + p.e.y) / 2), "S = ?", { size: 16, fill: ACC, weight: 800 })], "Obdélník 12 cm × 8 cm, v pravém horním rohu je vyříznutý čtverec o straně 5 cm (čárkovaně), zbylá plocha je vybarvená a označená S = ?"); }
// 5: rovnoběžník 14 cm, 9 cm, výška 6 cm
{ const dx = Math.sqrt(81 - 36); const { p, s } = fit({ A: P(0, 0), B: P(14, 0), C: P(14 + dx, -6), D: P(dx, -6), F: P(dx, 0) }, 340, 190); const c = centroid([p.A, p.B, p.C, p.D]);
  must("5 BC", dist(p.B, p.C) / s, 9); must("5 výška", dist(p.D, p.F) / s, 6);
  IMG[5] = save("rovnobeznik-vyska.svg", 340, 190, [poly([p.A, p.B, p.C, p.D]), dashed(p.D, p.F), rightMark(p.F, p.B, p.D), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), vlabel(p.D, "D", c), slabel(p.A, p.B, "14 cm", c), slabel(p.B, p.C, "9 cm", c), T(add(mul(add(p.D, p.F), 0.5), P(32, 0)), "v = 6 cm", { size: 13 })], "Rovnoběžník ABCD se stranou AB 14 cm, stranou BC 9 cm a čárkovanou výškou 6 cm"); }
// 9: půlkruh o průměru 10 cm
{ const W = 280, H = 170, r = 100, c = P(140, 125);
  IMG[9] = save("pulkruh.svg", W, H, [`  <path d="M ${c.x - r} ${c.y} A ${r} ${r} 0 0 1 ${c.x + r} ${c.y} Z" fill="${FILL}" stroke="${NAVY}" stroke-width="2.2"/>`, T(P(c.x, c.y + 24), "d = 10 cm", { size: 13 }), T(P(c.x, c.y - r - 4 + 30), "O = ?", { size: 16, fill: ACC, weight: 800 })], "Půlkruh s vodorovným průměrem 10 cm dole a obloukem nahoře, obvod je označený O = ?"); }
// 10: čtvrtkruh r = 10 cm
{ const W = 220, H = 220, r = 150, O = P(40, 185);
  IMG[10] = save("ctvrtkruh.svg", W, H, [`  <path d="M ${O.x} ${O.y} L ${O.x + r} ${O.y} A ${r} ${r} 0 0 0 ${O.x} ${O.y - r} Z" fill="${FILL}" stroke="${NAVY}" stroke-width="2.2"/>`, rightMark(O, P(O.x + 1, O.y), P(O.x, O.y - 1), 12), T(P(O.x + r / 2, O.y + 20), "r = 10 cm", { size: 13 }), T(P(O.x + 55, O.y - 55), "S = ?", { size: 16, fill: ACC, weight: 800 })], "Čtvrtkruh (kruhová výseč se středovým úhlem 90°) s poloměrem 10 cm, obsah je označený S = ?"); }
// 11: čtverec 10 cm s půlkruhem nad horní stranou
{ const W = 250, H = 310, a = 140, x0 = 60, y0 = 130, r = a / 2;
  IMG[11] = save("ctverec-pulkruh.svg", W, H, [`  <path d="M ${x0} ${y0} L ${x0} ${y0 + a} L ${x0 + a} ${y0 + a} L ${x0 + a} ${y0} A ${r} ${r} 0 0 0 ${x0} ${y0} Z" fill="${FILL}" stroke="${NAVY}" stroke-width="2.2"/>`, line(x0, y0, x0 + a, y0, { stroke: BLUE, w: 1.6, dash: "6 4" }), T(P(x0 + a / 2, y0 + a + 22), "10 cm", { size: 13 }), T(P(x0 - 26, y0 + a / 2), "10 cm", { size: 13, rotate: undefined }), T(P(x0 + a / 2, y0 - r - 16), "O = ?", { size: 16, fill: ACC, weight: 800 })], "Čtverec o straně 10 cm, nad jeho horní stranou je půlkruh; obvod celého obrazce je označený O = ?"); }
// 12: pravoúhlý trojúhelník s odvěsnami 3 cm a 4 cm
{ const { p, s } = fit({ C: P(0, 0), A: P(0, -3), B: P(4, 0) }, 260, 210); const c = centroid([p.A, p.B, p.C]);
  must("12 přepona", dist(p.A, p.B) / s, 5);
  IMG[12] = save("pravouhly-3-4.svg", 260, 210, [poly([p.A, p.B, p.C]), rightMark(p.C, p.A, p.B), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), slabel(p.C, p.A, "3 cm", c), slabel(p.C, p.B, "4 cm", c), slabel(p.A, p.B, "x = ?", c, 18, { fill: ACC, size: 15, weight: 800 })], "Pravoúhlý trojúhelník ABC s pravým úhlem u C, odvěsny 3 cm a 4 cm, přepona AB označená x = ?"); }
// 14: pravoúhlý trojúhelník PQR s pravým úhlem u R, strany p, q, r
{ const { p } = fit({ R: P(0, 0), P_: P(0, -3), Q: P(4.5, 0) }, 260, 210); const c = centroid([p.R, p.P_, p.Q]);
  IMG[14] = save("pravouhly-pqr.svg", 260, 210, [poly([p.P_, p.Q, p.R]), rightMark(p.R, p.P_, p.Q), vlabel(p.P_, "P", c), vlabel(p.Q, "Q", c), vlabel(p.R, "R", c), slabel(p.R, p.Q, "p", c, 16, { italic: true, size: 16 }), slabel(p.R, p.P_, "q", c, 16, { italic: true, size: 16 }), slabel(p.P_, p.Q, "r", c, 16, { italic: true, size: 16 })], "Pravoúhlý trojúhelník PQR s pravým úhlem u vrcholu R, odvěsny p a q, přepona r"); }
// 15: rovnoramenný trojúhelník 10, 13, 13 s výškou
{ const { p, s } = fit({ A: P(0, 0), B: P(10, 0), C: P(5, -12), F: P(5, 0) }, 240, 250); const c = centroid([p.A, p.B, p.C]);
  must("15 rameno", dist(p.A, p.C) / s, 13); must("15 výška", dist(p.C, p.F) / s, 12);
  IMG[15] = save("rovnoramenny-13.svg", 240, 250, [poly([p.A, p.B, p.C]), dashed(p.C, p.F), rightMark(p.F, p.B, p.C), ticks(p.A, p.C), ticks(p.B, p.C), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), slabel(p.A, p.B, "10 cm", c), slabel(p.A, p.C, "13 cm", c, 20), slabel(p.B, p.C, "13 cm", c, 20), T(add(mul(add(p.C, p.F), 0.5), P(24, 14)), "v = ?", { size: 15, fill: ACC, weight: 800 })], "Rovnoramenný trojúhelník ABC se základnou AB 10 cm, rameny 13 cm a čárkovanou výškou v = ?"); }
// 16: obdélník 12 cm × ?, úhlopříčka 13 cm
{ const { p, s } = fit({ A: P(0, 0), B: P(12, 0), C: P(12, -5), D: P(0, -5) }, 360, 190, 40); const c = centroid([p.A, p.B, p.C, p.D]);
  must("16 úhlopříčka", dist(p.A, p.C) / s, 13);
  IMG[16] = save("obdelnik-uhlopricka.svg", 360, 190, [poly([p.A, p.B, p.C, p.D]), L(p.A, p.C, { stroke: BLUE }), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), vlabel(p.D, "D", c), slabel(p.A, p.B, "12 cm", c), slabel(p.B, p.C, "x = ?", c, 26, { fill: ACC, size: 15, weight: 800 }), T(add(mul(add(p.A, p.C), 0.5), P(-6, -12)), "13 cm", { size: 13 })], "Obdélník ABCD se stranou AB 12 cm a úhlopříčkou AC 13 cm, strana BC je označená x = ?"); }
// 17: žebřík 10 m opřený o zeď
{ const { p, s } = fit({ O: P(0, 0), W: P(0, -9.2), G: P(9, 0), A1: P(6, 0), B1: P(0, -8), A2: P(8, 0), B2: P(0, -6) }, 300, 260, 34);
  must("17 žebřík 1", dist(p.A1, p.B1) / s, 10); must("17 žebřík 2", dist(p.A2, p.B2) / s, 10);
  IMG[17] = save("zebrik.svg", 300, 260, [L(p.O, p.W, { w: 4 }), L(p.O, p.G, { w: 4 }), rightMark(p.O, p.G, p.W, 12), L(p.A1, p.B1, { stroke: NAVY, w: 3 }), dashed(p.A2, p.B2), T(add(mul(add(p.A1, p.B1), 0.5), P(18, -4)), "10 m", { size: 13 }), T(P((p.O.x + p.A1.x) / 2, p.O.y + 18), "6 m", { size: 13 }), T(P(p.A2.x, p.O.y + 18), "8 m", { size: 13, fill: BLUE }), L(P(p.O.x - 14, p.B1.y), P(p.O.x - 14, p.B2.y), { stroke: ACC, w: 2 }), T(P(p.O.x - 18, (p.B1.y + p.B2.y) / 2), "x = ?", { size: 14, fill: ACC, weight: 800, anchor: "end" })], "Svislá zeď a vodorovná zem. Žebřík 10 m stojí 6 m od zdi; čárkovaně stejný žebřík odtažený na 8 m od zdi. Posun horního konce po zdi je označený x = ?"); }

// Úhly
function primka(name, alfaDeg, labA, labB, alt) { // přímka a polopřímka z vrcholu; úhel vlevo = alfa
  const V = P(160, 140), Lp = P(20, 140), Rp = P(300, 140), Ray = polar(V, 120, 180 + alfaDeg);
  must(name + " vlevo", ang(V, Lp, Ray), alfaDeg); must(name + " vpravo", ang(V, Ray, Rp), 180 - alfaDeg);
  return save(name, 320, 170, [L(Lp, Rp), L(V, Ray), angle(V, Lp, Ray, 34, labA, labA === "?" || labA === "α"), angle(V, Ray, Rp, 26, labB, labB === "?")], alt);
}
IMG[21] = primka("vedlejsi-65.svg", 65, "65°", "?", "Přímka a polopřímka ze společného vrcholu: vlevo ostrý úhel 65°, vpravo tupý úhel označený otazníkem");
IMG[24] = primka("vedlejsi-alfa.svg", 45, "α", "3α", "Přímka a polopřímka ze společného vrcholu: vlevo ostrý úhel α, vpravo tupý úhel 3α");
{ const V = P(160, 110), r1 = polar(V, 130, -42), r2 = polar(V, 130, 138), Lp = P(20, 110), Rp = P(300, 110);
  must("22 vlevo", ang(V, Lp, r2), 42); must("22 vpravo", ang(V, Rp, r1), 42);
  IMG[22] = save("vrcholove-42.svg", 320, 220, [L(Lp, Rp), L(r1, r2), angle(V, Lp, r2, 40, "42°"), angle(V, Rp, r1, 40, "?")], "Dvě přímky se protínají; vlevo je vyznačený úhel 42°, protější úhel vpravo je označený otazníkem"); }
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
IMG[26] = rovnobezky("souhlasne-75.svg", -75, [{ u: 1, a: 0, b: -75, s: "75°", chk: 75 }, { u: 2, a: 0, b: -75, s: "?", chk: 75 }], ["p", "q", "s"], "Vodorovné rovnoběžky p a q protnuté přímkou s; u přímky p vpravo nahoře úhel 75°, u přímky q ve stejné poloze úhel označený otazníkem");
IMG[27] = rovnobezky("stridave-58.svg", -122, [{ u: 1, a: 0, b: 58, s: "58°", chk: 58 }, { u: 2, a: 180, b: 238, s: "?", chk: 58 }], ["a", "b"], "Vodorovné rovnoběžky a a b protnuté příčkou; u přímky a vpravo dole úhel 58°, u přímky b vlevo nahoře úhel označený otazníkem");
IMG[29] = rovnobezky("vedlejsi-souhlasny-64.svg", -116, [{ u: 1, a: 180, b: 244, s: "64°", chk: 64 }, { u: 2, a: 0, b: -116, s: "γ", unkn: true, chk: 116 }], ["p", "q", "t"], "Vodorovné rovnoběžky p a q protnuté příčkou t; u přímky p vlevo nahoře úhel 64°, u přímky q vpravo nahoře úhel γ");
IMG[31] = rovnobezky("stridave-vyrazy.svg", -70, [{ u: 1, a: 180, b: 110, s: "2x + 10°", chk: 70, r: 46 }, { u: 2, a: 0, b: -70, s: "3x − 20°", chk: 70, r: 46 }], ["k", "l"], "Vodorovné rovnoběžky k a l protnuté příčkou; u přímky k vlevo dole úhel 2x + 10°, u přímky l vpravo nahoře střídavý úhel 3x − 20°");
// 30: dvě příčky s průsečíkem P na přímce a
{ const X = P(80, 250), Y = P(300, 250), Pp = inter(X, polar(X, 10, -50), Y, polar(Y, 10, -110));
  must("30 X", ang(X, Y, Pp), 50); must("30 Y", ang(Y, X, Pp), 70); must("30 P", ang(Pp, X, Y), 60);
  const ext = (A, B, k) => add(B, mul(unit(sub(B, A)), k));
  IMG[30] = save("dve-pricky.svg", 380, 300, [L(P(20, Pp.y), P(360, Pp.y)), L(P(20, X.y), P(360, X.y)), chevron(P(345, Pp.y)), chevron(P(345, X.y)), L(ext(Pp, X, 30), ext(X, Pp, 30)), L(ext(Pp, Y, 30), ext(Y, Pp, 30)), T(P(20, Pp.y - 14), "a", { size: 15, italic: true, anchor: "start" }), T(P(20, X.y - 14), "b", { size: 15, italic: true, anchor: "start" }), T(add(Pp, P(16, -16)), "P", { size: 15 }), angle(X, Y, Pp, 32, "50°"), angle(Y, X, Pp, 32, "70°"), angle(Pp, X, Y, 30, "δ", true)], "Vodorovné rovnoběžky a (nahoře) a b (dole). Dvě příčky se protínají v bodě P na přímce a; levá příčka svírá s přímkou b úhel 50°, pravá úhel 70°, úhel příček v bodě P je δ"); }
/** Trojúhelník ze dvou úhlů u základny AB. */
function troj(alfa, beta, w = 260) { const A = P(0, 0), B = P(w, 0), C = inter(A, polar(A, 10, -alfa), B, polar(B, 10, 180 + beta)); return { A, B, C }; }
{ const t = troj(55, 65), { p } = fit(t, 300, 210); const c = centroid(Object.values(p));
  must("32 γ", ang(p.C, p.A, p.B), 60);
  IMG[32] = save("trojuhelnik-55-65.svg", 300, 210, [poly([p.A, p.B, p.C]), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), angle(p.A, p.B, p.C, 30, "55°"), angle(p.B, p.A, p.C, 30, "65°"), angle(p.C, p.A, p.B, 26, "?")], "Trojúhelník ABC s úhlem 55° u A, 65° u B a úhlem u C označeným otazníkem"); }
{ const t = troj(70, 70), { p } = fit(t, 240, 250); const c = centroid(Object.values(p));
  must("33 vrchol", ang(p.C, p.A, p.B), 40);
  IMG[33] = save("rovnoramenny-40.svg", 240, 250, [poly([p.A, p.B, p.C]), ticks(p.A, p.C), ticks(p.B, p.C), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), angle(p.C, p.A, p.B, 32, "40°"), angle(p.A, p.B, p.C, 28, "?"), angle(p.B, p.A, p.C, 28, "?")], "Rovnoramenný trojúhelník ABC se základnou AB, úhel u vrcholu C je 40°, oba úhly při základně jsou označené otazníkem"); }
{ const t = troj(75, 75, 200), E = add(t.C, mul(unit(sub(t.C, t.A)), 70)), { p } = fit({ ...t, E }, 300, 330, 36); const c = centroid([p.A, p.B, p.C]);
  must("36 vnější", ang(p.C, p.E, p.B), 150);
  IMG[36] = save("vnejsi-75.svg", 300, 330, [poly([p.A, p.B, p.C]), L(p.C, p.E, { w: 1.8 }), ticks(p.A, p.C), ticks(p.B, p.C), vlabel(p.A, "A", c), vlabel(p.B, "B", c), T(add(p.C, P(-18, 6)), "C", { size: 15 }), angle(p.A, p.B, p.C, 22, "75°"), angle(p.B, p.A, p.C, 22, "75°"), angle(p.C, p.E, p.B, 26, "ε", true)], "Rovnoramenný trojúhelník ABC se základnou AB a úhly 75° u A i B; strana AC je prodloužená za vrchol C a vnější úhel u C je označený ε"); }
{ const t = troj(48, 68), E = add(t.B, P(90, 0)), F = add(t.C, mul(unit(sub(t.C, t.A)), 90)), { p } = fit({ ...t, E, F }, 340, 240); const c = centroid([p.A, p.B, p.C]);
  must("37 vnější B", ang(p.B, p.E, p.C), 112); must("37 vnější C", ang(p.C, p.F, p.B), 116);
  IMG[37] = save("vnejsi-48-112.svg", 340, 240, [poly([p.A, p.B, p.C]), L(p.B, p.E, { w: 1.8 }), L(p.C, p.F, { w: 1.8 }), vlabel(p.A, "A", c), T(add(p.B, P(-4, 20)), "B", { size: 15 }), T(add(p.C, P(-16, 0)), "C", { size: 15 }), angle(p.A, p.B, p.C, 30, "48°"), angle(p.B, p.E, p.C, 26, "112°"), angle(p.C, p.F, p.B, 24, "?")], "Trojúhelník ABC s vnitřním úhlem 48° u A, vnějším úhlem 112° u B (prodloužená strana AB) a vnějším úhlem u C (prodloužená strana AC) označeným otazníkem"); }
{ const A = P(0, 0), B = P(220, 0), D = polar(A, 130, -70), C = add(B, sub(D, A)), { p } = fit({ A, B, C, D }, 320, 190); const c = centroid(Object.values(p));
  must("39 B", ang(p.B, p.A, p.C), 110);
  IMG[39] = save("rovnobeznik-70.svg", 320, 190, [poly([p.A, p.B, p.C, p.D]), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), vlabel(p.D, "D", c), angle(p.A, p.B, p.D, 30, "70°"), angle(p.B, p.A, p.C, 26, "?")], "Rovnoběžník ABCD s ostrým úhlem 70° u vrcholu A a tupým úhlem u vrcholu B označeným otazníkem"); }
{ const A = P(0, 0), B = P(260, 0), D = polar(A, 140, -75), C = inter(B, polar(B, 10, 240), D, add(D, P(10, 0))), { p } = fit({ A, B, C, D }, 330, 200); const c = centroid(Object.values(p));
  must("41 D", ang(p.D, p.A, p.C), 105); must("41 A", ang(p.A, p.B, p.D), 75);
  IMG[41] = save("lichobeznik-alfa.svg", 330, 200, [poly([p.A, p.B, p.C, p.D]), vlabel(p.A, "A", c), vlabel(p.B, "B", c), vlabel(p.C, "C", c), vlabel(p.D, "D", c), angle(p.A, p.B, p.D, 30, "α"), angle(p.D, p.A, p.C, 26, "α + 30°", true)], "Lichoběžník ABCD se základnami AB (dole) a CD (nahoře); úhel u vrcholu A je α, úhel u vrcholu D je α + 30°"); }
{ const v = [0, 60, 120, 180, 240, 300].map((d) => polar(P(0, 0), 100, d)); const { p } = fit(Object.fromEntries(v.map((q, i) => ["V" + i, q])), 240, 220); const q = v.map((_, i) => p["V" + i]);
  must("42 úhel", ang(q[0], q[5], q[1]), 120);
  IMG[42] = save("sestiuhelnik.svg", 240, 220, [poly(q), angle(q[0], q[5], q[1], 24, "?")], "Pravidelný šestiúhelník, jeden vnitřní úhel je označený otazníkem"); }

// ═══════════════ Úlohy ═══════════════
const U = [];
const put = (u) => U.push(u);
const ZAC = { obtiznost: 1, zaklad: true, cas_sekund: 45 };
const L1 = { obtiznost: 1, cas_sekund: 75 };
const S2 = (cas = 150) => ({ obtiznost: 2, cas_sekund: cas });
const L3 = (cas = 240) => ({ obtiznost: 3, cas_sekund: cas });
const AE = (moznosti, spravna) => ({ moznosti, spravna, odpoved: moznosti[spravna] });
const X = (tema, podtema, dovednost) => ({ tema, podtema, ...(dovednost ? { dovednost } : {}) });
const cs = (n) => String(Math.round(n * 1000) / 1000).replace(".", ",");
const PI = 3.14;

// ── 1 Obvod a obsah ──
const g1 = X("geometrie", "rovinne");
ok("1", 6 * 4 === 24);
put({ n: 1, ...g1, ...ZAC, image: par({ typ: "obdelnik", sirka: "6 cm", vyska: "4 cm" }), zadani: "Obdélník má strany dlouhé 6 cm a 4 cm. Jaký je jeho obsah?", odpoved: "24 cm²", reseni_kroky: ["Obsah obdélníku je součin délek sousedních stran: S = a · b.", "S = 6 · 4 = 24 cm²."] });
ok("2", (8 * 5) / 2 === 20);
put({ n: 2, ...g1, ...ZAC, image: IMG[2], zadani: "Trojúhelník má stranu dlouhou 8 cm a výšku k ní 5 cm. Jaký je jeho obsah?", odpoved: "20 cm²", reseni_kroky: ["Obsah trojúhelníku je (strana · výška k ní) : 2.", "(8 · 5) : 2 = 40 : 2 = 20 cm²."] });
put({ n: 3, ...g1, ...ZAC, zadani: "Čtverec má stranu dlouhou 7 cm. Jaký je jeho obvod?", odpoved: `${4 * 7} cm`, reseni_kroky: ["Čtverec má 4 stejně dlouhé strany: O = 4 · a.", "O = 4 · 7 = 28 cm."] });
ok("4", 12 * 8 - 25 === 71);
put({ n: 4, ...g1, ...L3(), image: IMG[4], ...AE(["71 cm²", "96 cm²", "25 cm²", "40 cm²", "76 cm²"], 0), zadani: "Z obdélníku 12 cm × 8 cm byl vyříznut čtverec o straně 5 cm tak, jak ukazuje obrázek. Jaký obsah má vybarvený obrazec?", reseni_kroky: ["Obsah celého obdélníku: 12 · 8 = 96 cm².", "Obsah vyříznutého čtverce: 5 · 5 = 25 cm².", "Zbývá 96 − 25 = 71 cm². Správně je A)."] });
ok("5", 2 * (14 + 9) === 46);
put({ n: 5, ...g1, ...S2(), image: IMG[5], zadani: "Rovnoběžník má stranu dlouhou 14 cm, výšku k ní 6 cm a druhou stranu dlouhou 9 cm. Jaký je jeho obvod?", odpoved: "46 cm", reseni_kroky: ["Do obvodu se počítají jen strany, výška ne.", "O = 2 · (14 + 9) = 2 · 23 = 46 cm."] });

// ── 2 Kruh ──
const g2 = X("geometrie", "rovinne", "kruh");
put({ n: 6, ...g2, ...ZAC, image: par({ typ: "kruh", polomer: "r = 10 cm" }), zadani: "Kruh má poloměr 10 cm. Vypočítej jeho obvod (π ≈ 3,14).", odpoved: `${cs(2 * PI * 10)} cm`, reseni_kroky: ["Obvod kruhu: O = 2 · π · r.", "O = 2 · 3,14 · 10 = 62,8 cm."] });
put({ n: 7, ...g2, ...ZAC, zadani: "Kruh má poloměr 5 cm. Jaký je jeho obsah (π ≈ 3,14)?", odpoved: `${cs(PI * 25)} cm²`, reseni_kroky: ["Obsah kruhu: S = π · r².", "S = 3,14 · 5 · 5 = 3,14 · 25 = 78,5 cm²."] });
put({ n: 8, ...g2, ...ZAC, image: par({ typ: "kruh", prumer: "d = 20 cm" }), zadani: "Kružnice má průměr 20 cm. Jak dlouhý je její poloměr?", odpoved: "10 cm", reseni_kroky: ["Poloměr je polovina průměru: r = d : 2.", "r = 20 : 2 = 10 cm."] });
ok("9", cs((PI * 10) / 2 + 10) === "25,7");
put({ n: 9, ...g2, ...L3(), image: IMG[9], ...AE(["15,7 cm", "25,7 cm", "31,4 cm", "41,4 cm", "78,5 cm"], 1), zadani: "Na obrázku je půlkruh o průměru 10 cm. Jaký je jeho obvod (π ≈ 3,14)?", reseni_kroky: ["Oblouk je polovina obvodu kruhu: (3,14 · 10) : 2 = 15,7 cm.", "K obvodu patří i rovný průměr 10 cm.", "15,7 + 10 = 25,7 cm. Správně je B)."] });
ok("10", cs((PI * 100) / 4) === "78,5");
put({ n: 10, ...g2, ...S2(), image: IMG[10], zadani: "Kruhová výseč má středový úhel 90° a poloměr 10 cm. Jaký je její obsah (π ≈ 3,14)?", odpoved: "78,5 cm²", reseni_kroky: ["Úhel 90° je čtvrtina plného úhlu, výseč je čtvrtina kruhu.", "Obsah kruhu: 3,14 · 10 · 10 = 314 cm².", "Čtvrtina: 314 : 4 = 78,5 cm²."] });
ok("11", cs(30 + (PI * 10) / 2) === "45,7");
put({ n: 11, ...g2, ...L3(), image: IMG[11], zadani: "Obrazec tvoří čtverec o straně 10 cm a půlkruh nad jeho horní stranou (viz obrázek). Jaký je obvod celého obrazce (π ≈ 3,14)?", odpoved: "45,7 cm", reseni_kroky: ["Horní strana čtverce je uvnitř obrazce, do obvodu se nepočítá. Zbývají 3 strany: 3 · 10 = 30 cm.", "Půlkruhový oblouk: (3,14 · 10) : 2 = 15,7 cm.", "Obvod: 30 + 15,7 = 45,7 cm."] });

// ── 3 Pythagorova věta ──
const g3 = X("geometrie", "pythagorova_veta");
ok("12", Math.hypot(3, 4) === 5);
put({ n: 12, ...g3, ...ZAC, image: IMG[12], zadani: "Pravoúhlý trojúhelník má odvěsny dlouhé 3 cm a 4 cm. Jak dlouhá je jeho přepona?", odpoved: "5 cm", reseni_kroky: ["Pythagorova věta: c² = a² + b².", "c² = 3² + 4² = 9 + 16 = 25, tedy c = 5 cm."] });
ok("13", Math.sqrt(100 - 36) === 8);
put({ n: 13, ...g3, ...ZAC, zadani: "Pravoúhlý trojúhelník má přeponu 10 cm a jednu odvěsnu 6 cm. Jak dlouhá je druhá odvěsna?", odpoved: "8 cm", reseni_kroky: ["Odvěsna: a² = c² − b².", "a² = 10² − 6² = 100 − 36 = 64, tedy a = 8 cm."] });
put({ n: 14, ...g3, ...ZAC, image: IMG[14], ...AE(["p² + q² = r²", "p² + r² = q²", "q² + r² = p²", "p + q = r", "p² − q² = r²"], 0), zadani: "Který zápis platí pro trojúhelník na obrázku?", reseni_kroky: ["Přepona leží naproti pravému úhlu, tady je to strana r.", "Součet druhých mocnin odvěsen se rovná druhé mocnině přepony: p² + q² = r². Správně je A)."] });
{ const v = Math.sqrt(169 - 25); ok("15", v === 12 && (10 * v) / 2 === 60);
  put({ n: 15, ...g3, ...L3(), image: IMG[15], ...AE(["60 cm²", "65 cm²", "120 cm²", "130 cm²", "50 cm²"], 0), zadani: "Rovnoramenný trojúhelník má ramena dlouhá 13 cm a základnu 10 cm. Jaký je jeho obsah?", reseni_kroky: ["Výška k základně ji půlí na 5 cm a vzniknou dva pravoúhlé trojúhelníky.", "v² = 13² − 5² = 169 − 25 = 144, tedy v = 12 cm.", "S = (10 · 12) : 2 = 60 cm². Správně je A)."] }); }
{ const b = Math.sqrt(169 - 144); ok("16", b === 5 && 2 * (12 + b) === 34);
  put({ n: 16, ...g3, ...L3(), image: IMG[16], zadani: "Obdélník má jednu stranu dlouhou 12 cm a úhlopříčku 13 cm. Jaký je jeho obvod?", odpoved: "34 cm", reseni_kroky: ["Úhlopříčka a dvě strany tvoří pravoúhlý trojúhelník.", "b² = 13² − 12² = 169 − 144 = 25, tedy b = 5 cm.", "O = 2 · (12 + 5) = 34 cm."] }); }
{ const h1 = Math.sqrt(100 - 36), h2 = Math.sqrt(100 - 64); ok("17", h1 - h2 === 2);
  put({ n: 17, ...g3, ...L3(), image: IMG[17], zadani: "Žebřík dlouhý 10 m je opřený o svislou zeď, jeho dolní konec je 6 m od zdi. O kolik metrů sjede horní konec po zdi dolů, když dolní konec odtáhneme do vzdálenosti 8 m od zdi?", odpoved: "2 m", reseni_kroky: ["Na začátku je horní konec ve výšce √(10² − 6²) = √64 = 8 m.", "Potom ve výšce √(10² − 8²) = √36 = 6 m.", "Horní konec sjede o 8 − 6 = 2 m."] }); }

// ── 4 Tělesa ──
const g4 = X("geometrie", "prostorova");
put({ n: 18, ...g4, ...ZAC, image: par({ typ: "teleso", tvar: "krychle", a: "4 cm" }), zadani: "Krychle má hranu dlouhou 4 cm. Jaký je její objem?", odpoved: `${4 ** 3} cm³`, reseni_kroky: ["Objem krychle: V = a · a · a.", "V = 4 · 4 · 4 = 64 cm³."] });
put({ n: 19, ...g4, ...ZAC, image: par({ typ: "teleso", tvar: "kvadr", a: "5 cm", b: "3 cm", c: "2 cm" }), zadani: "Kvádr má rozměry 5 cm, 3 cm a 2 cm. Jaký je jeho objem?", odpoved: `${5 * 3 * 2} cm³`, reseni_kroky: ["Objem kvádru: V = a · b · c.", "V = 5 · 3 · 2 = 30 cm³."] });
put({ n: 20, ...g4, ...ZAC, zadani: "Krychle má hranu dlouhou 3 cm. Jaký je její povrch?", odpoved: `${6 * 9} cm²`, reseni_kroky: ["Krychle má 6 stejných čtvercových stěn: S = 6 · a².", "S = 6 · 3 · 3 = 6 · 9 = 54 cm²."] });

// ── 5 Vedlejší a vrcholové úhly ──
put({ n: 21, ...X("uhly", "vedlejsi_uhly"), ...ZAC, image: IMG[21], zadani: "Úhel má velikost 65°. Kolik stupňů má jeho vedlejší úhel (na obrázku otazník)?", odpoved: `${180 - 65}°`, reseni_kroky: ["Vedlejší úhly mají dohromady 180°.", "180° − 65° = 115°."] });
put({ n: 22, ...X("uhly", "vrcholove_uhly"), ...ZAC, image: IMG[22], zadani: "Dvě přímky se protínají. Jeden z úhlů má 42°. Kolik stupňů má jeho vrcholový úhel?", odpoved: "42°", reseni_kroky: ["Vrcholové úhly jsou stejně velké.", "Vrcholový úhel má také 42°."] });
put({ n: 23, ...X("uhly", "doplnkove_uhly"), ...ZAC, zadani: "Úhel má velikost 28°. Kolik stupňů mu chybí do pravého úhlu?", odpoved: `${90 - 28}°`, reseni_kroky: ["Pravý úhel má 90°.", "90° − 28° = 62°."] });
ok("24", 180 / 4 === 45);
put({ n: 24, ...X("uhly", "vedlejsi_uhly"), ...L3(), image: IMG[24], ...AE(["30°", "45°", "60°", "135°", "75°"], 1), zadani: "Vedlejší úhel k úhlu α je třikrát větší než úhel α. Jakou velikost má úhel α?", reseni_kroky: ["Vedlejší úhly mají dohromady 180°: α + 3α = 180°.", "4α = 180°, tedy α = 45°.", "Správně je B). Možnost D) 135° je velikost vedlejšího úhlu."] });
ok("25", 180 * 60 - (112 * 60 + 25) === 67 * 60 + 35);
put({ n: 25, ...X("uhly", "stupne_minuty"), ...L3(), zadani: "Jakou velikost má vedlejší úhel k úhlu 112°25′? Zapiš ho ve stupních a minutách.", odpoved: "67°35′", reseni_kroky: ["Vedlejší úhly mají dohromady 180°. Zapíšeme 180° jako 179°60′.", "Minuty: 60′ − 25′ = 35′. Stupně: 179° − 112° = 67°.", "Vedlejší úhel má 67°35′."] });

// ── 6 Úhly u rovnoběžek ──
const u6 = X("uhly", "rovnobezky");
put({ n: 26, ...u6, ...ZAC, image: IMG[26], zadani: "Rovnoběžky p a q protíná přímka s. Úhel u přímky p má 75°. Kolik stupňů má souhlasný úhel u přímky q, na obrázku označený otazníkem?", odpoved: "75°", reseni_kroky: ["Souhlasné úhly u rovnoběžek jsou stejně velké.", "Hledaný úhel má 75°."] });
put({ n: 27, ...u6, ...ZAC, image: IMG[27], zadani: "Rovnoběžky a a b protíná příčka. Kolik stupňů má úhel označený otazníkem, který je střídavý k úhlu 58°?", odpoved: "58°", reseni_kroky: ["Střídavé úhly u rovnoběžek jsou stejně velké.", "Hledaný úhel má 58°."] });
put({ n: 28, ...u6, ...ZAC, zadani: "Rovnoběžky protíná příčka. Jeden z úhlů u první přímky má 110°. Kolik stupňů má jeho vedlejší úhel?", odpoved: `${180 - 110}°`, reseni_kroky: ["Vedlejší úhly mají dohromady 180°.", "180° − 110° = 70°."] });
put({ n: 29, ...u6, ...L3(), image: IMG[29], ...AE(["64°", "116°", "26°", "126°", "90°"], 1), zadani: "Rovnoběžky p a q protíná příčka t. Úhel u přímky p má 64°. Kolik stupňů má úhel γ označený na obrázku?", reseni_kroky: ["Úhel 64° u přímky p má u přímky q souhlasný úhel (vlevo nahoře) také 64°.", "Úhel γ je k němu vedlejší: γ = 180° − 64° = 116°.", "Správně je B)."] });
ok("30", 180 - 50 - 70 === 60);
put({ n: 30, ...u6, ...L3(), image: IMG[30], zadani: "Rovnoběžky a a b protínají dvě příčky, které se setkávají v bodě P na přímce a (viz obrázek). Levá příčka svírá s přímkou b úhel 50°, pravá úhel 70°. Jakou velikost má úhel δ, který příčky svírají v bodě P?", odpoved: "60°", reseni_kroky: ["U bodu P svírá levá příčka s přímkou a úhel 50° (střídavý k úhlu 50° u přímky b), pravá příčka úhel 70°.", "Tyto dva úhly a úhel δ leží vedle sebe na přímce a, dohromady mají 180°.", "δ = 180° − 50° − 70° = 60°."] });
{ const x = 30; ok("31", 2 * x + 10 === 3 * x - 20 && 2 * x + 10 === 70);
  put({ n: 31, ...u6, ...L3(), image: IMG[31], zadani: "Rovnoběžky k a l protíná příčka. Úhel u přímky k má velikost 2x + 10° a jeho střídavý úhel u přímky l má velikost 3x − 20°. Jakou velikost mají tyto dva úhly?", odpoved: "70°", reseni_kroky: ["Střídavé úhly jsou stejně velké: 2x + 10 = 3x − 20.", "x = 30.", "Úhel má 2 · 30 + 10 = 70°. Zkouška: 3 · 30 − 20 = 70°."] }); }

// ── 7 Úhly v trojúhelníku ──
put({ n: 32, ...X("uhly", "vnitrni_uhly"), ...ZAC, image: IMG[32], zadani: "V trojúhelníku mají dva vnitřní úhly velikost 55° a 65°. Kolik stupňů má třetí úhel?", odpoved: `${180 - 55 - 65}°`, reseni_kroky: ["Součet vnitřních úhlů trojúhelníku je 180°.", "180° − (55° + 65°) = 180° − 120° = 60°."] });
put({ n: 33, ...X("uhly", "rovnoramenny_trojuhelnik"), ...ZAC, image: IMG[33], zadani: "Rovnoramenný trojúhelník má úhel proti základně 40°. Kolik stupňů má každý z úhlů při základně?", odpoved: `${(180 - 40) / 2}°`, reseni_kroky: ["Na oba úhly při základně zbývá 180° − 40° = 140°.", "Jsou stejné: 140° : 2 = 70°."] });
put({ n: 34, ...X("uhly", "vnejsi_uhel"), ...ZAC, zadani: "Vnější úhel trojúhelníku u jednoho vrcholu má 125°. Kolik stupňů má vnitřní úhel u téhož vrcholu?", odpoved: `${180 - 125}°`, reseni_kroky: ["Vnitřní a vnější úhel u stejného vrcholu jsou vedlejší, dohromady mají 180°.", "180° − 125° = 55°."] });
{ const x = 40; ok("35", x + 2 * x + x + 20 === 180 && Math.max(x, 2 * x, x + 20) === 80);
  put({ n: 35, ...X("uhly", "vnitrni_uhly"), ...L3(), ...AE(["40°", "60°", "80°", "100°", "90°"], 2), zadani: "V trojúhelníku ABC mají vnitřní úhly velikosti α = x, β = 2x a γ = x + 20°. Jakou velikost má největší úhel trojúhelníku?", reseni_kroky: ["Součet úhlů je 180°: x + 2x + x + 20 = 180.", "4x = 160, tedy x = 40.", "Úhly jsou 40°, 80° a 60°. Největší je 80°, správně je C)."] }); }
put({ n: 36, ...X("uhly", "vnejsi_uhel"), ...S2(), image: IMG[36], zadani: "Rovnoramenný trojúhelník ABC se základnou AB má úhly při základně 75°. Jakou velikost má vnější úhel ε u vrcholu C?", odpoved: "150°", reseni_kroky: ["Vnější úhel se rovná součtu vnitřních úhlů u zbylých dvou vrcholů.", "ε = 75° + 75° = 150°. (Jinak: γ = 180° − 150° = 30°, vnější 180° − 30° = 150°.)"] });
{ const beta = 180 - 112, gama = 180 - 48 - beta; ok("37", gama === 64 && 180 - gama === 116 && 48 + beta === 116);
  put({ n: 37, ...X("uhly", "vnejsi_uhel"), ...L3(), image: IMG[37], zadani: "V trojúhelníku ABC je vnitřní úhel α = 48° a vnější úhel u vrcholu B má 112°. Jakou velikost má vnější úhel u vrcholu C?", odpoved: "116°", reseni_kroky: ["Vnitřní úhel u B: β = 180° − 112° = 68°.", "Vnitřní úhel u C: γ = 180° − 48° − 68° = 64°.", "Vnější úhel u C: 180° − 64° = 116° (je to i α + β = 48° + 68°)."] }); }

// ── 8 Úhly ve čtyřúhelnících a mnohoúhelnících ──
put({ n: 38, ...X("uhly", "ctyruhelnik_soucet_uhl"), ...ZAC, zadani: "Kolik stupňů je součet všech vnitřních úhlů libovolného čtyřúhelníku?", odpoved: "360°", reseni_kroky: ["Úhlopříčka rozdělí čtyřúhelník na dva trojúhelníky.", "2 · 180° = 360°."] });
put({ n: 39, ...X("uhly", "rovnobeznik"), ...ZAC, image: IMG[39], zadani: "Rovnoběžník má jeden vnitřní úhel 70°. Kolik stupňů má sousední vnitřní úhel?", odpoved: `${180 - 70}°`, reseni_kroky: ["Sousední úhly rovnoběžníku mají dohromady 180°.", "180° − 70° = 110°."] });
put({ n: 40, ...X("uhly", "mnohouhelnik_soucet_uhl"), ...ZAC, zadani: "Kolik stupňů je součet všech vnitřních úhlů pětiúhelníku?", odpoved: `${3 * 180}°`, reseni_kroky: ["Úhlopříčky z jednoho vrcholu rozdělí pětiúhelník na 3 trojúhelníky.", "3 · 180° = 540°."] });
{ const a = (180 - 30) / 2; ok("41", a === 75 && a + 30 === 105);
  put({ n: 41, ...X("uhly", "lichobeznik"), ...L3(), image: IMG[41], ...AE(["105°", "75°", "150°", "95°", "120°"], 0), zadani: "V lichoběžníku ABCD se základnami AB a CD je úhel u vrcholu D o 30° větší než úhel u vrcholu A. Jakou velikost má úhel u vrcholu D?", reseni_kroky: ["Základny jsou rovnoběžné, proto úhly u ramene AD mají dohromady 180°: α + (α + 30°) = 180°.", "2α = 150°, tedy α = 75°.", "Úhel u D: 75° + 30° = 105°. Správně je A)."] }); }
put({ n: 42, ...X("uhly", "pravidelny_mnohouhelnik"), ...S2(), image: IMG[42], zadani: "Všechny vnitřní úhly pravidelného šestiúhelníku jsou stejně velké. Kolik stupňů má jeden z nich?", odpoved: `${(4 * 180) / 6}°`, reseni_kroky: ["Součet vnitřních úhlů šestiúhelníku: (6 − 2) · 180° = 720°.", "Jeden úhel: 720° : 6 = 120°."] });

// ── 9 Procenta ──
const s9 = X("slovni_ulohy", "procenta");
put({ n: 43, ...s9, ...ZAC, zadani: "Ondra má v peněžence 250 Kč. Kolik korun je 20 % z této částky?", odpoved: `${0.2 * 250} Kč`, reseni_kroky: ["10 % z 250 Kč je 25 Kč.", "20 % je dvakrát víc: 2 · 25 = 50 Kč."] });
put({ n: 44, ...s9, ...ZAC, zadani: "Batoh stál 600 Kč a zlevnil o 10 %. Kolik korun stojí po slevě?", odpoved: `${600 - 60} Kč`, reseni_kroky: ["Sleva 10 % ze 600 Kč je 60 Kč.", "600 − 60 = 540 Kč."] });
put({ n: 45, ...s9, ...ZAC, zadani: "Vstupenka do kina stála 120 Kč a zdražila o 25 %. Kolik korun stojí teď?", odpoved: `${120 + 30} Kč`, reseni_kroky: ["25 % je čtvrtina: 120 : 4 = 30 Kč.", "120 + 30 = 150 Kč."] });

// ── 10 Poměr, měřítko a úměra ──
put({ n: 46, ...X("slovni_ulohy", "pomer_meritko"), ...ZAC, zadani: "Na mapě v měřítku 1 : 50 000 měří úsek cesty 4 cm. Kolik kilometrů je to ve skutečnosti?", odpoved: `${(4 * 50000) / 100000} km`, reseni_kroky: ["Ve skutečnosti je to 4 · 50 000 = 200 000 cm.", "200 000 cm = 2 000 m = 2 km."] });
put({ n: 47, ...X("slovni_ulohy", "pomer_meritko"), ...ZAC, zadani: "Rozděl 60 jablek v poměru 2 : 3. Kolik jablek bude v menší části?", odpoved: `${(60 / 5) * 2}`, reseni_kroky: ["Celkem je 2 + 3 = 5 dílů, jeden díl je 60 : 5 = 12 jablek.", "Menší část má 2 díly: 2 · 12 = 24 jablek."] });
put({ n: 48, ...X("slovni_ulohy", "umera"), ...ZAC, zadani: "Tři stejné sešity stojí 90 Kč. Kolik korun stojí 5 takových sešitů?", odpoved: `${(90 / 3) * 5} Kč`, reseni_kroky: ["Jeden sešit stojí 90 : 3 = 30 Kč.", "Pět sešitů stojí 5 · 30 = 150 Kč."] });

// ── 11 Pohyb ──
const s11 = X("slovni_ulohy", "pohyb");
put({ n: 49, ...s11, ...ZAC, zadani: "Cyklista jede 3 hodiny stálou rychlostí 18 km/h. Kolik kilometrů ujede?", odpoved: `${18 * 3} km`, reseni_kroky: ["Dráha = rychlost · čas.", "18 · 3 = 54 km."] });
put({ n: 50, ...s11, ...ZAC, zadani: "Vlak ujel 120 km stálou rychlostí 60 km/h. Kolik hodin jel?", odpoved: `${120 / 60} h`, reseni_kroky: ["Čas = dráha : rychlost.", "120 : 60 = 2 h."] });
put({ n: 51, ...s11, ...ZAC, zadani: "Běžec uběhl 12 km za 2 hodiny. Jakou měl průměrnou rychlost?", odpoved: `${12 / 2} km/h`, reseni_kroky: ["Rychlost = dráha : čas.", "12 : 2 = 6 km/h."] });

// ── 12 Společná práce ──
const s12 = X("slovni_ulohy", "spolecna_prace");
put({ n: 52, ...s12, ...ZAC, zadani: "Jeden malíř vymaluje pokoj za 6 hodin. Za kolik hodin vymalují stejný pokoj dva stejně rychlí malíři?", odpoved: `${6 / 2} h`, reseni_kroky: ["Dva stejně rychlí malíři pracují dvakrát rychleji.", "Čas se zkrátí na polovinu: 6 : 2 = 3 h."] });
put({ n: 53, ...s12, ...ZAC, zadani: "Petr natře plot za 8 hodin. Jakou část plotu natře za 2 hodiny? Zapiš ji zlomkem v základním tvaru.", odpoved: "1/4", reseni_kroky: ["Za 1 hodinu natře 1/8 plotu.", "Za 2 hodiny 2/8 plotu, to je po zkrácení 1/4."] });
put({ n: 54, ...s12, ...ZAC, zadani: "Dva zahradníci společně posekají trávník za 4 hodiny. Kolik stejných trávníků posekají společně za 12 hodin?", odpoved: `${12 / 4}`, reseni_kroky: ["12 hodin je třikrát víc než 4 hodiny.", "Posekají 12 : 4 = 3 trávníky."] });
{ const spolu = 1 / 6 + 1 / 3, zbyva = 1 - spolu, cas = zbyva / (1 / 3); ok("55", Math.abs(cas - 1.5) < 1e-9);
  put({ n: 55, ...s12, ...L3(), ...AE(["1 h", "1,5 h", "2 h", "2,5 h", "3 h"], 1), zadani: "Klára uklidí byt sama za 6 hodin, její bratr Filip sám za 3 hodiny. Hodinu uklízeli spolu, pak Klára odešla. Kolik hodin ještě potřebuje Filip, aby sám dodělal zbytek?", reseni_kroky: ["Za 1 hodinu udělají spolu 1/6 + 1/3 = 1/6 + 2/6 = 1/2 bytu.", "Zbývá 1/2 bytu. Filip udělá za hodinu 1/3 bytu.", "1/2 : 1/3 = 3/2 = 1,5 h. Správně je B)."] }); }
{ const spolu = 1 / 6 + 1 / 3, zbyva = 1 - spolu, cas = 1 + zbyva / (1 / 6); ok("56", Math.abs(cas - 4) < 1e-9);
  put({ n: 56, ...s12, ...L3(), zadani: "První čerpadlo samo napustí nádrž za 6 hodin, druhé samo za 3 hodiny. Zapnou se společně, ale po 1 hodině se druhé porouchá a dál napouští jen první. Za kolik hodin od zapnutí bude nádrž plná?", odpoved: "4 h", reseni_kroky: ["Za první hodinu napustí obě čerpadla 1/6 + 1/3 = 1/6 + 2/6 = 1/2 nádrže.", "Zbývá 1/2 nádrže a první čerpadlo napustí 1/6 nádrže za hodinu: 1/2 : 1/6 = 3 h.", "Celkem 1 + 3 = 4 h."] }); }

// ── 13 Grafy a tabulky ──
const gr = X("grafy_logika", "cteni_grafu"), tb = X("grafy_logika", "tabulka");
put({ n: 57, ...gr, ...ZAC, image: par({ typ: "sloupce", nazev: "Trénink běhu", jednotka: "km", sloupce: [{ label: "Po", hodnota: 4 }, { label: "Út", hodnota: 6 }, { label: "St", hodnota: 8 }, { label: "Čt", hodnota: 6 }] }), zadani: "Graf ukazuje, kolik kilometrů uběhl Lukáš během týdne. Kolik kilometrů uběhl ve středu?", odpoved: "8 km", reseni_kroky: ["Najdeme sloupec St (středa).", "Jeho výška je 8 km."] });
put({ n: 58, ...gr, ...ZAC, image: par({ typ: "kolac", nazev: "Volný čas", casti: [{ label: "sport", procenta: 40 }, { label: "čtení", procenta: 25 }, { label: "hry", procenta: 20 }, { label: "hudba", procenta: 15 }] }), zadani: "Kolik procent volného času tvoří podle grafu čtení?", odpoved: "25 %", reseni_kroky: ["Najdeme výseč „čtení“.", "Má 25 %."] });
put({ n: 59, ...tb, ...ZAC, image: { kind: "tabulka", nazev: "Sklizeň jablek (ks)", hlavicka: ["Den", "Počet jablek"], radky: [["Středa", 15], ["Čtvrtek", 22], ["Pátek", 18], ["Sobota", 25]] }, zadani: "Kolik jablek sklidili podle tabulky v pátek?", odpoved: "18", reseni_kroky: ["Najdeme řádek Pátek.", "Je v něm 18 jablek."] });
put({ n: 60, ...gr, ...L1, image: par({ typ: "kolac", nazev: "Oblíbená aktivita", casti: [{ label: "sport", procenta: 35 }, { label: "hudba", procenta: 25 }, { label: "výtvarná výchova", procenta: 20 }, { label: "cizí jazyky", procenta: 20 }] }), zadani: "V anketě odpovědělo 200 žáků. Kolik z nich podle grafu zvolilo sport?", odpoved: `${0.35 * 200}`, reseni_kroky: ["Sport zvolilo 35 % žáků.", "35 % z 200 je 0,35 · 200 = 70 žáků."] });
{ const j = 65 + 70 + 60, s = 25 + 30 + 20; ok("61", j - s === 120);
  put({ n: 61, ...tb, ...L1, image: { kind: "tabulka", nazev: "Evina útrata (Kč)", hlavicka: ["Den", "Jídelna", "Svačina"], radky: [["Pondělí", 65, 25], ["Úterý", 70, 30], ["Středa", 60, 20]] }, zadani: "O kolik korun víc utratila Eva za tyto tři dny v jídelně než za svačiny?", odpoved: `${j - s} Kč`, reseni_kroky: ["Jídelna celkem: 65 + 70 + 60 = 195 Kč.", "Svačiny celkem: 25 + 30 + 20 = 75 Kč.", "Rozdíl: 195 − 75 = 120 Kč."] }); }
ok("62", ((100 - 15 - 45) / 100) * 400 === 160);
put({ n: 62, ...gr, ...L3(), image: par({ typ: "kolac", nazev: "Výsledky kvízu", casti: [{ label: "80–100 bodů", procenta: 15 }, { label: "60–79 bodů", procenta: 45 }, { label: "méně než 60 bodů", procenta: 40, skryta: true }] }), ...AE(["60", "160", "180", "240", "40"], 1), zadani: "Ve školním kvízu odpovídalo 400 žáků. Kolik z nich získalo podle grafu méně než 60 bodů?", reseni_kroky: ["Na skupinu „méně než 60 bodů“ zbývá 100 % − 15 % − 45 % = 40 %.", "40 % ze 400 je 0,4 · 400 = 160 žáků.", "Správně je B)."] });
ok("63", 240 - (30 + 45 + 55 + 50) === 60);
put({ n: 63, ...gr, ...L3(), image: par({ typ: "sloupce", nazev: "Prodej lístků na ples", jednotka: "ks", sloupce: [{ label: "Po", hodnota: 30 }, { label: "Út", hodnota: 45 }, { label: "St", hodnota: 55 }, { label: "Čt", hodnota: 50 }, { label: "Pá", hodnota: 60, skryta: true }] }), zadani: "Graf ukazuje, kolik lístků na školní ples se prodalo v jednotlivých dnech. Celkem se prodalo 240 lístků. Kolik lístků se prodalo v pátek?", odpoved: "60", reseni_kroky: ["Pondělí až čtvrtek: 30 + 45 + 55 + 50 = 180 lístků.", "Na pátek zbývá 240 − 180 = 60 lístků."] });

// ── Kontroly a zápis ──
ok("63 úloh", U.length === 63 && new Set(U.map((u) => u.n)).size === 63);
for (const u of U) {
  ok(`${u.n} odpověď`, typeof u.odpoved === "string" && u.odpoved.length > 0 && !/NaN|undefined/.test(u.odpoved));
  if (u.moznosti) ok(`${u.n} možnosti`, u.moznosti.length >= 2 && new Set(u.moznosti).size === u.moznosti.length && u.moznosti[u.spravna] === u.odpoved);
}
const ex = U.sort((a, b) => a.n - b.n).map((u) => {
  const e = { id: `G06_${String(u.n).padStart(2, "0")}`, tema: u.tema, podtema: u.podtema, obtiznost: u.obtiznost };
  if (u.zaklad) e.zaklad = true;
  if (u.dovednost) e.dovednost = u.dovednost;
  if (u.image) e.image = u.image;
  if (u.moznosti) { e.moznosti = u.moznosti; e.spravna = u.spravna; }
  Object.assign(e, { zadani: u.zadani, odpoved: u.odpoved, reseni_kroky: u.reseni_kroky, cas_sekund: u.cas_sekund, sm2_interval: 1 });
  return e;
});
const lv = (n, z) => ex.filter((e) => e.obtiznost === n && !!e.zaklad === z).length;
console.log(`úloh ${ex.length}: Začínám ${lv(1, true)}, Lehká ${lv(1, false)}, Střední ${lv(2, false)}, Těžká ${lv(3, false)}; A–E ${ex.filter((e) => e.moznosti).length}; obrázky ${ex.filter((e) => e.image).length} | chyb: ${fail}`);
if (fail) process.exit(1);
const DB = "src/data/databaze.json";
const surovy = fs.readFileSync(DB, "utf8");
const db = JSON.parse(surovy);
db.examples = [...db.examples.filter((e) => !e.id.startsWith("G06_")), ...ex];
let out = JSON.stringify(db, null, 2);
if (surovy.includes("\r\n")) out = out.replace(/\n/g, "\r\n");
if (!surovy.endsWith("\n")) out = out.trimEnd();
fs.writeFileSync(DB, out);
console.log("zapsáno do", DB);
