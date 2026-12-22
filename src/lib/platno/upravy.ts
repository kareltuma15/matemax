import type { KrokPlatna, Merit, OtazkaPlatna, RadekPlatna, Scenar, Snimek } from "./typy";
import { jeOperace, oblouk, podklad, rozloz, stredClenu, svg, svorka, text, vyraz, type Clen, type Rozlozeni } from "./kresleni";

/**
 * Úpravy výrazů s písmeny (9. třída, Karel 21. 12. 2026: plátno „všude“): roznásobení šipkami, vzorce (a ± b)², (a − b)(a + b),
 * „každý s každým“, minus před závorkou, sčítání podobných členů, vytýkání a rozklad podle a² − b².
 * Výraz se rozebere na členy; každý krok upraví jeden člen. Scénář vznikne jen tehdy, když výsledek vyjde stejně jako uložená odpověď.
 */

// ── racionální čísla a mnohočleny ─────────────────────────────────────────
type Q = [number, number];
const nsd = (a: number, b: number): number => (b ? nsd(b, a % b) : Math.abs(a));
const q = (n: number, d = 1): Q => { if (d < 0) { n = -n; d = -d; } const g = nsd(n, d) || 1; return [n / g, d / g]; };
const plus = (a: Q, b: Q) => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const krat = (a: Q, b: Q) => q(a[0] * b[0], a[1] * b[1]);
const odm = (n: number) => { const r = Math.round(Math.sqrt(n)); return r * r === n ? r : null; };

interface Mono { k: Q; v: Record<string, number>; id?: string }
const klic = (m: Mono) => Object.keys(m.v).filter((x) => m.v[x]).sort().map((x) => x + m.v[x]).join("");
const stupen = (m: Mono) => Object.values(m.v).reduce((a, b) => a + b, 0);
const monoKrat = (a: Mono, b: Mono): Mono => { const v = { ...a.v }; for (const x in b.v) v[x] = (v[x] ?? 0) + b.v[x]; return { k: krat(a.k, b.k), v }; };
const roznasob = (A: Mono[], B: Mono[]) => A.flatMap((a) => B.map((b) => monoKrat(a, b)));
/** Sečte podobné členy (pořadí podle prvního výskytu), nuly vynechá. */
function secti(ms: Mono[]): Mono[] {
  const m = new Map<string, Mono>();
  for (const x of ms) { const k = klic(x), o = m.get(k); m.set(k, o ? { ...o, k: plus(o.k, x.k) } : { k: x.k, v: { ...x.v } }); }
  return [...m.values()].filter((x) => x.k[0] !== 0);
}
const serad = (ms: Mono[]) => ms.map((m, i) => [m, i] as const).sort((a, b) => stupen(b[0]) - stupen(a[0]) || a[1] - b[1]).map((x) => x[0]);
const stejne = (A: Mono[], B: Mono[]) => { const a = secti(A), b = secti(B); return a.length === b.length && a.every((x) => b.some((y) => klic(y) === klic(x) && y.k[0] === x.k[0] && y.k[1] === x.k[1])); };

// ── zápis ─────────────────────────────────────────────────────────────────
const HORNI: Record<number, string> = { 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶" };
const pismena = (v: Record<string, number>) => Object.keys(v).filter((x) => v[x]).sort().map((x) => x + (v[x] > 1 ? HORNI[v[x]] ?? `^${v[x]}` : "")).join("");
/** Tělo členu bez znaménka; zlomkový koeficient jako zlomek. */
function telo(m: Mono): { t: string; z?: [string, string] } {
  const n = Math.abs(m.k[0]), d = m.k[1], p = pismena(m.v), cit = (n === 1 && p ? "" : String(n)) + p;
  return d === 1 ? { t: cit } : { t: `${cit}/${d}`, z: [cit, String(d)] };
}
const zn = (m: Mono) => (m.k[0] < 0 ? "−" : "+");
const zap = (m: Mono, prvni: boolean) => (prvni ? (m.k[0] < 0 ? "−" : "") + telo(m).t : `${zn(m)} ${telo(m).t}`);
const zapis = (ms: Mono[]) => (ms.length ? ms.map((m, i) => zap(m, i === 0)).join(" ") : "0");
/** Člen jako „a“ do vzorce: záporný nebo složený do závorky, když se umocňuje nebo násobí. */
/** Činitel v součinu „3k · 3k“: do závorky jen záporný nebo zlomek. */
const vSoucinu = (m: Mono) => { const t = zap(m, true); return m.k[0] < 0 || m.k[1] !== 1 ? `(${t})` : t; };
const vZavorce = (m: Mono) => { const t = zap(m, true); return m.k[0] < 0 || (/[a-z]/.test(t) && /\d/.test(t)) || m.k[1] !== 1 ? `(${t})` : t; };

// ── čtení výrazu ──────────────────────────────────────────────────────────
type Uz = { d: "c"; q: Q } | { d: "v"; n: string } | { d: "s"; e: Clenek[] } | { d: "f"; cit: Clenek[]; jm: Clenek[] } | { d: "p"; z: Uz; p: number };
interface Clenek { zn: 1 | -1; f: Uz[] }

function normalizuj(s: string): string {
  return s.replace(/\$/g, "").replace(/\\left|\\right/g, "").replace(/\\mathbin\{([^}]*)\}/g, "$1").replace(/\\cdot|\\times/g, "·")
    .replace(/[−–]/g, "-").replace(/\*/g, "·").replace(/²/g, "^2").replace(/³/g, "^3").replace(/\\[,;! ]/g, " ").replace(/\\[dt]frac/g, "\\frac");
}
function precti(vstup: string): Clenek[] | null {
  const s = normalizuj(vstup).replace(/\s+/g, "");
  if (/\\(?!frac)|[=≠<>]/.test(s)) return null;
  let i = 0;
  const vidi = (c: string) => s[i] === c;
  const blok = (): string | null => {
    if (!vidi("{")) return null;
    let h = 0; const od = i;
    for (; i < s.length; i++) { if (s[i] === "{") h++; if (s[i] === "}" && --h === 0) { i++; return s.slice(od + 1, i - 1); } }
    return null;
  };
  const sub = (t: string) => precti(t);
  function vyrazy(): Clenek[] | null {
    const o: Clenek[] = [];
    let z: 1 | -1 = 1;
    if (vidi("+")) i++; else if (vidi("-")) { z = -1; i++; }
    for (;;) {
      const f = clen();
      if (!f) return null;
      o.push({ zn: z, f });
      if (vidi("+")) { z = 1; i++; } else if (vidi("-")) { z = -1; i++; } else return o;
    }
  }
  function clen(): Uz[] | null {
    const o: Uz[] = [];
    for (;;) {
      if (vidi("·")) { if (!o.length) return null; i++; }
      else if (vidi("/")) {
        i++;
        const m = s.slice(i).match(/^\d+/);
        if (!m || !o.length) return null;
        i += m[0].length; o.push({ d: "c", q: q(1, Number(m[0])) }); continue;
      } else if (o.length && !/[\da-z(\\]/.test(s[i] ?? "")) return o;
      if (i >= s.length) return o.length ? o : null;
      const f = cinitel();
      if (!f) return o.length && !/[\da-z(\\·]/.test(s[i] ?? "") ? o : null;
      o.push(f);
    }
  }
  function cinitel(): Uz | null {
    let z: Uz | null;
    const m = s.slice(i).match(/^\d+/);
    if (m) { i += m[0].length; z = { d: "c", q: q(Number(m[0])) }; }
    else if (/[a-z]/.test(s[i] ?? "")) z = { d: "v", n: s[i++] };
    else if (vidi("(")) {
      i++;
      const e = vyrazy();
      if (!e || !vidi(")")) return null;
      i++; z = { d: "s", e };
    } else if (s.startsWith("\\frac", i)) {
      i += 5;
      const a = blok(), b = blok();
      if (a === null || b === null) return null;
      const cit = sub(a), jm = sub(b);
      if (!cit || !jm) return null;
      z = { d: "f", cit, jm };
    } else return null;
    if (vidi("^")) {
      i++;
      const t = vidi("{") ? blok() : s[i++];
      if (!t || !/^\d$/.test(t)) return null;
      z = { d: "p", z, p: Number(t) };
    }
    return z;
  }
  const e = vyrazy();
  return e && i === s.length ? e : null;
}

/** Celý výraz jako mnohočlen (pro kontrolu odpovědi). */
function rozvin(e: Clenek[]): Mono[] | null {
  let o: Mono[] = [];
  for (const c of e) {
    let t: Mono[] = [{ k: q(c.zn), v: {} }];
    for (const f of c.f) { const p = rozvinUz(f); if (!p) return null; t = roznasob(t, p); }
    o = o.concat(t);
  }
  return secti(o);
}
function rozvinUz(u: Uz): Mono[] | null {
  if (u.d === "c") return [{ k: u.q, v: {} }];
  if (u.d === "v") return [{ k: q(1), v: { [u.n]: 1 } }];
  if (u.d === "s") return rozvin(u.e);
  if (u.d === "f") { const c = rozvin(u.cit), j = rozvin(u.jm); if (!c || !j || j.length !== 1 || klic(j[0])) return null; return c.map((m) => ({ ...m, k: krat(m.k, q(j[0].k[1], j[0].k[0])) })); }
  const z = rozvinUz(u.z);
  if (!z) return null;
  let o: Mono[] = [{ k: q(1), v: {} }];
  for (let k = 0; k < u.p; k++) o = secti(roznasob(o, z));
  return o;
}

// ── členy výrazu pro kroky ────────────────────────────────────────────────
interface Zav { terms: Mono[]; p: number; id: string }
interface Polozka { mult: Mono; raw?: string; rz?: 1 | -1; zl?: boolean; sums: Zav[]; id: string }

function polozky(e: Clenek[], id: () => string): Polozka[] | null {
  const o: Polozka[] = [];
  for (const c of e) {
    let mult: Mono = { k: q(c.zn), v: {} };
    const sums: Zav[] = [], kusy: string[] = [];
    let cisel = 0, zl = false;
    for (const f of c.f) {
      const u = f.d === "p" ? f.z : f, p = f.d === "p" ? f.p : 1;
      if (u.d === "s" && (u.e.length > 1 || u.e[0].f.some((g) => g.d === "s"))) {
        const terms: Mono[] = [];
        for (const t of u.e) { const r = rozvin([t]); if (!r || r.length !== 1) return null; terms.push({ ...r[0], id: id() }); }
        if (p > 2 || terms.length > 3) return null;
        sums.push({ terms, p, id: id() });
        continue;
      }
      if (sums.length) return null; // činitel za závorkou (…)·3 nepodporujeme
      const r = rozvinUz(f);
      if (!r || r.length !== 1) return null;
      mult = monoKrat(mult, r[0]);
      if (u.d === "c" || u.d === "s" || u.d === "f") cisel++;
      if (u.d === "f") zl = true;
      kusy.push(u.d === "v" ? (p > 1 ? u.n + HORNI[p] : u.n) : u.d === "c" ? String(u.q[0]) + (p > 1 ? HORNI[p] : "") : `(${zapis(r)})`);
    }
    const raw = cisel > 1 ? kusy.reduce((a, k, j) => (j === 0 ? k : /^[a-z]/.test(k) && !/^\(/.test(kusy[j - 1]) ? a + k : `${a} · ${k}`), "") : undefined;
    o.push({ mult, ...(raw ? { raw, rz: c.zn } : {}), ...(zl && !raw ? { zl } : {}), sums, id: id() });
  }
  return o;
}
const jednicka = (m: Mono) => Math.abs(m.k[0]) === 1 && m.k[1] === 1 && !klic(m);

/** Tokeny pro plátno. */
function tokeny(ps: Polozka[]): Clen[] {
  const o: Clen[] = [];
  ps.forEach((p, i) => {
    // nerozpočítaný člen „− 2x · (−1/2) · x“ ukazuje znaménko ze zadání
    const neg = p.raw ? p.rz === -1 : p.mult.k[0] < 0;
    if (i > 0) o.push({ t: neg ? "−" : "+", id: `${p.id}s` });
    const absM: Mono = { ...p.mult, k: [Math.abs(p.mult.k[0]), p.mult.k[1]] };
    if (p.sums.length && jednicka(p.mult) && !p.raw) { if (i === 0 && neg) o.push({ t: "−", id: `${p.id}s` }); }
    else {
      const pre = i === 0 && neg ? "−" : "", b = telo(absM);
      if (p.raw) o.push({ t: pre + p.raw.replace(/^-/, "−"), id: `${p.id}m` });
      else o.push({ t: pre + b.t, id: `${p.id}m`, ...(b.z ? { z: [pre + b.z[0], b.z[1]] as [string, string] } : {}) });
    }
    for (const z of p.sums) {
      o.push({ t: "(", id: `${z.id}(` });
      z.terms.forEach((m, j) => {
        const b = telo(m);
        if (j > 0) o.push({ t: zn(m), id: `${m.id}s` });
        const pre = j === 0 && m.k[0] < 0 ? "−" : "";
        o.push({ t: pre + b.t, id: m.id!, ...(b.z ? { z: [pre + b.z[0], b.z[1]] as [string, string] } : {}) });
      });
      o.push({ t: z.p === 2 ? ")²" : ")", id: `${z.id})` });
    }
  });
  return o;
}
const radekText = (t: Clen[]) => t.map((c, i) => (jeOperace(c.t) ? (i === 0 ? c.t : ` ${c.t} `) : c.t)).join("").replace(/\( /g, "(");
const zapisPolozky = (p: Polozka) => radekText(tokeny([{ ...p }]));
const monaPolozky = (ms: Mono[], id: () => string): Polozka[] => ms.map((m) => ({ mult: { k: m.k, v: m.v }, sums: [], id: m.id ?? id() }));

// ── scénář ────────────────────────────────────────────────────────────────
function vyrazZeZadani(zadani: string): string | null {
  const bloky = [...zadani.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
  if (bloky.length) return bloky.sort((a, b) => b.length - a.length)[0].replace(/\\,|\\;/g, "").replace(/=\s*\?\s*$/, "");
  const za = zadani.includes(":") ? zadani.slice(zadani.lastIndexOf(":") + 1) : zadani;
  const m = [...za.matchAll(/[\d(\-−][\d\sa-z()²³+\-−–·/^.]*[\da-z)²³]/g)].map((x) => x[0]).filter((x) => /[+\-−–·]/.test(x.slice(1)) || /\)\s*[²(]/.test(x));
  return m.length ? m.sort((a, b) => b.length - a.length)[0].replace(/\.$/, "") : null;
}
/** Odpověď bez TeXu pro zobrazení. */
const cistaOdpoved = (o: string) => o.replace(/\$/g, "").replace(/\\[dt]?frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2").replace(/\^\{?2\}?/g, "²").replace(/\^\{?3\}?/g, "³").replace(/\\cdot/g, "·").replace(/-/g, "−").replace(/\s+/g, " ").trim();

const BARVY = ["pl-modra", "pl-cervena", "pl-zelena"];

export function scenarUprav(zadani: string, odpoved?: string, vyber = false): Scenar | null {
  if (odpoved === undefined) return null;
  const rozklad = /rozlož|rozložte|součin|vytkn/i.test(zadani);
  const special = rozdilCtvercuCisel(zadani, odpoved, vyber);
  if (special) return special;
  const vstup = vyrazZeZadani(zadani);
  if (!vstup || !/[a-z]/.test(normalizuj(vstup).replace(/\\frac/g, ""))) return null;
  const e = precti(vstup), ciloveE = precti(cistaOdpoved(odpoved).replace(/·/g, "*"));
  if (!e || !ciloveE) return null;
  const puvodni = rozvin(e), cil = rozvin(ciloveE);
  if (!puvodni || !cil || !stejne(puvodni, cil)) return null;
  let n = 0;
  const id = () => `u${n++}`;
  const prvni = polozky(e, id);
  if (!prvni) return null;
  let stav: Polozka[] = prvni;
  if (stav.length === 1 && !stav[0].sums.length && !stav[0].raw && !rozklad) return null; // už je hotovo

  // plátno
  const stavy: Clen[][] = [tokeny(stav)];
  const maZlomky = () => stavy.some((t) => t.some((c) => c.z));
  const radku = (m: Merit) => Math.max(...stavy.map((t) => rozloz(t, m, () => 0).radku));
  const dz = () => (maZlomky() ? 22 : 0);
  const vyska = (m: Merit) => (radku(m) === 2 ? 214 + 2 * dz() : 150 + dz());
  const misto = (t: Clen[], m: Merit) => rozloz(t, m, (r, z) => (z === 2 ? (r === 0 ? 74 + dz() : 160 + 2 * dz()) : radku(m) === 2 ? 118 + dz() : 80 + dz()));
  const obraz = (f: (m: Merit) => string): Snimek => (m) => svg(vyska(m), f(m));
  const idx = (l: Rozlozeni, cid: string) => l.cleny.findIndex((c) => c.id === cid);
  const rozsah = (l: Rozlozeni, p: Polozka): [number, number] => {
    const ids = new Set([`${p.id}s`, `${p.id}m`, ...p.sums.flatMap((z) => [`${z.id}(`, `${z.id})`, ...z.terms.flatMap((m) => [m.id!, `${m.id}s`])])]);
    // znaménko mezi členy do rozsahu nepatří, kromě osamoceného minus na začátku
    const bez = l.cleny.map((c, i) => (ids.has(c.id) && !(c.id === `${p.id}s` && i > 0) ? i : -1)).filter((i) => i >= 0);
    return [Math.min(...bez), Math.max(...bez)];
  };
  const rozsahZav = (l: Rozlozeni, z: Zav): [number, number] => [idx(l, `${z.id}(`), idx(l, `${z.id})`)];

  const kroky: KrokPlatna[] = [];
  let otazek = 0;
  const druh = (): KrokPlatna["druh"] => (kroky.length === 0 ? "kam" : kroky.length === 1 ? "krok" : "postup");
  const pridej = (k: Omit<KrokPlatna, "druh">) => kroky.push({ druh: druh(), ...k });
  const posun = (pred: Clen[], po: Clen[], barvy: Record<string, string> = {}): Snimek => obraz((m) => vyraz(misto(po, m), misto(pred, m), barvy));
  const radek = (ps: Polozka[], poznamka: string): RadekPlatna => ({ vypocet: radekText(tokeny(ps)), poznamka });
  /** Poslední úprava zbude na žákovi. */
  let posledni: Posledni | null = null;
  const odlozene: (() => void)[] = [];
  /** Krok se zapíše až když víme, že po něm ještě něco je (jinak je to „dopočítej“). */
  const krok = (k: Omit<KrokPlatna, "druh">, dopText: string, dopObr: (m: Merit) => string, uvod?: string, uvodOtazka?: [string, string, string[], string, string]) => {
    for (const f of odlozene.splice(0)) f();
    posledni = { text: dopText, obr: dopObr, uvod: uvod ?? k.text, uo: uvodOtazka };
    odlozene.push(() => pridej(k));
  };
  const otazka = (o: string, spravne: string, spatne: string[], ok: string, chyba: string): OtazkaPlatna | undefined => {
    const moz = [spravne, ...spatne.filter((x, i, v) => x !== spravne && v.indexOf(x) === i)].slice(0, 3);
    if (otazek >= 3 || moz.length < 2) return undefined;
    otazek++;
    return { otazka: o, moznosti: moz, ok, chyba };
  };
  let bylaRoznasob = false, bylVzorec = false, bylKazdy = false;

  for (let i = 0; i < stav.length; i++) {
    for (;;) {
      const p: Polozka = stav[i];
      const pred: Clen[] = tokeny(stav);
      // a) součin čísel a písmen v jednom členu
      if (p.raw) {
        const nove: Polozka = { ...p, raw: undefined, zl: false, id: p.id };
        const po = [...stav.slice(0, i), nove, ...stav.slice(i + 1)], tp = tokeny(po);
        const vysl = telo({ ...p.mult, k: [Math.abs(p.mult.k[0]), p.mult.k[1]] }).t;
        const hodn: Mono = { ...p.mult, k: krat(p.mult.k, q(p.rz ?? 1)) };
        const t = `V členu ${p.raw} nejdřív vynásob čísla a písmena: ${p.raw} = ${zap(hodn, true)}.${p.rz === -1 && hodn.k[0] < 0 && i > 0 ? ` Minus před ním otočí znaménko: − (${zap(hodn, true)}) = + ${vysl}.` : ""}`;
        void vysl;
        stavy.push(tp);
        const ob = (m: Merit) => { const l = misto(pred, m), ix = idx(l, `${p.id}m`); return podklad(l, ix, ix) + vyraz(l) + svorka(l, ix, ix, vysl, m); };
        krok({ text: t, snimky: [obraz(ob), posun(pred, tp)], radky: [radek(po, "vynásobeno")] }, t, (m) => { const l = misto(pred, m), ix = idx(l, `${p.id}m`); return vyraz(l) + svorka(l, ix, ix, "?", m, "cervena"); });
        stav = po; continue;
      }
      // b) vzorec (a ± b)²
      const ctv = p.sums.find((z) => z.p === 2);
      if (ctv) {
        if (ctv.terms.length !== 2) return null;
        const [a, b] = ctv.terms, rez = [monoKrat(a, a), { ...monoKrat(a, b), k: krat(q(2), monoKrat(a, b).k) }, monoKrat(b, b)].map((m) => ({ ...m, id: id() }));
        const minusB = b.k[0] < 0, B: Mono = { ...b, k: [Math.abs(b.k[0]), b.k[1]] }, dvaAB: Mono = { ...monoKrat(a, B), k: krat(q(2), monoKrat(a, B).k) };
        const vzorec = minusB ? "(a − b)² = a² − 2ab + b²" : "(a + b)² = a² + 2ab + b²";
        const dosaz = `${vZavorce(a)}² ${minusB ? "−" : "+"} 2 · ${vSoucinu(a)} · ${vSoucinu(B)} + ${vZavorce(B)}²`.replace(/· \((−[^)]*)\) ·/, "· ($1) ·");
        const nz: Zav = { terms: rez, p: 1, id: ctv.id };
        const bezZav = jednicka(p.mult) && p.mult.k[0] > 0 && p.sums.length === 1 && !p.raw;
        const po = bezZav ? [...stav.slice(0, i), ...monaPolozky(rez, id), ...stav.slice(i + 1)] : [...stav.slice(0, i), { ...p, sums: p.sums.map((z) => (z === ctv ? nz : z)) }, ...stav.slice(i + 1)];
        if (bezZav) po[i] = { ...po[i], id: p.id };
        const tp = tokeny(po);
        stavy.push(tp);
        const ots = !bylVzorec ? otazka(`Kolik je (${zapis([a, b])})²?`, zapis(rez), [zapis([rez[0], rez[2]]), zapis([rez[0], { ...rez[1], k: krat(rez[1].k, q(1, 2)) }, rez[2]]), zapis([rez[0], { ...rez[2], k: krat(rez[2].k, q(-1)) }])],
          `Podle vzorce ${vzorec}: ${dosaz} = ${zapis(rez)}.`, `Nezapomeň na prostřední člen 2ab. Podle vzorce ${vzorec} vyjde ${zapis(rez)}.`) : undefined;
        bylVzorec = true;
        const t = `Použij vzorec ${vzorec}. Tady a = ${zap(a, true)}, b = ${zap(B, true)}: ${dosaz} = ${zapis(rez)}.`;
        const ob = (m: Merit) => { const l = misto(pred, m), [od, doo] = rozsahZav(l, ctv); return podklad(l, od, doo) + vyraz(l) + svorka(l, od, doo, zapis(rez), m); };
        krok({ text: ots ? `Závorka na druhou: to je vzorec ${vzorec}.` : t, ...(ots ? { otazka: ots, pred: obraz((m) => vyraz(misto(pred, m))) } : {}), snimky: [obraz(ob), posun(pred, tp)], radky: [radek(po, `vzorec ${minusB ? "(a − b)²" : "(a + b)²"}`)] },
          `${t.replace(/ = [^=]*\.$/, ".")} Dosaď a uprav.`, (m) => { const l = misto(pred, m), [od, doo] = rozsahZav(l, ctv); return podklad(l, od, doo) + vyraz(l) + svorka(l, od, doo, "?", m, "cervena"); }, `Závorka na druhou: to je vzorec ${vzorec}.`, [`Kolik je 2ab, když a = ${zap(a, true)} a b = ${zap(B, true)}?`, zap(dvaAB, true), [zap({ ...dvaAB, k: krat(dvaAB.k, q(1, 2)) }, true), zap({ ...dvaAB, k: krat(dvaAB.k, q(-1)) }, true)], "Ano, 2ab je prostřední člen.", `2ab = 2 · ${vSoucinu(a)} · ${vSoucinu(B)}.`]);
        stav = po; continue;
      }
      // c) dvě závorky za sebou
      if (p.sums.length >= 2) {
        const [z1, z2] = p.sums;
        const vzorecAB = z1.terms.length === 2 && z2.terms.length === 2 && klic(z1.terms[0]) === klic(z2.terms[0]) && z1.terms[0].k.join() === z2.terms[0].k.join()
          && klic(z1.terms[1]) === klic(z2.terms[1]) && z1.terms[1].k[0] === -z2.terms[1].k[0] && z1.terms[1].k[1] === z2.terms[1].k[1];
        const bezZav = jednicka(p.mult) && p.mult.k[0] > 0 && p.sums.length === 2;
        let rez = roznasob(z1.terms, z2.terms);
        if (vzorecAB || !bezZav) rez = serad(secti(rez));
        rez = rez.map((m) => ({ ...m, id: id() }));
        const nz: Zav = { terms: rez, p: 1, id: z1.id };
        const po = bezZav ? [...stav.slice(0, i), ...monaPolozky(rez, id), ...stav.slice(i + 1)] : [...stav.slice(0, i), { ...p, sums: [nz, ...p.sums.slice(2)] }, ...stav.slice(i + 1)];
        if (bezZav) po[i] = { ...po[i], id: p.id };
        const tp = tokeny(po);
        stavy.push(tp);
        const soucin = `(${zapis(z1.terms)})(${zapis(z2.terms)})`;
        let t: string, ots: OtazkaPlatna | undefined, ob: (m: Merit) => string;
        if (vzorecAB) {
          const a = z1.terms[0], b = { ...z1.terms[1], k: [Math.abs(z1.terms[1].k[0]), z1.terms[1].k[1]] as Q };
          t = `Je to vzorec (a + b)(a − b) = a² − b². Tady a = ${zap(a, true)}, b = ${zap(b, true)}: ${vZavorce(a)}² − ${vZavorce(b)}² = ${zapis(rez)}.`;
          ots = !bylVzorec ? otazka(`Kolik je ${soucin}?`, zapis(rez), [zapis([rez[0], { ...rez[1], k: krat(rez[1].k, q(-1)) }]), zapis(secti([...rez, { ...monoKrat(a, b), k: krat(q(-2), monoKrat(a, b).k) }]))], `(a + b)(a − b) = a² − b², prostřední členy se odečtou.`, `Vzorec (a + b)(a − b) = a² − b². Vyjde ${zapis(rez)}.`) : undefined;
          bylVzorec = true;
          ob = (m) => { const l = misto(pred, m), [od] = rozsahZav(l, z1), [, doo] = rozsahZav(l, z2); return podklad(l, od, doo) + vyraz(l) + svorka(l, od, doo, zapis(rez), m); };
        } else {
          t = `Každý člen první závorky vynásob každým členem druhé: ${zapis(rez)}.`;
          // Když je součin závorek celá úloha, otázka na něj by prozradila výsledek: ptáme se jen na součet prostředních členů.
          const celaUloha = stav.length === 1 && bezZav, stredni = rez.length === 4 && klic(rez[1]) === klic(rez[2]) ? [rez[1], rez[2]] : null;
          ots = celaUloha ? (stredni ? otazka(`Kolik je ${zapis(stredni)}?`, zapis(secti(stredni)), [zapis(secti([stredni[0], { ...stredni[1], k: krat(stredni[1].k, q(-1)) }])), zapis([{ ...stredni[0], k: krat(stredni[0].k, stredni[1].k) }])], "Podobné členy: sečti jen čísla před písmenem.", `Podobné členy sečti: ${zapis(stredni)} = ${zapis(secti(stredni))}.`) : undefined)
            : !bylKazdy ? otazka(`Kolik je ${soucin}?`, zapis(serad(secti(rez))), [zapis(serad(secti([monoKrat(z1.terms[0], z2.terms[0]), monoKrat(z1.terms.at(-1)!, z2.terms.at(-1)!)]))), zapis(serad(secti(rez.map((m, j) => (j === 1 ? { ...m, k: krat(m.k, q(-1)) } : m)))))],
            `Každý s každým: ${z1.terms.length * z2.terms.length} součiny a pak sečíst podobné.`, `Násob každý člen s každým, ne jen první s prvním a poslední s posledním. Vyjde ${zapis(serad(secti(rez)))}.`) : undefined;
          bylKazdy = true;
          ob = (m) => {
            const l = misto(pred, m), [od] = rozsahZav(l, z1), [, doo] = rozsahZav(l, z2);
            const sipky = z1.terms.flatMap((a, j) => z2.terms.map((b, k) => oblouk(stredClenu(l, idx(l, a.id!)), stredClenu(l, idx(l, b.id!)), j === 0 ? "modra" : "cervena", 0.2 + (j * z2.terms.length + k) * 0.45))).join("");
            return podklad(l, od, doo) + vyraz(l) + sipky + svorka(l, od, doo, zapis(rez), m, "modra", 0.4 + z1.terms.length * z2.terms.length * 0.45);
          };
        }
        krok({ text: ots ? (vzorecAB ? "Dvě závorky, které se liší jen znaménkem: to je vzorec." : "Dvě závorky násob „každý s každým“.") : t, ...(ots ? { otazka: ots, pred: obraz((m) => vyraz(misto(pred, m))) } : {}), snimky: [obraz(ob), posun(pred, tp)], radky: [radek(po, vzorecAB ? "vzorec (a + b)(a − b)" : "každý s každým")] },
          `${t.replace(/: [^:]*\.$/, ".")} Uprav to.`, (m) => { const l = misto(pred, m), [od] = rozsahZav(l, z1), [, doo] = rozsahZav(l, z2); return vyraz(l) + svorka(l, od, doo, "?", m, "cervena"); }, vzorecAB ? "Dvě závorky, které se liší jen znaménkem: to je vzorec (a + b)(a − b) = a² − b²." : "Dvě závorky násob „každý s každým“.");
        stav = po; continue;
      }
      // d) roznásobení číslem / minus před závorkou / jen vynechat závorku
      if (p.sums.length === 1) {
        const z = p.sums[0], rez = z.terms.map((m) => ({ ...monoKrat(p.mult, m), id: id() }));
        const po = [...stav.slice(0, i), ...monaPolozky(rez, id), ...stav.slice(i + 1)];
        const tp = tokeny(po);
        stavy.push(tp);
        const minus1 = jednicka(p.mult) && p.mult.k[0] < 0, plus1 = jednicka(p.mult) && p.mult.k[0] > 0;
        const multT = zap(p.mult, true), puv = zapisPolozky(p);
        let t: string, ots: OtazkaPlatna | undefined;
        if (plus1) t = "Před závorkou není nic (jen plus), závorku můžeš vynechat.";
        else if (minus1) {
          t = `Minus před závorkou otočí znaménko u každého členu: ${zapis(rez)}.`;
          ots = !bylaRoznasob ? otazka(`Kolik je ${puv}?`, zapis(rez), [zapis([rez[0], ...z.terms.slice(1)]), zapis(z.terms)], "Minus otočí znaménko u každého členu v závorce.", `Minus před závorkou otočí znaménko u všech členů, nejen u prvního: ${zapis(rez)}.`) : undefined;
        } else {
          const soucin = z.terms.map((m) => `${vZavorce(p.mult)} · ${vZavorce(m)}`).join(", ");
          t = `${multT} násobí každý člen v závorce: ${soucin}.`;
          ots = !bylaRoznasob ? otazka(`Kolik je ${puv}?`, zapis(rez), [zapis([rez[0], ...z.terms.slice(1)]), zapis(rez.map((m, j) => (j > 0 ? { ...m, k: krat(m.k, q(-1)) } : m)))],
            `${multT} násobí každý člen: ${zapis(rez)}.`, p.mult.k[0] < 0 ? `Násob každý člen a pozor na znaménka: ${soucin}.` : `Násobí se všechny členy v závorce: ${soucin}.`) : undefined;
        }
        if (!plus1) bylaRoznasob = true;
        const ob = (m: Merit) => {
          const l = misto(pred, m), [od, doo] = rozsah(l, p), kdo = idx(l, `${p.id}m`) >= 0 ? idx(l, `${p.id}m`) : idx(l, `${p.id}s`);
          const sipky = plus1 || kdo < 0 ? "" : z.terms.map((u, j) => oblouk(stredClenu(l, kdo), stredClenu(l, idx(l, u.id!)), "modra", 0.2 + j * 0.5)).join("");
          return podklad(l, od, doo) + vyraz(l) + sipky + svorka(l, od, doo, zapis(rez), m, "modra", 0.4 + z.terms.length * 0.5);
        };
        krok({ text: ots ? (minus1 ? "Před závorkou je minus." : `${multT} před závorkou násobí celou závorku.`) : t, ...(ots ? { otazka: ots, pred: obraz((m) => vyraz(misto(pred, m))) } : {}), snimky: [obraz(ob), posun(pred, tp)], radky: [radek(po, minus1 ? "minus otočí znaménka" : plus1 ? "bez závorky" : "roznásobeno")] },
          `${t.replace(/: [^:]*\.$/, ".")} Roznásob to.`, (m) => { const l = misto(pred, m), [od, doo] = rozsah(l, p); return vyraz(l) + svorka(l, od, doo, "?", m, "cervena"); }, minus1 ? "Před závorkou je minus." : `${multT} před závorkou násobí celou závorku.`, plus1 ? undefined : [`Které členy v závorce ${minus1 ? "změní znaménko" : `vynásobíš ${multT}`}?`, "všechny", ["jen první", "jen poslední"], "Ano, násobí se každý člen v závorce.", "Číslo před závorkou násobí všechny členy v závorce, ne jen jeden."]);
        stav = po;
        i += rez.length - 1;
        break;
      }
      break;
    }
  }

  // e) sečíst podobné členy
  const mona = stav.map((p) => p.mult);
  const vysledek = serad(secti(mona));
  if (vysledek.length < mona.length) {
    const pred = tokeny(stav), skupiny = [...new Set(mona.map(klic))].filter((k) => mona.filter((m) => klic(m) === k).length > 1);
    const barvy: Record<string, string> = {};
    stav.forEach((p) => { const g = skupiny.indexOf(klic(p.mult)); if (g >= 0) { barvy[`${p.id}m`] = BARVY[g % 3]; barvy[`${p.id}s`] = BARVY[g % 3]; } });
    const nove = monaPolozky(vysledek.map((m) => ({ ...m, id: id() })), id), tp = tokeny(nove);
    stavy.push(tp);
    const popis = skupiny.map((k) => { const m = mona.find((x) => klic(x) === k)!; return k ? `${pismena(m.v)} s ${pismena(m.v)}` : "čísla s čísly"; }).join(", ");
    const t = `Sečti podobné členy (se stejnými písmeny): ${popis}. Každá barva zvlášť.`;
    const ob = (m: Merit) => { const l = misto(pred, m); return vyraz(l, undefined, barvy); };
    krok({ text: `${t} Vyjde ${zapis(vysledek)}.`, snimky: [obraz(ob), posun(pred, tp)], radky: [radek(nove, "sečteno")] },
      t, (m) => { const l = misto(pred, m); return vyraz(l, undefined, barvy) + svorka(l, 0, l.cleny.length - 1, "?", m, "cervena", 0.6); }, "Tady se dají sečíst členy se stejnými písmeny. Každá barva zvlášť.");
    stav = nove;
  }

  // f) rozklad na součin
  let hotovyText = zapis(vysledek);
  if (rozklad) {
    const r = rozlozNaSoucin(vysledek);
    if (!r) return null;
    const pred = tokeny(stav);
    for (const f of odlozene.splice(0)) f();
    if (r.druh === "vytkni") {
      const ots = otazka(r.otazka[0], r.otazka[1], r.otazka[2], r.otazka[3], r.otazka[4]);
      pridej({ text: r.kam, ...(ots ? { otazka: ots, pred: obraz((m) => vyraz(misto(pred, m))) } : {}), snimky: [obraz((m) => { const l = misto(pred, m); return podklad(l, 0, l.cleny.length - 1) + vyraz(l); })], radky: [{ vypocet: r.radek, poznamka: "společný činitel" }] });
    } else {
      const ots = otazka(r.otazka[0], r.otazka[1], r.otazka[2], r.otazka[3], r.otazka[4]);
      pridej({ text: r.kam, ...(ots ? { otazka: ots, pred: obraz((m) => vyraz(misto(pred, m))) } : {}), snimky: [obraz((m) => { const l = misto(pred, m); return podklad(l, 0, l.cleny.length - 1) + vyraz(l); })], radky: [{ vypocet: r.radek, poznamka: "čtverce" }] });
    }
    posledni = { text: r.dopocitej, uvod: r.kam, obr: (m) => { const l = misto(pred, m); return vyraz(l) + svorka(l, 0, l.cleny.length - 1, "?", m, "cervena"); } };
    hotovyText = r.vysledek;
  } else odlozene.splice(0);

  if (!posledni) return null;
  const konec = posledni as Posledni;
  const uvodOt = konec.uo && !kroky.length ? otazka(...konec.uo) : undefined;
  if (!kroky.length) kroky.push({ druh: "kam", text: konec.uvod, ...(uvodOt ? { otazka: uvodOt, pred: obraz((m) => vyraz(misto(stavy[0], m))) } : {}), snimky: [obraz((m) => { const l = misto(stavy[0], m); return podklad(l, 0, l.cleny.length - 1) + vyraz(l); })] });
  kroky.push({ druh: kroky[kroky.length - 1].druh, dopocitej: true, text: `${konec.text} Ten krok je tvůj${vyber ? ", pak vyber správnou odpověď." : ", výsledek napiš do políčka."}`, snimky: [obraz(konec.obr)] });
  const ukaz = cistaOdpoved(odpoved);
  kroky.push({
    druh: "reseni", text: `Výsledek je ${ukaz}.`,
    snimky: [obraz((m) => { const l = rozloz([{ t: ukaz, id: "v" }], m, () => vyska(m) / 2 + 14); return vyraz(l).replace(/pl-ink/g, "pl-zelena pl-hop"); })],
    radky: [{ vypocet: rozklad ? hotovyText : ukaz, vysledek: true }],
  });
  return {
    nazev: rozklad ? "Rozklad výrazu" : "Úprava výrazu",
    kroky,
    rada: "Nejdřív závorky (roznásob nebo vzorec), pak sečti členy se stejnými písmeny.",
    pozor: bylVzorec ? "U (a ± b)² nezapomeň na prostřední člen 2ab." : bylaRoznasob ? "Minus před závorkou mění znaménko u každého členu v závorce." : "Sčítat jde jen členy se stejnými písmeny i mocninami.",
  };
}

interface Posledni { text: string; obr: (m: Merit) => string; uvod: string; uo?: [string, string, string[], string, string] }
interface Rozklad { druh: "vytkni" | "ctverce"; kam: string; otazka: [string, string, string[], string, string]; radek: string; dopocitej: string; vysledek: string }
function rozlozNaSoucin(P: Mono[]): Rozklad | null {
  if (P.length < 2 || P.some((m) => m.k[1] !== 1)) return null;
  const g = P.map((m) => Math.abs(m.k[0])).reduce((a, b) => nsd(a, b));
  const spolecna: Record<string, number> = {};
  for (const x of Object.keys(P[0].v)) { const p = Math.min(...P.map((m) => m.v[x] ?? 0)); if (p > 0) spolecna[x] = p; }
  const G: Mono = { k: q(g), v: spolecna };
  if (g > 1 || Object.keys(spolecna).length) {
    const zbytek = P.map((m) => { const v = { ...m.v }; for (const x in spolecna) v[x] -= spolecna[x]; return { k: q(m.k[0] / g), v }; });
    const gT = telo(G).t, coefs = P.map((m) => Math.abs(m.k[0]));
    const deli = [g, ...[2, 3, 5].filter((d) => d !== g && coefs.every((c) => c % d === 0)), coefs.reduce((a, b) => Math.min(a, b))].filter((x, i, v) => v.indexOf(x) === i).map(String);
    return {
      druh: "vytkni",
      kam: `Hledej, co mají všechny členy společné: největší číslo${Object.keys(spolecna).length ? " a písmeno" : ""}. ${P.map((m, i) => `${zap(m, true)} = ${gT} · ${vSoucinu(zbytek[i])}`).join(", ")}.`,
      otazka: [`Jaké největší číslo dělí ${coefs.join(" i ")}?`, String(g), deli.slice(1), `${coefs.join(" i ")} jde vydělit ${g}.`, `Hledej největší číslo, které dělí ${coefs.join(" i ")}. To je ${g}.`],
      radek: P.map((m, i) => `${i === 0 ? (m.k[0] < 0 ? "−" : "") : ` ${zn(m)} `}${gT} · ${vSoucinu({ ...zbytek[i], k: [Math.abs(zbytek[i].k[0]), 1] })}`).join(""),
      dopocitej: `Napiš ${gT} před závorku a do závorky, co z každého členu zbylo.`,
      vysledek: `${gT}(${zapis(zbytek)})`,
    };
  }
  if (P.length !== 2) return null;
  const kl = P.find((m) => m.k[0] > 0), zp = P.find((m) => m.k[0] < 0);
  if (!kl || !zp) return null;
  const odmM = (m: Mono): Mono | null => { const r = odm(Math.abs(m.k[0])); if (!r || Object.values(m.v).some((p) => p % 2)) return null; const v: Record<string, number> = {}; for (const x in m.v) if (m.v[x]) v[x] = m.v[x] / 2; return { k: q(r), v }; };
  const a = odmM(kl), b = odmM(zp);
  if (!a || !b) return null;
  const A = zap(a, true), B = zap(b, true);
  return {
    druh: "ctverce",
    kam: `Jsou tu dva čtverce a mezi nimi minus: ${zap(kl, true)} = ${vZavorce(a)}², ${zap({ ...zp, k: [Math.abs(zp.k[0]), 1] }, true)} = ${vZavorce(b)}². Použij vzorec a² − b² = (a − b)(a + b).`,
    otazka: ["Čemu se rovná a² − b²?", "(a − b)(a + b)", ["(a − b)²", "(a + b)²"], "Ano, rozdíl čtverců je součin (a − b)(a + b).", "Rozdíl čtverců: a² − b² = (a − b)(a + b)."],
    radek: `${vZavorce(a)}² − ${vZavorce(b)}²`,
    dopocitej: `Tady a = ${A}, b = ${B}. Dosaď do (a − b)(a + b).`,
    vysledek: `(${A} − ${B})(${A} + ${B})`,
  };
}

/** „2025² − 2024²“ bez kalkulačky: vzorec a² − b² = (a − b)(a + b). */
function rozdilCtvercuCisel(zadani: string, odpoved: string, vyber: boolean): Scenar | null {
  const m = zadani.replace(/\$/g, "").match(/(\d+)\s*(?:\^\{?2\}?|²)\s*[−-]\s*(\d+)\s*(?:\^\{?2\}?|²)/);
  if (!m) return null;
  const a = Number(m[1]), b = Number(m[2]), v = (a - b) * (a + b);
  if (String(v) !== odpoved.replace(/\s/g, "")) return null;
  const t: Clen[] = [{ t: `${a}²`, id: "a" }, { t: "−", id: "m" }, { t: `${b}²`, id: "b" }];
  const vyska = 150, obr = (f: (l: Rozlozeni, m: Merit) => string): Snimek => (mm) => { const l = rozloz(t, mm, () => 80); return svg(vyska, f(l, mm)); };
  return {
    nazev: "Rozdíl čtverců",
    kroky: [
      { druh: "kam", text: "Umocňovat velká čísla je zdlouhavé. Je to ale rozdíl dvou čtverců a na ten je vzorec.", snimky: [obr((l) => podklad(l, 0, 2) + vyraz(l))],
        otazka: { otazka: "Čemu se rovná a² − b²?", moznosti: ["(a − b)(a + b)", "(a − b)²", "a − b"], ok: "Rozdíl čtverců je součin (a − b)(a + b).", chyba: "Rozdíl čtverců: a² − b² = (a − b)(a + b)." }, pred: obr((l) => vyraz(l)) },
      { druh: "krok", dopocitej: true, text: `Tady a = ${a}, b = ${b}: (${a} − ${b})(${a} + ${b}). Spočítej obě závorky a vynásob je. Ten výpočet je tvůj${vyber ? ", pak vyber správnou odpověď." : ", výsledek napiš do políčka."}`, snimky: [obr((l, mm) => vyraz(l) + svorka(l, 0, 2, `(${a} − ${b})(${a} + ${b})`, mm, "cervena"))] },
      { druh: "reseni", text: `(${a} − ${b})(${a} + ${b}) = ${a - b} · ${a + b} = ${v}.`, snimky: [() => svg(vyska, text(180, 90, String(v), { s: 46, trida: "pl-zelena pl-hop" }))], radky: [{ vypocet: `${a - b} · ${a + b} = ${v}`, vysledek: true }] },
    ],
    rada: "Rozdíl dvou čtverců rozlož podle vzorce a² − b² = (a − b)(a + b).",
    pozor: "Nemusíš umocňovat: (a − b)(a + b) se počítá mnohem snáz.",
  };
}
