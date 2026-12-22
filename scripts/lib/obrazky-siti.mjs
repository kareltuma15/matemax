// Obrázky ze čtverečků (řady obrazců) a z krychliček (tělesa). Stejný model se kreslí i počítá.
import { NAVY, f, text, svgWrap } from "./svg.mjs";
import fs from "node:fs";
export const TMAVA = "#2E6DA4", SVETLA = "#EAF3FC";
export function zapisSvg(slozka, jmeno, w, h, telo, alt) {
  fs.mkdirSync(`public/obrazky/${slozka}`, { recursive: true });
  fs.writeFileSync(`public/obrazky/${slozka}/${jmeno}.svg`, svgWrap(f(w), f(h), `  <rect width="${f(w)}" height="${f(h)}" fill="#ffffff"/>\n${telo}`, alt));
  return { kind: "static", url: `/obrazky/${slozka}/${jmeno}.svg`, width: Math.round(w), height: Math.round(h), alt };
}
/** Řada obrazců vedle sebe. obrazce = [[{x,y,b?}]…], b = tmavý. tvar "ctverec" | "kruh". */
export function radaObrazcu(slozka, jmeno, obrazce, alt, { c = 20, tvar = "ctverec", popisky } = {}) {
  const mez = 26, box = obrazce.map((o) => ({ x0: Math.min(...o.map((q) => q.x)), x1: Math.max(...o.map((q) => q.x)) + 1, y0: Math.min(...o.map((q) => q.y)), y1: Math.max(...o.map((q) => q.y)) + 1 }));
  const sir = box.map((b) => Math.max((b.x1 - b.x0) * c, 62)), vys = Math.max(...box.map((b) => (b.y1 - b.y0) * c));
  let x = 12, t = "";
  obrazce.forEach((o, i) => {
    const b = box[i], ox = x + (sir[i] - (b.x1 - b.x0) * c) / 2, oy = 12 + vys - (b.y1 - b.y0) * c;
    for (const q of o) {
      const X = ox + (q.x - b.x0) * c, Y = oy + (q.y - b.y0) * c, fill = q.b ? TMAVA : SVETLA;
      t += tvar === "kruh" ? `  <circle cx="${f(X + c / 2)}" cy="${f(Y + c / 2)}" r="${f(c * 0.4)}" fill="${fill}" stroke="${NAVY}" stroke-width="1.4"/>\n` : `  <rect x="${f(X)}" y="${f(Y)}" width="${c}" height="${c}" fill="${fill}" stroke="${NAVY}" stroke-width="1.4"/>\n`;
    }
    t += text(x + sir[i] / 2, 12 + vys + 18, popisky?.[i] ?? `${i + 1}. obrazec`, { size: 12, fill: NAVY }) + "\n";
    x += sir[i] + mez;
  });
  return zapisSvg(slozka, jmeno, x - mez + 12, vys + 40, t.trimEnd(), alt);
}
/** Těleso z krychliček: kvadry [x, y, z, šířka, hloubka, výška] (y dozadu, z nahoru), vyrez = kvádry, které se odeberou. */
export function teleso(kvadry, vyrez = []) {
  const V = new Set(), projdi = (kv, fn) => { for (const [x, y, z, a, b, c] of kv) for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 0; k < c; k++) fn(`${x + i},${y + j},${z + k}`); };
  projdi(kvadry, (s) => V.add(s)); projdi(vyrez, (s) => V.delete(s));
  const je = (x, y, z) => V.has(`${x},${y},${z}`), kr = [...V].map((s) => s.split(",").map(Number));
  let povrch = 0;
  for (const [x, y, z] of kr) for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (!je(x + a, y + b, z + c)) povrch++;
  return { objem: V.size, povrch, kr, je };
}
/** Nakreslí těleso v kosém promítání. mrizka = ukázat hrany krychliček. koty = [[bodA, bodB, text, dx, dy]] v souřadnicích krychliček. */
export function kresliTeleso(slozka, jmeno, T, alt, { c = 24, hl = 0.5, mrizka = false, koty = [] } = {}) {
  const P = (x, y, z) => [x * c + y * c * hl * 0.85, -z * c - y * c * hl * 0.6];
  const { kr, je } = T, B = [];
  let t = "";
  const cara = (a, b) => { t += `  <line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${NAVY}" stroke-width="${mrizka ? 1.3 : 1.7}" stroke-linecap="round"/>\n`; };
  const stena = (body, barva, sousedi) => {
    const q = body.map((b) => P(...b)); B.push(...q);
    t += `  <polygon points="${q.map((r) => `${f(r[0])},${f(r[1])}`).join(" ")}" fill="${barva}" stroke="${barva}" stroke-width="0.6"/>\n`;
    sousedi.forEach((pokracuje, i) => { if (mrizka || !pokracuje) cara(q[i], q[(i + 1) % 4]); });
  };
  const serazene = [...kr].sort((a, b) => b[1] - a[1] || a[2] - b[2] || a[0] - b[0]);
  for (const [x, y, z] of serazene) {
    const horni = (i, j) => je(i, j, z) && !je(i, j, z + 1), predni = (i, k) => je(i, y, k) && !je(i, y - 1, k), prava = (j, k) => je(x, j, k) && !je(x + 1, j, k);
    if (horni(x, y)) stena([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], "#F4F9FE", [horni(x, y - 1), horni(x + 1, y), horni(x, y + 1), horni(x - 1, y)]);
    if (prava(y, z)) stena([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]], "#A9CBEA", [prava(y, z - 1), prava(y + 1, z), prava(y, z + 1), prava(y - 1, z)]);
    if (predni(x, z)) stena([[x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1]], "#CFE3F7", [predni(x, z - 1), predni(x + 1, z), predni(x, z + 1), predni(x - 1, z)]);
  }
  for (const [a, b, s, dx, dy] of koty) { const p = P(...a), q = P(...b), X = (p[0] + q[0]) / 2 + dx, Y = (p[1] + q[1]) / 2 + dy, w = s.length * 7.4; t += text(X, Y, s, { size: 13, fill: NAVY, anchor: "middle" }) + "\n"; B.push([X - w / 2, Y - 12], [X + w / 2, Y + 5]); }
  const x0 = Math.min(...B.map((b) => b[0])) - 10, x1 = Math.max(...B.map((b) => b[0])) + 10, y0 = Math.min(...B.map((b) => b[1])) - 10, y1 = Math.max(...B.map((b) => b[1])) + 10;
  return zapisSvg(slozka, jmeno, x1 - x0, y1 - y0, `  <g transform="translate(${f(-x0)} ${f(-y0)})">\n${t}  </g>`, alt);
}
/** Trojboký hranol ležící na boční stěně: podstava = trojúhelník vpředu (body v cm), hloubka v cm. */
export function kresliHranol(slozka, jmeno, troj, hloubka, alt, koty, { c = 24, hl = 0.45 } = {}) {
  const P = ([x, z], y = 0) => [x * c + y * c * hl * 0.85, -z * c - y * c * hl * 0.6], [a, b, v] = troj, B = [];
  const pol = (body, barva) => { B.push(...body); return `  <polygon points="${body.map((r) => `${f(r[0])},${f(r[1])}`).join(" ")}" fill="${barva}" stroke="${NAVY}" stroke-width="1.7" stroke-linejoin="round"/>\n`; };
  let t = pol([P(b), P(b, hloubka), P(v, hloubka), P(v)], "#A9CBEA") + pol([P(a), P(b), P(v)], "#CFE3F7");
  const skryte = [[P(a), P(a, hloubka)], [P(a, hloubka), P(b, hloubka)], [P(a, hloubka), P(v, hloubka)]];
  for (const [p, q] of skryte) t += `  <line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}" stroke="${NAVY}" stroke-width="1.1" stroke-dasharray="4 4"/>\n`;
  for (const [p, q, s, dx, dy] of koty) { const u = P(p[0], p[1]), w = P(q[0], q[1]), X = (u[0] + w[0]) / 2 + dx, Y = (u[1] + w[1]) / 2 + dy; t += text(X, Y, s, { size: 13, fill: NAVY }) + "\n"; B.push([X - s.length * 3.7, Y - 12], [X + s.length * 3.7, Y + 5]); }
  const x0 = Math.min(...B.map((r) => r[0])) - 10, x1 = Math.max(...B.map((r) => r[0])) + 10, y0 = Math.min(...B.map((r) => r[1])) - 10, y1 = Math.max(...B.map((r) => r[1])) + 10;
  return zapisSvg(slozka, jmeno, x1 - x0, y1 - y0, `  <g transform="translate(${f(-x0)} ${f(-y0)})">\n${t}  </g>`, alt);
}
