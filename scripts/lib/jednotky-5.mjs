// Kontrola převodů a časů v textech nápověd: „2 km 350 m = 2 350 m“, „4 m je 40 dm“, „18:45 + 50 minut = 19:35“.
const ZAKLAD = {
  mm: ["d", 1], cm: ["d", 10], dm: ["d", 100], m: ["d", 1000], km: ["d", 1e6],
  g: ["h", 1], dkg: ["h", 10], kg: ["h", 1000], t: ["h", 1e6],
  ml: ["o", 1], l: ["o", 1000], hl: ["o", 1e5],
  s: ["c", 1], min: ["c", 60], h: ["c", 3600],
};
const SLOVA = [[/^sekund/, "s"], [/^minut/, "min"], [/^hodin/, "h"], [/^kilometr/, "km"], [/^centimetr/, "cm"], [/^decimetr/, "dm"], [/^milimetr/, "mm"], [/^metr/, "m"], [/^kilogram/, "kg"], [/^gram/, "g"], [/^tun/, "t"], [/^mililitr/, "ml"], [/^litr/, "l"]];
const jednotka = (x) => (ZAKLAD[x] ? x : SLOVA.find(([r]) => r.test(x))?.[1]);
const CISLO = "\\d{1,3}(?: \\d{3})+(?!\\d)|\\d+(?:,\\d+)?";
const cislo = (s) => Number(s.replace(/ /g, "").replace(",", "."));

/** Součet a rozdíl veličin („2 m 5 cm“, „12 kg − 9 kg 600 g“, „18:45 + 50 minut“) v základní jednotce, jinak null. */
export function velicina(t) {
  let s = t.trim(), hodnota = 0, druh = null, znam = 1, cas = false, prvni = true;
  while (s) {
    const z = s.match(/^([+−])\s*/);
    if (z) { if (prvni) return null; znam = z[1] === "+" ? 1 : -1; s = s.slice(z[0].length); }
    const h = s.match(/^(\d{1,2}):(\d\d)(?!\d)\s*/);
    if (h) { if (!prvni) return null; hodnota = (+h[1] * 60 + +h[2]) * 60; druh = "c"; cas = true; s = s.slice(h[0].length); prvni = false; continue; }
    const m = s.match(new RegExp(`^(${CISLO}) ([a-zá-ž]+)\\s*`));
    const j = m && jednotka(m[2]);
    if (!j) return null;
    const [d, k] = ZAKLAD[j];
    if (druh && d !== druh) return null;
    druh = d; hodnota += znam * cislo(m[1]) * k; s = s.slice(m[0].length); prvni = false;
  }
  return prvni ? null : { hodnota, druh, cas };
}

/** Rovnosti veličin spojené „=“ nebo „je/jsou/má“: vrátí ty, které neplatí. Čas na hodinách se porovnává jen s časem. */
export function spatneJednotky(text) {
  const t = String(text), vadne = []; let pocet = 0;
  const veliciny = [...t.matchAll(new RegExp(`(?<![\\d:,])(?:\\d{1,2}:\\d\\d(?!\\d)|(?:${CISLO}) [a-zá-ž]+)(?:(?: [+−] | )(?:${CISLO}) [a-zá-ž]+)*`, "g"))].map((m) => ({ od: m.index, do: m.index + m[0].length, t: m[0], v: velicina(m[0]) }));
  for (let i = 1; i < veliciny.length; i++) {
    const a = veliciny[i - 1], b = veliciny[i], mezi = t.slice(a.do, b.od);
    if (!/^ (=|je|jsou|má|mají) $/.test(mezi) || !a.v || !b.v || a.v.druh !== b.v.druh || a.v.cas !== b.v.cas) continue;
    if (/(plus|po|na|[·:+−]) $/.test(t.slice(0, a.od))) continue; // před první veličinou stojí ještě kus výpočtu nebo slovo
    pocet++;
    if (Math.abs(a.v.hodnota - b.v.hodnota) > 1e-6) vadne.push(`${a.t}${mezi}${b.t}`);
  }
  return { vadne, pocet };
}
