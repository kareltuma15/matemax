// Obrázky k várce na typy ze skutečných testů: řetězec a čtverec šipek, graf s více sloupci, proužky, trojúhelník z teček, tabulka s čísly.
import { NAVY, BLUE, f, line, pis, rect, SVETLA, TMAVA } from "../varka-5-2027-01/spolecne.mjs";
import { svg } from "../varka-5c-2027-01/kresleni.mjs";
import { kresliTeleso } from "../lib/obrazky-siti.mjs";
const ORANZ = "#E39A2D";
const uzel = (x, y, s, r = 19) => [`  <circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${s === "" ? "#ffffff" : SVETLA}" stroke="${NAVY}" stroke-width="1.8"/>`, ...(s === "" ? [] : [pis(x, y + 5, s, { size: 15 })])];
const sipka = (x1, y1, x2, y2, s, dx, dy, r = 19) => { const d = Math.hypot(x2 - x1, y2 - y1), u = [(x2 - x1) / d, (y2 - y1) / d], a = [x1 + u[0] * (r + 2), y1 + u[1] * (r + 2)], b = [x2 - u[0] * (r + 3), y2 - u[1] * (r + 3)], n = [-u[1], u[0]], c = [b[0] - u[0] * 8, b[1] - u[1] * 8];
  return [line(...a, ...c, { w: 1.8 }), `  <path d="M${f(b[0])} ${f(b[1])} L${f(c[0] + n[0] * 4.5)} ${f(c[1] + n[1] * 4.5)} L${f(c[0] - n[0] * 4.5)} ${f(c[1] - n[1] * 4.5)} Z" fill="${NAVY}"/>`, pis((x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy, s, { fill: BLUE, size: 14 })]; };
/** Řetězce pod sebou: každý = [nadpis, uzly, operace]. */
export const retezce = (S, id, rady, alt, x) => { const H = 62, nad = rady.length > 1; return svg(S, id, 300, rady.length * (H + (nad ? 18 : 0)) + 6, rady.flatMap(([nazev, u, o], k) => { const y = k * (H + (nad ? 18 : 0)) + (nad ? 56 : 38), c = (300 - 46) / (u.length - 1), X = (i) => 23 + i * c;
  return [...(nad ? [pis(8, y - 38, nazev, { size: 13, anchor: "start", fill: BLUE })] : []), ...u.flatMap((s, i) => uzel(X(i), y, s)), ...o.flatMap((s, i) => sipka(X(i), y, X(i + 1), y, s, -1, -9))]; }), alt, x); };
/** Čtverec: vlevo nahoře, vpravo nahoře, vlevo dole, vpravo dole; operace nahoře, vlevo, vpravo, dole. */
export const ctverec = (S, id, [a, b, c, d], [n, l, p, o], alt, x) => svg(S, id, 240, 176, [...uzel(62, 32, a), ...uzel(178, 32, b), ...uzel(62, 138, c), ...uzel(178, 138, d), ...sipka(62, 32, 178, 32, n, 0, -9), ...sipka(62, 32, 62, 138, l, -26, 5), ...sipka(178, 32, 178, 138, p, 28, 5), ...sipka(62, 138, 178, 138, o, 0, -9)], alt, x);
/** Sloupcový graf. rady = [[název, hodnoty]], null = údaj chybí (otazník). Osa je popsaná po kroku. */
export const graf = (S, id, kat, rady, krok, max, popisOsy, alt, x, popis = krok) => {
  const L = 40, W = 250, y0 = 190, H = 140, Y = (v) => y0 - (v / max) * H, g = W / kat.length, w = Math.min(24, (g - 12) / rady.length), B = [TMAVA, ORANZ];
  for (const [, h] of rady) for (const v of h) if (v !== null && (v > max || v < 0)) S.zle(id, "sloupec mimo graf");
  const t = [pis(6, 16, popisOsy, { size: 13, anchor: "start" })];
  for (let v = 0; v <= max; v += krok) t.push(line(L, Y(v), L + W, Y(v), { stroke: v ? "#C9D3E0" : NAVY, w: v ? 1 : 1.8 }), v % popis ? "" : pis(L - 6, Y(v) + 4, String(v), { size: 12, anchor: "end" }));
  kat.forEach((k, i) => { const X = L + i * g + (g - w * rady.length) / 2; rady.forEach(([, h], j) => { t.push(h[i] === null ? pis(X + j * w + w / 2, y0 - 8, "?", { size: 16, fill: BLUE }) : h[i] ? rect(X + j * w, Y(h[i]), w, y0 - Y(h[i]), B[j], 1) : ""); }); t.push(pis(L + i * g + g / 2, y0 + 17, k, { size: 12 })); });
  if (rady.length > 1) rady.forEach(([n], j) => t.push(rect(L + j * 125, 220, 12, 12, B[j], 1), pis(L + 17 + j * 125, 231, n, { size: 13, anchor: "start" })));
  return svg(S, id, 296, rady.length > 1 ? 240 : 216, t.filter(Boolean), alt, x);
};
/** Trojúhelník z teček s n tečkami na straně. */
export const tecky = (S, id, n, alt, x) => { const c = 30, v = c * 0.866, W = (n - 1) * c + 40, t = []; for (let r = 0; r < n; r++) for (let i = 0; i <= r; i++) t.push(`  <circle cx="${f(W / 2 - (r * c) / 2 + i * c)}" cy="${f(18 + r * v)}" r="7" fill="${TMAVA}" stroke="${NAVY}" stroke-width="1.2"/>`); return svg(S, id, W, (n - 1) * v + 36, t, alt, x); };
/** Páska s proužky [délka, popis, barva], měřítko m bodů na cm. */
export const paska = (S, id, prouzky, m, alt, x) => { let X = 8; return svg(S, id, 300, 74, [...prouzky.flatMap(([d, s, b]) => { const w = Math.min(d * m, 292 - X), r = [rect(X, 20, w, 26, b ? TMAVA : "#F7D774", 1.5), ...(s ? [pis(X + w / 2, 64, s, { size: 13 })] : [])]; X += w; return r; }), pis(8, 13, "volný konec", { size: 12, anchor: "start", fill: BLUE })], alt, x); };
/** Mřížka čísel; pole = řádky textů, sede = "r,s" polí podbarvených, "?" zvýrazněně. */
export const tabulka = (S, id, pole, sede, alt, x, c = 44) => svg(S, id, pole[0].length * c + 16, pole.length * c + 16, pole.flatMap((r, j) => r.flatMap((s, i) => s === null ? [] : [rect(8 + i * c, 8 + j * c, c, c, sede.includes(`${j},${i}`) ? "#D5DEE9" : "#ffffff", 1.5), ...(s === "" ? [] : [pis(8 + i * c + c / 2, 8 + j * c + c / 2 + 6, s, { size: 17, fill: s === "?" ? BLUE : NAVY })])])), alt, x);
export const kostky = (S, id, T, alt, x, c = 34) => { const image = kresliTeleso("chybi5", id.toLowerCase().replace(/_/g, "-"), T, alt, { c, mrizka: true }); if (image.width > 300) S.zle(id, "široký obrázek"); return { image, ...x }; };
