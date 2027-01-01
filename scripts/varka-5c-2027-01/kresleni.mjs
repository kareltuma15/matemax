// Obrázky k várce na chybějící učivo 5. třídy: číselná osa, teploměr, lomená čára, přímky. Vše se kreslí z čísel, ne odhadem.
import { zapisSvg, TMAVA, SVETLA, NAVY, BLUE, f, text, line, pis, rect, plocha } from "./nastroje.mjs";
export const svg = (S, id, w, h, telo, alt, x = {}) => { if (w > 300) S.zle(id, "široký obrázek " + w); return { image: zapisSvg("chybi5", id.toLowerCase().replace(/_/g, "-"), w, h, telo.flat().join("\n"), alt), ...x }; };
const bod = (x, y, r = 5, fill = TMAVA) => `  <circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" stroke="${NAVY}" stroke-width="1.2"/>`;
/** Osa s n dílky. popsane = {pořadí značky: text}, body = {písmeno: pořadí značky}; velke = každá kolikátá značka je delší. */
export const osa = (S, id, n, popsane, body, alt, { velke = 0, x = {} } = {}) => {
  const L = 22, W = 256, c = W / n, y = 52, X = (i) => L + i * c;
  for (const i of [...Object.keys(popsane).map(Number), ...Object.values(body)]) if (i < 0 || i > n) S.zle(id, "značka mimo osu");
  return svg(S, id, 300, 86, [line(6, y, 288, y, { w: 1.8 }), `  <path d="M284 ${y - 5} L294 ${y} L284 ${y + 5} Z" fill="${NAVY}"/>`,
    ...Array.from({ length: n + 1 }, (_, i) => line(X(i), y - (velke && i % velke === 0 ? 10 : 6), X(i), y + (velke && i % velke === 0 ? 10 : 6), { w: 1.5 })),
    ...Object.entries(popsane).map(([i, s]) => pis(X(+i), y + 27, s, { size: 15 })),
    ...Object.entries(body).flatMap(([p, i]) => [bod(X(i), y), pis(X(i), y - 16, p, { size: 16, fill: BLUE })])], alt, x);
};
/** Dva teploměry vedle sebe, stupnice po jednom stupni. */
export const teplomery = (S, id, od, po, mereni, alt, x = {}) => {
  const c = 13, H = (po - od) * c, y0 = 30, Y = (t) => y0 + (po - t) * c, telo = [];
  mereni.forEach(([jmeno, t], k) => { const X = 80 + k * 130;
    telo.push(pis(X, 18, jmeno, { size: 14 }), rect(X - 7, y0 - 4, 14, H + 8, "#ffffff", 1.4), rect(X - 4, Y(t), 8, H + (y0 - Y(t)) + 4, "#C0392B", 0), `  <circle cx="${X}" cy="${y0 + H + 14}" r="12" fill="#C0392B" stroke="${NAVY}" stroke-width="1.4"/>`);
    for (let s = od; s <= po; s++) { telo.push(line(X + 7, Y(s), X + (s % 5 ? 13 : 19), Y(s), { w: 1.2 })); if (s % 5 === 0) telo.push(pis(X + 24, Y(s) + 5, String(s).replace("-", "−"), { size: 13, anchor: "start" })); } });
  return svg(S, id, 290, y0 + H + 34, telo, alt, x);
};
/** Lomená čára z bodů [x, y, písmeno, posun x, posun y] a popisky úseček. */
export const lomena = (S, id, w, h, b, popisky, alt, x = {}) => svg(S, id, w, h, [`  <polyline points="${b.map((p) => `${p[0]},${p[1]}`).join(" ")}" fill="none" stroke="${NAVY}" stroke-width="2.4" stroke-linejoin="round"/>`,
  ...b.map((p) => bod(p[0], p[1], 3.5)), ...b.filter((p) => p[2]).map((p) => pis(p[0] + p[3], p[1] + p[4], p[2], { size: 15 })), ...popisky.map(([X, Y, s]) => pis(X, Y, s, { fill: BLUE, size: 14 }))], alt, x);
export { bod };
