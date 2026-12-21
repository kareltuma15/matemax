import type { KrokPlatna, Merit, OtazkaPlatna, Scenar, Snimek } from "./typy";
import { podklad, rozloz, svg, svorka, text, vyraz, type Clen as Tok, type Rozlozeni } from "./kresleni";

/**
 * Scénář „výpočet výrazu“ pro 9. třídu: mocniny, odmocniny, závorky a dosazování (styl rozboru s Hexíkem, Karel 21. 12. 2026).
 * Výraz se přečte ze zadání do stromu; kroky jdou podle přednosti: nejvnitřnější závorka, mocniny a odmocniny, násobení a dělení,
 * sčítání a odčítání. Stejné kroky na různých místech (dvě mocniny) se udělají naráz. Poslední výpočet zbude na žákovi.
 * Co scénář neumí (zlomky, výsledek s nekonečným desetinným rozvojem, úpravy výrazů s písmeny), vrátí null.
 */

type Op = "+" | "−" | "·" | ":";
type Uzel =
  | { d: "c"; v: number; id: string }
  | { d: "p"; jm: string; id: string }
  | { d: "o"; op: Op; a: Uzel; b: Uzel; id: string; skryte?: boolean }
  | { d: "m"; z: Uzel; e: Uzel; id: string }
  | { d: "s"; z: Uzel; id: string }
  | { d: "z"; z: Uzel; id: string }
  | { d: "n"; z: Uzel; id: string }
  | { d: "f"; a: Uzel; b: Uzel; id: string };

const zaokr = (x: number) => Math.round(x * 1e9) / 1e9;
const abs = (x: number) => { const [c, d] = String(zaokr(Math.abs(x))).split("."); return c.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? `,${d}` : ""); };
const cislo = (x: number) => (x < 0 ? "−" : "") + abs(x);
const HORNI: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "−": "⁻", x: "ˣ", y: "ʸ", n: "ⁿ", a: "ᵃ", b: "ᵇ", k: "ᵏ", t: "ᵗ" };
const horni = (t: string) => [...t].map((z) => HORNI[z] ?? "").join("");
const pekne = (x: number) => Number.isFinite(x) && Math.abs(x * 1e4 - Math.round(x * 1e4)) < 1e-6;

// ───── čtení výrazu ─────

function prectiVyraz(tex: string, id: () => string): Uzel | null {
  const s = tex.replace(/\\left|\\right/g, "").replace(/\\cdot|\\times|×/g, "·").replace(/\\div/g, ":").replace(/\{,\}/g, ",")
    .replace(/[-–]/g, "−").replace(/\\[,;!]|~/g, "").replace(/\s+/g, "");
  const t = s.match(/\\d?frac|\\sqrt|\d+(?:,\d+)?|[a-z]|[\^{}()·:+−]/g) ?? [];
  if (t.join("") !== s) return null;
  let i = 0;
  const vezmi = (x: string) => (t[i] === x ? (i++, true) : false);
  const zacinaCinitel = () => t[i] !== undefined && (/^[a-z(]$/.test(t[i]) || t[i] === "\\sqrt" || /frac$/.test(t[i]));
  function soucet(): Uzel | null {
    let a = soucin();
    while (a && (t[i] === "+" || t[i] === "−")) { const op = t[i++] as Op, b = soucin(); if (!b) return null; a = { d: "o", op, a, b, id: id() }; }
    return a;
  }
  function soucin(): Uzel | null {
    let a = unarni();
    for (;;) {
      if (!a) return null;
      if (t[i] === "·" || t[i] === ":") { const op = t[i++] as Op, b = unarni(); if (!b) return null; a = { d: "o", op, a, b, id: id() }; }
      else if (zacinaCinitel()) { const b = unarni(); if (!b) return null; a = { d: "o", op: "·", a, b, id: id(), skryte: true }; }
      else return a;
    }
  }
  function unarni(): Uzel | null {
    if (vezmi("−")) {
      if (/^\d/.test(t[i] ?? "") && t[i + 1] !== "^") { const v = Number(t[i++].replace(",", ".")); return { d: "c", v: -v, id: id() }; }
      const z = unarni();
      return z && { d: "n", z, id: id() };
    }
    return mocnina();
  }
  function mocnina(): Uzel | null {
    const z = atom();
    if (!z || !vezmi("^")) return z;
    let e: Uzel | null;
    if (vezmi("{")) { e = soucet(); if (!vezmi("}")) return null; }
    else e = atom();
    return e && { d: "m", z, e, id: id() };
  }
  function atom(): Uzel | null {
    const x = t[i];
    if (x === undefined) return null;
    if (/^\d/.test(x)) { i++; return { d: "c", v: Number(x.replace(",", ".")), id: id() }; }
    if (/^[a-z]$/.test(x)) { i++; return { d: "p", jm: x, id: id() }; }
    if (vezmi("(")) { const z = soucet(); return z && vezmi(")") ? { d: "z", z, id: id() } : null; }
    if (/frac$/.test(x)) {
      i++;
      if (!vezmi("{")) return null;
      const a = soucet();
      if (!a || !vezmi("}") || !vezmi("{")) return null;
      const b = soucet();
      return b && vezmi("}") ? { d: "f", a, b, id: id() } : null;
    }
    if (vezmi("\\sqrt")) { if (!vezmi("{")) return null; const z = soucet(); return z && vezmi("}") ? { d: "s", z, id: id() } : null; }
    return null;
  }
  const u = soucet();
  return u && i === t.length ? u : null;
}

/** Zadání → výraz (LaTeX) a dosazované hodnoty. */
export function vyrazZeZadani(zadani: string): { tex: string; hodnoty: Record<string, number> } | null {
  const casti = [...zadani.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
  const hodnoty: Record<string, number> = {};
  const prirad = (t: string) => { for (const m of t.matchAll(/([a-z])\s*=\s*([−-]?\d+(?:[,.]\d+)?)/g)) hodnoty[m[1]] = Number(m[2].replace(/[−]/g, "-").replace(",", ".")); };
  let tex: string | undefined;
  if (/^Vypočítej(te)?:?\s*\$[^$]+\$\.?$/.test(zadani.trim())) tex = casti[0];
  else if (/^Dosaď/.test(zadani) || /hodnot[uay] výrazu|hodnotu má výraz/.test(zadani)) {
    prirad(zadani.replace(/\$[^$]*\$/g, (m) => (/=\s*[−-]?\d/.test(m) && !/[+·^]/.test(m.replace(/^\$[a-z]\s*=/, "")) ? m.replace(/\$/g, "") : "")));
    tex = casti.find((c) => !/^[a-z]\s*=\s*[−-]?\d+([,.]\d+)?$/.test(c.trim()))?.replace(/=\s*\?\s*$/, "");
    if (!Object.keys(hodnoty).length) return null;
  }
  return tex ? { tex, hodnoty } : null;
}

// ───── zápis ─────

const maPismeno = (u: Uzel): boolean => u.d === "p" || ("a" in u && (maPismeno(u.a) || maPismeno(u.b))) || ("z" in u && maPismeno(u.z)) || (u.d === "m" && maPismeno(u.e));
interface Zapis { t: Tok[]; kde: Map<string, [number, number]> }
function zapisUzlu(koren: Uzel): Zapis | null {
  const t: Tok[] = [], kde = new Map<string, [number, number]>();
  let ok = true;
  const jdi = (u: Uzel) => {
    const od = t.length;
    switch (u.d) {
      case "c": t.push({ t: cislo(u.v), id: u.id }); break;
      case "p": t.push({ t: u.jm, id: u.id }); break;
      case "o": {
        jdi(u.a);
        // 2x, 3(x + 1) zůstanou bez tečky, po dosazení se tečka ukáže
        const bez = u.skryte && u.a.d === "c" && (maPismeno(u.b) && (u.b.d === "p" || u.b.d === "m" || u.b.d === "z" || u.b.d === "s"));
        if (!bez && !(u.skryte && u.a.d !== "c" && maPismeno(u.a) && maPismeno(u.b))) t.push({ t: u.op, id: `${u.id}o` });
        jdi(u.b);
        break;
      }
      case "m": {
        if (u.e.d !== "c" && u.e.d !== "p") { ok = false; break; }
        jdi(u.z);
        const posl = t[t.length - 1], e = u.e.d === "c" ? cislo(u.e.v) : u.e.jm;
        t[t.length - 1] = { t: posl.t + horni(e), id: u.z.d === "c" || u.z.d === "p" ? u.id : `${posl.id}^` };
        break;
      }
      case "s":
        t.push({ t: "√", id: `${u.id}√` });
        if (u.z.d === "c" || u.z.d === "p") jdi(u.z);
        else { t.push({ t: "(", id: `${u.id}(` }); jdi(u.z); t.push({ t: ")", id: `${u.id})` }); }
        break;
      case "z": t.push({ t: "(", id: `${u.id}(` }); jdi(u.z); t.push({ t: ")", id: `${u.id})` }); break;
      case "n": t.push({ t: "−", id: `${u.id}n` }); jdi(u.z); break;
      case "f": {
        const a = zapisUzlu(u.a), b = zapisUzlu(u.b);
        if (!a || !b) { ok = false; break; }
        const ta = text_(a), tb = text_(b);
        t.push({ t: `${/\s/.test(ta) ? `(${ta})` : ta}/${/\s/.test(tb) ? `(${tb})` : tb}`, id: u.id, z: [ta, tb] });
        for (const v of [...a.kde.keys(), ...b.kde.keys()]) kde.set(v, [od, od]);
        break;
      }
    }
    kde.set(u.id, [od, t.length - 1]);
  };
  jdi(koren);
  // závorka se mocninou za ní: „(“ … „)²“ – stejné id jako závorka, aby se přepis dal sledovat
  return ok ? { t, kde } : null;
}
const text_ = (z: Zapis, od = 0, doo = z.t.length - 1) =>
  z.t.slice(od, doo + 1).map((x, i) => (["+", "−", "·", ":"].includes(x.t) && !(i === 0 || ["(", "√"].includes(z.t[od + i - 1]?.t)) ? ` ${x.t} ` : x.t)).join("").replace(/ /g, " ");
const textUzlu = (u: Uzel) => text_(zapisUzlu(u)!);

// ───── počítání ─────

/** Hodnota uzlu, když je to už číslo (i v závorce). */
const hod = (u: Uzel): number | undefined => (u.d === "c" ? u.v : u.d === "z" ? hod(u.z) : u.d === "n" && u.z.d === "c" ? -u.z.v : undefined);
const PRIORITA: Record<string, number> = { m: 3, s: 3, n: 3, "·": 2, ":": 2, "+": 1, "−": 1 };
interface Kandidat { u: Uzel; hloubka: number; priorita: number; v: number; poradi: number }
function kandidati(koren: Uzel): Kandidat[] | null {
  const out: Kandidat[] = [];
  let poradi = 0, chyba = false;
  const jdi = (u: Uzel, hloubka: number) => {
    poradi++;
    if (u.d === "o") {
      const a = hod(u.a), b = hod(u.b);
      if (a !== undefined && b !== undefined) {
        const v = zaokr(u.op === "+" ? a + b : u.op === "−" ? a - b : u.op === "·" ? a * b : a / b);
        if (!pekne(v)) chyba = true;
        out.push({ u, hloubka, priorita: PRIORITA[u.op], v, poradi });
      } else { jdi(u.a, hloubka); jdi(u.b, hloubka); }
    } else if (u.d === "m") {
      const a = hod(u.z), e = hod(u.e);
      if (a !== undefined && e !== undefined) {
        const v = zaokr(a ** e);
        if (!pekne(v) || !Number.isInteger(e)) chyba = true;
        out.push({ u, hloubka, priorita: 3, v, poradi });
      } else { jdi(u.z, hloubka); jdi(u.e, hloubka + 1); }
    } else if (u.d === "s") {
      const a = hod(u.z);
      if (a !== undefined) {
        const v = Math.sqrt(a);
        if (!pekne(v) || a < 0) chyba = true;
        out.push({ u, hloubka, priorita: 3, v: zaokr(v), poradi });
      } else jdi(u.z, hloubka + 1);
    } else if (u.d === "f") {
      const a = hod(u.a), b = hod(u.b);
      if (a !== undefined && b !== undefined) {
        const v = zaokr(a / b);
        if (!pekne(v)) chyba = true;
        out.push({ u, hloubka, priorita: 2, v, poradi });
      } else { jdi(u.a, hloubka + 1); jdi(u.b, hloubka + 1); }
    } else if (u.d === "z") jdi(u.z, hloubka + 1);
    else if (u.d === "n") {
      const a = hod(u.z);
      if (a !== undefined) out.push({ u, hloubka, priorita: 3, v: -a, poradi });
      else jdi(u.z, hloubka);
    }
  };
  jdi(koren, 0);
  return chyba ? null : out;
}
/** Nahradí uzly číslem; záporné číslo za znaménkem nebo pod mocninou dostane závorku, zbytečné závorky kolem kladného čísla zmizí. */
function nahrad(koren: Uzel, nove: Map<string, number>, id: () => string): Uzel {
  const jdi = (u: Uzel, rodic?: Uzel, vpravo = false): Uzel => {
    if (nove.has(u.id)) {
      const c: Uzel = { d: "c", v: nove.get(u.id)!, id: id() };
      const zavorka = c.v < 0 && rodic && ((rodic.d === "o" && vpravo) || rodic.d === "m");
      return zavorka ? { d: "z", z: c, id: id() } : c;
    }
    switch (u.d) {
      case "o": return { ...u, a: jdi(u.a, u), b: jdi(u.b, u, true) };
      case "f": return { ...u, a: jdi(u.a), b: jdi(u.b) };
      case "m": return { ...u, z: jdi(u.z, u), e: jdi(u.e, u) };
      case "s": case "n": return { ...u, z: jdi(u.z, u) };
      case "z": {
        const z = jdi(u.z, u);
        if (z.d !== "c") return { ...u, z };
        const drzet = z.v < 0 && !!rodic && (rodic.d === "m" || (rodic.d === "o" && vpravo));
        return drzet ? { ...u, z } : z;
      }
      default: return u;
    }
  };
  return jdi(koren);
}
function dosad(koren: Uzel, h: Record<string, number>, id: () => string): Uzel | null {
  let chybi = false;
  const jdi = (u: Uzel, rodic?: Uzel, vpravo = false): Uzel => {
    if (u.d === "p") {
      if (!(u.jm in h)) { chybi = true; return u; }
      const c: Uzel = { d: "c", v: h[u.jm], id: id() };
      return c.v < 0 && rodic && (rodic.d === "m" || rodic.d === "o") && (vpravo || rodic.d === "m" || (rodic.d === "o" && rodic.op === "·")) ? { d: "z", z: c, id: id() } : c;
    }
    switch (u.d) {
      case "o": return { ...u, a: jdi(u.a, u), b: jdi(u.b, u, true) };
      case "f": return { ...u, a: jdi(u.a), b: jdi(u.b) };
      case "m": return { ...u, z: jdi(u.z, u), e: jdi(u.e, u) };
      case "s": case "n": case "z": return { ...u, z: jdi(u.z, u) };
      default: return u;
    }
  };
  const out = jdi(koren);
  return chybi ? null : out;
}
const pismena = (u: Uzel, out = new Set<string>()): Set<string> => {
  if (u.d === "p") out.add(u.jm);
  if ("a" in u) { pismena(u.a, out); pismena(u.b, out); }
  if ("z" in u) pismena(u.z, out);
  if (u.d === "m") pismena(u.e, out);
  return out;
};
/** Svodné „první kroky“: sousední čísla, která k sobě nepatří (2 + 3 v 2 + 3 · 4, 2 · 3 ve 2 · 3²). */
function svodne(koren: Uzel, spravne: string): string[] {
  const out: string[] = [];
  const vlevo = (u: Uzel): string | null => (u.d === "c" ? cislo(u.v) : u.d === "o" && !u.skryte ? vlevo(u.a) : null);
  const vpravo = (u: Uzel): string | null => (u.d === "c" ? cislo(u.v) : u.d === "o" && !u.skryte ? vpravo(u.b) : null);
  const jdi = (u: Uzel) => {
    if (u.d === "o" && !u.skryte) {
      const a = vpravo(u.a), b = vlevo(u.b);
      if (a && b && hod(u.a) === undefined || a && b && hod(u.b) === undefined) {
        const t = `${a} ${u.op} ${b}`;
        if (t !== spravne && !out.includes(t)) out.push(t);
      }
    }
    if ("a" in u) { jdi(u.a); jdi(u.b); }
    if ("z" in u) jdi(u.z);
  };
  jdi(koren);
  return out;
}

/** Rodič uzlu (závorku přeskočí). */
function rodic(koren: Uzel, id: string): Uzel | undefined {
  let out: Uzel | undefined;
  const jdi = (u: Uzel, p?: Uzel) => {
    if (u.id === id) { out = p; return; }
    const dal = u.d === "z" ? p : u;
    if ("a" in u) { jdi(u.a, dal); jdi(u.b, dal); }
    if ("z" in u) jdi(u.z, dal);
    if (u.d === "m") jdi(u.e, dal);
  };
  jdi(koren);
  return out;
}

const DRUH: Record<number, string> = { 3: "mocniny", 2: "násobení a dělení", 1: "sčítání a odčítání" };

// ───── scénář ─────

export function scenarVypoctu(zadani: string, odpoved?: string): Scenar | null {
  const vz = vyrazZeZadani(zadani);
  if (!vz) return null;
  let n = 0;
  const id = () => `u${n++}`;
  const zacatek = prectiVyraz(vz.tex, id);
  if (!zacatek) return null;
  const jmena = [...pismena(zacatek)];
  if (jmena.some((j) => !(j in vz.hodnoty))) return null;

  const stavy: Tok[][] = [];
  const pridejStav = (u: Uzel) => { const z = zapisUzlu(u); if (z) stavy.push(z.t); return z; };
  if (!pridejStav(zacatek)) return null;
  const radku = (m: Merit) => Math.max(...stavy.map((t) => rozloz(t, m, () => 0).radku));
  const zl = () => (stavy.some((t) => t.some((c) => c.z)) ? 24 : 0);
  const vyska = (m: Merit) => (radku(m) === 2 ? 190 + 2 * zl() : 138 + zl());
  const misto = (t: Tok[], m: Merit) => rozloz(t, m, (r, z) => (z === 2 ? (r === 0 ? 66 + zl() : 146 + 2 * zl()) : radku(m) === 2 ? 106 + zl() : 70 + zl()));
  const obraz = (f: (m: Merit) => string): Snimek => (m) => svg(vyska(m), f(m));
  const posun = (pred: Tok[], po: Tok[]): Snimek => obraz((m) => vyraz(misto(po, m), misto(pred, m)));

  const kroky: KrokPlatna[] = [];
  const druh = () => (kroky.length === 0 ? "kam" : kroky.length === 1 ? "krok" : "postup") as KrokPlatna["druh"];
  let u = zacatek, otazek = 0;

  // úvod
  const z0 = zapisUzlu(zacatek)!;
  const k0 = kandidati(zacatek) ?? [];
  const jedinaOperace = k0.length === 1 && k0[0].u === zacatek && !jmena.length;
  if (jmena.length) {
    const kdo = jmena.map((j) => `za ${j} číslo ${cislo(vz.hodnoty[j])}`).join(" a ");
    const zaporne = jmena.some((j) => vz.hodnoty[j] < 0);
    kroky.push({
      druh: "kam",
      text: `Nejdřív dosaď: ${kdo}.${zaporne ? " Záporné číslo dosazuj do závorky." : z0.t.some((x, i) => /^[a-z]/.test(x.t) && /^\d/.test(z0.t[i - 1]?.t ?? "")) ? " Kde je číslo hned u písmene, patří mezi ně krát." : ""}`,
      snimky: [obraz((m) => {
        const l = misto(z0.t, m);
        return vyraz(l) + z0.t.map((x, i) => [x, i] as const).filter(([x]) => jmena.includes(x.t[0]) && x.t.length <= 2 && /^[a-z]/.test(x.t))
          .map(([x, i], j) => text(l.mista[i].x + l.mista[i].w / 2, l.mista[i].y - l.velikost - 8, cislo(vz.hodnoty[x.t[0]]), { s: 17, trida: "pl-modra pl-hop", styl: `--d:${(0.2 + j * 0.3).toFixed(1)}s` })).join("");
      })],
    });
    const po = dosad(zacatek, vz.hodnoty, id);
    if (!po) return null;
    const zp = pridejStav(po);
    if (!zp) return null;
    let otazka: OtazkaPlatna | undefined;
    const mocninaZap = jmena.find((j) => vz.hodnoty[j] < 0 && z0.t.some((x) => x.t.startsWith(j) && x.t.length > 1));
    if (mocninaZap) {
      const v = vz.hodnoty[mocninaZap], e = z0.t.find((x) => x.t.startsWith(mocninaZap) && x.t.length > 1)!.t.slice(1);
      otazka = { otazka: `Jak zapíšeš ${mocninaZap}${e} po dosazení?`, moznosti: [`(${cislo(v)})${e}`, `${cislo(v)}${e}`], ok: "Záporné číslo dosazuj do závorky, jinak by se umocnilo jen bez minusu.", chyba: `Bez závorky by se umocnilo jen ${abs(v)} a minus by zůstal. Správně je (${cislo(v)})${e}.` };
      otazek++;
    }
    kroky.push({
      druh: druh(),
      text: otazka ? "Teď čísla dosaď." : "Dosaď čísla místo písmen.",
      ...(otazka ? { otazka, pred: obraz((m) => vyraz(misto(z0.t, m))) } : {}),
      snimky: [posun(z0.t, zp.t)],
      radky: [{ vypocet: text_(zp), poznamka: "dosazeno" }],
    });
    u = po;
  }

  // počítání po krocích
  for (let bezpeci = 0; bezpeci < 20; bezpeci++) {
    const k = kandidati(u);
    if (!k) return null;
    if (!k.length) break;
    const hl = Math.max(...k.map((x) => x.hloubka)), pr = Math.max(...k.filter((x) => x.hloubka === hl).map((x) => x.priorita));
    const ted = k.filter((x) => x.hloubka === hl && x.priorita === pr);
    const zPred = zapisUzlu(u)!;
    const popisy = ted.map((x) => `${textUzlu(x.u)} = ${cislo(x.v)}`);
    const seznam = popisy.length > 1 ? `${popisy.slice(0, -1).join(", ")} a ${popisy[popisy.length - 1]}` : popisy[0];
    const rodice = ted.map((x) => rodic(u, x.u.id)?.d);
    const nove = nahrad(u, new Map(ted.map((x) => [x.u.id, x.v])), id);
    const zPo = zapisUzlu(nove);
    if (!zPo) return null;
    const posledni = ted.length === 1 && hod(nove) !== undefined;

    if (jedinaOperace) {
      // 3⁴ nebo √49: rozepsat, co to znamená, a výpočet nechat žákovi
      const x = ted[0].u, t = textUzlu(x);
      const vysvetleni = x.d === "m" && x.e.d === "c" && Number.isInteger(x.e.v) && x.e.v >= 2 && x.e.v <= 6
        ? `${t} znamená ${Array(x.e.v).fill(cislo(hod(x.z)!).replace(/^−.*/, `(${cislo(hod(x.z)!)})`)).join(" · ")}.`
        : x.d === "s" ? `${t} je číslo, které krát samo sebe dá ${cislo(hod(x.z)!)}.` : `Spočítej ${t}.`;
      kroky.push({ druh: "kam", text: vysvetleni, snimky: [obraz((m) => { const l = misto(zPred.t, m); return podklad(l, 0, zPred.t.length - 1) + vyraz(l); })] });
      kroky.push({ druh: "kam", dopocitej: true, text: `${vysvetleni} Spočítej to a výsledek napiš do políčka.`, snimky: [obraz((m) => { const l = misto(zPred.t, m); return vyraz(l) + svorka(l, 0, zPred.t.length - 1, "?", m, "cervena"); })] });
      u = nove;
      break;
    }

    const svorky = (m: Merit, l: Rozlozeni, popis: (i: number) => string, barva: "modra" | "cervena" = "modra") =>
      ted.map((x) => { const [od, doo] = zPred.kde.get(x.u.id)!; return podklad(l, od, doo); }).join("") + vyraz(l)
      + ted.map((x, i) => { const [od, doo] = zPred.kde.get(x.u.id)!; return svorka(l, od, doo, popis(i), m, barva, 0.4 + i * 0.5); }).join("");
    if (posledni) {
      kroky.push({
        druh: kroky.length ? kroky[kroky.length - 1].druh : "kam",
        dopocitej: true,
        text: `Zbývá poslední výpočet: ${ted[0].u.d === "f" ? `${cislo(hod(ted[0].u.a)!)} : ${cislo(hod(ted[0].u.b)!)}` : textUzlu(ted[0].u)}. Ten je tvůj, výsledek napiš do políčka.`,
        snimky: [obraz((m) => svorky(m, misto(zPred.t, m), () => "?", "cervena"))],
      });
      u = nove;
      break;
    }
    // otázka: co první (jen když je v čem se splést) a u mocniny záporného čísla
    let otazka: OtazkaPlatna | undefined;
    const spravne = textUzlu(ted[0].u);
    const zaporna = ted.find((x) => x.u.d === "m" && (hod(x.u.z) ?? 0) < 0 || x.u.d === "n");
    const znamenka = ted.find((x) => x.u.d === "o" && (x.u.op === "−" || x.u.op === "·") && (hod(x.u.b) ?? 0) < 0);
    if (!zaporna && znamenka && znamenka.u.d === "o" && otazek < (znamenka.u.op === "−" ? 3 : 2)) {
      const t = textUzlu(znamenka.u), a = hod(znamenka.u.a)!, b = hod(znamenka.u.b)!;
      const spatne = znamenka.u.op === "−" ? a + b : -znamenka.v;
      otazka = { otazka: `Kolik je ${t}?`, moznosti: [cislo(znamenka.v), cislo(spatne)], ok: znamenka.u.op === "−" ? "Odečíst záporné číslo je to samé jako ho přičíst." : "Kladné krát záporné je záporné, záporné krát záporné kladné.", chyba: znamenka.u.op === "−" ? `Minus a minus dá plus: ${t} = ${cislo(a)} + ${abs(b)} = ${cislo(znamenka.v)}.` : `${t} = ${cislo(znamenka.v)}.` };
      otazek++;
    } else if (otazek < 2 && zaporna) {
      const t = textUzlu(zaporna.u);
      otazka = { otazka: `Kolik je ${t}?`, moznosti: [cislo(zaporna.v), cislo(-zaporna.v)], ok: zaporna.u.d === "n" ? "Mocnina má přednost, minus se přidá až potom." : "Záporné číslo na sudou mocninu je kladné, na lichou záporné.", chyba: `${t} = ${cislo(zaporna.v)}.` };
      otazek++;
    } else if (otazek < 2 && kroky.length <= (jmena.length ? 2 : 1)) {
      const jine = svodne(u, spravne).slice(0, 2);
      if (jine.length) {
        otazka = { otazka: "Co spočítáš jako první?", moznosti: [spravne, ...jine], ok: `${ted[0].hloubka ? "Nejdřív závorka" : `Přednost mají ${DRUH[pr]}`}.`, chyba: `${ted[0].hloubka ? "Nejdřív se počítá uvnitř závorky" : `Přednost mají ${DRUH[pr]}`}. Na řadě je ${spravne}.` };
        otazek++;
      }
    }
    const co = rodice.every((d) => d === "s") && pr < 3 ? "Pod odmocninou spočítej, co tam je"
      : rodice.every((d) => d === "f") && pr < 3 ? "Nejdřív čitatel a jmenovatel"
      : ted.every((x) => x.u.d === "f") ? "Zlomková čára znamená dělení"
      : ted[0].hloubka && pr === 1 ? (ted.length > 1 ? "Spočítej závorky" : "Spočítej závorku") : pr === 3 ? (ted.some((x) => x.u.d === "s") ? "Mocniny a odmocniny mají přednost" : ted.length > 1 ? "Nejdřív mocniny" : "Mocnina má přednost") : pr === 2 ? (ted.length > 1 ? "Teď násobení a dělení" : "Násobení a dělení mají přednost") : "Zbývá sčítání a odčítání, zleva";
    kroky.push({
      druh: druh(),
      text: otazka ? (otazka.otazka.startsWith("Co") ? "Podívej se, co má přednost." : `${co}.`) : `${co}: ${seznam}.`,
      ...(otazka ? { otazka, pred: obraz((m) => vyraz(misto(zPred.t, m))) } : {}),
      snimky: [obraz((m) => svorky(m, misto(zPred.t, m), (i) => cislo(ted[i].v))), posun(zPred.t, zPo.t)],
      radky: [{ vypocet: text_(zPo), poznamka: pr === 3 ? (ted.some((x) => x.u.d === "s") ? "odmocnina" : "mocnina") : ted.every((x) => x.u.d === "f") ? "zlomek" : rodice.every((d) => d === "s") ? "pod odmocninou" : rodice.every((d) => d === "f") ? "čitatel, jmenovatel" : ted[0].hloubka && pr === 1 ? "závorka" : DRUH[pr] }],
    });
    stavy.push(zPo.t);
    u = nove;
  }

  const v = hod(u);
  if (v === undefined || kroky.length < 2 || !kroky[kroky.length - 1].dopocitej) return null;
  if (odpoved !== undefined) {
    const o = odpoved.replace(/\$|\s| /g, "").replace(/[−–]/g, "-").replace(",", ".");
    if (!/^-?\d+(\.\d+)?$/.test(o) || Math.abs(Number(o) - v) > 1e-9) return null;
  }
  const puvodni = text_(z0);
  kroky.push({
    druh: "reseni",
    text: `Výsledek je ${cislo(v)}.`,
    snimky: [obraz((m) => text(180, vyska(m) / 2 + 16, cislo(v), { s: 46, trida: "pl-zelena pl-hop" }))],
    radky: [{ vypocet: puvodni.length <= 24 ? `${puvodni} = ${cislo(v)}` : `= ${cislo(v)}`, vysledek: true }],
  });
  const zaporneDosazeni = jmena.some((j) => vz.hodnoty[j] < 0);
  return {
    nazev: jmena.length ? "Dosazení do výrazu" : "Výpočet",
    kroky,
    rada: zaporneDosazeni ? "Zkontroluj znaménka: záporné číslo patří do závorky a mocnina má přednost." : "Zkontroluj pořadí: závorky, mocniny, násobení a dělení, nakonec sčítání a odčítání.",
    pozor: zaporneDosazeni ? "Záporné číslo dosazuj do závorky: (−2)² = 4, ale −2² = −4."
      : jedinaOperace ? (zacatek.d === "s" ? "Odmocnina z čísla je číslo, které krát samo sebe dá to číslo." : "Mocnina neznamená násobit exponentem: 3⁴ je 3 · 3 · 3 · 3, ne 3 · 4.")
        : "Nejdřív závorky, pak mocniny a odmocniny, potom násobení a dělení, nakonec sčítání a odčítání.",
  };
}
