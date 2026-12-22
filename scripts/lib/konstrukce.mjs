// Společné nástroje pro konstrukční úlohy (rýsování v aplikaci) obou tříd. Node ≥ 23.6 (importuje TypeScript geometrii).
// Souřadnice se zadávají v centimetrech, y roste nahoru: p(x, y). Scéna 330×250, 30 px = 1 cm.
// Kontroluje se: nezávislý výpočet cíle, sestrojitelnost (cíl leží v průsečíku čar postupu), poloha v obrázku, odstupy a popisky.
const G = await import("../../src/lib/construct-geom.ts");
export const { dist, intersections } = G;
const W = 330, H = 250, CM = 30, TOL = 4;
export const P = (x, y) => ({ x, y });
export const p = (x, y) => P(x * CM, H - y * CM);
export const add = (a, b) => P(a.x + b.x, a.y + b.y);
export const sub = (a, b) => P(a.x - b.x, a.y - b.y);
export const mul = (a, k) => P(a.x * k, a.y * k);
export const unit = (a) => mul(a, 1 / Math.hypot(a.x, a.y));
export const dot = (a, b) => a.x * b.x + a.y * b.y;
/** Kolmý směr doleva od směru a → b (u vodorovné úsečky zleva doprava míří nahoru). */
export const up = (a, b) => { const u = unit(sub(b, a)); return P(u.y, -u.x); };
export const foot = (q, a, b) => { const d = sub(b, a); return add(a, mul(d, dot(sub(q, a), d) / dot(d, d))); };
export const mid = (a, b) => mul(add(a, b), 0.5);
export const mirror = (q, a, b) => sub(mul(foot(q, a, b), 2), q);
/** Směr o úhel (stupně) proti směru hodinových ručiček od a → b, bod ve vzdálenosti r cm od a. */
export const otoc = (a, b, stupne, r) => { const s = Math.atan2(-(b.y - a.y), b.x - a.x) + (stupne * Math.PI) / 180; return P(a.x + r * CM * Math.cos(s), a.y - r * CM * Math.sin(s)); };
export const cm = (a, b) => dist(a, b) / CM;
export const odPrimky = (q, a, b) => cm(q, foot(q, a, b));
export const je = (a, b) => Math.abs(a - b) < 1e-6;
export const kolme = (a, b, c, d) => Math.abs(dot(unit(sub(b, a)), unit(sub(d, c)))) < 1e-9;
export const rovnob = (a, b, c, d) => { const u = unit(sub(b, a)), v = unit(sub(d, c)); return Math.abs(u.x * v.y - u.y * v.x) < 1e-9; };

const f = (n) => +n.toFixed(2);
const usek = (t) => (a, b, dashed) => ({ t, x1: f(a.x), y1: f(a.y), x2: f(b.x), y2: f(b.y), ...(dashed ? { dashed } : {}) });
export const seg = usek("segment"), line = usek("line"), ray = usek("ray");
export const poly = (...b) => ({ t: "polygon", pts: b.map((q) => [f(q.x), f(q.y)]) });
export const pt = (q, label) => ({ t: "point", x: f(q.x), y: f(q.y), ...(label ? { label } : {}) });
export const circ = (c, r) => ({ t: "circle", cx: f(c.x), cy: f(c.y), r: f(r * CM) });
export const arc = (c, r, around, margin = 24) => { const { a1, a2 } = G.arcThrough(c, r * CM, around, margin); return { t: "arc", cx: f(c.x), cy: f(c.y), r: f(r * CM), a1: +a1.toFixed(1), a2: +a2.toFixed(1) }; };
export const pravy = (v, a, b) => { const u = unit(sub(a, v)), w = unit(sub(b, v)); return { t: "right", x: f(v.x), y: f(v.y), ux: +u.x.toFixed(4), uy: +u.y.toFixed(4), vx: +w.x.toFixed(4), vy: +w.y.toFixed(4) }; };
/** Popisek přímky nebo kružnice (p, k…) u daného místa. */
export const txt = (q, text) => ({ t: "text", x: f(q.x), y: f(q.y), text });
const K = (c, r) => ({ k: "circ", c, r: r * CM }), L = (a, b) => ({ k: "line", a, b });
export const cLL = (a, b, c, d) => intersections(L(a, b), L(c, d))[0];
export const cLC = (a, b, c, r) => intersections(L(a, b), K(c, r));
export const cCC = (c, r, d, s) => intersections(K(c, r), K(d, s));
export const nejvys = (b) => [...b].sort((q, r) => q.y - r.y)[0];
export const nejniz = (b) => [...b].sort((q, r) => r.y - q.y)[0];

const tvar = (e) => (e.t === "circle" || e.t === "arc" ? { k: "circ", c: P(e.cx, e.cy), r: e.r } : e.t === "line" ? L(P(e.x1, e.y1), P(e.x2, e.y2)) : e.t === "ray" ? { k: "ray", a: P(e.x1, e.y1), b: P(e.x2, e.y2) } : e.t === "segment" ? { k: "seg", a: P(e.x1, e.y1), b: P(e.x2, e.y2) } : null);
const hrany = (e) => (e.t === "polygon" ? e.pts.map((q, i) => ({ k: "seg", a: P(...q), b: P(...e.pts[(i + 1) % e.pts.length]) })) : [tvar(e)].filter(Boolean));
const box = (e, dx, dy) => { const w = 9 * (e.label ?? e.text).length; return { x0: e.x + dx, x1: e.x + dx + w, y0: e.y + dy - 11, y1: e.y + dy + 3 }; };
const kryje = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const blizko = (b, s) => { let n = 0; for (const x of [b.x0 + 1, (b.x0 + b.x1) / 2, b.x1 - 1]) for (const y of [b.y0 + 2, (b.y0 + b.y1) / 2, b.y1 - 2]) if (G.distToShape(P(x, y), s) < 5) n++; return n; };
const MISTA = [[7, -7], [-16, -7], [7, 15], [-16, 15], [-4, -11], [-4, 20], [11, 4], [-20, 4], [10, -14], [-19, -14], [10, 22], [-19, 22]];

/** Zkontroluje úlohy a vrátí je ve tvaru databáze. t = {id, podtema, o, zadani, dano, cile, kroky:[[text, kresba]], odpoved, over, r:[cm], testove, dovednost, tema, trida, pomoc:[kresba jen pro kontrolu]} */
export function sestav(tasks, spolecne) {
  let chyb = 0;
  const out = tasks.map((t) => {
    const ok = (co, podm, info = "") => { if (!podm) { chyb++; console.log("CHYBA", t.id, co, info); } };
    const all = [...t.dano, ...t.kroky.flatMap(([, d]) => d ?? [])];
    const shapes = all.flatMap(hrany), body = all.filter((e) => e.t === "point"), hotove = [];
    for (const e of all.filter((e) => e.t === "text")) { const b = box(e, 0, 0); ok("popisek " + e.text + " mimo", b.x0 >= 0 && b.x1 <= W && b.y0 >= 0 && b.y1 <= H, JSON.stringify(e)); hotove.push(b); }
    for (const e of body.filter((e) => e.label)) {
      let nej = null;
      MISTA.forEach(([dx, dy], i) => {
        const b = box(e, dx, dy);
        if (b.x0 < 1 || b.x1 > W - 1 || b.y0 < 1 || b.y1 > H - 1 || hotove.some((h) => kryje(b, h)) || body.some((q) => kryje(b, { x0: q.x - 4, x1: q.x + 4, y0: q.y - 4, y1: q.y + 4 }))) return;
        const cena = shapes.reduce((s, x) => s + blizko(b, x), 0) + i * 0.05;
        if (!nej || cena < nej.cena) nej = { cena, dx, dy, b };
      });
      ok("není místo pro popisek " + e.label, nej);
      if (nej) { e.dx = nej.dx; e.dy = nej.dy; hotove.push(nej.b); }
    }
    const targets = t.cile.map((q) => P(+q.x.toFixed(3), +q.y.toFixed(3)));
    ok("nezávislý výpočet", t.over(t.cile), JSON.stringify(targets));
    const dane = t.dano.filter((e) => e.t === "point").map((e) => P(e.x, e.y));
    const kand = [...dane, ...G.allIntersections([...all, ...(t.pomoc ?? [])].flatMap(hrany))];
    targets.forEach((q, i) => {
      ok(`cíl ${i} mimo obrázek`, q.x >= 12 && q.x <= W - 12 && q.y >= 12 && q.y <= H - 12, JSON.stringify(q));
      targets.forEach((r, j) => { if (j > i) ok(`cíle ${i}/${j} blízko`, dist(q, r) >= 40); });
      dane.forEach((g) => ok(`cíl ${i} na zadaném bodu`, dist(q, g) > 12));
      ok(`cíl ${i} nejde sestrojit`, kand.some((k) => dist(q, k) < 1.5), JSON.stringify(q));
    });
    for (const e of body) ok("bod mimo obrázek " + (e.label ?? ""), e.x >= 6 && e.x <= W - 6 && e.y >= 6 && e.y <= H - 6, `${e.x},${e.y}`);
    const steps = t.kroky.map(([text, draw]) => ({ text, draw: draw ?? [] }));
    return {
      id: t.id, ...spolecne, podtema: t.podtema, obtiznost: t.o, ...(t.testove ? { dovednost: "testove" } : {}), zadani: t.zadani, odpoved: t.odpoved,
      reseni_kroky: steps.map((s, i) => `${i + 1}. ${s.text}`), cas_sekund: 60 + 60 * t.o, sm2_interval: 1,
      konstrukce_scena: { width: W, height: H, cm: CM, given: t.dano, ...(t.r?.length ? { radii: t.r.map((r) => ({ label: `${String(r).replace(".", ",")} cm`, r: r * CM })) } : {}), targets, tolerance: TOL, steps },
    };
  });
  if (new Set(out.map((e) => e.id)).size !== out.length) { chyb++; console.log("CHYBA id se opakuje"); }
  if (chyb) { console.log(chyb, "chyb, nic nezapisuji"); process.exit(1); }
  console.log(out.length, "konstrukcí v pořádku");
  return out;
}
