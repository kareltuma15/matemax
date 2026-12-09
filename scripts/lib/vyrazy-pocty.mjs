// Malý počtář výrazů pro generátory nápověd (9. 12. 2026): přečte LaTeX nebo zápis z odpovědi (2x², √2, ·, −),
// spočítá hodnotu, dosadí čísla za písmena a vypíše výraz zpátky do LaTeXu. Slouží ke kontrole uložených odpovědí,
// k výpočtu „Zkus sám“ na jiných číslech a k ověření, že upravený výraz se rovná zadání (porovnání v náhodných bodech).

/** Rozloží text na tokeny: čísla, písmena, operátory, závorky, \frac a \sqrt jako celky. */
export function tokeny(vstup) {
  let s = String(vstup)
    .replace(/\$/g, "")
    .replace(/[−–]/g, "-")
    .replace(/[·×]/g, "*")
    .replace(/÷/g, "/")
    .replace(/²/g, "^{2}").replace(/³/g, "^{3}").replace(/⁴/g, "^{4}").replace(/⁵/g, "^{5}").replace(/⁶/g, "^{6}").replace(/⁷/g, "^{7}").replace(/⁸/g, "^{8}").replace(/⁹/g, "^{9}").replace(/¹⁰/g, "^{10}")
    .replace(/√/g, "\\sqrt ")
    .replace(/\\left|\\right|\\,|\\;|\\!/g, "")
    .replace(/\\[dt]frac/g, "\\frac")
    .replace(/\{,\}/g, ".")
    .replace(/=\s*\?/g, "").replace(/\?/g, "");
  const out = [];
  let i = 0;
  const skupina = () => { // obsah {…} od pozice i (na „{“)
    let h = 0, z = i;
    for (; i < s.length; i++) { if (s[i] === "{") h++; else if (s[i] === "}") { h--; if (!h) { i++; return s.slice(z + 1, i - 1); } } }
    throw new Error(`nespárovaná závorka v „${vstup}“`);
  };
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (s.startsWith("\\frac", i)) { i += 5; while (s[i] === " ") i++; const a = skupina(); while (s[i] === " ") i++; const b = skupina(); out.push({ t: "frac", a: rozbor(a), b: rozbor(b) }); continue; }
    if (s.startsWith("\\sqrt", i)) { i += 5; while (s[i] === " ") i++; if (s[i] === "{") out.push({ t: "sqrt", e: rozbor(skupina()) }); else out.push({ t: "sqrtNext" }); continue; }
    if (s.startsWith("\\cdot", i)) { out.push({ t: "op", v: "*" }); i += 5; continue; }
    if (s.startsWith("\\times", i)) { out.push({ t: "op", v: "*" }); i += 6; continue; }
    if (s.startsWith("\\div", i)) { out.push({ t: "op", v: "/" }); i += 4; continue; }
    if (ch === "\\") throw new Error(`neznámý příkaz v „${vstup}“ u ${s.slice(i, i + 8)}`);
    if (ch === "^") { i++; while (s[i] === " ") i++; if (s[i] === "{") out.push({ t: "pow", e: rozbor(skupina()) }); else if (/[0-9]/.test(s[i])) { out.push({ t: "pow", e: { t: "num", v: Number(s[i]) } }); i++; } else if (/[a-z]/.test(s[i])) { out.push({ t: "pow", e: { t: "var", n: s[i] } }); i++; } else throw new Error(`exponent v „${vstup}“`); continue; }
    if (ch === "{") { out.push({ t: "grp", e: rozbor(skupina()) }); continue; }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(s[i + 1]))) { let z = i; while (i < s.length && /[0-9.,]/.test(s[i]) && !(s[i] === "," && !/[0-9]/.test(s[i + 1] ?? ""))) i++; out.push({ t: "num", v: Number(s.slice(z, i).replace(",", ".")) }); continue; }
    if (/[a-z]/.test(ch)) { out.push({ t: "var", n: ch }); i++; continue; }
    if ("+-*/:".includes(ch)) { out.push({ t: "op", v: ch === ":" ? "/" : ch }); i++; continue; }
    if (ch === "(" || ch === ")") { out.push({ t: ch }); i++; continue; }
    throw new Error(`neznámý znak „${ch}“ v „${vstup}“`);
  }
  return out;
}

/** Strom výrazu: num, var, add{items:[{s,e}]}, mul{items:[{op,e}]}, neg, pow{b,e}, sqrt, frac{a,b}, par (závorky v zápisu). */
export function rozbor(vstup) {
  const tk = typeof vstup === "string" ? tokeny(vstup) : vstup;
  let p = 0;
  const peek = () => tk[p];
  const zacinaFaktor = (t) => t && (t.t === "num" || t.t === "var" || t.t === "(" || t.t === "frac" || t.t === "sqrt" || t.t === "sqrtNext" || t.t === "grp");
  function vyraz() {
    const items = [];
    let s = 1;
    if (peek()?.t === "op" && (peek().v === "-" || peek().v === "+")) { s = peek().v === "-" ? -1 : 1; p++; }
    items.push({ s, e: clen() });
    while (peek()?.t === "op" && (peek().v === "+" || peek().v === "-")) { const z = peek().v === "-" ? -1 : 1; p++; items.push({ s: z, e: clen() }); }
    return items.length === 1 && items[0].s === 1 ? items[0].e : { t: "add", items };
  }
  function clen() {
    const items = [{ op: "*", e: mocnina() }];
    for (;;) {
      if (peek()?.t === "op" && (peek().v === "*" || peek().v === "/")) { const op = peek().v; p++; items.push({ op, e: mocnina() }); }
      else if (zacinaFaktor(peek())) items.push({ op: "*", e: mocnina(), implicit: true });
      else break;
    }
    return items.length === 1 ? items[0].e : { t: "mul", items };
  }
  function mocnina() {
    let b = atom();
    while (peek()?.t === "pow") { const e = tk[p++].e; b = { t: "pow", b, e }; }
    return b;
  }
  function atom() {
    const t = tk[p++];
    if (!t) throw new Error("výraz končí předčasně");
    if (t.t === "num") return { t: "num", v: t.v };
    if (t.t === "var") return { t: "var", n: t.n };
    if (t.t === "frac") return { t: "frac", a: t.a, b: t.b };
    if (t.t === "sqrt") return { t: "sqrt", e: t.e };
    if (t.t === "sqrtNext") return { t: "sqrt", e: mocnina() };
    if (t.t === "grp") return t.e;
    if (t.t === "(") { const e = vyraz(); if (tk[p++]?.t !== ")") throw new Error("chybí )"); return { t: "par", e }; }
    if (t.t === "op" && t.v === "-") return { t: "neg", e: mocnina() };
    throw new Error(`nečekaný token ${JSON.stringify(t)}`);
  }
  const e = vyraz();
  if (p !== tk.length) throw new Error(`zbytek výrazu: ${JSON.stringify(tk.slice(p))}`);
  return e;
}

/** Hodnota stromu pro dosazená písmena. */
export function hodnota(e, prom = {}) {
  switch (e.t) {
    case "num": return e.v;
    case "var": if (!(e.n in prom)) throw new Error(`chybí hodnota ${e.n}`); return prom[e.n];
    case "add": return e.items.reduce((s, x) => s + x.s * hodnota(x.e, prom), 0);
    case "mul": return e.items.reduce((s, x) => (x.op === "*" ? s * hodnota(x.e, prom) : s / hodnota(x.e, prom)), 1);
    case "neg": return -hodnota(e.e, prom);
    case "pow": return hodnota(e.b, prom) ** hodnota(e.e, prom);
    case "sqrt": return Math.sqrt(hodnota(e.e, prom));
    case "frac": return hodnota(e.a, prom) / hodnota(e.b, prom);
    case "par": return hodnota(e.e, prom);
  }
  throw new Error(`neznámý uzel ${e.t}`);
}
export const spocti = (tex, prom = {}) => hodnota(rozbor(tex), prom);

/** Písmena ve výrazu. */
export function promenne(e, out = new Set()) {
  if (e.t === "var") out.add(e.n);
  for (const k of ["e", "b", "a"]) if (e[k] && typeof e[k] === "object") promenne(e[k], out);
  for (const x of e.items ?? []) promenne(x.e, out);
  return out;
}

/** Rovnají se dva výrazy pro všechna čísla? (porovnání v 6 náhodných bodech) */
export function shodne(a, b) {
  const A = typeof a === "string" ? rozbor(a) : a, B = typeof b === "string" ? rozbor(b) : b;
  const vars = [...new Set([...promenne(A), ...promenne(B)])];
  for (let k = 0; k < 6; k++) {
    const prom = Object.fromEntries(vars.map((v, i) => [v, 1.37 + k * 0.91 + i * 0.53]));
    const x = hodnota(A, prom), y = hodnota(B, prom);
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x - y) > 1e-7 * Math.max(1, Math.abs(x))) return false;
  }
  return true;
}

/** Číslo do LaTeXu: desetinná čárka {,}, záporné v závorce, když je potřeba. */
export const texCislo = (v) => { const r = Math.round(v * 1e6) / 1e6; return (r < 0 ? "-" : "") + String(Math.abs(r)).replace(".", "{,}"); };

/** Strom zpátky do LaTeXu; prom = čísla dosazená za písmena (záporná do závorek, mezi čísly \cdot). */
export function tex(e, prom = {}) {
  const jeCislo = (x) => x.t === "num" || (x.t === "var" && x.n in prom);
  const atom = (x) => {
    if (x.t === "num") return texCislo(x.v);
    if (x.t === "var") { if (!(x.n in prom)) return x.n; const v = prom[x.n]; return v < 0 ? `(${texCislo(v)})` : texCislo(v); }
    return null;
  };
  switch (e.t) {
    case "num": case "var": return atom(e);
    case "add": return e.items.map((x, i) => (i === 0 ? (x.s < 0 ? "-" : "") : x.s < 0 ? " - " : " + ") + tex(x.e, prom)).join("");
    case "mul": {
      let s = "";
      e.items.forEach((x, i) => {
        const t = x.e.t === "add" ? `(${tex(x.e, prom)})` : tex(x.e, prom);
        if (i === 0) { s = t; return; }
        if (x.op === "/") { s += ` : ${t}`; return; }
        const pred = e.items[i - 1].e;
        // 2x, 3(…), x(…) zůstanou bez tečky; mezi dvěma čísly (i dosazenými) se píše \cdot
        const tecka = !x.implicit || (jeCislo(x.e) || (x.e.t === "pow" && jeCislo(x.e.b))) && (jeCislo(pred) || pred.t === "pow" || pred.t === "par" || pred.t === "frac") || (x.e.t === "par" && jeCislo(pred) && pred.t === "var") || (x.e.t === "var" && x.e.n in prom);
        s += tecka ? ` \\cdot ${t}` : t;
      });
      return s;
    }
    case "neg": return `-${tex(e.e, prom)}`;
    case "pow": {
      let b = tex(e.b, prom);
      if (e.b.t === "add" || e.b.t === "mul" || e.b.t === "neg" || e.b.t === "frac" || (e.b.t === "num" && e.b.v < 0)) b = `(${b})`;
      return `${b}^{${tex(e.e, prom)}}`;
    }
    case "sqrt": return `\\sqrt{${tex(e.e, prom)}}`;
    case "frac": return `\\frac{${tex(e.a, prom)}}{${tex(e.b, prom)}}`;
    case "par": return `(${tex(e.e, prom)})`;
  }
  throw new Error(`neznámý uzel ${e.t}`);
}
