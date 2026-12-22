// Vyhodnocení výrazu v LaTeXu pro kontrolu úloh dosazením čísel (skripty build-9-*).
// Umí + − · : ( ) \frac \dfrac \sqrt ^{n}, písmena jako proměnné a násobení bez znaménka (2x, 3(x + 1), ab).
export function hodnota(src, prom) {
  const s = src.replace(/\\left|\\right|\\,|\\;|\\ /g, "").replace(/\\dfrac|\\tfrac/g, "\\frac").replace(/\\cdot|·/g, "*").replace(/−|–/g, "-").replace(/²/g, "^{2}").replace(/(\d),(\d)/g, "$1.$2");
  let i = 0;
  const ws = () => { while (s[i] === " ") i++; };
  const cekej = (c) => { ws(); if (s[i] !== c) throw new Error(`čekám ${c} v „${src}“ na ${i}`); i++; };
  const skup = () => { cekej("{"); const v = soucet(); cekej("}"); return v; };
  function soucet() { ws(); let v; if (s[i] === "-") { i++; v = -soucin(); } else v = soucin(); for (;;) { ws(); if (s[i] === "+") { i++; v += soucin(); } else if (s[i] === "-") { i++; v -= soucin(); } else return v; } }
  function soucin() { let v = mocnina(); for (;;) { ws(); if (s[i] === "*") { i++; ws(); if (s[i] === "-") { i++; v *= -mocnina(); } else v *= mocnina(); } else if (s[i] === ":") { i++; v /= mocnina(); } else if (i < s.length && /[a-zA-Z0-9(]/.test(s[i]) || s.startsWith("\\frac", i) || s.startsWith("\\sqrt", i)) v *= mocnina(); else return v; } }
  function mocnina() { let v = zaklad(); ws(); while (s[i] === "^") { i++; v = v ** (s[i] === "{" ? skup() : Number(s[i++])); ws(); } return v; }
  function zaklad() {
    ws();
    if (s[i] === "(") { i++; const v = soucet(); cekej(")"); return v; }
    if (s.startsWith("\\frac", i)) { i += 5; const a = skup(), b = skup(); return a / b; }
    if (s.startsWith("\\sqrt", i)) { i += 5; return Math.sqrt(skup()); }
    const c = s.slice(i).match(/^\d+(?:\.\d+)?/); if (c) { i += c[0].length; return Number(c[0]); }
    if (/[a-zA-Z]/.test(s[i] ?? "")) { const p = s[i++]; if (!(p in prom)) throw new Error("neznámá " + p); return prom[p]; }
    throw new Error(`nerozumím „${src}“ na ${i}: ${s.slice(i, i + 8)}`);
  }
  const v = soucet(); ws(); if (i < s.length) throw new Error(`zbytek „${s.slice(i)}“ v „${src}“`); return v;
}
const BODY = [2, 3.7, -1.3, 0.6, 5.1].map((z, k) => Object.fromEntries([..."abcdefghijklmnopqrstuvwxyzABCDSV"].map((p, j) => [p, z + ((j * 7 + k * 3) % 11) * 0.37])));
/** Rovnají se výrazy pro všechny dosazené hodnoty? */
export const stejne = (a, b) => BODY.every((p) => Math.abs(hodnota(a, p) - hodnota(b, p)) < 1e-6);
/** Zkontroluje všechny řetězce rovností $A = B = C$ v textu. Vrací [chybné], nečitelné hlásí taky. */
export function spatneRovnosti(text) {
  const out = [];
  for (const m of text.matchAll(/\$([^$]+)\$/g)) {
    const casti = m[1].split("=").map((x) => x.trim());
    if (casti.length < 2) continue;
    try { for (let k = 1; k < casti.length; k++) if (!stejne(casti[0], casti[k])) out.push(m[1]); } catch (e) { out.push(m[1] + " ?? " + e.message); }
  }
  return out;
}
