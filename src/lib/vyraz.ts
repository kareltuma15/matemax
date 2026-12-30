/**
 * Porovnání psaných výrazů s proměnnou („10x − 5“, „3k(3k − 2)“, „x/5 + 1“).
 * Do 30. 12. 2026 se z výrazu bralo jen první číslo, takže appka u 10x − 5 uznala i 10x + 5.
 *
 * Uzná se stejný výraz v jiném pořadí nebo zápisu, ne neupravený tvar:
 *  - součet („uprav“, „roznásob“): stejné členy, sloučené a bez závorek (dělení závorky číslem smí být);
 *  - součin („vytkni“, „rozlož“): stejní činitelé v libovolném pořadí, úplně vytknuté.
 */

/** Mnohočlen: klíč jsou proměnné s mocninami („a2b1“, konstanta „“), hodnota koeficient. */
type Mnohoclen = Map<string, number>;
type Uzel =
  | { t: "cislo"; v: number }
  | { t: "prom"; v: string }
  | { t: "soucet"; cleny: Uzel[] }
  | { t: "minus"; a: Uzel }
  | { t: "krat"; a: Uzel; b: Uzel }
  | { t: "deleno"; a: Uzel; b: Uzel }
  | { t: "mocnina"; a: Uzel; n: number };

const EPS = 1e-9;

function rozeber(raw: string): Uzel | null {
  const s = raw.toLowerCase().replace(/[−–—]/g, "-").replace(/[·⋅×]/g, "*").replace(/[:÷]/g, "/").replace(/²/g, "^2").replace(/³/g, "^3").replace(/(\d),(\d)/g, "$1.$2").replace(/\s+/g, "");
  if (!s || s.length > 80 || !/^[a-z0-9.+\-*/^()]+$/.test(s) || /[a-z]{2}/.test(s)) return null;
  let i = 0;
  const chyba = (): never => { throw new Error("výraz"); };
  const soucet = (): Uzel => {
    const cleny: Uzel[] = [];
    let znak = 1;
    if (s[i] === "+" || s[i] === "-") znak = s[i++] === "-" ? -1 : 1;
    for (;;) {
      const c = soucin();
      cleny.push(znak < 0 ? { t: "minus", a: c } : c);
      if (s[i] !== "+" && s[i] !== "-") break;
      znak = s[i++] === "-" ? -1 : 1;
    }
    return cleny.length === 1 ? cleny[0] : { t: "soucet", cleny };
  };
  const soucin = (): Uzel => {
    let a = mocnina();
    while (i < s.length && s[i] !== ")" && s[i] !== "+" && s[i] !== "-") {
      if (s[i] === "/") { i++; a = { t: "deleno", a, b: mocnina() }; } else { if (s[i] === "*") i++; a = { t: "krat", a, b: mocnina() }; }
    }
    return a;
  };
  const mocnina = (): Uzel => {
    const a = zaklad();
    if (s[i] === "^") {
      const m = s.slice(++i).match(/^\d/);
      if (!m) return chyba();
      i++;
      return { t: "mocnina", a, n: Number(m[0]) };
    }
    // „x2“ místo x²: na telefonu se horní index často nenajde
    if (a.t === "prom" && /[23]/.test(s[i] ?? "") && !/[\d.]/.test(s[i + 1] ?? "")) return { t: "mocnina", a, n: Number(s[i++]) };
    return a;
  };
  const zaklad = (): Uzel => {
    if (s[i] === "(") { i++; const u = soucet(); if (s[i++] !== ")") return chyba(); return u; }
    if (s[i] === "-") { i++; return { t: "minus", a: mocnina() }; }
    const c = s.slice(i).match(/^\d+(?:\.\d+)?/);
    if (c) { i += c[0].length; return { t: "cislo", v: Number(c[0]) }; }
    if (/[a-z]/.test(s[i] ?? "")) return { t: "prom", v: s[i++] };
    return chyba();
  };
  try { const u = soucet(); return i === s.length ? u : null; } catch { return null; }
}

const uklid = (m: Mnohoclen): Mnohoclen => new Map([...m].filter(([, v]) => Math.abs(v) > EPS));
const krat = (a: Mnohoclen, b: Mnohoclen): Mnohoclen => {
  const out: Mnohoclen = new Map();
  for (const [ka, va] of a) for (const [kb, vb] of b) {
    const moc = new Map<string, number>();
    for (const [, p, n] of (ka + kb).matchAll(/([a-z])(\d+)/g)) moc.set(p, (moc.get(p) ?? 0) + Number(n));
    const k = [...moc].sort(([x], [y]) => (x < y ? -1 : 1)).map(([p, n]) => p + n).join("");
    out.set(k, (out.get(k) ?? 0) + va * vb);
  }
  return uklid(out);
};
const KONST = (v: number): Mnohoclen => uklid(new Map([["", v]]));

/** Roznásobený a sloučený tvar; null = dělí se proměnnou nebo nulou. */
function roznasob(u: Uzel): Mnohoclen | null {
  switch (u.t) {
    case "cislo": return KONST(u.v);
    case "prom": return new Map([[`${u.v}1`, 1]]);
    case "minus": { const a = roznasob(u.a); return a && krat(a, KONST(-1)); }
    case "soucet": {
      const out: Mnohoclen = new Map();
      for (const c of u.cleny) { const m = roznasob(c); if (!m) return null; for (const [k, v] of m) out.set(k, (out.get(k) ?? 0) + v); }
      return uklid(out);
    }
    case "krat": { const a = roznasob(u.a), b = roznasob(u.b); return a && b && krat(a, b); }
    case "deleno": { const a = roznasob(u.a), d = roznasob(u.b); return a && d && d.size === 1 && d.has("") ? krat(a, KONST(1 / d.get("")!)) : null; }
    case "mocnina": { const a = roznasob(u.a); if (!a) return null; let out = KONST(1); for (let n = 0; n < u.n; n++) out = krat(out, a); return out; }
  }
}
const stejne = (a: Mnohoclen, b: Mnohoclen) => a.size === b.size && [...a].every(([k, v]) => b.has(k) && Math.abs(b.get(k)! - v) < EPS);

/** Je uvnitř závorka se součtem? */
const maSoucet = (u: Uzel): boolean => u.t === "soucet" || (u.t === "minus" || u.t === "mocnina" ? maSoucet(u.a) : u.t === "krat" || u.t === "deleno" ? maSoucet(u.a) || maSoucet(u.b) : false);

/** Rozklad na činitele: číslo s proměnnými zvlášť, závorky zvlášť (první člen vždy kladný, znaménko jde k číslu). null = není to součin. */
function cinitele(u: Uzel): { mimo: Mnohoclen; zavorky: Mnohoclen[] } | null {
  let mimo = KONST(1);
  const zavorky: Mnohoclen[] = [];
  const projdi = (x: Uzel): boolean => {
    if (x.t === "minus") { mimo = krat(mimo, KONST(-1)); return projdi(x.a); }
    if (x.t === "krat") return projdi(x.a) && projdi(x.b);
    if (x.t === "mocnina" && maSoucet(x.a)) return Array.from({ length: x.n }).every(() => projdi(x.a));
    const m = roznasob(x);
    if (!m || m.size === 0) return false;
    if (m.size === 1) { mimo = krat(mimo, m); return true; }
    const znak = m.get([...m.keys()].sort()[0])! < 0 ? -1 : 1;
    mimo = krat(mimo, KONST(znak));
    zavorky.push(krat(m, KONST(znak)));
    return true;
  };
  // „(…)/3“ je upravený součet dělený číslem, ne rozklad na součin
  const vrch = u.t === "minus" ? u.a : u;
  return (vrch.t === "krat" || vrch.t === "mocnina") && projdi(u) && zavorky.length ? { mimo, zavorky } : null;
}

/** Součet bez násobení závorek a s nejvýš tolika členy, kolik jich upravený výraz má. */
function upraveny(u: Uzel, clenu: number): boolean {
  let pocet = 0;
  const projdi = (x: Uzel): boolean => {
    if (x.t === "soucet") return x.cleny.every(projdi);
    if (x.t === "minus") return projdi(x.a);
    if (x.t === "deleno" && maSoucet(x.a)) return !maSoucet(x.b) && projdi(x.a);
    pocet++;
    return !maSoucet(x);
  };
  return projdi(u) && pocet <= clenu;
}

/** Je správná odpověď výraz s proměnnou a početní operací (ne číslo s jednotkou, slova ani přiřazení)? */
export function jeVyraz(odpoved: string): boolean {
  if (!/[a-z]/i.test(odpoved) || !/\d/.test(odpoved) || !/[+\-−–(]/.test(odpoved)) return false;
  const u = rozeber(odpoved), m = u && roznasob(u);
  return !!m && m.size > 1;
}

/** Porovná žákův výraz se správným. Volat jen, když jeVyraz(spravne). */
export function stejnyVyraz(zak: string, spravne: string): boolean {
  // „10x − 5 = …“ i „V = 10x − 5“: bere se část za posledním rovnítkem
  const a = rozeber(zak.slice(zak.lastIndexOf("=") + 1)), b = rozeber(spravne);
  const ma = a && roznasob(a), mb = b && roznasob(b);
  if (!a || !b || !ma || !mb || !stejne(ma, mb)) return false;
  const vzor = cinitele(b);
  if (!vzor) return upraveny(a, mb.size);
  const jeho = cinitele(a);
  if (!jeho || jeho.zavorky.length !== vzor.zavorky.length || !stejne(jeho.mimo, vzor.mimo)) return false;
  const zbyva = [...vzor.zavorky];
  return jeho.zavorky.every((z) => { const i = zbyva.findIndex((v) => stejne(v, z)); if (i < 0) return false; zbyva.splice(i, 1); return true; });
}
