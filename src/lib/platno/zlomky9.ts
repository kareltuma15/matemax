import type { KrokPlatna, Merit, OtazkaPlatna, Scenar, Snimek } from "./typy";
import { podklad, rozloz, stredClenu, svg, svorka, text, vyraz, type Clen as Tok } from "./kresleni";

/**
 * Scénář „počítání se zlomky“ pro 9. třídu (rozbor s Hexíkem všude, Karel 21. 12. 2026).
 * Výraz se zlomky se přečte ze zadání a počítá se po jedné operaci podle přednosti. Každá operace má své kroky:
 *   - smíšená čísla a desetinná čísla se nejdřív převedou na zlomky,
 *   - sčítání a odčítání: společný jmenovatel (nad zlomky „· 3“), pak čitatele, jmenovatel zůstává,
 *   - násobení: čitatel krát čitatel, jmenovatel krát jmenovatel, hned zkrátit,
 *   - dělení: násobit převráceným zlomkem (převrácený zlomek červeně),
 *   - složený zlomek: hlavní zlomková čára = dělení.
 * Poslední výpočet zbude na žákovi. Co scénář neumí (písmena, odmocniny, slovní úlohy), vrátí null.
 */

type Op = "+" | "−" | "·" | ":";
/** Číslo jako zlomek c/j (j > 0); `smis` = zapsané smíšeným číslem, `des` = zapsané desetinným číslem. */
interface Hodnota { d: "q"; c: number; j: number; id: string; smis?: boolean; des?: string }
type Uzel =
  | Hodnota
  | { d: "o"; op: Op; a: Uzel; b: Uzel; id: string }
  | { d: "z"; z: Uzel; id: string }
  | { d: "m"; z: Uzel; e: number; id: string }
  | { d: "n"; z: Uzel; id: string }
  | { d: "f"; a: Uzel; b: Uzel; id: string };

const nsd = (a: number, b: number): number => (b ? nsd(b, a % b) : Math.abs(a));
const nsn = (a: number, b: number) => (a / nsd(a, b)) * b;
const zkrat = (c: number, j: number): [number, number] => { const g = nsd(c, j) || 1; return [c / g, j / g]; };
const cislo = (x: number) => (x < 0 ? "−" : "") + String(Math.abs(x)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const zlomekText = (c: number, j: number) => (j === 1 ? cislo(c) : `${cislo(c)}/${j}`);
const smisenyText = (c: number, j: number) => {
  if (j === 1 || Math.abs(c) < j) return zlomekText(c, j);
  const cele = Math.trunc(Math.abs(c) / j), zb = Math.abs(c) % j;
  return `${c < 0 ? "−" : ""}${cele}${zb ? ` ${zb}/${j}` : ""}`;
};
const HORNI: Record<string, string> = { "2": "²", "3": "³", "4": "⁴" };

// ───── čtení ─────

function prectiVyraz(tex: string, id: () => string): Uzel | null {
  const s = tex.replace(/\\left|\\right/g, "").replace(/\\cdot|\\times|×/g, "·").replace(/\\div/g, ":").replace(/\{,\}/g, ",")
    .replace(/[-–]/g, "−").replace(/\\[,;!]|~/g, "").replace(/\s+/g, "");
  const t = s.match(/\\d?frac|\d+(?:,\d+)?|[\^{}()·:+−]/g) ?? [];
  if (t.join("") !== s) return null;
  let i = 0;
  const vezmi = (x: string) => (t[i] === x ? (i++, true) : false);
  const zlomekCisel = (k: number) => /frac$/.test(t[k] ?? "") && t[k + 1] === "{" && /^\d+$/.test(t[k + 2] ?? "") && t[k + 3] === "}" && t[k + 4] === "{" && /^\d+$/.test(t[k + 5] ?? "") && t[k + 6] === "}";
  function soucet(): Uzel | null {
    let a = soucin();
    while (a && (t[i] === "+" || t[i] === "−")) { const op = t[i++] as Op, b = soucin(); if (!b) return null; a = { d: "o", op, a, b, id: id() }; }
    return a;
  }
  function soucin(): Uzel | null {
    let a = unarni();
    while (a && (t[i] === "·" || t[i] === ":")) { const op = t[i++] as Op, b = unarni(); if (!b) return null; a = { d: "o", op, a, b, id: id() }; }
    return a;
  }
  function unarni(): Uzel | null {
    if (vezmi("−")) {
      const z = unarni();
      // −3/4 je jedno číslo, ne krok výpočtu
      return z && (z.d === "q" ? { ...z, c: -z.c } : { d: "n", z, id: id() });
    }
    const z = atom();
    if (!z || !vezmi("^")) return z;
    const e = vezmi("{") ? t[i++] : t[i++];
    if (t[i - 2] === "{" && !vezmi("}")) return null;
    return /^[234]$/.test(e ?? "") ? { d: "m", z, e: Number(e), id: id() } : null;
  }
  function atom(): Uzel | null {
    const x = t[i];
    if (x === undefined) return null;
    if (/^\d+,\d+$/.test(x)) { i++; const [c, d] = x.split(","); const j = 10 ** d.length; return { d: "q", c: Number(c) * j + Number(d), j, id: id(), des: x }; }
    if (/^\d+$/.test(x)) {
      i++;
      // 2\frac{3}{4} = smíšené číslo
      if (zlomekCisel(i)) { const c = Number(t[i + 2]), j = Number(t[i + 5]); i += 7; return { d: "q", c: Number(x) * j + c, j, id: id(), smis: true }; }
      return { d: "q", c: Number(x), j: 1, id: id() };
    }
    if (zlomekCisel(i)) { const c = Number(t[i + 2]), j = Number(t[i + 5]); i += 7; return j ? { d: "q", c, j, id: id() } : null; }
    if (/frac$/.test(x)) {
      i++;
      if (!vezmi("{")) return null;
      const a = soucet();
      if (!a || !vezmi("}") || !vezmi("{")) return null;
      const b = soucet();
      return b && vezmi("}") ? { d: "f", a, b, id: id() } : null;
    }
    if (vezmi("(")) { const z = soucet(); return z && vezmi(")") ? { d: "z", z, id: id() } : null; }
    if (vezmi("{")) { const z = soucet(); return z && vezmi("}") ? z : null; }
    return null;
  }
  const u = soucet();
  return u && i === t.length ? u : null;
}

/** Zadání „Vypočítej: $…$“ (i „Vypočtěte a výsledek zapište zlomkem…: $…$“ a holý LaTeX „… = ?“) → LaTeX výrazu. */
export function zlomkyZeZadani(zadani: string): string | null {
  const z = zadani.trim();
  const m = z.match(/^(?:Vypočítej|Vypočti|Vypočítejte|Vypočtěte|Vypočtete)\b[^$]*?\$(.+)\$\s*\.?$/);
  if (m) return m[1].includes("$") ? null : m[1].replace(/=\s*\?\s*$/, "");
  if (/^[\\$\d(]/.test(z) && !/[a-zá-ž]{2,}(?![a-z]*\{)/i.test(z.replace(/\\[a-z]+/gi, ""))) return z.replace(/\$/g, "").replace(/=\s*\?\s*$/, "").replace(/\.$/, "");
  return null;
}

// ───── zápis ─────

interface Zapis { t: Tok[]; kde: Map<string, [number, number]> }
function zapisUzlu(koren: Uzel): Zapis {
  const t: Tok[] = [], kde = new Map<string, [number, number]>();
  const jdi = (u: Uzel) => {
    const od = t.length;
    switch (u.d) {
      case "q":
        if (u.des) t.push({ t: u.des, id: u.id });
        else if (u.j === 1) t.push({ t: cislo(u.c), id: u.id });
        else if (u.smis) {
          const cele = Math.trunc(u.c / u.j), zb = u.c % u.j;
          t.push({ t: String(cele), id: `${u.id}c` }, { t: `${zb}/${u.j}`, id: u.id, z: [String(zb), String(u.j)] });
        } else {
          if (u.c < 0) t.push({ t: "−", id: `${u.id}−` });
          t.push({ t: `${Math.abs(u.c)}/${u.j}`, id: u.id, z: [String(Math.abs(u.c)), String(u.j)] });
        }
        break;
      case "o": jdi(u.a); t.push({ t: u.op, id: `${u.id}o` }); jdi(u.b); break;
      case "z": t.push({ t: "(", id: `${u.id}(` }); jdi(u.z); t.push({ t: ")", id: `${u.id})` }); break;
      case "m": {
        const zav = u.z.d === "q" && (u.z.j !== 1 || u.z.c < 0);
        if (zav) t.push({ t: "(", id: `${u.id}(` });
        jdi(u.z);
        if (zav) t.push({ t: `)${HORNI[u.e]}`, id: `${u.id})` });
        else t[t.length - 1] = { ...t[t.length - 1], t: t[t.length - 1].t + HORNI[u.e] };
        break;
      }
      case "n": t.push({ t: "−", id: `${u.id}n` }); jdi(u.z); break;
      case "f": {
        const a = zapisUzlu(u.a), b = zapisUzlu(u.b), ta = textZapisu(a), tb = textZapisu(b);
        const zav = (x: string) => (/\s|^−/.test(x) ? `(${x})` : x);
        t.push({ t: `${zav(ta)} : ${zav(tb)}`, id: u.id, z: [ta, tb] });
        for (const v of [...a.kde.keys(), ...b.kde.keys()]) kde.set(v, [od, od]);
        break;
      }
    }
    kde.set(u.id, [od, t.length - 1]);
  };
  jdi(koren);
  return { t, kde };
}
function textZapisu(z: Zapis, od = 0, doo = z.t.length - 1): string {
  return z.t.slice(od, doo + 1).map((x, i) => {
    const pred = z.t[od + i - 1]?.t;
    if (["+", "−", "·", ":"].includes(x.t) && !(i === 0 || pred === "(")) return ` ${x.t} `;
    // smíšené číslo: mezera mezi celou částí a zlomkem
    if (x.z && pred && /^\d+$/.test(pred) && !(z.t[od + i - 1].z)) return ` ${x.t}`;
    return x.t;
  }).join("").replace(/ /g, " ");
}
const textUzlu = (u: Uzel) => textZapisu(zapisUzlu(u));

// ───── počítání ─────

const hodnota = (u: Uzel): Hodnota | undefined => (u.d === "q" ? u : u.d === "z" ? hodnota(u.z) : undefined);
const PRIORITA: Record<string, number> = { m: 3, n: 3, "·": 2, ":": 2, f: 2, "+": 1, "−": 1 };
interface Kandidat { u: Uzel; hloubka: number; priorita: number; poradi: number }
function kandidati(koren: Uzel): Kandidat[] {
  const out: Kandidat[] = [];
  let poradi = 0;
  const jdi = (u: Uzel, h: number) => {
    poradi++;
    if (u.d === "o" || u.d === "f") {
      if (hodnota(u.a) && hodnota(u.b)) out.push({ u, hloubka: h, priorita: PRIORITA[u.d === "o" ? u.op : "f"], poradi });
      else { jdi(u.a, h + (u.d === "f" ? 1 : 0)); jdi(u.b, h + (u.d === "f" ? 1 : 0)); }
    } else if (u.d === "m" || u.d === "n") {
      if (hodnota(u.z)) out.push({ u, hloubka: h, priorita: 3, poradi });
      else jdi(u.z, h + 1);
    } else if (u.d === "z") jdi(u.z, h + 1);
  };
  jdi(koren, 0);
  return out;
}
/** Nahradí uzly podle mapy; závorky kolem samotného kladného čísla zmizí, záporné číslo vpravo od znaménka závorku dostane. */
function nahrad(koren: Uzel, nove: Map<string, Uzel>, id: () => string): Uzel {
  const jdi = (u: Uzel, rodic?: Uzel, vpravo = false): Uzel => {
    const n = nove.get(u.id);
    if (n) return n.d === "q" && n.c < 0 && rodic && ((rodic.d === "o" && (vpravo || rodic.op === "·" || rodic.op === ":")) || rodic.d === "m") ? { d: "z", z: n, id: id() } : n;
    switch (u.d) {
      case "o": return { ...u, a: jdi(u.a, u), b: jdi(u.b, u, true) };
      case "f": return { ...u, a: jdi(u.a), b: jdi(u.b) };
      case "m": case "n": return { ...u, z: jdi(u.z, u) };
      case "z": {
        const z = jdi(u.z, u);
        if (z.d !== "q") return { ...u, z };
        const drzet = z.c < 0 && !!rodic && (rodic.d === "m" || (rodic.d === "o" && vpravo));
        return drzet ? { ...u, z } : z;
      }
      default: return u;
    }
  };
  return jdi(koren);
}
const listy = (u: Uzel, out: Hodnota[] = []): Hodnota[] => {
  if (u.d === "q") out.push(u);
  if ("a" in u) { listy(u.a, out); listy(u.b, out); }
  if ("z" in u) listy(u.z, out);
  return out;
};
const hodnotaCela = (u: Uzel): [number, number] | null => {
  switch (u.d) {
    case "q": return [u.c, u.j];
    case "z": return hodnotaCela(u.z);
    case "n": { const v = hodnotaCela(u.z); return v && [-v[0], v[1]]; }
    case "m": { const v = hodnotaCela(u.z); return v && [v[0] ** u.e, v[1] ** u.e]; }
    case "o": case "f": {
      const a = hodnotaCela(u.a), b = hodnotaCela(u.b);
      if (!a || !b) return null;
      const op = u.d === "f" ? ":" : u.op;
      const [c, j] = op === "+" ? [a[0] * b[1] + b[0] * a[1], a[1] * b[1]] : op === "−" ? [a[0] * b[1] - b[0] * a[1], a[1] * b[1]] : op === "·" ? [a[0] * b[0], a[1] * b[1]] : [a[0] * b[1], a[1] * b[0]];
      if (j === 0) return null;
      return zkrat(j < 0 ? -c : c, Math.abs(j));
    }
  }
};
/** Odpověď „5 1/4“, „−3/2“, „7“ → [c, j] v základním tvaru. */
function prectiOdpoved(o: string): [number, number] | null {
  const s = o.replace(/\$|\\[dt]?frac\{(\d+)\}\{(\d+)\}/g, (m, a, b) => (a ? `${a}/${b}` : "")).replace(/[−–]/g, "-").replace(/ /g, " ").trim();
  let m = s.match(/^(-?)(\d+)\s+(\d+)\/(\d+)$/);
  if (m) { const j = Number(m[4]); return zkrat((Number(m[2]) * j + Number(m[3])) * (m[1] ? -1 : 1), j); }
  m = s.match(/^(-?\d+)\/(\d+)$/);
  if (m) return zkrat(Number(m[1]), Number(m[2]));
  m = s.match(/^-?\d+$/);
  return m ? [Number(s), 1] : null;
}

// ───── scénář ─────

export function scenarZlomku(zadani: string, odpoved?: string): Scenar | null {
  if (/^(Zkrať|Převeď)/.test(zadani)) return scenarPrevodu(zadani, odpoved);
  const tex = zlomkyZeZadani(zadani);
  if (!tex) return null;
  let n = 0;
  const id = () => `z${n++}`;
  const zacatek = prectiVyraz(tex, id);
  if (!zacatek || zacatek.d === "q") return null;
  const vysledek = hodnotaCela(zacatek);
  if (!vysledek) return null;
  if (odpoved !== undefined) {
    const o = prectiOdpoved(odpoved);
    if (!o || o[0] !== vysledek[0] || o[1] !== vysledek[1]) return null;
  }
  const vysledekSmis = odpoved !== undefined && /^\s*[−-]?\d+\s+\d+\/\d+\s*$/.test(odpoved.replace(/ /g, " "));

  const stavy: Tok[][] = [zapisUzlu(zacatek).t];
  const radku = (m: Merit) => Math.max(...stavy.map((t) => rozloz(t, m, () => 0).radku));
  const vyska = (m: Merit) => (radku(m) === 2 ? 250 : 168);
  const misto = (t: Tok[], m: Merit) => rozloz(t, m, (r, z) => (z === 2 ? (r === 0 ? 92 : 192) : radku(m) === 2 ? 142 : 98));
  const obraz = (f: (m: Merit) => string): Snimek => (m) => svg(vyska(m), f(m));
  const posun = (pred: Tok[], po: Tok[], barvy: Record<string, string> = {}): Snimek => obraz((m) => vyraz(misto(po, m), misto(pred, m), barvy));
  const kroky: KrokPlatna[] = [];
  const druh = () => (kroky.length === 0 ? "kam" : kroky.length === 1 ? "krok" : "postup") as KrokPlatna["druh"];
  let cara = false;
  let u: Uzel = zacatek, otazek = 0, otazkaJmenovatel = false, otazkaDeleni = false;
  const svorkyPod = (zPred: Zapis, uzly: Uzel[], popis: (i: number) => string, barva: "modra" | "cervena" = "modra") => (m: Merit) => {
    const l = misto(zPred.t, m);
    return uzly.map((x) => { const [od, doo] = zPred.kde.get(x.id)!; return podklad(l, od, doo); }).join("") + vyraz(l)
      + uzly.map((x, i) => { const [od, doo] = zPred.kde.get(x.id)!; return svorka(l, od, doo, popis(i), m, barva, 0.4 + i * 0.5); }).join("");
  };
  const konec = (vysvetleni: string, zPred: Zapis, ted: Uzel) => {
    if (!kroky.length) kroky.push({ druh: "kam", text: vysvetleni, snimky: [obraz((m) => { const l = misto(zPred.t, m), [od, doo] = zPred.kde.get(ted.id)!; return podklad(l, od, doo) + vyraz(l); })] });
    kroky.push({ druh: kroky[kroky.length - 1].druh, dopocitej: true, text: posledniText(vysvetleni), snimky: [obraz(svorkyPod(zPred, [ted], () => "?", "cervena"))] });
  };
  const posledniText = (t: string) => `${t} Ten výpočet je tvůj, výsledek napiš do políčka${vysledek[1] === 1 ? "" : " v základním tvaru"}.`;

  for (let bezpeci = 0; bezpeci < 30; bezpeci++) {
    const zPred = zapisUzlu(u);
    // 1) smíšená a desetinná čísla na zlomky
    const prevest = listy(u).filter((x) => x.smis || x.des);
    if (prevest.length) {
      const nove = new Map<string, Uzel>(prevest.map((x) => { const [c, j] = x.des ? zkrat(x.c, x.j) : [x.c, x.j]; return [x.id, { d: "q", c, j, id: id() }]; }));
      const po = nahrad(u, nove, id), zPo = zapisUzlu(po);
      const smis = prevest.filter((x) => x.smis), des = prevest.filter((x) => x.des);
      const popis = (x: Hodnota) => (x.des ? `${x.des} = ${x.c}/${x.j}${nsd(x.c, x.j) > 1 ? ` = ${zlomekText(...zkrat(x.c, x.j))}` : ""}` : `${Math.trunc(x.c / x.j)} · ${x.j} + ${x.c % x.j} = ${x.c}`);
      kroky.push({
        druh: druh(),
        text: smis.length
          ? `Nejdřív převeď smíšená čísla na zlomky: celé krát jmenovatel plus čitatel. ${smis.map((x) => `${Math.trunc(x.c / x.j)} ${x.c % x.j}/${x.j} = ${x.c}/${x.j}`).join(", ")}.${des.length ? " Desetinná čísla taky převeď na zlomky." : ""}`
          : `Desetinné číslo převeď na zlomek: ${des.map((x) => popis(x)).join(", ")}.`,
        snimky: [obraz(svorkyPod(zPred, prevest, (i) => popis(prevest[i]))), posun(zPred.t, zPo.t)],
        radky: [{ vypocet: textZapisu(zPo), poznamka: smis.length ? "smíšená čísla na zlomky" : "desetinné číslo na zlomek" }],
      });
      stavy.push(zPo.t);
      u = po;
      continue;
    }
    const k = kandidati(u);
    if (!k.length) break;
    const hl = Math.max(...k.map((x) => x.hloubka)), pr = Math.max(...k.filter((x) => x.hloubka === hl).map((x) => x.priorita));
    const ted = k.filter((x) => x.hloubka === hl && x.priorita === pr).sort((a, b) => a.poradi - b.poradi)[0].u;
    const posledni = k.length === 1 && jedinyZbytek(u, ted);

    const zapis = (novy: Uzel, barvy: Record<string, string>, textKroku: string, poznamka: string, popisSvorky: string, otazka?: OtazkaPlatna) => {
      const po = nahrad(u, new Map([[ted.id, novy]]), id), zPo = zapisUzlu(po);
      kroky.push({
        druh: druh(),
        text: textKroku,
        ...(otazka ? { otazka, pred: obraz((m) => vyraz(misto(zPred.t, m))) } : {}),
        snimky: [obraz(svorkyPod(zPred, [ted], () => popisSvorky)), posun(zPred.t, zPo.t, barvy)],
        radky: [{ vypocet: textZapisu(zPo), poznamka }],
      });
      stavy.push(zPo.t);
      u = po;
    };

    if (ted.d === "f") {
      // složený zlomek: čára = dělení
      const a = hodnota(ted.a)!, b = hodnota(ted.b)!;
      const novy: Uzel = { d: "o", op: ":", a: { ...a, id: id() }, b: b.c < 0 ? { d: "z", z: { ...b, id: id() }, id: id() } : { ...b, id: id() }, id: id() };
      // hlavní zlomková čára = dělení; samostatný krok by jen opakoval řádek, řekne se to u dělení
      u = nahrad(u, new Map([[ted.id, novy]]), id);
      cara = true;
      continue;
    }
    if (ted.d === "n" || ted.d === "m") {
      const a = hodnota(ted.z)!;
      const [c, j] = ted.d === "n" ? [-a.c, a.j] : zkrat(a.c ** ted.e, a.j ** ted.e);
      const popis = ted.d === "n" ? zlomekText(c, j) : `${a.c < 0 ? `(${cislo(a.c)})` : a.c}${HORNI[ted.e]}/${a.j}${HORNI[ted.e]} = ${zlomekText(c, j)}`;
      if (posledni) { konec(`Umocni čitatel i jmenovatel: ${textUzlu(ted)}.`, zPred, ted); break; }
      zapis({ d: "q", c, j, id: id() }, {}, ted.d === "m" ? `Mocnina má přednost. Umocni čitatel i jmenovatel: ${popis}.` : "Minus před číslem.", ted.d === "m" ? "mocnina" : "znaménko", popis);
      continue;
    }
    if (ted.d !== "o") break;
    const a = hodnota(ted.a)!, b = hodnota(ted.b)!;
    if (ted.op === "+" || ted.op === "−") {
      if (a.j !== b.j) {
        // společný jmenovatel
        const s = nsn(a.j, b.j), ka = s / a.j, kb = s / b.j;
        const na: Hodnota = { d: "q", c: a.c * ka, j: s, id: id() }, nb: Hodnota = { d: "q", c: b.c * kb, j: s, id: id() };
        const novy: Uzel = { ...ted, a: ted.a.d === "z" ? { ...ted.a, z: na } : na, b: ted.b.d === "z" ? { ...ted.b, z: nb } : nb };
        const po = nahrad(u, new Map([[ted.id, novy]]), id), zPo = zapisUzlu(po);
        let otazka: OtazkaPlatna | undefined;
        const cele = a.j === 1 || b.j === 1;
        if (!cele && !otazkaJmenovatel && otazek < 3) {
          const spatne = [a.j * b.j, a.j + b.j, Math.max(a.j, b.j), 2 * s].filter((x) => x !== s);
          otazka = { otazka: `Jaký je nejmenší společný jmenovatel ${a.j} a ${b.j}?`, moznosti: [String(s), ...[...new Set(spatne)].slice(0, 2).map(String)], ok: `${s} jde vydělit ${a.j} i ${b.j} a menší takové číslo není.`, chyba: `Hledáš nejmenší číslo, které jde vydělit ${a.j} i ${b.j}. To je ${s}.` };
          otazkaJmenovatel = true; otazek++;
        }
        const rozsir = [[ka, a], [kb, b]].filter(([kk]) => (kk as number) > 1) as [number, Hodnota][];
        kroky.push({
          druh: druh(),
          text: otazka ? `Zlomky s různým jmenovatelem nejde rovnou ${ted.op === "+" ? "sečíst" : "odečíst"}. Převeď je na společný jmenovatel.`
            : cele ? `Celé číslo zapiš jako zlomek se jmenovatelem ${s}: ${[a, b].filter((x) => x.j === 1).map((x) => `${cislo(x.c)} = ${cislo(x.c * s)}/${s}`).join(", ")}.` : `Převeď zlomky na společný jmenovatel ${s}: ${rozsir.map(([kk, x]) => `${zlomekText(x.c, x.j)} rozšiř ${kk}`).join(", ")}.`,
          ...(otazka ? { otazka, pred: obraz((m) => vyraz(misto(zPred.t, m))) } : {}),
          snimky: [obraz((m) => {
            const l = misto(zPred.t, m);
            return vyraz(l) + rozsir.map(([kk, x], i) => {
              const [od] = zPred.kde.get(x.id)!, st = stredClenu(l, od);
              return text(st.x, st.y - 10, `· ${kk}`, { s: 17, trida: "pl-modra pl-hop", styl: `--d:${(0.3 + i * 0.4).toFixed(1)}s` });
            }).join("");
          }), posun(zPred.t, zPo.t)],
          radky: [{ vypocet: textZapisu(zPo), poznamka: `společný jmenovatel ${s}` }],
        });
        stavy.push(zPo.t);
        u = po;
        continue;
      }
      const c = ted.op === "+" ? a.c + b.c : a.c - b.c, [zc, zj] = zkrat(c, a.j);
      const popis = `${zlomekText(c, a.j)}${zj !== a.j ? ` = ${zlomekText(zc, zj)}` : ""}`;
      if (posledni) { konec(`Jmenovatele jsou stejné, ${ted.op === "+" ? "sečti" : "odečti"} čitatele a jmenovatel nech: ${textUzlu(ted)}.`, zPred, ted); break; }
      zapis({ d: "q", c: zc, j: zj, id: id() }, {}, `Jmenovatele jsou stejné: ${ted.op === "+" ? "sečti" : "odečti"} čitatele, jmenovatel zůstává. ${textUzlu(ted)} = ${popis}.`, zj !== a.j ? "čitatele, zkráceno" : "čitatele", popis);
      continue;
    }
    if (ted.op === ":") {
      if (b.c === 0) return null;
      const prevraceny: Hodnota = { d: "q", c: b.c < 0 ? -b.j : b.j, j: Math.abs(b.c), id: id() };
      const novy: Uzel = { d: "o", op: "·", a: ted.a, b: prevraceny.c < 0 ? { d: "z", z: prevraceny, id: id() } : prevraceny, id: id() };
      let otazka: OtazkaPlatna | undefined;
      if (!otazkaDeleni && otazek < 3 && b.j !== 1) {
        otazka = { otazka: `Čím nahradíš „: ${zlomekText(b.c, b.j)}“?`, moznosti: [`· ${zlomekText(prevraceny.c, prevraceny.j)}`, `· ${zlomekText(b.c, b.j)}`, `: ${zlomekText(prevraceny.c, prevraceny.j)}`], ok: "Dělit zlomkem je to samé jako násobit převráceným zlomkem.", chyba: `Dělení zlomkem nahradíš násobením převráceným zlomkem: · ${zlomekText(prevraceny.c, prevraceny.j)}.` };
        otazkaDeleni = true; otazek++;
      }
      zapis(novy, { [prevraceny.id]: "pl-cervena" }, `${cara ? "Hlavní zlomková čára znamená dělení. " : ""}${otazka ? "Teď je na řadě dělení." : `Dělit ${b.j === 1 ? "číslem" : "zlomkem"} znamená násobit převráceným zlomkem: ${zlomekText(b.c, b.j)} → ${zlomekText(prevraceny.c, prevraceny.j)}.`}`, "dělení = násobení převráceným", `· ${zlomekText(prevraceny.c, prevraceny.j)}`, otazka);
      cara = false;
      continue;
    }
    // násobení
    const c = a.c * b.c, j = a.j * b.j, [zc, zj] = zkrat(c, j);
    const kriz = nsd(a.c, b.j) > 1 || nsd(b.c, a.j) > 1;
    const popis = `${zlomekText(c, j)}${zj !== j ? ` = ${zlomekText(zc, zj)}` : ""}`;
    if (posledni) { konec(`Násob čitatel čitatelem a jmenovatel jmenovatelem: ${textUzlu(ted)}.${kriz ? " Můžeš zkrátit už předem." : ""}`, zPred, ted); break; }
    zapis({ d: "q", c: zc, j: zj, id: id() }, {}, `Násob čitatel čitatelem a jmenovatel jmenovatelem: ${textUzlu(ted)} = ${popis}.${zj !== j ? " Hned zkrať." : ""}`, zj !== j ? "násobení, zkráceno" : "násobení", popis);
  }

  if (kroky.length < 2 || !kroky[kroky.length - 1].dopocitej) return null;
  const vText = vysledekSmis ? smisenyText(...vysledek) : zlomekText(...vysledek);
  const puvodni = textZapisu(zapisUzlu(zacatek));
  kroky.push({
    druh: "reseni",
    text: `Výsledek je ${vText}.${vysledekSmis ? ` Jako zlomek ${zlomekText(...vysledek)}.` : ""}`,
    snimky: [obraz((m) => {
      if (vysledek[1] === 1 || vysledekSmis) return text(180, vyska(m) / 2 + 16, vText, { s: 46, trida: "pl-zelena pl-hop" });
      const l = rozloz([{ t: vText, id: "v", z: [cislo(vysledek[0]), String(vysledek[1])] }], m, () => vyska(m) / 2 + 12);
      return `<g class="pl-zelena pl-hop">${vyraz(l).replace(/pl-ink/g, "pl-zelena")}</g>`;
    })],
    radky: [{ vypocet: puvodni.length <= 26 ? `${puvodni} = ${vText}` : `= ${vText}`, vysledek: true }],
  });
  return {
    nazev: "Počítání se zlomky",
    kroky,
    rada: "Zkontroluj, jestli je výsledek zkrácený na základní tvar.",
    pozor: listy(zacatek).some((x) => x.smis) ? "Smíšené číslo nejdřív převeď na zlomek, teprve pak násob nebo děl."
      : /:/.test(puvodni) || zacatek.d === "f" ? "Dělit zlomkem znamená násobit převráceným zlomkem. Sčítat můžeš jen zlomky se stejným jmenovatelem."
        : "Sčítat a odčítat můžeš jen zlomky se stejným jmenovatelem, násobit můžeš rovnou.",
  };
}

/** Je `ted` jediná zbývající operace (všechno kolem jsou jen závorky)? */
function jedinyZbytek(u: Uzel, ted: Uzel): boolean {
  if (u === ted) return true;
  return u.d === "z" ? jedinyZbytek(u.z, ted) : false;
}

const dilky = (n: number) => (n >= 2 && n <= 4 ? "dílky" : "dílků");
/** Zkrácení zlomku a převody mezi smíšeným číslem a zlomkem (jen jedno číslo, dva kroky a výsledek). */
function scenarPrevodu(zadani: string, odpoved?: string): Scenar | null {
  const z = zadani.replace(/\\d?frac\{(\d+)\}\{(\d+)\}/g, "[$1|$2]").replace(/\$/g, "");
  const smis = z.match(/(\d+)\s*(?:a\s*)?\[(\d+)\|(\d+)\]/), zl = z.match(/\[(\d+)\|(\d+)\]/);
  const o = odpoved !== undefined ? prectiOdpoved(odpoved) : null;
  const vyska = 176, Y = 92;
  const obraz = (f: (m: Merit) => string): Snimek => (m) => svg(vyska, f(m));
  const radek = (t: Tok[], m: Merit) => rozloz(t, m, () => Y);
  const kroky: KrokPlatna[] = [];
  let vysledek: string, puvodni: string, pozor: string;
  if (/^Zkrať/.test(zadani) && zl) {
    const c = Number(zl[1]), j = Number(zl[2]), g = nsd(c, j);
    if (g < 2) return null;
    const [zc, zj] = [c / g, j / g];
    if (o && (o[0] !== zc || o[1] !== zj)) return null;
    const delitele = Array.from({ length: g - 2 }, (_, i) => i + 2).filter((d) => g % d === 0);
    const spatne = [...delitele.slice(-1), ...[2, 3, 5].filter((d) => c % d === 0 && j % d !== 0), c, zc * 2].filter((d, i, a) => d !== g && d > 1 && a.indexOf(d) === i).slice(0, 2);
    const t: Tok[] = [{ t: `${c}/${j}`, id: "a", z: [String(c), String(j)] }];
    const deleni = (m: Merit, barva: string) => {
      const l = radek(t, m), x = l.mista[0].x + l.mista[0].w + 8;
      return vyraz(l) + text(x, Y - l.velikost * 0.5, `: ${g}`, { s: 19, trida: `${barva} pl-hop`, kotva: "start", styl: "--d:.3s" }) + text(x, Y + l.velikost * 0.5, `: ${g}`, { s: 19, trida: `${barva} pl-hop`, kotva: "start", styl: "--d:.6s" });
    };
    kroky.push({
      druh: "kam",
      text: "Zkrátit znamená vydělit čitatel i jmenovatel stejným číslem. Nejrychlejší je to největší, které dělí obě čísla.",
      ...(spatne.length ? { otazka: { otazka: `Jakým největším číslem jde vydělit ${c} i ${j}?`, moznosti: [String(g), ...spatne.map(String)], ok: `${c} : ${g} i ${j} : ${g} vyjde beze zbytku a větší takové číslo není.`, chyba: `Největší číslo, které dělí ${c} i ${j}, je ${g}.` }, pred: obraz((m) => vyraz(radek(t, m))) } : {}),
      snimky: [obraz((m) => deleni(m, "pl-modra"))],
    });
    kroky.push({ druh: "kam", dopocitej: true, text: `Vyděl čitatel i jmenovatel číslem ${g}: ${c} : ${g} a ${j} : ${g}. Výsledek napiš do políčka.`, snimky: [obraz((m) => deleni(m, "pl-cervena") + svorka(radek(t, m), 0, 0, "?", m, "cervena"))] });
    vysledek = zlomekText(zc, zj); puvodni = `${c}/${j}`;
    pozor = "Čitatel i jmenovatel musíš vydělit stejným číslem.";
  } else if (/smíšené číslo/.test(zadani) && /^Převeď na smíšené/.test(zadani) && zl) {
    const c = Number(zl[1]), j = Number(zl[2]), cele = Math.floor(c / j), zb = c % j;
    if (cele < 1 || !zb || (o && (o[0] * j !== c * o[1]))) return null;
    const t: Tok[] = [{ t: `${c}/${j}`, id: "a", z: [String(c), String(j)] }];
    kroky.push({
      druh: "kam",
      text: `Celek má ${j} ${dilky(j)} (jmenovatel ${j}). Zjisti, kolik celých se vejde do ${c} dílků.`,
      otazka: { otazka: `Kolikrát se ${j} vejde do ${c}?`, moznosti: [String(cele), String(cele + 1), String(c - j)].filter((x, i, a) => a.indexOf(x) === i), ok: `${cele} · ${j} = ${cele * j}, to se vejde. ${cele + 1} · ${j} = ${(cele + 1) * j} už je moc.`, chyba: `${cele} · ${j} = ${cele * j} se vejde, ${cele + 1} · ${j} = ${(cele + 1) * j} už je víc než ${c}. Celých je ${cele}.` },
      pred: obraz((m) => vyraz(radek(t, m))),
      snimky: [obraz((m) => { const l = radek(t, m); return vyraz(l) + svorka(l, 0, 0, `${cele} celé = ${cele * j} dílků`, m); })],
    });
    kroky.push({ druh: "kam", dopocitej: true, text: `${cele} celé, zbytek je ${c} − ${cele * j} dílků. Zbytek je nový čitatel, jmenovatel zůstává ${j}. Napiš smíšené číslo do políčka.`, snimky: [obraz((m) => { const l = radek(t, m); return vyraz(l) + svorka(l, 0, 0, `${cele} a ?/${j}`, m, "cervena"); })] });
    vysledek = `${cele}\u00A0${zb}/${j}`; puvodni = `${c}/${j}`;
    pozor = "Celá část je, kolikrát se jmenovatel vejde do čitatele, zbytek zůstane nad zlomkovou čarou.";
  } else if (/^Převeď/.test(zadani) && smis) {
    const w = Number(smis[1]), c = Number(smis[2]), j = Number(smis[3]), v = w * j + c;
    if (c >= j || (o && (o[0] !== v || o[1] !== j))) return null;
    const t: Tok[] = [{ t: String(w), id: "w" }, { t: `${c}/${j}`, id: "a", z: [String(c), String(j)] }];
    kroky.push({
      druh: "kam",
      text: `Jeden celek má ${j} ${dilky(j)} (jmenovatel ${j}). ${w} celé jsou ${w} · ${j} = ${w * j} dílků.`,
      snimky: [obraz((m) => { const l = radek(t, m); return podklad(l, 0, 0) + vyraz(l) + svorka(l, 0, 0, `${w} · ${j} = ${w * j}`, m); })],
    });
    kroky.push({ druh: "kam", dopocitej: true, text: `K ${w * j} dílkům přičti ještě ${c}. To je nový čitatel, jmenovatel zůstává ${j}. Zlomek napiš do políčka.`, snimky: [obraz((m) => { const l = radek(t, m); return vyraz(l) + svorka(l, 0, 1, `${w * j} + ${c} = ?`, m, "cervena"); })] });
    vysledek = `${v}/${j}`; puvodni = `${w}\u00A0${c}/${j}`;
    pozor = "Celou část vynásob jmenovatelem a přičti čitatel. Jmenovatel se nemění.";
  } else return null;
  kroky.push({ druh: "reseni", text: `Výsledek je ${vysledek}.`, snimky: [obraz(() => text(180, vyska / 2 + 16, vysledek, { s: 46, trida: "pl-zelena pl-hop" }))], radky: [{ vypocet: `${puvodni}\u00A0=\u00A0${vysledek}`, vysledek: true }] });
  return { nazev: "Zlomky", kroky, rada: "Zkontroluj, že se hodnota čísla nezměnila, jen zápis.", pozor };
}
