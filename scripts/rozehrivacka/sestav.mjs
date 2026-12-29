// Zkontroluje otázky z banka.mjs a zapíše src/data/rozehrivacka.json. Spuštění: node scripts/rozehrivacka/sestav.mjs
import fs from "node:fs"; import { BANKA } from "./banka.mjs";
const nsd = (a, b) => (b ? nsd(b, a % b) : a), nsn = (a, b) => (a * b) / nsd(a, b);
const BODY = [[1.7, 2.3], [-3.1, 0.6]];
/** Odpověď jako výraz: zlomky, jednotky, stupně a minuty, čas, poměr, mocniny a násobení bez tečky. */
const vyraz = (t) => {
  let s = t.trim(), m;
  if ((m = s.match(/^(\d+)° (\d+)′$/))) return `${m[1]}+${m[2]}/60`;
  if ((m = s.match(/^(\d+):(\d\d)$/))) return `${m[1]}*60+${m[2]}`;
  s = s.replace(/\{(\d+) (\d+)\/(\d+)\}/g, "($1+$2/$3)").replace(/\{(\d+)\/(\d+)\}/g, "($1/$2)").replace(/\$/g, "").replace(/−/g, "-");
  s = s.replace(/(\d) (?=\d{3})/g, "$1").replace(/(\d),(\d)/g, "$1.$2");
  s = s.replace(/ ?(cm[²³]?|dm³|km\/h|m\/s|km|kg|dl|Kč|dětí|děti|krát|[mgl%°])$/, "").replace(" : ", "/");
  s = s.replace(/\^/g, "**").replace(/(\d)(?=[xa(])/g, "$1*");
  return s;
};
const hodnota = (v, x, a) => { if (!/^[\dxa+\-*/(). ,A-Za-z=]*$/.test(v)) throw new Error(`nejde spočítat: ${v}`); return Function("x", "a", "nsn", "nsd", `return (${v})`)(x, a, nsn, nsd); };
const stejne = (p, q) => Math.abs(p - q) < 1e-9;
const tex = (t) => t.replace(/\{(\d+) (\d+)\/(\d+)\}/g, "$$$1\\frac{$2}{$3}$$").replace(/\{(\d+)\/(\d+)\}/g, "$$\\frac{$1}{$2}$$");
const chyby = [], rucne = [], out = {}; let n = 0;
for (const [tema, blok] of Object.entries(BANKA)) {
  const videl = new Set();
  out[tema] = blok.trim().split("\n").map((radek, i) => {
    const d = radek.split(" | ").map((x) => x.trim()), kde = `${tema} ${i + 1}: ${d[0]}`; n++;
    if (d.length !== 7) { chyby.push(`${kde}: ${d.length} polí`); return null; }
    const [q, ok, w1, w2, w3, proc] = d; let k = d[6]; const m = [ok, w1, w2, w3];
    if (videl.has(q)) chyby.push(`${kde}: dvakrát`); videl.add(q);
    if (new Set(m).size !== 4) chyby.push(`${kde}: stejné možnosti`);
    if (k === "text") rucne.push(`${kde} → ${ok}`);
    else try {
      const volne = k.startsWith("~"); if (volne) k = k.slice(1);
      m.forEach((o, j) => {
        const sedi = k.startsWith("0=") ? stejne(hodnota(k.slice(2), hodnota(vyraz(o), 0, 0), 0), 0) : BODY.every(([x, a]) => stejne(hodnota(k, x, a), hodnota(vyraz(o), x, a)));
        if (j === 0 && !sedi) chyby.push(`${kde}: správná odpověď ${o} nesedí s kontrolou`);
        if (j > 0 && sedi && !volne) chyby.push(`${kde}: i ${o} vychází správně`);
      });
    } catch (e) { chyby.push(`${kde}: ${e.message}`); }
    // Správná odpověď se v tématu střídá na všech čtyřech místech, ostatní zůstanou v pořadí
    const s = [1, 3, 0, 2][(i + Math.floor(i / 4)) % 4], po = [w1, w2, w3]; po.splice(s, 0, ok);
    return { i: `${tema}-${i + 1}`, q: tex(q), m: po.map(tex), s, p: tex(proc) };
  });
  if (out[tema].length !== 20) chyby.push(`${tema}: ${out[tema].length} otázek`);
}
console.log(`${n} otázek, ${n - rucne.length} přepočítaných skriptem, ${rucne.length} slovních:`); rucne.forEach((x) => console.log("  ", x));
if (chyby.length) { console.error("CHYBY\n" + chyby.join("\n")); process.exit(1); }
fs.writeFileSync("src/data/rozehrivacka.json", JSON.stringify(out).replace(/\},\{/g, "},\n{") + "\n"); console.log("zapsáno", fs.statSync("src/data/rozehrivacka.json").size, "B");
