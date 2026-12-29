/**
 * Malý seznam úloh src/data/ulohy-seznam.json z databází (12 kB místo 285 kB). Spouští se sám před `npm run build`;
 * po změně databáze ho jde pustit i ručně: node scripts/build-seznam-uloh.mjs. Hlídá ho e2e/rychlost.spec.ts.
 */
import fs from "node:fs";

const DATA = new URL("../src/data/", import.meta.url);
const nacti = (f) => JSON.parse(fs.readFileSync(new URL(f, DATA), "utf8")).examples;
const videno = new Set();
// Stejné pořadí a slučování jako src/data/ulohy-9.ts
const devate = ["databaze.json", "cermat-200.json", "konstrukce-interaktivni.json", "doplnky-uhly-souhrnne.json"]
  .flatMap(nacti).filter((e) => !videno.has(e.id) && videno.add(e.id));

const radek = (e) => [
  e.id, e.tema, e.podtema, e.obtiznost,
  // 1 = rýsování, 2 = výběr A–E, 4 = obrázek
  (e.konstrukce_scena || e.kroky_volby?.length ? 1 : 0) + (e.moznosti?.length ? 2 : 0) + (e.image ? 4 : 0),
  ...(e.dovednost ? [e.dovednost] : []),
];
const blok = (list) => `[\n${list.map((e) => JSON.stringify(radek(e))).join(",\n")}\n]`;
fs.writeFileSync(new URL("ulohy-seznam.json", DATA), `{"d":${blok(devate)},\n"p":${blok(nacti("databaze-5.json"))}}\n`);
console.log(`Seznam úloh: ${devate.length} + ${nacti("databaze-5.json").length}`);
