// Obrázky k úlohám z 2. testu nanečisto, kreslené ze souřadnic. Používá scripts/build-test2-nanecisto.mjs.
import fs from "node:fs";

let chyb = 0;
const ok = (n, p) => { if (!p) { chyb++; console.log("CHYBA obrázku:", n); } };
export const obrazekChyby = () => chyb;
export const rad = (u) => (u * Math.PI) / 180;
const bl = (a, b) => Math.abs(a - b) < 1e-6;
const r2 = (x) => Math.round(x * 100) / 100;
const vzd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const DIR = "public/obrazky/test2";
fs.mkdirSync(DIR, { recursive: true });
const N = "#0D1B3E", M = "#2F6EA5", S = "#E2E8F0";
const svg = (soubor, w, h, alt, telo) => {
  fs.writeFileSync(`${DIR}/${soubor}`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">\n  <title>${alt}</title>\n  <rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>\n  ${telo.join("\n  ")}\n</svg>\n`);
  return { kind: "static", url: `/obrazky/test2/${soubor}`, width: w, height: h, alt };
};
const cara = (a, b, o = {}) => `<line x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}" stroke="${o.c ?? N}" stroke-width="${o.w ?? 1.8}"${o.d ? ' stroke-dasharray="5 4"' : ""}/>`;
const mnoho = (p, o = {}) => `<polygon points="${p.map((b) => b.map(r2).join(",")).join(" ")}" fill="${o.f ?? "none"}" stroke="${N}" stroke-width="1.8" stroke-linejoin="round"${o.d ? ' stroke-dasharray="6 4"' : ""}/>`;
const obd = (x, y, w, h, f = "#ffffff", sw = 1.5) => `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="${f}" stroke="${N}" stroke-width="${sw}"/>`;
const txt = (x, y, t, o = {}) => `<text x="${r2(x)}" y="${r2(y)}" font-size="${o.s ?? 13}" font-weight="${o.b ?? 600}"${o.i ? ' font-style="italic"' : ""} fill="${o.c ?? N}" text-anchor="${o.a ?? "middle"}"${o.u ? ` transform="rotate(${r2(o.u)} ${r2(x)} ${r2(y)})"` : ""}>${t}</text>`;
/** Oblouk úhlu, stupně od osy x, osa y míří dolů. */
const oblouk = (v, r, u1, u2) => {
  const b = (u) => [v[0] + r * Math.cos(rad(u)), v[1] + r * Math.sin(rad(u))].map(r2).join(" ");
  return `<path d="M ${b(u1)} A ${r} ${r} 0 0 ${u2 > u1 ? 1 : 0} ${b(u2)}" fill="none" stroke="${N}" stroke-width="1.5"/>`;
};

// ── kruh s vepsaným obdélníkem: průměr 20 cm, strany 16 a 12 cm ──
const K = [115, 112], mer = 10; // px na cm
const roh = [[8, 6], [-8, 6], [-8, -6], [8, -6]].map(([x, y]) => [K[0] + x * mer, K[1] + y * mer]);
for (const b of roh) ok("rohy obdélníku na kružnici", bl(vzd(b, K), 10 * mer));
const sklon = (Math.atan2(6, 8) * 180) / Math.PI;
const kruh = svg("kruh-obdelnik.svg", 230, 224, "Kruh o průměru 20 cm, v něm čárkovaně obdélník s vrcholy na hranici kruhu, kratší strana obdélníku měří 12 cm", [
  `<circle cx="${K[0]}" cy="${K[1]}" r="${10 * mer}" fill="${S}" stroke="${N}" stroke-width="2"/>`,
  mnoho(roh, { f: "#ffffff", d: 1 }), cara(roh[1], roh[3], { c: M, w: 1.6 }),
  `<circle cx="${K[0]}" cy="${K[1]}" r="2.6" fill="${N}"/>`, txt(K[0] + 8, K[1] + 18, "S", { i: 1 }),
  txt(K[0] - 34, K[1] + 18, "20 cm", { c: M, u: -sklon }), txt(roh[0][0] - 6, K[1] + 14, "12 cm", { a: "end" }),
]);

// ── obdélník KLMN s osami úhlů: u K 40°, u Y 76°, u L 64° ──
const vy = 150, uK = 40, uL = 64, dole = 190;
const sir = vy / Math.tan(rad(uK)) + vy / Math.tan(rad(uL));
const k0 = [30, dole], l0 = [30 + sir, dole], y0 = [30 + vy / Math.tan(rad(uK)), dole - vy], n0 = [30, dole - vy], m0 = [30 + sir, dole - vy];
const smer1 = 180 - uK - (180 - uK - uL) / 2; // osa úhlu KYL míří dolů
const naO1 = (t) => [y0[0] + t * Math.cos(rad(smer1)), y0[1] + t * Math.sin(rad(smer1))];
const naO2 = (t) => [k0[0] + t * Math.cos(rad(uK / 2)), k0[1] - t * Math.sin(rad(uK / 2))];
const uhelV = (v, a, b) => { const u = [a[0] - v[0], a[1] - v[1]], w = [b[0] - v[0], b[1] - v[1]]; return (Math.acos((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w)) * 180) / Math.PI; };
const d1 = [Math.cos(rad(20)), -Math.sin(rad(20))], d2 = [Math.cos(rad(smer1)), Math.sin(rad(smer1))];
const P = naO2(((y0[0] - k0[0]) * d2[1] - (y0[1] - k0[1]) * d2[0]) / (d1[0] * d2[1] - d1[1] * d2[0]));
ok("osa o1 půlí úhel KYL", bl(uhelV(y0, k0, naO1(50)), 38) && bl(uhelV(y0, l0, naO1(50)), 38));
ok("mezi osami je 58°", bl(uhelV(P, k0, naO1(400)), 58));
ok("alfa je 26°", bl(uhelV(l0, y0, m0), 26));
const uhel = svg("obdelnik-osy.svg", 340, 230, "Obdélník KLMN, bod Y na straně MN, čárkovaně osa o1 úhlu KYL a osa o2 úhlu LKY. U vrcholu K je vyznačeno 20°, mezi osami 58°, u vrcholu L mezi LY a LM úhel α", [
  mnoho([k0, l0, m0, n0]), cara(k0, y0, { w: 2.2 }), cara(y0, l0, { w: 2.2 }),
  cara(naO1(-14), naO1(168), { d: 1, w: 1.4 }), cara(naO2(-14), naO2(sir + 42), { d: 1, w: 1.4 }),
  oblouk(k0, 40, -20, -40), txt(k0[0] + 52, k0[1] - 26, "20°", { s: 12 }),
  oblouk(P, 22, 160, smer1), txt(P[0] - 26, P[1] + 30, "58°", { s: 12 }),
  oblouk(l0, 30, -116, -90), txt(l0[0] - 9, l0[1] - 38, "α", { s: 15 }),
  txt(k0[0] - 10, k0[1] + 18, "K", { i: 1 }), txt(l0[0] + 10, l0[1] + 16, "L", { i: 1 }), txt(m0[0] + 12, m0[1] - 4, "M", { i: 1 }), txt(n0[0] - 12, n0[1] - 4, "N", { i: 1 }), txt(y0[0] - 12, y0[1] - 8, "Y", { i: 1 }),
  txt(naO1(168)[0] + 14, naO1(168)[1] + 6, "o₁", { i: 1 }), txt(naO2(sir + 42)[0] - 4, naO2(sir + 42)[1] + 20, "o₂", { i: 1 }),
]);

// ── řada obrazců: n tmavých čtverců 2 × 2 a světlé čtverečky dokola (bez rohů) ──
const c = 14;
const obrazecN = (x, y, n) => {
  const o = []; let svetle = 0;
  const ctv = (i, j) => { o.push(obd(x + i * c, y + j * c, c, c)); svetle++; };
  for (let i = 1; i <= 2 * n; i++) { ctv(i, 0); ctv(i, 3); }
  for (const j of [1, 2]) { ctv(0, j); ctv(2 * n + 1, j); }
  for (let t = 0; t < n; t++) o.push(obd(x + c + t * 2 * c, y + c, 2 * c, 2 * c, M));
  ok(`obrazec ${n}`, svetle === 4 * n + 4);
  return [...o, txt(x + (n + 1) * c, y + 4 * c + 18, `${n}. obrazec`, { s: 12 })];
};
const rada = svg("rada-obrazcu.svg", 340, 96, "Tři obrazce: 1, 2 a 3 tmavé čtverce, kolem nich 8, 12 a 16 světlých čtverečků", [
  ...obrazecN(10, 10, 1), ...obrazecN(86, 10, 2), ...obrazecN(190, 10, 3), txt(322, 44, "…", { s: 18 }),
]);

// ── součtový trojúhelník ──
const pole = (x, y, t, f) => [obd(x, y, 78, 28, f), ...(t ? [txt(x + 39, y + 19, t, { b: 700 })] : [])];
const troj = svg("souctovy-trojuhelnik.svg", 320, 240, "Příklad součtového trojúhelníku: 1, 3, 5, pod nimi 4 a 8, dole 12. Druhý trojúhelník: nahoře 12 a dvě šedá pole, pod nimi dvě prázdná pole, dole 69", [
  txt(43, 18, "Například:", { a: "start", s: 12 }),
  ...pole(43, 26, "1"), ...pole(121, 26, "3"), ...pole(199, 26, "5"), ...pole(82, 54, "1 + 3 = 4"), ...pole(160, 54, "3 + 5 = 8"), ...pole(121, 82, "4 + 8 = 12"),
  txt(43, 136, "Součtový trojúhelník:", { a: "start", s: 12 }),
  ...pole(43, 144, "12"), ...pole(121, 144, "", "#CBD5E1"), ...pole(199, 144, "", "#CBD5E1"), ...pole(82, 172, ""), ...pole(160, 172, ""), ...pole(121, 200, "69"),
]);

// ── obrazec ze 2 čtverců, 2 trojúhelníků a obdélníku (1 cm = 11 px) ──
const otoc = (v, u) => [v[0] * Math.cos(rad(u)) - v[1] * Math.sin(rad(u)), v[0] * Math.sin(rad(u)) + v[1] * Math.cos(rad(u))];
const pr = (a, b) => [a[0] + b[0], a[1] + b[1]], od = (a, b) => [a[0] - b[0], a[1] - b[1]];
const px = 12, dl = otoc([12 * px, 0], -21.8), kr = otoc([0, 4 * px], -21.8);
const p1 = [90, 80], p2 = pr(p1, dl), p3 = pr(p2, kr), p4 = pr(p1, kr);
const t1 = pr(p1, otoc(od(p4, p1), 60)), t2 = pr(p3, otoc(od(p2, p3), 60));
const ctverec = (a, b, u) => { const s = otoc(od(b, a), u); return [a, b, pr(b, s), pr(a, s)]; };
const q1 = ctverec(p1, t1, 90), q2 = ctverec(p3, t2, 90);
for (const [a, b] of [[t1, p4], [t2, p2], [t1, p1], [t2, p3]]) ok("rovnostranné trojúhelníky", bl(vzd(a, b), 4 * px));
ok("obrazec se vejde", [...q1, ...q2, p2, p4, t1, t2].every(([x, y]) => x > 4 && x < 326 && y > 4 && y < 146));
const obrazec = svg("obrazec-ctverce-trojuhelniky.svg", 330, 150, "Obrazec: čtverec, rovnostranný trojúhelník, obdélník, rovnostranný trojúhelník a čtverec, sousední útvary mají společnou stranu", [
  mnoho(q1, { f: "#EEF4FB" }), mnoho([p1, t1, p4], { f: "#FFF4DC" }), mnoho([p1, p2, p3, p4], { f: "#EEF4FB" }), mnoho([p3, t2, p2], { f: "#FFF4DC" }), mnoho(q2, { f: "#EEF4FB" }),
]);

// ── těžítko: pohled shora a zprava ──
const tez = svg("tezitko.svg", 300, 150, "Dva pohledy na těžítko: shora čtverec a v něm šedý kruh, zprava stejný čtverec a v něm šedý obdélník", [
  obd(24, 14, 104, 104, "#ffffff", 2), `<circle cx="76" cy="66" r="37" fill="#94A3B8" stroke="${N}" stroke-width="1.8"/>`, txt(76, 138, "pohled shora", { s: 12 }),
  obd(172, 14, 104, 104, "#ffffff", 2), obd(187, 24, 74, 84, "#94A3B8", 1.8), txt(224, 138, "pohled zprava", { s: 12 }),
]);

// ── graf cest pro vodu ──
export const cest = [5, 4, 2, 3, 4, 2, null, null];
const dny = ["so", "ne", "po", "út", "st", "čt", "pá", "so"];
const gy = (v) => 178 - v * 25;
const graf = svg("tabor-voda.svg", 330, 206, "Sloupcový graf, kolikrát jeli skauti pro vodu: sobota 5, neděle 4, pondělí 2, úterý 3, středa 4, čtvrtek 2, pátek a druhá sobota chybí", [
  txt(176, 16, "Počet cest pro vodu", { b: 700 }),
  ...[0, 1, 2, 3, 4, 5, 6].flatMap((v) => [cara([34, gy(v)], [322, gy(v)], { c: v ? "#CBD5E1" : N, w: v ? 1 : 1.8 }), txt(27, gy(v) + 4, String(v), { s: 11, a: "end" })]),
  ...dny.flatMap((d, i) => [cest[i] === null ? txt(54 + i * 35, 170, "?", { s: 16, b: 700 }) : obd(43 + i * 35, gy(cest[i]), 22, cest[i] * 25, M), txt(54 + i * 35, 196, d, { s: 12 })]),
]);

export const obrazky = { kruh, uhel, rada, troj, obrazec, tez, graf };
