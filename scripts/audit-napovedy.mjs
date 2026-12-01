// Kontrola zápisů nápověd po krocích (src/data/napovedy/*.json): každý vzorec v $…$ i rozsvícená část vzorce
// se musí vykreslit KaTeXem bez chyby. Spuštění: node scripts/audit-napovedy.mjs (skončí chybou, když něco nesedí).
import fs from "node:fs";
import path from "node:path";
import katex from "katex";

const dir = "src/data/napovedy";
let vzorcu = 0, chyb = 0;
const vykresli = (kde, tex) => {
  vzorcu++;
  try { katex.renderToString(tex, { throwOnError: true, strict: false }); }
  catch (e) { chyb++; console.log(`CHYBA ${kde}: ${tex} → ${String(e.message).slice(0, 80)}`); }
};
const projdi = (kde, text) => { for (const m of (text ?? "").matchAll(/\$([^$]+)\$/g)) vykresli(kde, m[1]); };

for (const soubor of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, soubor), "utf8"));
  for (const [id, z] of Object.entries(data)) {
    projdi(id, z.kam);
    for (const k of z.kroky ?? []) projdi(id, k);
    if (z.zkus) [z.zkus.otazka, ...z.zkus.moznosti, z.zkus.ok, z.zkus.chyba].forEach((t) => projdi(id, t));
    // Rozsvícení: vzorcová část se obalí \colorbox (textové části jako „ze zbytku“ se rozsvěcují mimo KaTeX)
    for (const s of z.svit ?? []) if (/\\/.test(s)) vykresli(`${id} rozsvícení`, `\\colorbox{#FFE7B8}{\\(\\displaystyle ${s}\\)}`);
  }
}
console.log(`nápovědy: ${vzorcu} vzorců, chyb ${chyb}`);
if (chyb) process.exit(1);
