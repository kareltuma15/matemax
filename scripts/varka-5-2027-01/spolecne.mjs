// Společné nástroje várky 80 testových úloh pro 5. třídu (leden 2027). Výsledky se přepočítávají nezávisle na postupu.
import { sada } from "../lib/ulohy.mjs";
import { zapisSvg, SVETLA, TMAVA } from "../lib/obrazky-siti.mjs";
import { NAVY, BLUE, f, text, line } from "../lib/svg.mjs";
export { SVETLA, TMAVA, NAVY, BLUE, f, text, line };
export const T = { testove: true }, napovedy = {}, sady = {};
export const okruh = (tema) => (sady[tema] ??= sada(tema, { trida: 5 }));
export const pocet = { kontrol: 0 };
/** Nápověda: kam se dívat, co rozsvítit, Zkus sám (otázka, správně, dvě chybně, ok, chyba). */
export const na = (id, kam, svit, otazka, spravne, spatne, ok, chyba) => { napovedy[id] = { kam, svit, otazka, spravne, spatne, ok, chyba }; };
export const je = (S, id, co, a, b) => { pocet.kontrol++; if (a !== b && !(Math.abs(a - b) < 1e-9)) S.zle(id, `${co}: ${a}, má být ${b}`); };
/** Podmínky zadání smí ze všech celých čísel 0 až max splnit jen uvedené řešení. */
export const jen = (S, id, max, podminka, reseni) => {
  pocet.kontrol++; const r = [], n = reseni.length;
  const zkus = (v) => { if (v.length === n) { if (podminka(...v)) r.push(v); return; } for (let k = 0; k <= max; k++) zkus([...v, k]); };
  zkus([]); if (r.length !== 1 || r[0].join() !== reseni.join()) S.zle(id, "řešení podmínek: " + JSON.stringify(r.slice(0, 5)));
};
/** Hodnota výrazu zapsaného po našem (· : − a mezery v číslech). */
export const hodnota = (s) => Function(`return ${s.replace(/(\d) (?=\d{3})/g, "$1").replace(/·/g, "*").replace(/:/g, "/").replace(/−/g, "-")}`)();
export const cas = (h, m) => { const c = h * 60 + m; return `${Math.floor(c / 60)}:${String(c % 60).padStart(2, "0")}`; };
export const obr = (S, id, w, h, telo, alt) => { if (w > 300) S.zle(id, "široký obrázek " + w); return { image: zapisSvg("testove5", id.toLowerCase().replace(/_/g, "-"), w, h, telo.join("\n"), alt), testove: true }; };
export const rect = (x, y, w, h, fill = SVETLA, sw = 1.8) => `  <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" stroke="${NAVY}" stroke-width="${sw}"/>`;
export const plocha = (b, fill = SVETLA, sw = 1.8) => `  <path d="${b.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join(" ")} Z" fill="${fill}" stroke="${NAVY}" stroke-width="${sw}" stroke-linejoin="round"/>`;
export const pis = (x, y, s, o = {}) => text(x, y, s, { size: 14, fill: NAVY, ...o });
export const obsah = (b) => Math.abs(b.reduce((s, p, i) => { const q = b[(i + 1) % b.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export const obvod = (b) => b.reduce((s, p, i) => { const q = b[(i + 1) % b.length]; return s + Math.hypot(p[0] - q[0], p[1] - q[1]); }, 0);
/** Kóta: čára s koncovými značkami a popiskem. */
export const kota = (x1, y1, x2, y2, s, dx = 0, dy = 0) => { const v = y1 === y2, k = 5; return [line(x1, y1, x2, y2, { stroke: BLUE, w: 1.8 }), v ? line(x1, y1 - k, x1, y1 + k, { stroke: BLUE, w: 1.8 }) : line(x1 - k, y1, x1 + k, y1, { stroke: BLUE, w: 1.8 }), v ? line(x2, y2 - k, x2, y2 + k, { stroke: BLUE, w: 1.8 }) : line(x2 - k, y2, x2 + k, y2, { stroke: BLUE, w: 1.8 }), pis((x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy, s, { fill: BLUE })].join("\n"); };
export const ROZ = "Rozhodni o každém tvrzení, zda je pravdivé.", PRI = "Ke každé otázce přiřaď správný výsledek (A–F).";
