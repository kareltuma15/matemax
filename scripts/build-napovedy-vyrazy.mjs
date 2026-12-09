// Nápověda po krocích, pátá dávka: všech 190 úloh tématu Výrazy pro 9. třídu (Karel 9. 12. 2026: „začni nápovědami“,
// po zlomcích, geometrii, úhlech a rovnicích jsou na řadě výrazy a slovní úlohy).
// U každé úlohy: věta „kam se dívat“ (nesmí prozradit výsledek), co v zadání rozsvítit, „Zkus sám“ (stejný krok na
// jiných číslech, výsledek spočítá program) a tam, kde měl postup jen 1–2 kroky, nový postup ve třech krocích.
// Pravidelné úlohy (mocnina, odmocnina, dosazení do výrazu, součet mocnin) skládá generátor z rozboru výrazu
// (scripts/lib/vyrazy-pocty.mjs), úpravy výrazů jsou psané ručně.
// Kontroly: uložená odpověď se přepočítá z výrazu v zadání (u úprav se porovná výraz se zadáním v náhodných bodech),
// rozsvícené části jsou v zadání uvnitř $…$, „kam“ neobsahuje výsledek, „Zkus sám“ má správnou možnost spočítanou
// programem a jiný výsledek než úloha, nový postup obsahuje čísla z odpovědi. Spuštění: node scripts/build-napovedy-vyrazy.mjs
import fs from "node:fs";
import { rozbor, hodnota, spocti, tex, texCislo, shodne, promenne } from "./lib/vyrazy-pocty.mjs";

const TEMA = "vyrazy";
const R = String.raw;
const ulohy = new Map();
for (const soubor of ["databaze", "cermat-200", "konstrukce-interaktivni", "doplnky-uhly-souhrnne"]) {
  for (const e of JSON.parse(fs.readFileSync(`src/data/${soubor}.json`, "utf8")).examples) if (e.tema === TEMA && !ulohy.has(e.id)) ulohy.set(e.id, e);
}
let chyb = 0;
const chyba = (t) => { chyb++; console.log("CHYBA:", t); };

// ── čísla a texty ──
/** Číslo česky: desetinná čárka, mezera po tisících, mínus jako −. */
const f = (x) => { const r = Math.round(x * 1e6) / 1e6; const [i, d] = String(Math.abs(r)).split("."); return (r < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? "," + d : ""); };
/** Číslo do vzorce v $…$. */
const tc = (x) => texCislo(x).replace(/^-/, "-");
const uniq = (a) => [...new Set(a)];
const cisloZ = (s) => { const t = String(s).replace(/\$/g, "").replace(/\s+/g, "").replace(/−/g, "-").replace(/\\dfrac\{(-?\d+)\}\{(\d+)\}/, "$1/$2"); const m = t.match(/^(-?\d+(?:[.,]\d+)?)(?:\/(\d+))?$/); return m ? Number(m[1].replace(",", ".")) / (m[2] ? Number(m[2]) : 1) : NaN; };
const normal = (t) => String(t).replace(/\\d?frac\{(-?\d+)\}\{(\d+)\}/g, "$1/$2").replace(/\{,\}/g, ",").replace(/−/g, "-").replace(/[²³⁴⁵⁶⁷⁸⁹]/g, (c) => "^" + ("²³⁴⁵⁶⁷⁸⁹".indexOf(c) + 2));
const cisla = (t) => (normal(t).match(/\d[\d\s]*(?:,\d+)?/g) ?? []).map((x) => x.replace(/\s+/g, "")).filter((x) => x !== "");
/** Je text uvnitř některého $…$ a má spárované závorky? */
const vMatice = (zadani, s) => {
  const bloky = zadani.match(/\$[^$]+\$/g) ?? [];
  const par = [...s].reduce((n, c) => n + (c === "{" ? 1 : c === "}" ? -1 : 0), 0) === 0 && !/\\left|\\right/.test(s);
  return par && bloky.some((b) => b.includes(s));
};

/** „Zkus sám“: 2–3 možnosti, číselné seřazené, správná se dohledá podle textu. */
function zk(otazka, spravne, spatne, ok, chybaText) {
  const moznosti = uniq([spravne, ...spatne].map(String)).slice(0, 3);
  if (moznosti.length < 2) chyba(`zkus „${otazka}“ má málo možností`);
  const num = (m) => cisloZ(m);
  if (moznosti.every((m) => !Number.isNaN(num(m)))) moznosti.sort((a, b) => num(a) - num(b));
  else moznosti.sort((a, b) => a.length - b.length || a.localeCompare(b, "cs"));
  return { otazka, moznosti, spravna: moznosti.indexOf(String(spravne)), ok, chyba: chybaText };
}
/** „Zkus sám“ s úpravou výrazu: správná možnost se musí rovnat výrazu, špatné ne. */
function zu(otazka, vyraz, spravne, spatne, ok, chybaText) {
  const bez = (s) => s.replace(/\$/g, "");
  if (!shodne(bez(vyraz), bez(spravne))) chyba(`zkus „${otazka}“: správná možnost ${spravne} se nerovná ${vyraz}`);
  for (const s of spatne) if (shodne(bez(vyraz), bez(s))) chyba(`zkus „${otazka}“: špatná možnost ${s} se rovná ${vyraz}`);
  return zk(otazka, spravne, spatne, ok, chybaText);
}
/** Číselný „Zkus sám“ s výpočtem: hodnota výrazu (bez $) se spočítá programem. */
function zc(otazka, vyraz, prom, spatne, ok, chybaText, jednotka = "") {
  const v = spocti(vyraz, prom);
  return zk(otazka, f(v) + jednotka, spatne.map((x) => (typeof x === "number" ? f(x) + jednotka : x)).filter((x) => x !== f(v) + jednotka), ok.replace("{v}", f(v)), chybaText);
}

const N = {};
/** Zápis nápovědy: kam, co rozsvítit (přesné části zadání), zkus, nové kroky; over = výraz (a hodnoty), který musí dát uloženou odpověď. */
function n(id, kam, svit = [], zkus = null, kroky = null, over = null) {
  const e = ulohy.get(id);
  if (!e) return chyba(`${id} není v databázi`);
  if (N[id]) chyba(`${id} dvakrát`);
  for (const x of svit) {
    if (!e.zadani.includes(x)) chyba(`${id}: rozsvícení „${x}“ v zadání není`);
    else if (e.latex && e.zadani.includes("$") && !vMatice(e.zadani, x)) chyba(`${id}: rozsvícení „${x}“ není celé uvnitř $…$ nebo nemá spárované závorky`);
    else if (e.latex && !e.zadani.includes("$") && !/^[0-9 ,]+$/.test(x)) chyba(`${id}: u LaTeXu bez $ rozsvěcuj jen čísla, ne „${x}“`);
  }
  for (const a of svit) for (const b of svit) if (a !== b && a.includes(b)) chyba(`${id}: rozsvícení se překrývá (${b} je v ${a})`);
  const vZadani = new Set(cisla(e.zadani));
  const kamCisla = new Set(cisla(kam));
  for (const x of cisla(e.odpoved)) if (!vZadani.has(x) && kamCisla.has(x)) chyba(`${id}: kam prozrazuje výsledek ${x}`);
  if (zkus) {
    const spravna = zkus.moznosti[zkus.spravna];
    if (zkus.spravna < 0) chyba(`${id}: Zkus sám bez správné možnosti`);
    else if (spravna.replace(/[\s$]+/g, "") === String(e.odpoved).replace(/[\s$]+/g, "")) chyba(`${id}: Zkus sám má stejný výsledek jako úloha`);
    const v = cisloZ(spravna), o = cisloZ(e.odpoved);
    if (!Number.isNaN(v) && !Number.isNaN(o) && Math.abs(v - o) < 1e-9) chyba(`${id}: Zkus sám vychází ${spravna} jako úloha`);
  }
  if (kroky) {
    const spolu = normal(kroky.join(" ")).replace(/\s+/g, "");
    for (const x of cisla(e.odpoved)) if (!spolu.includes(x)) chyba(`${id}: v novém postupu chybí číslo ${x} z odpovědi „${e.odpoved}“`);
    if (kroky.length < 3) chyba(`${id}: nový postup má méně než 3 kroky`);
  }
  if (over) {
    const [vyraz, prom = {}] = Array.isArray(over) ? over : [over];
    const odp = String(e.odpoved).includes("=") ? String(e.odpoved).split("=").pop() : String(e.odpoved);
    const o = cisloZ(odp);
    try {
      if (!Number.isNaN(o)) { const v = spocti(vyraz, prom); if (Math.abs(v - o) > 1e-9 * Math.max(1, Math.abs(o))) chyba(`${id}: uložená odpověď „${e.odpoved}“ nesedí, výraz dává ${v}`); }
      else if (!shodne(vyraz, odp.replace(/\$/g, ""))) chyba(`${id}: uložená odpověď „${e.odpoved}“ se nerovná výrazu ${vyraz}`);
    } catch (err) { chyba(`${id}: kontrola odpovědi selhala (${err.message})`); }
  }
  N[id] = { kam, ...(svit.length ? { svit } : {}), ...(zkus ? { zkus } : {}), ...(kroky ? { kroky } : {}) };
}
/** Postup: nový jen tam, kde měl úloha méně než 3 kroky (jinak zůstává dnešní). */
const kdyzKratky = (id, kroky) => ((ulohy.get(id)?.reseni_kroky ?? []).length < 3 ? kroky : null);

// ── rozbor zadání ──
/** Poslední blok $…$, který není jen dosazení „x = 3“. */
function vyrazZadani(z) {
  const bloky = [...z.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]).filter((b) => !/^\s*[a-z]\s*=\s*[−-]?\d/.test(b));
  return (bloky.at(-1) ?? "").replace(/\s*=\s*\?\s*$/, "").replace(/\s*\.\s*$/, "").trim();
}
/** Dosazená písmena ze zadání: x = 3, y = −2 … */
function dosazeni(z) {
  const p = {};
  for (const m of z.replace(/\$/g, "").matchAll(/(?:^|[^a-zá-ž])([a-z])\s*=\s*([−-]?\d+(?:[.,]\d+)?)/g)) p[m[1]] = Number(m[2].replace("−", "-").replace(",", "."));
  return p;
}
/** LaTeX na obyčejný text pro úlohy bez KaTeXu: 2 \cdot (−3)^{2} → 2 · (−3)². */
const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const proza = (t) => t.replace(/\^\{(\d+)\}/g, (_, d) => [...d].map((c) => SUP[c]).join("")).replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2").replace(/\\sqrt\{([^{}]+)\}/g, "√$1").replace(/\\cdot/g, "·").replace(/\{,\}/g, ",").replace(/-/g, "−");
const seznamProm = (p, latex) => Object.entries(p).map(([k, v]) => (latex ? `$${k} = ${tc(v)}$` : `${k} = ${f(v)}`)).join(latex ? " a " : ", ");
const jeAtom = (x) => x.t === "num" || x.t === "var";
const ma = (e, pred) => { if (pred(e)) return true; for (const k of ["e", "b", "a"]) if (e[k] && typeof e[k] === "object" && ma(e[k], pred)) return true; return (e.items ?? []).some((x) => ma(x.e, pred)); };

/** Postup ve třech krocích pro dosazení: dosazení, mezivýsledky částí, výsledek. */
function postupDosazeni(ast, prom, latex) {
  const m = (t) => (latex ? `$${t}$` : proza(t));
  const kroky = [`Dosadíme ${seznamProm(prom, latex)}: ${m(tex(ast, prom))}.`];
  const v = hodnota(ast, prom);
  let koren = ast;
  while (koren.t === "par") koren = koren.e;
  if (koren.t === "add") {
    const casti = koren.items.filter((x) => !jeAtom(x.e)).map((x) => m(`${tex(x.e, prom)} = ${tc(hodnota(x.e, prom))}`));
    if (casti.length) kroky.push(`Spočítáme ${casti.length > 1 ? "jednotlivé členy" : "člen"}: ${casti.join(", ")}.`);
    const hodn = koren.items.map((x, i) => { const h = hodnota(x.e, prom); const z = x.s * h; return i === 0 ? tc(z) : z < 0 ? ` - ${tc(-z)}` : ` + ${tc(z)}`; }).join("");
    kroky.push(`Výsledek: ${m(`${hodn} = ${tc(v)}`)}.`);
  } else if (koren.t === "mul") {
    const casti = koren.items.filter((x) => !jeAtom(x.e)).map((x) => m(`${tex(x.e, prom)} = ${tc(hodnota(x.e, prom))}`));
    if (casti.length) kroky.push(`Nejdřív závorky: ${casti.join(", ")}.`);
    kroky.push(`Vynásobíme: ${m(`${koren.items.map((x, i) => (i ? (x.op === "/" ? " : " : " \\cdot ") : "") + tc(hodnota(x.e, prom))).join("")} = ${tc(v)}`)}.`);
  } else if (koren.t === "frac") {
    const a = hodnota(koren.a, prom), b = hodnota(koren.b, prom);
    kroky.push(`Čitatel: ${m(`${tex(koren.a, prom)} = ${tc(a)}`)}, jmenovatel: ${m(`${tex(koren.b, prom)} = ${tc(b)}`)}.`);
    kroky.push(`Vydělíme: ${m(`\\frac{${tc(a)}}{${tc(b)}} = ${tc(v)}`)}.`);
  } else if (koren.t === "pow") {
    const b = hodnota(koren.b, prom);
    kroky.push(`Nejdřív závorka: ${m(`${tex(koren.b, prom)} = ${tc(b)}`)}.`);
    kroky.push(`Pak mocnina: ${m(`${b < 0 ? `(${tc(b)})` : tc(b)}^{${tex(koren.e, prom)}} = ${tc(v)}`)}.`);
  }
  if (kroky.length < 3) kroky.splice(1, 0, ma(ast, (x) => x.t === "add" && x.items.some((y) => y.s < 0 && y.e.t === "var" && prom[y.e.n] < 0)) ? "Odečíst záporné číslo je totéž jako přičíst kladné." : "Zbyla jen čísla, počítáme podle pořadí operací.");
  return kroky;
}

/** Typické chyby při dosazování (pro špatné možnosti „Zkus sám“). */
function chybneHodnoty(ast, prom) {
  const out = [];
  const zkus = (fn) => { try { const v = fn(); if (Number.isFinite(v)) out.push(v); } catch { /* nic */ } };
  // mínus bez závorky: (−2)² se spočítá jako −2²
  if (Object.values(prom).some((v) => v < 0)) zkus(() => spocti(tex(ast, Object.fromEntries(Object.entries(prom).map(([k, v]) => [k, v]))).replace(/\((-[\d{},]+)\)/g, "$1"), {}));
  // mocnina jako násobení: x² = 2x
  const bezMocnin = (e) => (e.t === "pow" && e.e.t === "num" ? { t: "mul", items: [{ op: "*", e: bezMocnin(e.b) }, { op: "*", e: e.e }] } : { ...e, ...(e.e && typeof e.e === "object" ? { e: bezMocnin(e.e) } : {}), ...(e.b ? { b: bezMocnin(e.b) } : {}), ...(e.a ? { a: bezMocnin(e.a) } : {}), ...(e.items ? { items: e.items.map((x) => ({ ...x, e: bezMocnin(x.e) })) } : {}) });
  zkus(() => hodnota(bezMocnin(ast), prom));
  // 2x s x = 4 přečtené jako 24
  const slep = (e) => (e.t === "mul" ? { ...e, items: e.items.map((x, i) => (i && x.implicit && x.e.t === "var" && e.items[i - 1].e.t === "num" && Number.isInteger(prom[x.e.n]) && prom[x.e.n] >= 0 ? { op: "*", e: { t: "num", v: 10 ** String(prom[x.e.n]).length }, implicitPlus: prom[x.e.n] } : { ...x, e: slep(x.e) })) } : { ...e, ...(e.e && typeof e.e === "object" ? { e: slep(e.e) } : {}), ...(e.items ? { items: e.items.map((x) => ({ ...x, e: slep(x.e) })) } : {}) });
  zkus(() => { const s = slep(ast); const h = (e) => (e.t === "mul" ? e.items.reduce((acc, x) => (x.implicitPlus !== undefined ? acc * x.e.v + x.implicitPlus : x.op === "*" ? acc * h(x.e) : acc / h(x.e)), 1) : e.t === "add" ? e.items.reduce((acc, x) => acc + x.s * h(x.e), 0) : hodnota(e, prom)); return h(s); });
  return out;
}

/** Dosazení: kam, rozsvícení, Zkus sám na jiných číslech, postup – vše z rozboru výrazu. */
function dos(id, o = {}) {
  const e = ulohy.get(id);
  if (!e) return chyba(`${id} není v databázi`);
  const latex = e.latex && e.zadani.includes("$");
  const vyraz = o.vyraz ?? vyrazZadani(e.zadani);
  const prom = o.prom ?? dosazeni(e.zadani);
  let ast;
  try { ast = rozbor(vyraz); } catch (err) { return chyba(`${id}: výraz „${vyraz}“ nejde přečíst (${err.message})`); }
  const vars = [...promenne(ast)];
  if (vars.some((v) => !(v in prom))) return chyba(`${id}: chybí hodnota některého z ${vars.join(", ")} (${JSON.stringify(prom)})`);
  // kam
  const neg = Object.values(prom).some((v) => v < 0);
  const p = Object.entries(prom).filter(([k]) => vars.includes(k));
  const misto = p.map(([k, v], i) => `${i ? "místo " : "Místo "}${k} napiš ${f(v)}`).join(" a ");
  // první „číslo před písmenem“ ve výrazu (2x, 3a…) pro konkrétní radu
  let koef = null;
  const najdiKoef = (x) => { if (koef) return; if (x.t === "mul") x.items.forEach((y, i) => { if (!koef && i && y.implicit && y.e.t === "var" && x.items[i - 1].e.t === "num") koef = `${f(x.items[i - 1].e.v)}${y.e.n}`; }); for (const k of ["e", "b", "a"]) if (x[k] && typeof x[k] === "object") najdiKoef(x[k]); for (const i of x.items ?? []) najdiKoef(i.e); };
  najdiKoef(ast);
  let kam = o.kam;
  if (!kam) {
    const dalsi = [];
    if (neg) dalsi.push("Záporné číslo dej do závorky, ať neztratíš mínus.");
    if (ma(ast, (x) => x.t === "pow" && x.b.t === "par")) dalsi.push("Nejdřív spočítej závorku, teprve potom ji umocni.");
    else if (ma(ast, (x) => x.t === "pow")) dalsi.push("Nejdřív spočítej mocniny, pak násobení, nakonec sčítání a odčítání.");
    else if (ma(ast, (x) => x.t === "sqrt")) dalsi.push("Odmocninu spočítej zvlášť: hledáš číslo, které samo se sebou dá dosazené číslo.");
    else if (ma(ast, (x) => x.t === "frac")) dalsi.push("Čitatel a jmenovatel spočítej každý zvlášť, pak je vyděl.");
    else if (koef) dalsi.push(`Číslo hned před písmenem znamená násobení: ${koef} je ${koef.replace(/^(\d+)/, "$1 · ")}.`);
    kam = `${misto}. ${dalsi[0] ?? "Pak počítej podle pořadí operací."}`;
  }
  // Zkus sám: stejný výraz s jinými čísly
  let zkus = o.zkus === undefined ? null : o.zkus;
  if (o.zkus === undefined) {
    const puvodni = hodnota(ast, prom);
    const podOdm = new Set();
    const hledej = (x) => { if (x.t === "sqrt") promenne(x.e, podOdm); for (const k of ["e", "b", "a"]) if (x[k] && typeof x[k] === "object") hledej(x[k]); for (const i of x.items ?? []) hledej(i.e); };
    hledej(ast);
    for (const posun of [1, 2, -1, 3, 4]) {
      const nove = Object.fromEntries(vars.map((k, i) => [k, podOdm.has(k) ? (Math.round(Math.sqrt(prom[k])) + posun) ** 2 : prom[k] < 0 ? prom[k] - posun * (i + 1) : prom[k] + posun * (i + 1)]));
      if (Object.values(nove).some((v) => v === 0) && !Object.values(prom).includes(0)) continue;
      const v = hodnota(ast, nove);
      if (!Number.isFinite(v) || !Number.isInteger(Math.round(v * 1e6) / 1e6) || Math.abs(v - puvodni) < 1e-9 || Math.abs(v) > 100000) continue;
      const spatne = uniq(chybneHodnoty(ast, nove).filter((w) => Math.abs(w - v) > 1e-9 && Number.isInteger(Math.round(w * 1e6) / 1e6)).map((w) => f(w)));
      while (spatne.length < 2) spatne.push(f(v + (spatne.length ? -2 : 2)));
      const zapis = seznamProm(nove, latex);
      const vyrazTxt = latex ? `$${vyraz}$` : vyraz;
      const radaChyba = neg ? "Záporné číslo dosaď v závorce a hlídej znaménka: mínus krát mínus je plus." : ma(ast, (x) => x.t === "pow") ? "Mocnina znamená násobení stejným číslem: x² = x · x, ne 2 · x." : koef ? `Číslo před písmenem násobí: ${koef} = ${koef.replace(/^(\d+)/, "$1 · ")}, ne číslice vedle sebe.` : "Dosaď číslo místo písmene a počítej podle pořadí operací.";
      zkus = zk(`Dosaď ${zapis} do výrazu ${vyrazTxt}.`, f(v), spatne.slice(0, 2), `Ano: ${latex ? `$${tex(ast, nove)} = ${tc(v)}$` : `${proza(tex(ast, nove))} = ${f(v)}`}.`, radaChyba);
      break;
    }
    if (!zkus) chyba(`${id}: Zkus sám se nepodařilo dopočítat`);
  }
  const svit = o.svit ?? (e.zadani.includes(vyraz) ? [vyraz] : []);
  n(id, kam, svit, zkus, o.kroky !== undefined ? o.kroky : kdyzKratky(id, postupDosazeni(ast, prom, latex)), [vyraz, prom]);
}

// ── čisté výpočty: mocnina, odmocnina, součet mocnin ──
const mocJako = (b) => (b < 0 ? `(${tc(b)})` : tc(b));
/** Postup pro jednu mocninu a^n. */
function postupMocniny(zapisZaklad, b, k) {
  const cinitele = Array(k).fill(mocJako(b)).join(" \\cdot ");
  const kroky = [`$${zapisZaklad}^{${k}}$ znamená ${k === 2 ? "dva stejné činitele" : k === 3 ? "tři stejné činitele" : k === 4 ? "čtyři stejné činitele" : `${k} stejných činitelů`}: $${cinitele}$.`];
  if (k === 0) return ["Každé číslo kromě nuly na nultou je 1.", `$${zapisZaklad}^{0} = 1$.`, "Výsledek je $1$."];
  let mezi = b;
  const prubeh = [];
  for (let i = 2; i <= k; i++) { prubeh.push(`$${mocJako(mezi)} \\cdot ${mocJako(b)} = ${tc(mezi * b)}$`); mezi *= b; }
  if (prubeh.length === 1) {
    kroky.push(b < 0 ? "Násobíme dvě záporná čísla, mínus krát mínus dává plus." : "Základ násobíme sám sebou. Exponent 2 neříká „krát dva“.");
    kroky.push(`${prubeh[0]}, tedy $${zapisZaklad}^{${k}} = ${tc(b ** k)}$.`);
  } else {
    kroky.push(`Násobíme postupně: ${prubeh.slice(0, -1).join(", ")}.`);
    kroky.push(`${prubeh.at(-1)}, tedy $${zapisZaklad}^{${k}} = ${tc(b ** k)}$.`);
  }
  return kroky;
}
const POCET = { 2: "druhou", 3: "třetí", 4: "čtvrtou", 5: "pátou", 6: "šestou", 7: "sedmou", 8: "osmou", 9: "devátou", 10: "desátou" };
/** Vypočítej: $a^{n}$ (i se záporným základem v závorce). */
function moc(id, o = {}) {
  const e = ulohy.get(id);
  const vyraz = vyrazZadani(e.zadani).replace(/\.$/, "");
  const ast = rozbor(vyraz);
  if (ast.t !== "pow" || ast.e.t !== "num") return chyba(`${id}: není jedna mocnina (${vyraz})`);
  const b = hodnota(ast.b), k = ast.e.v;
  const zakladZapis = vyraz.slice(0, vyraz.lastIndexOf("^"));
  const kam = o.kam ?? (b < 0 ? `Mocní se celá závorka i s mínusem. Spočítej, kolik mínusů se násobí: ${k % 2 ? "lichý" : "sudý"} počet rozhodne o znaménku.` : `Exponent ${k} říká, kolikrát se základ ${f(b)} násobí sám sebou.${b === k ? "" : ` Není to ${f(b)} · ${k}.`}`);
  // Zkus: jiný základ, stejný exponent (u velkých mocnin dvojky menší exponent)
  let b2 = o.b2 ?? (b < 0 ? b - 1 : b + 1), k2 = o.k2 ?? k;
  if (o.b2 === undefined && b === 10) { b2 = 10; k2 = k === 3 ? 4 : 3; } else if (o.b2 === undefined && Math.abs(b2) ** k > 5000) { b2 = b; k2 = k - 1; }
  const v2 = b2 ** k2;
  const spatne = b < 0 ? [f(-v2), f(b2 * k2)] : [f(b2 * k2), f(b2 ** (k2 - 1)), f(b2 + k2)];
  const zakl2 = b2 < 0 ? `(${tc(b2)})` : tc(b2);
  const zkus = zk(`Vypočítej $${zakl2}^{${k2}}$.`, f(v2), spatne, `Ano: $${Array(k2).fill(zakl2).join(" \\cdot ")} = ${tc(v2)}$.`, b < 0 ? `Sudý počet mínusů dá plus, lichý počet mínus. Na ${POCET[k2]} je ${k2 % 2 ? "lichý" : "sudý"}.` : `Na ${POCET[k2] ?? k2} znamená ${k2}× stejný činitel, ne ${f(b2)} · ${k2}.`);
  n(id, kam, [vyraz], zkus, kdyzKratky(id, postupMocniny(zakladZapis, b, k)), vyraz);
}
/** Vypočítej: $\sqrt{n}$ pro druhou mocninu celého čísla. */
function odm(id, o = {}) {
  const e = ulohy.get(id);
  const vyraz = vyrazZadani(e.zadani).replace(/\.$/, "");
  const ast = rozbor(vyraz);
  if (ast.t !== "sqrt" || ast.e.t !== "num") return chyba(`${id}: není odmocnina z čísla (${vyraz})`);
  const m = ast.e.v, k = Math.round(Math.sqrt(m));
  if (k * k !== m) return chyba(`${id}: ${m} není druhá mocnina`);
  const kam = o.kam ?? `Hledáš číslo, které vynásobené samo sebou dá ${f(m)}. Pomůžou druhé mocniny, které znáš zpaměti.`;
  const k2 = o.k2 ?? (k <= 3 ? k + 2 : k === 15 ? 14 : k + 1);
  const zkus = zk(`Které číslo je $\\sqrt{${k2 * k2}}$?`, f(k2), [f(k2 - 1), f(k2 + 1), f((k2 * k2) / 2)].filter((x) => x !== f(k2)).slice(0, 2), `Ano: $${k2} \\cdot ${k2} = ${k2 * k2}$.`, `Zkus číslo vynásobit samo sebou. Musí vyjít přesně ${k2 * k2}.`);
  const kroky = [`Hledáme nezáporné číslo, které vynásobené samo sebou dá $${m}$.`, k > 1 ? `$${k - 1} \\cdot ${k - 1} = ${(k - 1) ** 2}$ je málo, zkusíme o jedna víc.` : "$0 \\cdot 0 = 0$ je málo, zkusíme jedničku.", `$${k} \\cdot ${k} = ${m}$, tedy $\\sqrt{${m}} = ${k}$.`];
  n(id, kam, [vyraz], zkus, kdyzKratky(id, kroky), vyraz);
}
/** Text jednoho členu i s výpočtem (mocnina rozepsaná, odmocnina s důvodem). */
function rozepis(e) {
  const v = hodnota(e);
  if (e.t === "pow" && e.e.t === "num" && e.e.v <= 4 && e.e.v >= 2) { const b = hodnota(e.b); return `$${tex(e)} = ${Array(e.e.v).fill(mocJako(b)).join(" \\cdot ")} = ${tc(v)}$`; }
  if (e.t === "sqrt" && e.e.t === "num") return `$${tex(e)} = ${tc(v)}$ (protože $${tc(v)} \\cdot ${tc(v)} = ${tc(e.e.v)}$)`;
  return `$${tex(e)} = ${tc(v)}$`;
}
/** Změní čísla ve výrazu na podobná (základy mocnin +1, odmocniny z dalších druhých mocnin). */
function obmena(e) {
  let zmena = false;
  const go = (x) => {
    if (x.t === "pow" && x.b.t === "num" && x.e.t === "num" && ![0, 1].includes(x.b.v)) { zmena = true; return { ...x, b: { t: "num", v: x.b.v === 10 ? 2 : x.b.v + 1 } }; }
    if (x.t === "sqrt" && x.e.t === "num" && Number.isInteger(Math.sqrt(x.e.v))) { zmena = true; return { ...x, e: { t: "num", v: (Math.sqrt(x.e.v) + 1) ** 2 } }; }
    const y = { ...x };
    for (const k of ["e", "b", "a"]) if (x[k] && typeof x[k] === "object") y[k] = go(x[k]);
    if (x.items) y.items = x.items.map((i) => ({ ...i, e: go(i.e) }));
    return y;
  };
  const r = go(e);
  return zmena ? r : null;
}
/** Chybná varianta: mocnina jako násobení exponentem, odmocnina jako polovina. */
function chybnaVarianta(e) {
  const go = (x) => {
    if (x.t === "pow" && x.e.t === "num") return { t: "mul", items: [{ op: "*", e: go(x.b) }, { op: "*", e: x.e }] };
    if (x.t === "sqrt") return { t: "mul", items: [{ op: "*", e: go(x.e) }, { op: "/", e: { t: "num", v: 2 } }] };
    const y = { ...x };
    for (const k of ["e", "b", "a"]) if (x[k] && typeof x[k] === "object") y[k] = go(x[k]);
    if (x.items) y.items = x.items.map((i) => ({ ...i, e: go(i.e) }));
    return y;
  };
  return go(e);
}
/** Součet, rozdíl nebo součin mocnin a odmocnin; také odmocnina ze součtu. */
function vypocet(id, o = {}) {
  const e = ulohy.get(id);
  const vyraz = o.vyraz ?? vyrazZadani(e.zadani).replace(/\.$/, "");
  const ast = rozbor(vyraz);
  const v = hodnota(ast);
  let kroky;
  if (ast.t === "sqrt" && ast.e.t === "add") {
    const pod = ast.e;
    kroky = [`Nejdřív výraz pod odmocninou: ${pod.items.filter((x) => !jeAtom(x.e)).map((x) => rozepis(x.e)).join(" a ")}.`, `Pod odmocninou je $${pod.items.map((x, i) => (i ? (x.s < 0 ? " - " : " + ") : x.s < 0 ? "-" : "") + tc(hodnota(x.e))).join("")} = ${tc(hodnota(pod))}$.`, `$\\sqrt{${tc(hodnota(pod))}} = ${tc(v)}$, protože $${tc(v)} \\cdot ${tc(v)} = ${tc(hodnota(pod))}$.`];
  } else if (ast.t === "sqrt" && ast.e.t === "mul") {
    kroky = [`Odmocnina ze součinu je součin odmocnin: $${tex(ast)} = ${ast.e.items.map((x) => `\\sqrt{${tex(x.e)}}`).join(" \\cdot ")}$.`, `Odmocníme každé číslo: ${ast.e.items.map((x) => rozepis({ t: "sqrt", e: x.e })).join(", ")}.`, `$${ast.e.items.map((x) => tc(Math.sqrt(hodnota(x.e)))).join(" \\cdot ")} = ${tc(v)}$.`];
  } else if (ast.t === "add") {
    const casti = ast.items.filter((x) => !jeAtom(x.e));
    kroky = casti.length >= 2 ? casti.map((x) => rozepis(x.e) + ".") : [`Nejdřív ${casti.length ? rozepis(casti[0].e) : "spočítáme mocniny"}.`];
    kroky.push(`Sečteme: $${ast.items.map((x, i) => (i ? (x.s < 0 ? " - " : " + ") : x.s < 0 ? "-" : "") + tc(hodnota(x.e))).join("")} = ${tc(v)}$.`);
    if (kroky.length > 4) kroky = [kroky.slice(0, -1).join(" "), kroky.at(-1)];
    if (kroky.length < 3) kroky.unshift("Nejdřív spočítáme každou mocninu a odmocninu zvlášť, teprve potom sčítáme a odčítáme.");
  } else if (ast.t === "mul") {
    kroky = [...ast.items.map((x) => rozepis(x.e) + "."), `${ast.items.some((x) => x.op === "/") ? "Vydělíme" : "Vynásobíme"}: $${ast.items.map((x, i) => (i ? (x.op === "/" ? " : " : " \\cdot ") : "") + tc(hodnota(x.e))).join("")} = ${tc(v)}$.`];
  } else return chyba(`${id}: neznámý tvar výpočtu ${vyraz}`);
  const kam = o.kam ?? (ast.t === "sqrt" ? "Odmocnina platí pro celý výraz pod ní. Nejdřív ho celý spočítej, teprve potom odmocni." : ast.t === "mul" ? "Nejdřív spočítej každou mocninu zvlášť, potom je vynásob." : "Nejdřív spočítej každou mocninu a odmocninu zvlášť, teprve potom sčítej a odčítej.");
  let zkus = o.zkus ?? null;
  if (o.zkus === undefined) {
    const ob = obmena(ast);
    if (!ob) chyba(`${id}: pro Zkus sám se nepodařilo obměnit čísla`);
    else {
      const v2 = hodnota(ob), w = hodnota(chybnaVarianta(ob));
      if (!Number.isInteger(Math.round(v2 * 1e6) / 1e6)) return chyba(`${id}: obměna ${tex(ob)} nedává celé číslo, dej Zkus sám ručně`);
      const spatne = uniq([w, v2 + (v2 > 10 ? 10 : 2)].filter((x) => Math.abs(x - v2) > 1e-9 && Number.isFinite(x)).map(f));
      zkus = zk(`Vypočítej $${tex(ob)}$.`, f(v2), spatne, `Ano: $${ob.t === "add" || ob.t === "mul" ? ob.items.map((x, i) => (i ? (ob.t === "mul" ? (x.op === "/" ? " : " : " \\cdot ") : x.s < 0 ? " - " : " + ") : x.s < 0 ? "-" : "") + tc(hodnota(x.e))).join("") + " = " : ""}${tc(v2)}$.`, (ma(ob, (x) => x.t === "sqrt") ? "Mocnina znamená násobení stejným číslem (3² = 3 · 3, ne 3 · 2) a odmocnina hledá číslo, které samo se sebou dá číslo pod ní." : "Mocnina znamená násobení stejným číslem: 3² = 3 · 3, ne 3 · 2."));
    }
  }
  n(id, kam, o.svit ?? [vyraz], zkus, o.kroky !== undefined ? o.kroky : kdyzKratky(id, kroky), vyraz);
}

// ═════ Mocniny a odmocniny MOC_0xx ═════
for (const id of ["MOC_001", "MOC_002", "MOC_003", "MOC_004", "MOC_005", "MOC_006", "MOC_007", "MOC_016", "MOC_017", "MOC_018", "MOC_019", "MOC_020", "MOC_027", "MOC_032", "MOC_033", "MOC_041", "MOC_042", "MOC_051", "MOC_052", "MOC_054", "MOC_055", "MOC_063"]) moc(id);
for (const id of ["MOC_008", "MOC_009", "MOC_010", "MOC_011", "MOC_012", "MOC_013", "MOC_014", "MOC_015", "MOC_021", "MOC_022", "MOC_030", "MOC_043", "MOC_062"]) odm(id);
for (const id of ["MOC_025", "MOC_026", "MOC_036", "MOC_040", "MOC_050", "MOC_058", "MOC_059"]) vypocet(id);
/** Zkus sám: odmocnina ze součtu nebo rozdílu dvou čtverců (častá chyba: odmocnit každé číslo zvlášť). */
const Zodm = (a, b, z = 1) => zc(`Vypočítej $\\sqrt{${a}^{2} ${z > 0 ? "+" : "-"} ${b}^{2}}$.`, R`\sqrt{${a}^{2} ${z > 0 ? "+" : "-"} ${b}^{2}}`, {}, [a + z * b, a * a + z * b * b], `Ano: $${a * a} ${z > 0 ? "+" : "-"} ${b * b} = ${a * a + z * b * b}$ a odmocnina je {v}.`, "Odmocnina se nedá rozdělit na sčítance. Nejdřív spočítej celý výraz pod ní, pak odmocni.");
vypocet("MOC_029", { zkus: Zodm(6, 8) });
vypocet("MOC_031", { zkus: Zodm(9, 12) });
vypocet("MOC_038", { zkus: Zodm(5, 3, -1) });
vypocet("MOC_046", { zkus: Zodm(3, 4) });
vypocet("MOC_053", { zkus: Zodm(10, 6, -1) });
/** Zkus sám: odmocnina ze součinu. */
const Zsouc = (...c) => zc(`Vypočítej $\\sqrt{${c.join(" \\cdot ")}}$.`, R`\sqrt{${c.join(" * ")}}`, {}, [c.reduce((a, b) => a * b, 1) / 2, c.reduce((a, b) => a + Math.sqrt(b), 0)], `Ano: $${c.map((x) => Math.sqrt(x)).join(" \\cdot ")} = {v}$.`, "Odmocni každého činitele zvlášť a výsledky vynásob.");
vypocet("MOC_049", { zkus: Zsouc(9, 16) });
vypocet("MOC_057", { zkus: Zsouc(4, 16, 9) });

// Pravidla pro mocniny se stejným základem
const Zp = {
  krat: (a, m, k) => zk(`Zapiš jako jednu mocninu: $${a}^{${m}} \\cdot ${a}^{${k}}$`, `$${a}^{${m + k}}$`, [`$${a}^{${m * k}}$`, `$${typeof a === "number" ? a * a : `2${a}`}^{${m + k}}$`], `Ano: při násobení se exponenty sčítají, $${m} + ${k} = ${m + k}$.`, "Stejný základ, násobení: exponenty sečti, nenásob je."),
  deleno: (a, m, k) => zk(`Zapiš jako jednu mocninu: $${a}^{${m}} : ${a}^{${k}}$`, `$${a}^{${m - k}}$`, [`$${a}^{${m / k}}$`, `$${a}^{${m + k}}$`].filter((x) => x !== `$${a}^{${m - k}}$`), `Ano: při dělení se exponenty odčítají, $${m} - ${k} = ${m - k}$.`, "Stejný základ, dělení: exponenty odečti."),
  naMoc: (a, m, k) => zk(`Zapiš jako jednu mocninu: $(${a}^{${m}})^{${k}}$`, `$${a}^{${m * k}}$`, [`$${a}^{${m + k}}$`, `$${a}^{${m ** k}}$`].filter((x) => x !== `$${a}^{${m * k}}$`), `Ano: mocnina mocniny, exponenty se násobí: $${m} \\cdot ${k} = ${m * k}$.`, "Mocninu umocňuješ ještě jednou, takže exponenty vynásob."),
};
const KP = {
  krat: "Obě mocniny mají stejný základ. Při násobení se exponenty sčítají, pak mocninu spočítej.",
  deleno: "Obě mocniny mají stejný základ. Při dělení se exponenty odčítají, pak mocninu spočítej.",
  naMoc: "Mocnina se umocňuje ještě jednou. Exponenty se v tom případě násobí.",
};
n("MOC_023", KP.krat, [R`2^{3} \cdot 2^{2}`], Zp.krat(3, 2, 4), ["Stejný základ 2, při násobení exponenty sečteme: $3 + 2 = 5$.", "$2^{3} \\cdot 2^{2} = 2^{5}$.", "$2^{5} = 2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = 32$."], R`2^{3} \cdot 2^{2}`);
n("MOC_024", KP.deleno, [R`4^{4} \div 4^{2}`], Zp.deleno(5, 6, 4), ["Stejný základ 4, při dělení exponenty odečteme: $4 - 2 = 2$.", "$4^{4} : 4^{2} = 4^{2}$.", "$4^{2} = 4 \\cdot 4 = 16$."], R`4^{4} \div 4^{2}`);
n("MOC_044", KP.krat, [R`3^{3} \cdot 3^{2}`], Zp.krat(2, 4, 3), ["Stejný základ 3, exponenty sečteme: $3 + 2 = 5$.", "$3^{3} \\cdot 3^{2} = 3^{5}$.", "$3^{5} = 3 \\cdot 3 \\cdot 3 \\cdot 3 \\cdot 3 = 243$."], R`3^{3} \cdot 3^{2}`);
n("MOC_045", KP.deleno, [R`2^{6} \div 2^{3}`], Zp.deleno(3, 5, 2), ["Stejný základ 2, exponenty odečteme: $6 - 3 = 3$.", "$2^{6} : 2^{3} = 2^{3}$.", "$2^{3} = 2 \\cdot 2 \\cdot 2 = 8$."], R`2^{6} \div 2^{3}`);
n("MOC_039", KP.naMoc, [R`(2^{3})^{2}`], Zp.naMoc(5, 2, 3), ["Mocnina mocniny: exponenty vynásobíme, $3\\cdot 2 = 6$.", "$(2^{3})^{2} = 2^{6}$.", "$2^{6} = 64$ (nebo $8^{2} = 64$)."], R`(2^{3})^{2}`);
n("MOC_047", KP.naMoc, [R`(3^{2})^{3}`], Zp.naMoc(2, 3, 2), ["Mocnina mocniny: exponenty vynásobíme, $2 \\cdot 3 = 6$.", "$(3^{2})^{3} = 3^{6}$ (neboli $9^{3}$).", "$9 \\cdot 9 \\cdot 9 = 729$."], R`(3^{2})^{3}`);
n("MOC_048", KP.naMoc, [R`(2^{2})^{3}`], Zp.naMoc(3, 2, 3), ["Mocnina mocniny: exponenty vynásobíme, $2 \\cdot 3 = 6$.", "$(2^{2})^{3} = 2^{6}$ (neboli $4^{3}$).", "$4 \\cdot 4 \\cdot 4 = 64$."], R`(2^{2})^{3}`);
// Mocniny zlomků a −1
const Zzl = (c, j, k) => zk(`Vypočítej $\\left(\\frac{${c}}{${j}}\\right)^{${k}}$`, `${c ** k}/${j ** k}`, [`${c}/${j ** k}`, `${c * k}/${j * k}`].filter((x) => x !== `${c ** k}/${j ** k}`), `Ano: umocníme čitatel i jmenovatel, $\\frac{${c ** k}}{${j ** k}}$.`, "Umocni čitatel i jmenovatel, každý zvlášť.");
n("MOC_028", "Umocňuje se celý zlomek, tedy čitatel i jmenovatel. Jedna polovina krát jedna polovina.", [R`(\frac{1}{2})^{2}`], Zzl(1, 3, 2), ["Umocníme čitatel i jmenovatel zvlášť: $\\left(\\frac{1}{2}\\right)^{2} = \\frac{1^{2}}{2^{2}}$.", "Čitatel $1 \\cdot 1 = 1$, jmenovatel $2 \\cdot 2 = 4$.", "Výsledek je $\\frac{1}{4}$."], R`(\frac{1}{2})^{2}`);
n("MOC_061", "Umocňuje se celý zlomek: čitatel i jmenovatel umocni na třetí, každý zvlášť.", [R`(\frac{1}{3})^{3}`], Zzl(1, 2, 3), ["Umocníme čitatel i jmenovatel zvlášť: $\\frac{1^{3}}{3^{3}}$.", "Čitatel $1^{3} = 1$, jmenovatel $3 \\cdot 3 \\cdot 3 = 27$.", "Výsledek je $\\frac{1}{27}$."], R`(\frac{1}{3})^{3}`);
n("MOC_064", "Umocňuje se celý zlomek: čitatel i jmenovatel umocni na třetí, každý zvlášť.", [R`(\frac{2}{3})^{3}`], Zzl(3, 4, 2), ["Umocníme čitatel i jmenovatel zvlášť: $\\frac{2^{3}}{3^{3}}$.", "Čitatel $2 \\cdot 2 \\cdot 2 = 8$, jmenovatel $3 \\cdot 3 \\cdot 3 = 27$.", "Výsledek je $\\frac{8}{27}$."], R`(\frac{2}{3})^{3}`);
const Zminus1 = (k) => zk(`Vypočítej $(-1)^{${k}}$`, k % 2 ? "−1" : "1", [k % 2 ? "1" : "−1", f(-k)], `Ano: ${k} je ${k % 2 ? "liché" : "sudé"} číslo, takže výsledek je ${k % 2 ? "−1" : "1"}.`, "Mínus jednička: každé dvě mínus jedničky dají plus. Rozhoduje, jestli je exponent sudý, nebo lichý.");
n("MOC_034", "Mínus jedničku násobíš sto krát. Každá dvojice mínusů dá plus. Je sto sudé, nebo liché?", [R`(-1)^{100}`], Zminus1(57), kdyzKratky("MOC_034", ["$(-1) \\cdot (-1) = 1$, každá dvojice mínus jedniček dá jedničku.", "100 je sudé, takže se všechny mínusy spárují do dvojic.", "$(-1)^{100} = 1$."]), R`(-1)^{100}`);
n("MOC_035", "Mínus jedničku násobíš sto jedenkrát. Každá dvojice mínusů dá plus. Zbyde nějaký mínus bez páru?", [R`(-1)^{101}`], Zminus1(64), kdyzKratky("MOC_035", ["$(-1) \\cdot (-1) = 1$, každá dvojice mínus jedniček dá jedničku.", "101 je liché, jedna mínus jednička zůstane bez páru.", "$(-1)^{101} = -1$."]), R`(-1)^{101}`);
n("MOC_037", "Odmocnina platí pro celý součet pod ní. Nejdřív sečti, teprve potom odmocni.", [R`\sqrt{49 + 576}`], zc("Vypočítej $\\sqrt{36 + 64}$.", R`\sqrt{36 + 64}`, {}, [14, 50], "Ano: $36 + 64 = 100$, $\\sqrt{100} = {v}$.", "Neodmocňuj každé číslo zvlášť. Nejdřív sečti, pak odmocni."), ["Nejdřív sečteme pod odmocninou: $49 + 576 = 625$.", "Hledáme číslo, které vynásobené samo sebou dá $625$. Končí na 5, zkusíme $25$.", "$25 \\cdot 25 = 625$, tedy $\\sqrt{625} = 25$."], R`\sqrt{49 + 576}`);
n("MOC_056", "Nejdřív spočítej součin v závorce, teprve potom ho umocni.", [R`(3 \cdot 2)^{2}`], zc("Vypočítej $(2 \\cdot 5)^{2}$.", R`(2 \cdot 5)^{2}`, {}, [20, 50], "Ano: $2 \\cdot 5 = 10$, $10^{2} = {v}$.", "Nejdřív závorka, pak mocnina. Na druhou znamená vynásobit samo sebou."), ["Nejdřív závorka: $3 \\cdot 2 = 6$.", "Umocníme: $6^{2} = 6 \\cdot 6$.", "$6 \\cdot 6 = 36$ (stejně jako $3^{2} \\cdot 2^{2} = 9 \\cdot 4 = 36$)."], R`(3 \cdot 2)^{2}`);
n("MOC_060", "Pod odmocninou je mocnina. Spočítej ji, pak hledej číslo, které samo se sebou dá výsledek.", [R`\sqrt{3^{4}}`], zc("Vypočítej $\\sqrt{2^{4}}$.", R`\sqrt{2^{4}}`, {}, [8, 2], "Ano: $2^{4} = 16$, $\\sqrt{16} = {v}$.", "Nejdřív mocnina pod odmocninou, potom odmocnina."), ["Nejdřív mocnina pod odmocninou: $3^{4} = 3 \\cdot 3 \\cdot 3 \\cdot 3 = 81$.", "Hledáme číslo, které samo se sebou dá $81$.", "$9 \\cdot 9 = 81$, tedy $\\sqrt{3^{4}} = 9$."], R`\sqrt{3^{4}}`);
n("MOC_065", "Odmocnina ze zlomku: odmocni zvlášť čitatel a zvlášť jmenovatel.", [R`\sqrt{\frac{16}{25}}`], zk("Vypočítej $\\sqrt{\\frac{9}{49}}$.", "3/7", ["9/7", "3/49"], "Ano: $\\sqrt{9} = 3$ a $\\sqrt{49} = 7$.", "Odmocni čitatel i jmenovatel, oba."), ["Odmocníme čitatel a jmenovatel zvlášť: $\\sqrt{\\frac{16}{25}} = \\frac{\\sqrt{16}}{\\sqrt{25}}$.", "$\\sqrt{16} = 4$, protože $4 \\cdot 4 = 16$, a $\\sqrt{25} = 5$.", "Výsledek je $\\frac{4}{5}$."], R`\sqrt{\frac{16}{25}}`);

// ═════ Dosazení do výrazu VYR_0xx ═════
for (let i = 1; i <= 60; i++) {
  const id = `VYR_${String(i).padStart(3, "0")}`;
  if (["VYR_052", "VYR_055", "VYR_056", "VYR_059", "VYR_060"].includes(id)) continue;
  dos(id);
}
// Výrazy, kde se vyplatí nejdřív upravit (vzorec), pak dosadit
n("VYR_052", "Můžeš dosadit rovnou, nebo si všimnout vzorce: rozdíl těch dvou čtverců se dá zjednodušit na 4ab.", [R`(a + b)^{2} − (a − b)^{2}`], zc("Dosaď $a = 4$, $b = 2$ do výrazu $(a + b)^{2} - (a - b)^{2}$.", R`(a + b)^{2} - (a - b)^{2}`, { a: 4, b: 2 }, [32, 8], "Ano: $36 - 4 = {v}$ (nebo $4 \\cdot 4 \\cdot 2$).", "Nejdřív závorky, pak mocniny, nakonec odečti."), ["Dosadíme: $(5 + 4)^{2} - (5 - 4)^{2}$.", "Závorky: $9^{2} - 1^{2} = 81 - 1$.", "$81 - 1 = 80$ (podle vzorce $4ab = 4 \\cdot 5 \\cdot 4 = 80$)."], [R`(a + b)^{2} − (a − b)^{2}`, { a: 5, b: 4 }]);
n("VYR_060", "Můžeš dosadit rovnou, nebo si všimnout vzorce: rozdíl těch dvou čtverců se dá zjednodušit na 4ab.", [R`(a + b)^{2} − (a − b)^{2}`], zc("Dosaď $a = 4$, $b = 1$ do výrazu $(a + b)^{2} - (a - b)^{2}$.", R`(a + b)^{2} - (a - b)^{2}`, { a: 4, b: 1 }, [24, 34], "Ano: $25 - 9 = {v}$ (nebo $4 \\cdot 4 \\cdot 1$).", "Nejdřív závorky, pak mocniny, nakonec odečti."), ["Dosadíme: $(3 + 2)^{2} - (3 - 2)^{2}$.", "Závorky: $5^{2} - 1^{2} = 25 - 1$.", "$25 - 1 = 24$ (podle vzorce $4ab = 4 \\cdot 3 \\cdot 2 = 24$)."], [R`(a + b)^{2} − (a − b)^{2}`, { a: 3, b: 2 }]);
n("VYR_055", "Čitatel a jmenovatel spočítej zvlášť. Kdo zná vzorec, ví, že čitatel je (x + y)(x − y).", [R`\frac{x^{2} − y^{2}}{x + y}`], zc("Dosaď $x = 7$, $y = 3$ do výrazu $\\frac{x^{2} - y^{2}}{x + y}$.", R`\frac{x^{2} - y^{2}}{x + y}`, { x: 7, y: 3 }, [10, 6], "Ano: $\\frac{49 - 9}{10} = \\frac{40}{10} = {v}$.", "Spočítej čitatel i jmenovatel zvlášť a pak je vyděl."), ["Dosadíme: čitatel $3^{2} - 1^{2} = 9 - 1 = 8$.", "Jmenovatel: $3 + 1 = 4$.", "$\\frac{8}{4} = 2$ (podle vzorce zbyde $x - y = 3 - 1 = 2$)."], [R`\frac{x^{2} − y^{2}}{x + y}`, { x: 3, y: 1 }]);
n("VYR_056", "Dosaď do obou částí. Závorky (a + 3)(a − 3) spočítej každou zvlášť a vynásob.", [R`a^{2} − (a + 3)(a − 3)`], zc("Dosaď $a = 7$ do výrazu $a^{2} - (a + 2)(a - 2)$.", R`a^{2} - (a + 2)(a - 2)`, { a: 7 }, [-4, 49], "Ano: $49 - 9 \\cdot 5 = 49 - 45 = {v}$.", "Spočítej obě závorky, vynásob je a výsledek odečti od a²."), ["Dosadíme: $5^{2} - (5 + 3)(5 - 3)$.", "$5^{2} = 25$ a $(5 + 3)(5 - 3) = 8 \\cdot 2 = 16$.", "$25 - 16 = 9$."], [R`a^{2} − (a + 3)(a − 3)`, { a: 5 }]);
n("VYR_059", "Spočítej obě závorky zvlášť a vynásob je. (Kdo zná vzorec, ví, že součin je x³ − y³.)", [R`(x^{2} + xy + y^{2})(x − y)`], zc("Dosaď $x = 3$, $y = 1$ do výrazu $(x^{2} + xy + y^{2})(x - y)$.", R`(x^{2} + xy + y^{2})(x - y)`, { x: 3, y: 1 }, [13, 24], "Ano: $(9 + 3 + 1) \\cdot 2 = 13 \\cdot 2 = {v}$.", "Spočítej každou závorku zvlášť a pak je vynásob."), ["Dosadíme do první závorky: $4^{2} + 4 \\cdot 2 + 2^{2} = 16 + 8 + 4 = 28$.", "Druhá závorka: $4 - 2 = 2$.", "$28 \\cdot 2 = 56$ (podle vzorce $4^{3} - 2^{3} = 64 - 8 = 56$)."], [R`(x^{2} + xy + y^{2})(x − y)`, { x: 4, y: 2 }]);

// Dosazení z jiných sad
dos("SES_VYR_11");
dos("G05_39");
dos("G05_40");
dos("G05_41");
dos("VYR3_03", { vyraz: "−x² + 3x − 2", prom: { x: -2 }, kam: "Místo x napiš −2 v závorce. Pozor: −x² znamená −(x²), mínus před mocninou zůstává, mocní se jen x.", svit: ["−x² + 3x − 2"] });
dos("VYR3_09", { kam: "Dosadit můžeš rovnou. Rychlejší je poznat vzorec: 25x² − 10x + 1 je druhá mocnina dvojčlenu (5x − 1)." });

// ═════ Sbírka a test: zbylé výpočty ═════
moc("G05_31"); moc("G05_33"); odm("G05_34"); vypocet("G05_36", { zkus: zc("Vypočítej $\\sqrt{144} - \\sqrt{16}$.", R`\sqrt{144} - \sqrt{16}`, {}, [64, 4], "Ano: $12 - 4 = {v}$.", "Odmocni každé číslo zvlášť a pak odečti. Odmocnina ze 144 není 72.") });
moc("t04_01"); odm("t04_02"); vypocet("t04_03"); vypocet("t04_04", { vyraz: R`\sqrt{16 \times 25}`, zkus: Zsouc(9, 25) }); moc("t04_05");
moc("t04_06", { kam: "Exponent 3 říká, kolikrát se deset násobí samo sebou. Každá desítka přidá jednu nulu." });
vypocet("t04_14", { kam: "Spočítej každou mocninu a odmocninu zvlášť. Pozor na nultou mocninu: každé číslo kromě nuly na nultou je 1." });
vypocet("t04_18", { kam: "Postupuj zevnitř: nejdřív výraz pod odmocninou, pak odmocnina, mocniny, násobení a nakonec odčítání.", zkus: zc("Vypočítej $\\sqrt{6^{2} + 8^{2}} \\cdot 2 - (\\sqrt{9})^{2}$.", R`\sqrt{6^{2} + 8^{2}} \cdot 2 - (\sqrt{9})^{2}`, {}, [11, 19], "Ano: $\\sqrt{100} \\cdot 2 - 3^{2} = 20 - 9 = {v}$.", "Nejdřív výraz pod odmocninou celý, potom odmocnina, pak násobení a nakonec odčítání.") });
n("t04_07", "Odmocnina ze zlomku: odmocni zvlášť čitatel a zvlášť jmenovatel.", [R`\sqrt{\frac{81}{25}}`], zk("Vypočítej $\\sqrt{\\frac{49}{16}}$.", "7/4", ["49/4", "7/16"], "Ano: $\\sqrt{49} = 7$ a $\\sqrt{16} = 4$.", "Odmocni čitatel i jmenovatel, oba."), null, R`\sqrt{\frac{81}{25}}`);
n("t04_08", "Spočítej obě mocniny a porovnej je. Vyšší exponent ještě neznamená větší číslo.", [R`2^{6}`, R`3^{4}`], zk("Které je větší: $2^{5}$, nebo $5^{2}$?", "$2^{5}$", ["$5^{2}$", "jsou stejné"], "Ano: $2^{5} = 32$ a $5^{2} = 25$.", "Spočítej obě mocniny: $2^{5} = 2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2$, $5^{2} = 5 \\cdot 5$."));
n("t04_10", KP.krat, [R`5^{2} \times 5^{3}`], Zp.krat(3, 2, 2), null, R`5^{2} \times 5^{3}`);
n("t04_11", "Nejdřív mocnina mocniny (exponenty se násobí), pak dělení se stejným základem (exponenty se odčítají).", [R`(2^{3})^{4}`, R`2^{6}`], Zp.naMoc(3, 2, 4), null, R`(2^{3})^{4} \div 2^{6}`);
n("t04_15", "Obsah čtverce je strana krát strana. Kterou stranu musí mít čtverec, aby obsah byl 169? Obvod jsou pak čtyři strany.", ["169"], zk("Obsah čtverce je 49 cm². Jaký je jeho obvod?", "28 cm", ["14 cm", "49 cm"], "Ano: strana je $\\sqrt{49} = 7$ cm, obvod $4 \\cdot 7 = 28$ cm.", "Nejdřív strana (odmocnina z obsahu), teprve pak obvod."), ["Obsah čtverce je $a \\cdot a = 169$, stranu najdeme odmocninou.", "$a = \\sqrt{169} = 13$ cm, protože $13 \\cdot 13 = 169$.", "Obvod: $4 \\cdot 13 = 52$ cm."]);
vypocet("t04_16", { vyraz: R`(3 \times 4)^{2} \div 6^{2}`, kam: "Nejdřív závorka, pak obě mocniny, nakonec vyděl.", zkus: zc("Vypočítej $(2 \\cdot 6)^{2} : 4^{2}$.", R`(2 \cdot 6)^{2} : 4^{2}`, {}, [3, 36], "Ano: $12^{2} : 4^{2} = 144 : 16 = {v}$.", "Nejdřív závorka, pak mocniny, nakonec dělení.") });
n("t04_17", "Které číslo dá samo se sebou 225? Pozor, takové číslo může být i záporné.", [R`x^{2} = 225`], zk("Kolik řešení má rovnice $x^{2} = 49$?", "dvě: 7 a −7", ["jedno: 7", "žádné"], "Ano: $7 \\cdot 7 = 49$ i $(-7) \\cdot (-7) = 49$.", "Záporné číslo na druhou je kladné, takže vyhovuje i opačné číslo."));
n("t04_20", "Záporný exponent znamená převrácené číslo: $2^{-3} = \\frac{1}{2^{3}}$. Pak sečti dva zlomky se společným jmenovatelem.", [R`2^{-3}`, R`3^{-2}`], zk("Vypočítej $2^{-2}$.", "1/4", ["−4", "−1/4"], "Ano: $2^{-2} = \\frac{1}{2^{2}} = \\frac{1}{4}$.", "Záporný exponent neznamená záporné číslo, ale převrácenou hodnotu."), null, R`2^{-3} + 3^{-2}`);

// Pravidla, odmocniny a vzorce ze sbírky
n("G05_32", "Mocniny mají stejný základ x. Při násobení se exponenty sčítají.", [R`x^2 \cdot x^5`], zk("Zapiš jako jednu mocninu: $a^{3} \\cdot a^{4}$", "$a^{7}$", ["$a^{12}$", "$2a^{7}$"], "Ano: $3 + 4 = 7$.", "Stejný základ, násobení: exponenty sečti."), ["Obě mocniny mají stejný základ $x$ a násobíme je.", "Při násobení exponenty sečteme: $2 + 5 = 7$.", "$x^2 \\cdot x^5 = x^7$. Správně je B)."]);
n("G05_35", "Najdi v čísle 8 činitele, který je druhou mocninou (4, 9, 16, …). Ten se dá odmocnit a vytknout před odmocninu.", [R`\sqrt{8}`], zk("Částečně odmocni $\\sqrt{12}$.", "2√3", ["3√2", "4√3"], "Ano: $12 = 4 \\cdot 3$ a $\\sqrt{4} = 2$.", "Hledej činitele, který je druhou mocninou, a odmocni jen ten."), ["Rozložíme $8 = 4 \\cdot 2$, kde 4 je druhá mocnina.", "$\\sqrt{4 \\cdot 2} = \\sqrt{4} \\cdot \\sqrt{2}$.", "$\\sqrt{4} = 2$, tedy $\\sqrt{8} = 2\\sqrt{2}$. Správně je B)."]);
n("G05_37", "Hledej co největší druhou mocninu, která dělí 72 (4, 9, 16, 25, 36, …). Tu odmocníš a vytkneš.", [R`\sqrt{72}`], zk("Částečně odmocni $\\sqrt{50}$.", "5√2", ["2√5", "25√2"], "Ano: $50 = 25 \\cdot 2$ a $\\sqrt{25} = 5$.", "Najdi největší druhou mocninu, která číslo dělí, a odmocni ji."), ["Největší druhá mocnina, která dělí 72, je 36: $72 = 36 \\cdot 2$.", "$\\sqrt{36 \\cdot 2} = \\sqrt{36} \\cdot \\sqrt{2}$.", "$\\sqrt{36} = 6$, tedy $\\sqrt{72} = 6\\sqrt{2}$. Správně je C)."]);
n("G05_38", "Odmocniny se nesčítají přímo. Nejdřív obě částečně odmocni, ať mají pod odmocninou stejné číslo.", [R`\sqrt{18}`, R`\sqrt{50}`], zk("Vypočítej $\\sqrt{8} + \\sqrt{32}$.", "6√2", ["√40", "8√2"], "Ano: $2\\sqrt{2} + 4\\sqrt{2} = 6\\sqrt{2}$.", "Nejdřív obě odmocniny částečně odmocni, pak sečti čísla před nimi."), ["$\\sqrt{18} = \\sqrt{9 \\cdot 2} = 3\\sqrt{2}$.", "$\\sqrt{50} = \\sqrt{25 \\cdot 2} = 5\\sqrt{2}$.", "$3\\sqrt{2} + 5\\sqrt{2} = 8\\sqrt{2}$. Správně je B)."], R`\sqrt{18} + \sqrt{50}`);
n("VYR3_07", "Zapiš všechna čísla jako mocniny trojky: 9 = 3², 27 = 3³. Pak použij pravidla pro exponenty.", [R`\dfrac{3^{10} \cdot 9^{4}}{27^{6}}`], zk("Zapiš $9^{3}$ jako mocninu trojky.", "$3^{6}$", ["$3^{5}$", "$3^{9}$"], "Ano: $9^{3} = (3^{2})^{3} = 3^{6}$.", "9 je $3^{2}$ a mocnina mocniny násobí exponenty."), null, R`\dfrac{3^{10} \cdot 9^{4}}{27^{6}}`);
n("VYR3_08", "Najdi dvě druhé mocniny celých čísel, mezi kterými leží 300.", ["√300"], zk("Mezi kterými celými čísly leží √50?", "7 a 8", ["6 a 7", "8 a 9"], "Ano: 7² = 49 < 50 < 64 = 8².", "Hledej druhé mocniny těsně pod a těsně nad číslem pod odmocninou."), ["Hledáme druhé mocniny celých čísel kolem 300.", "17² = 289 je menší než 300 a 18² = 324 je větší.", "Proto 17 < √300 < 18, číslo leží mezi 17 a 18. Správně je B)."]);
n("VYR3_04", "Nepočítej obě mocniny. Rozdíl dvou druhých mocnin rozlož podle vzorce a² − b² = (a − b)(a + b).", ["2025² − 2024²"], zk("Vypočítej bez kalkulačky 51² − 49².", "200", ["4", "100"], "Ano: (51 − 49)(51 + 49) = 2 · 100 = 200.", "Použij a² − b² = (a − b)(a + b)."), ["Rozdíl druhých mocnin rozložíme podle vzorce a² − b² = (a − b)(a + b).", "2025² − 2024² = (2025 − 2024) · (2025 + 2024).", "1 · 4049 = 4049. Správně je C)."], "2025^2 - 2024^2");

// ═════ Úpravy výrazů (sešit, sbírka, test) ═════
const Zr = {
  roznasob: (otazka, vyraz, ok, spatne, chybaText = "Číslo před závorkou násobí každý člen uvnitř, i se znaménkem.") => zu(otazka, vyraz, ok, spatne, `Ano: ${ok}.`, chybaText),
};
n("SES_VYR_01", "Sečti členy, které mají x (jsou stejného druhu). Samotné číslo k nim nepřičítej.", [R`7x + 3x`], zu("Uprav: $4x + 5x - 2$", "4x + 5x - 2", "$9x - 2$", ["$7x$", "$9x + 2$"], "Ano: $4x + 5x = 9x$, číslo $-2$ zůstává.", "Sčítáš jen členy s x. Samotné číslo k nim nepatří."), ["Členy s $x$ jsou $7x$ a $3x$, číslo $-5$ je jiného druhu.", "Sečteme členy s $x$: $7x + 3x = 10x$.", "Výsledek: $10x - 5$."], R`7x + 3x − 5`);
n("SES_VYR_02", "Seskup členy s a k sobě a čísla k sobě. Hlídej znaménko před každým členem.", [R`4a`, R`2a`], zu("Uprav: $5a + 7 - 3a - 2$", "5a + 7 - 3a - 2", "$2a + 5$", ["$8a + 5$", "$2a + 9$"], "Ano: $5a - 3a = 2a$, $7 - 2 = 5$.", "Znaménko patří k členu za ním: −3a a −2."), ["Seskupíme: $(4a + 2a) + (-9 + 6)$.", "Členy s $a$: $4a + 2a = 6a$. Čísla: $-9 + 6 = -3$.", "Výsledek: $6a - 3$."], R`4a − 9 + 2a + 6`);
n("SES_VYR_03", "Nejdřív roznásob závorku (trojka násobí oba členy), pak přičti x.", [R`3(2x − 5)`], Zr.roznasob("Roznásob a uprav: $2(3x - 4) + x$", "2(3x - 4) + x", "$7x - 8$", ["$7x - 4$", "$6x - 8$"]), ["Roznásobíme: $3 \\cdot 2x - 3 \\cdot 5 = 6x - 15$.", "Celý výraz: $6x - 15 + x$.", "Sečteme členy s $x$: $7x - 15$."], R`3(2x − 5) + x`);
n("SES_VYR_04", "Před závorkou je −2. Násobí oba členy uvnitř i se svým mínusem: −2 · (−4) dá plus.", [R`− 2(y − 4)`], Zr.roznasob("Roznásob a uprav: $7 - 3(y - 2)$", "7 - 3(y - 2)", "$13 - 3y$", ["$1 - 3y$", "$13 + 3y$"], "Mínus před číslem u závorky patří k němu: −3 · (−2) = +6."), ["Roznásobíme i s mínusem: $-2 \\cdot y - 2 \\cdot (-4) = -2y + 8$.", "Celý výraz: $5 - 2y + 8$.", "Sečteme čísla: $13 - 2y$."], R`5 − 2(y − 4)`);
n("SES_VYR_05", "Najdi největší číslo, kterým jdou vydělit oba členy. To napiš před závorku.", [R`6m + 12`], zu("Vytkni: $4m + 20$", "4m + 20", "$4(m + 5)$", ["$4(m + 20)$", "$2(m + 10)$"], "Ano: $4m : 4 = m$, $20 : 4 = 5$.", "Každý člen v závorce je původní člen vydělený vytknutým číslem."), ["Oba členy jsou dělitelné šesti.", "$6m : 6 = m$ a $12 : 6 = 2$.", "Výsledek: $6(m + 2)$. Zkouška roznásobením: $6m + 12$."], R`6m + 12`);
n("SES_VYR_06", "Nejdřív roznásob závorku i s mínusem před trojkou, pak sečti členy stejného druhu.", [R`− 3(2p − 1)`], Zr.roznasob("Uprav: $5p - 2(p - 3) + 1$", "5p - 2(p - 3) + 1", "$3p + 7$", ["$3p - 5$", "$3p + 4$"], "−2 · (−3) = +6, mínus krát mínus je plus."), ["Roznásobíme: $-3 \\cdot 2p - 3 \\cdot (-1) = -6p + 3$.", "Celý výraz: $8p - 6p + 3 + 4$.", "Sečteme: $2p + 7$."], R`8p − 3(2p − 1) + 4`);
n("SES_VYR_07", "Roznásob obě závorky. Před druhou je −2, takže mění znaménka obou členů v ní.", [R`4(2x − 3)`, R`2(x + 5)`], Zr.roznasob("Uprav: $3(x - 2) - 2(x + 4)$", "3(x - 2) - 2(x + 4)", "$x - 14$", ["$x + 2$", "$x - 2$"], "Minus před dvojkou se týká obou členů v druhé závorce."), ["Roznásobíme první závorku: $8x - 12$.", "Roznásobíme druhou i s mínusem: $-2x - 10$.", "Sečteme: $8x - 2x - 12 - 10 = 6x - 22$."], R`4(2x − 3) − 2(x + 5)`);
n("SES_VYR_08", "Roznásob obě závorky. U první násobíš 3a, takže vznikne i a². Pak sečti členy stejného druhu.", [R`3a(a − 2)`, R`2(1 − a)`], Zr.roznasob("Uprav: $2a(a + 3) - a$", "2a(a + 3) - a", "$2a^{2} + 5a$", ["$2a^{2} + 6a$", "$2a + 5$"], "2a · a = 2a², ne 2a."), null, R`3a(a − 2) + 2(1 − a)`);
n("SES_VYR_09", "Co mají oba členy společné? Najdi největší číslo i písmeno, které jde vytknout.", [R`9k^{2} − 6k`], zu("Vytkni: $10k^{2} - 15k$", "10k^{2} - 15k", "$5k(2k - 3)$", ["$5k(3 - 2k)$", "$5k(2k - 15)$"], "Ano: společné je $5k$.", "Vytkni číslo i písmeno, které je v obou členech."), ["Oba členy jsou dělitelné 3 a oba obsahují $k$, vytkneme $3k$.", "$9k^{2} : 3k = 3k$ a $6k : 3k = 2$.", "Výsledek: $3k(3k - 2)$."], R`9k^{2} − 6k`);
n("SES_VYR_10", "Dvě závorky roznásob „každý s každým“, druhou část x(x + 4) zvlášť. Mínus mezi nimi mění znaménka celé druhé části.", [R`(2x + 3)(x − 1)`, R`x(x + 4)`], zu("Roznásob: $(x + 2)(x - 3)$", "(x + 2)(x - 3)", "$x^{2} - x - 6$", ["$x^{2} - 6$", "$x^{2} + x - 6$"], "Ano: $x^{2} - 3x + 2x - 6$.", "Každý člen první závorky násobí každý člen druhé."), null, R`(2x + 3)(x − 1) − x(x + 4)`);
n("SES_VYR_12", "Závorku na druhou rozepiš podle vzorce (a − b)² = a² − 2ab + b². Pak odečti celé y(2y + 5).", [R`(3y − 1)^{2}`, R`y(2y + 5)`], zu("Umocni: $(2y - 1)^{2}$", "(2y - 1)^{2}", "$4y^{2} - 4y + 1$", ["$4y^{2} + 1$", "$2y^{2} - 4y + 1$"], "Ano: $(2y)^{2} - 2 \\cdot 2y \\cdot 1 + 1^{2}$.", "Nezapomeň na prostřední člen $-2ab$ a umocni celé $2y$."), null, R`(3y − 1)^{2} − y(2y + 5)`);
n("SES_VYR_13", "Roznásob první dvě závorky. Ve druhé části násob postupně: 2x krát (−1/2) krát x.", [R`(x + 2)(1 − x)`], zu("Roznásob: $(x + 1)(2 - x)$", "(x + 1)(2 - x)", "$-x^{2} + x + 2$", ["$x^{2} + x + 2$", "$-x^{2} + 2$"], "Ano: $2x - x^{2} + 2 - x$.", "Každý s každým a hlídej znaménka."), null, R`(x + 2)(1 − x) − 2x(\frac{−1}{2})x`);
n("SES_VYR_14", "Nejdřív roznásob 2n(1 − 8n) a sečti. Zbyde rozdíl druhých mocnin a ten rozložíš podle vzorce.", [R`2n(1 − 8n)`], zu("Rozlož: $1 - 9n^{2}$", "1 - 9n^{2}", "$(1 - 3n)(1 + 3n)$", ["$(1 - 3n)^{2}$", "$(1 - 9n)(1 + 9n)$"], "Ano: $1 - (3n)^{2} = (1 - 3n)(1 + 3n)$.", "Rozdíl druhých mocnin: $a^{2} - b^{2} = (a - b)(a + b)$."), null, R`1 − 2n + 2n(1 − 8n)`);
n("SES_VYR_15", "Spočítej zvlášť čitatel a zvlášť jmenovatel velkého zlomku. Až nakonec je vyděl.", [], zk("Vypočítej $\\frac{\\frac{1}{2} + \\frac{1}{4}}{3}$.", "1/4", ["3/4", "3/8"], "Ano: čitatel $\\frac{3}{4}$, děleno 3 je $\\frac{1}{4}$.", "Nejdřív celý čitatel, pak dělit jmenovatelem."), null, R`\frac{\dfrac{4}{9} \cdot \left(-\dfrac{3}{8}\right) + \dfrac{1}{2}}{2 - \dfrac{5}{6} \cdot \dfrac{5}{4}}`);
n("SES_VYR_16", "Roznásob $\\frac{1}{10}$ se závorkou i s mínusem před ní. Pak sečti členy s x a zvlášť čísla.", [R`\frac{1}{10}(4x - 15)`], zu("Roznásob: $\\frac{1}{5}(10x - 5)$", "\\frac{1}{5}(10x - 5)", "$2x - 1$", ["$2x - 5$", "$10x - 1$"], "Ano: $\\frac{10x}{5} - \\frac{5}{5} = 2x - 1$.", "Zlomkem vynásob oba členy v závorce."), null, R`\left(\frac{3}{5}x - \frac{1}{2}\right) - \frac{1}{10}(4x - 15)`);
n("SES_VYR_17", "Roznásob obě části zvlášť. Ve druhé nejdřív závorky „každý s každým“, pak dvojkou. Nakonec vše převeď na třetiny.", [R`\frac{7a}{3}(a+3)`, R`2(1-3a)(a+5)`], zu("Roznásob: $(1 - a)(a + 2)$", "(1 - a)(a + 2)", "$-a^{2} - a + 2$", ["$-a^{2} + 2$", "$a^{2} - a + 2$"], "Ano: $a + 2 - a^{2} - 2a$.", "Každý s každým, hlídej znaménka."), null, R`\frac{7a}{3}(a+3) + 2(1-3a)(a+5)`);
n("SES_VYR_18", "Spočítej obě velké závorky zvlášť. Dělení zlomkem je násobení převráceným zlomkem.", [], zk("Vypočítej $\\frac{1}{2} : \\left(-\\frac{1}{4}\\right)$.", "−2", ["2", "−1/8"], "Ano: $\\frac{1}{2} \\cdot (-4) = -2$.", "Dělíš zlomkem: vynásob převráceným zlomkem a hlídej znaménko."), null, R`\left(\frac{11}{5} - \frac{11}{6}\right) \div \left(-\frac{1}{3}\right) + \left(\frac{6}{5} \div \frac{9}{15} - 2\right)`);
n("G05_42", "Seskup členy s x a zvlášť čísla. Znaménko patří vždy k členu za ním.", [R`5x + 3 - 2x + 7`], zu("Zjednoduš: $6x - 4 - x + 9$", "6x - 4 - x + 9", "$5x + 5$", ["$7x + 5$", "$5x - 13$"], "Ano: $6x - x = 5x$, $-4 + 9 = 5$.", "Znaménko patří k členu za ním: −x, −4."), ["Členy s $x$: $5x - 2x = 3x$.", "Čísla: $3 + 7 = 10$.", "Výsledek: $3x + 10$."], R`5x + 3 - 2x + 7`);
n("G05_43", "Čtyřka před závorkou násobí každý člen uvnitř, ne jen ten první.", [R`4(x + 2)`], Zr.roznasob("Roznásob: $3(x + 5)$", "3(x + 5)", "$3x + 15$", ["$3x + 5$", "$x + 15$"]), ["Číslem 4 vynásobíme každý člen v závorce.", "$4 \\cdot x + 4 \\cdot 2$.", "Výsledek: $4x + 8$."], R`4(x + 2)`);
n("G05_44", "Najdi největší číslo, kterým jdou vydělit 6 i 9. To dej před závorku.", [R`6x + 9`], zu("Vytkni: $10x + 15$", "10x + 15", "$5(2x + 3)$", ["$5(2x + 15)$", "$2(5x + 15)$"], "Ano: $10x : 5 = 2x$, $15 : 5 = 3$.", "Do závorky napiš členy vydělené vytknutým číslem."), ["Čísla 6 a 9 jsou obě dělitelná třemi.", "$6x : 3 = 2x$ a $9 : 3 = 3$.", "Výsledek: $3(2x + 3)$."], R`6x + 9`);
n("G05_45", "Na druhou neznamená umocnit každý člen zvlášť. Použij vzorec (a + b)² = a² + 2ab + b².", [R`(x + 3)^2`], zu("Uprav na součet: $(x + 4)^{2}$", "(x + 4)^{2}", "$x^{2} + 8x + 16$", ["$x^{2} + 16$", "$x^{2} + 4x + 16$"], "Ano: $x^{2} + 2 \\cdot 4 \\cdot x + 16$.", "Prostřední člen je dvojnásobek součinu: $2 \\cdot x \\cdot 4$."), ["Vzorec $(a + b)^{2} = a^{2} + 2ab + b^{2}$ pro $a = x$, $b = 3$.", "$x^{2} + 2 \\cdot x \\cdot 3 + 3^{2}$.", "Výsledek: $x^{2} + 6x + 9$. Správně je C)."], R`(x + 3)^2`);
n("G05_46", "Roznásob obě závorky. Před druhou je −2, takže −2 · (−4) dá plus.", [R`3(2x - 1)`, R`2(x - 4)`], Zr.roznasob("Zjednoduš: $2(3x - 2) - 3(x - 1)$", "2(3x - 2) - 3(x - 1)", "$3x - 1$", ["$3x - 7$", "$3x + 1$"], "Mínus před trojkou: −3 · (−1) = +3."), ["Roznásobíme: $3(2x - 1) = 6x - 3$.", "Roznásobíme i s mínusem: $-2(x - 4) = -2x + 8$.", "Sečteme: $6x - 2x - 3 + 8 = 4x + 5$."], R`3(2x - 1) - 2(x - 4)`);
n("VYR3_01", "Spočítej 4 · 9 a všimni si, že je to druhá mocnina. 121a² je také druhá mocnina. Pak vzorec A² − B².", [R`4 \cdot 9 - 121a^{2}`], zu("Rozlož: $25 - 49a^{2}$", "25 - 49a^{2}", "$(5 - 7a)(5 + 7a)$", ["$(5 - 7a)^{2}$", "$(25 - 7a)(25 + 7a)$"], "Ano: $5^{2} - (7a)^{2}$.", "Rozdíl druhých mocnin: $A^{2} - B^{2} = (A - B)(A + B)$."), ["$4 \\cdot 9 = 36 = 6^{2}$ a $121a^{2} = (11a)^{2}$.", "Máme rozdíl druhých mocnin $6^{2} - (11a)^{2}$, použijeme $A^{2} - B^{2} = (A - B)(A + B)$.", "Výsledek: $(6 - 11a)(6 + 11a)$. Správně je C)."], R`4 \cdot 9 - 121a^{2}`);
n("VYR3_02", "Rozepiš (2x − 3)² podle vzorce a (2x + 3)(2x − 3) jako rozdíl čtverců. Mínus mezi nimi otočí znaménka celé druhé části.", ["(2x − 3)²", "(2x + 3)(2x − 3)"], zu("Uprav: (x − 1)² − (x + 1)(x − 1)", "(x - 1)^{2} - (x + 1)(x - 1)", "−2x + 2", ["−2x", "2x + 2"], "Ano: x² − 2x + 1 − x² + 1 = −2x + 2.", "Druhou část odečti celou: −(x² − 1) = −x² + 1."), null, "(2x - 3)^{2} - (2x + 3)(2x - 3)");
n("VYR3_05", "Nejdřív umocni závorku podle vzorce (A − B)² = A² − 2AB + B², teprve pak celé vynásob třemi.", [R`2n - \dfrac{1}{3}`], zu("Umocni: $\\left(3n - \\frac{1}{2}\\right)^{2}$", "(3n - \\frac{1}{2})^{2}", "$9n^{2} - 3n + \\frac{1}{4}$", ["$9n^{2} + \\frac{1}{4}$", "$9n^{2} - 3n + \\frac{1}{2}$"], "Ano: $9n^{2} - 2 \\cdot 3n \\cdot \\frac{1}{2} + \\frac{1}{4}$.", "Nezapomeň na prostřední člen $-2AB$ a umocni i zlomek."), ["Umocníme závorku podle vzorce: $\\left(2n - \\frac{1}{3}\\right)^{2} = (2n)^{2} - 2 \\cdot 2n \\cdot \\frac{1}{3} + \\left(\\frac{1}{3}\\right)^{2}$.", "To je $4n^{2} - \\frac{4}{3}n + \\frac{1}{9}$.", "Vynásobíme třemi: $12n^{2} - 4n + \\frac{1}{3}$. Správně je B)."], R`3 \cdot \left(2n - \dfrac{1}{3}\right)^{2}`);
n("VYR3_06", "Roznásob tři části zvlášť: rozdíl čtverců, 3(x² + 1) a 2x(x − 1). Mínus před poslední částí mění znaménka v ní.", [R`(2 - x)(2 + x)`, R`3(x^{2} + 1)`, R`2x(x - 1)`], zu("Uprav: $(3 - x)(3 + x) + x^{2}$", "(3 - x)(3 + x) + x^{2}", "$9$", ["$9 + 2x^{2}$", "$9 - 2x^{2}$"], "Ano: $9 - x^{2} + x^{2} = 9$.", "$(3 - x)(3 + x) = 9 - x^{2}$, pak sečti."), null, R`(2 - x)(2 + x) + 3(x^{2} + 1) - 2x(x - 1)`);
n("VYR3_10", "Číslo 9 je 3². Celý výraz je rozdíl dvou druhých mocnin, kde A = x + 2.", [R`(x + 2)^{2} - 9`], zu("Rozlož: $(x + 1)^{2} - 4$", "(x + 1)^{2} - 4", "$(x - 1)(x + 3)$", ["$(x - 3)(x + 5)$", "$(x - 1)^{2}$"], "Ano: $(x + 1 - 2)(x + 1 + 2)$.", "A² − B² = (A − B)(A + B) a za A dosaď celou závorku."), ["$9 = 3^{2}$, takže máme rozdíl druhých mocnin $(x + 2)^{2} - 3^{2}$.", "Vzorec $A^{2} - B^{2} = (A - B)(A + B)$ s $A = x + 2$ a $B = 3$: $(x + 2 - 3)(x + 2 + 3)$.", "Upravíme závorky: $(x - 1)(x + 5)$. Správně je E)."], R`(x + 2)^{2} - 9`);
n("VYR3_11", "Roznásob zlomek se závorkou, druhou část umocni podle vzorce a vynásob čtyřmi. Pak sečti stejné členy.", [R`\dfrac{x}{2} \cdot (6 - 8x)`, R`4(x - 1)^{2}`], zu("Roznásob: $\\frac{x}{2} \\cdot (4 - 6x)$", "\\frac{x}{2} \\cdot (4 - 6x)", "$2x - 3x^{2}$", ["$2x - 6x^{2}$", "$4x - 3x^{2}$"], "Ano: $\\frac{4x}{2} - \\frac{6x^{2}}{2}$.", "Každý člen v závorce vynásob x a vyděl dvěma."), null, R`\dfrac{x}{2} \cdot (6 - 8x) + 4(x - 1)^{2}`);
n("VYR3_12", "Roznásob zlomek se závorkou. Druhou část umocni a vynásob −2, pozor na znaménka.", [R`\dfrac{x}{5} \cdot (10x - 15)`, R`2(x - 3)^{2}`], zu("Uprav: $-2(x - 1)^{2}$", "-2(x - 1)^{2}", "$-2x^{2} + 4x - 2$", ["$-2x^{2} - 4x - 2$", "$-2x^{2} + 2$"], "Ano: $-2(x^{2} - 2x + 1)$.", "Nejdřív umocni, potom vynásob −2 každý člen."), null, R`\dfrac{x}{5} \cdot (10x - 15) - 2(x - 3)^{2}`);
n("VYR3_13", "Roznásob zlomek se závorkou. Druhou závorku umocni a odečti celou, mínus mění všechna její znaménka.", [R`\dfrac{3x}{4} \cdot (8x - 4)`, R`(3x + 2)^{2}`], zu("Uprav: $-(2x + 1)^{2}$", "-(2x + 1)^{2}", "$-4x^{2} - 4x - 1$", ["$-4x^{2} + 4x + 1$", "$-4x^{2} - 1$"], "Ano: $-(4x^{2} + 4x + 1)$.", "Umocni a pak otoč znaménka všech tří členů."), null, R`\dfrac{3x}{4} \cdot (8x - 4) - (3x + 2)^{2}`);
n("VYR3_14", "Roznásob zlomek se závorkou, druhou část umocni podle vzorce a vynásob dvěma. Sečti členy se stejnými písmeny.", [R`\dfrac{a}{2} \cdot (4a - 2b)`, R`2(a - b)^{2}`], zu("Uprav: $2(a - b)^{2}$", "2(a - b)^{2}", "$2a^{2} - 4ab + 2b^{2}$", ["$2a^{2} - 2ab + 2b^{2}$", "$2a^{2} + 2b^{2}$"], "Ano: $2(a^{2} - 2ab + b^{2})$.", "Nejdřív umocni (prostřední člen $-2ab$), pak vynásob dvěma."), null, R`\dfrac{a}{2} \cdot (4a - 2b) + 2(a - b)^{2}`);
n("VYR3_15", "Roznásob závorky „každý s každým“. Druhou část umocni a vynásob −2, pak sečti stejné členy.", [R`(x - 2)(x + 3)`, R`2(x - 1)^{2}`], zu("Roznásob: $(x - 3)(x + 1)$", "(x - 3)(x + 1)", "$x^{2} - 2x - 3$", ["$x^{2} - 3$", "$x^{2} + 2x - 3$"], "Ano: $x^{2} + x - 3x - 3$.", "Každý člen první závorky násobí každý člen druhé."), null, R`(x - 2)(x + 3) - 2(x - 1)^{2}`);

// ── kontrola a zápis ──
const chybi = [...ulohy.keys()].filter((id) => !N[id]);
if (chybi.length) chyba(`bez nápovědy: ${chybi.join(", ")}`);
for (const [id, z] of Object.entries(N)) {
  if (z.zkus && (z.zkus.spravna < 0 || z.zkus.spravna >= z.zkus.moznosti.length)) chyba(`${id}: zkus bez správné možnosti`);
  const kroky = z.kroky ?? ulohy.get(id).reseni_kroky;
  if (kroky.length < 3) chyba(`${id}: postup má jen ${kroky.length} krok(y), chybí stupně`);
}
const pocty = { ulohy: Object.keys(N).length, zkus: Object.values(N).filter((z) => z.zkus).length, svit: Object.values(N).filter((z) => z.svit).length, kroky: Object.values(N).filter((z) => z.kroky).length };
console.log(`nápovědy: ${pocty.ulohy} úloh, „Zkus sám“ ${pocty.zkus}, rozsvícení ${pocty.svit}, nový postup ${pocty.kroky} | chyb: ${chyb}`);
if (process.argv.includes("--ukaz")) for (const id of process.argv.slice(process.argv.indexOf("--ukaz") + 1)) console.log(id, JSON.stringify(N[id], null, 1));
if (chyb) process.exit(1);
fs.mkdirSync("src/data/napovedy", { recursive: true });
fs.writeFileSync(`src/data/napovedy/${TEMA}.json`, JSON.stringify(N, null, 1) + "\n");
console.log(`zapsáno do src/data/napovedy/${TEMA}.json`);
