// Počítání pro nápovědy 5. třídy: rozbor výrazu po jedné operaci (závorky, přednost násobení a dělení, zleva doprava)
// a kontrola všech rovností v textech. Používá scripts/build-napovedy-p5-*.mjs.

/** Text z LaTeXu i z obyčejného zápisu na jednotnou podobu: „·“, „:“, „−“, mezery po tisících se spojí. */
export const prosty = (t) => String(t)
  .replace(/\$/g, "").replace(/\{,\}/g, ",").replace(/\\cdot\s?/g, "· ").replace(/\\square/g, "□").replace(/×/g, "·").replace(/\\,/g, " ").replace(/(\d)\s*-\s*(?=[\d([□])/g, "$1 − ")
  .replace(/([)\]□])\s*-\s*/g, "$1 − ").replace(/ {2,}/g, " ");
const CISLO = /\d{1,3}(?: \d{3})+(?!\d)|\d+(?:,\d+)?/y;
export const cislo = (s) => Number(s.replace(/ /g, "").replace(",", "."));
/** Číslo česky: mezera po tisících, desetinná čárka. */
export const f = (x) => { const [i, d] = String(Math.abs(Math.round(x * 1e6) / 1e6)).split("."); return (x < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? "," + d : ""); };

export function tokeny(t) {
  const s = prosty(t), out = [];
  for (let i = 0; i < s.length;) {
    if (s[i] === " ") { i++; continue; }
    CISLO.lastIndex = i;
    const m = CISLO.exec(s);
    if (m) { out.push(cislo(m[0])); i += m[0].length; continue; }
    if ("()[]·:+−".includes(s[i])) { out.push(s[i]); i++; continue; }
    return null;
  }
  return out;
}
export const zapis = (tok) => tok.map((t, i) => (typeof t === "number" ? f(t) : "([".includes(t) ? t : ")]".includes(t) ? t : ` ${t} `)).join("").trim();
const spocti = (a, op, b) => (op === "·" ? a * b : op === ":" ? a / b : op === "+" ? a + b : a - b);

/**
 * Rozbor na jednotlivé operace v pořadí, v jakém se mají počítat.
 * Krok: { a, op, b, vysl, zavorka: null | "(" | "[", smisene: v závorce (nebo venku) jsou i + − i · :, posledniVZavorce, zbyva: tokeny }
 */
export function rozbor(tok) {
  let t = [...tok];
  const kroky = [];
  for (let pojistka = 0; t.length > 1 && pojistka < 30; pojistka++) {
    const konec = t.findIndex((x) => x === ")" || x === "]");
    let od = 0, doo = t.length, z = null;
    if (konec >= 0) { let i = konec; while (i >= 0 && t[i] !== "(" && t[i] !== "[") i--; if (i < 0) return null; z = t[i]; od = i + 1; doo = konec; }
    const cast = t.slice(od, doo);
    const nas = cast.findIndex((x) => x === "·" || x === ":");
    const p = nas >= 0 ? nas : cast.findIndex((x) => x === "+" || x === "−");
    if (p < 1) return null;
    const [a, op, b] = cast.slice(p - 1, p + 2);
    const vysl = spocti(a, op, b);
    const nova = [...cast.slice(0, p - 1), vysl, ...cast.slice(p + 2)];
    const hotova = z && nova.length === 1;
    const smisene = cast.some((x) => x === "·" || x === ":") && cast.some((x) => x === "+" || x === "−");
    const jenNasobeni = cast.filter((x) => x === "·" || x === ":").length > 1;
    t = z ? (hotova ? [...t.slice(0, od - 1), vysl, ...t.slice(doo + 1)] : [...t.slice(0, od), ...nova, ...t.slice(doo)]) : nova;
    kroky.push({ a, op, b, vysl, zavorka: z, smisene, jenNasobeni, operaci: (cast.length - 1) / 2, hotova: !!hotova, zbyva: [...t] });
  }
  return t.length === 1 ? { vysledek: t[0], kroky } : null;
}
export const hodnota = (t) => { const tok = Array.isArray(t) ? t : tokeny(t); const r = tok && tok.length ? (tok.length === 1 && typeof tok[0] === "number" ? { vysledek: tok[0] } : rozbor(tok)) : null; return r ? r.vysledek : NaN; };
/** Častá chyba: počítání zleva doprava bez přednosti násobení (závorky platí). */
export function zleva(tok) {
  let t = [...tok];
  for (let i = 0; t.length > 1 && i < 30; i++) {
    const konec = t.findIndex((x) => x === ")" || x === "]");
    let od = 0;
    if (konec >= 0) { od = konec; while (t[od] !== "(" && t[od] !== "[") od--; }
    const z = konec >= 0 ? 1 : 0;
    const v = spocti(t[od + z], t[od + z + 1], t[od + z + 2]);
    t.splice(od + z, 3, v);
    if (z && (t[od + 2] === ")" || t[od + 2] === "]")) t.splice(od, 3, v);
  }
  return t[0];
}
/** Častá chyba: závorky se přehlédnou. */
export const bezZavorek = (tok) => hodnota(tok.filter((x) => !"()[]".includes(x)));

/** Všechny rovnosti v textu (3 · 4 = 12, 5 + 12 = 17…): vrátí ty, které neplatí. */
export function spatneRovnosti(text) {
  // dvojtečka hned za slovem nebo číslem patří k větě, zlomky se nepočítají, □ je neznámé číslo
  const s = prosty(text).replace(/(\S):/g, "$1;").replace(/\d+\/\d+/g, "zl");
  const vadne = []; let pocet = 0;
  for (const usek of s.split(/[^\d\s()[\]·:+−=,□]+|,(?!\d)|;/)) {
    if (!usek.includes("=")) continue;
    const neuplny = /^\s*[·:+−]/.test(usek); // před znaménkem stojí slovo („hvězdička − 2 = 4“)
    const casti = usek.split("=").map((x) => x.replace(/^[\s:,+−·)\]]+(?=[\d([])/, "").replace(/[\s:,+−·([]+$/, "").trim());
    const h = casti.map((c) => (c && !c.includes("□") ? hodnota(c) : NaN));
    if (neuplny) h[0] = NaN;
    for (let i = 1; i < h.length; i++) {
      if (Number.isNaN(h[i - 1]) || Number.isNaN(h[i])) continue;
      pocet++;
      if (Math.abs(h[i - 1] - h[i]) > 1e-6) vadne.push(`${casti[i - 1]} = ${casti[i]}`);
    }
  }
  return { vadne, pocet };
}

/** Výpočty v obyčejném textu zabalí do $…$ (pro úlohy zapsané v LaTeXu). */
export function doTexu(text) {
  if (text.includes("$")) return text;
  return text.replace(/[([]*(?:\d{1,3}(?: \d{3})+(?!\d)|\d+(?:,\d+)?|□)(?:[)\]]*\s[·:+−=]\s[([]*(?:\d{1,3}(?: \d{3})+(?!\d)|\d+(?:,\d+)?|□)[)\]]*)+/g, (m) =>
    "$" + m.replace(/(\d) (?=\d{3})/g, "$1\\,").replace(/·/g, "\\cdot").replace(/−/g, "-").replace(/□/g, "\\square").replace(/(\d),(?=\d)/g, "$1{,}") + "$");
}
