// Nápovědy po krocích k úlohám přidaným 22. 12. 2026 (obsah podle testů). Doplní src/data/napovedy/<tema>.json, starší zápisy nechá.
// Úlohy, které se přesunuly do jiného tématu (mocniny z výrazů do zlomků), vezmou nápovědu s sebou.
// Kontrola: rozsvícená část je v zadání, „kam“ neprozrazuje výsledek, u výrazů se správná možnost rovná otázce a chybné ne.
// Spuštění: node scripts/napovedy-obsah-2026-12.mjs [zapis]
import fs from "node:fs";
import { spatneRovnosti, stejne } from "./lib/vyraz-latex.mjs";
import { NAPOVEDY } from "./lib/napovedy-obsah-data.mjs";

const cti = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const ulohy = new Map(["databaze", "cermat-200", "databaze-5"].flatMap((s) => cti(`src/data/${s}.json`).examples).map((e) => [e.id, e]));
let chyb = 0;
const zle = (id, co) => { chyb++; console.log("CHYBA", id, co); };
const TEMATA = fs.readdirSync("src/data/napovedy").filter((s) => s !== "kresleni.json").map((s) => s.replace(".json", ""));
const Z = Object.fromEntries(TEMATA.map((t) => [t, cti(`src/data/napovedy/${t}.json`)]));
let presunuto = 0;
for (const t of TEMATA) for (const id of Object.keys(Z[t])) { const kam = ulohy.get(id)?.tema; if (kam && kam !== t && Z[kam]) { Z[kam][id] = Z[t][id]; delete Z[t][id]; presunuto++; } }

const vzorec = (s) => s.match(/^\$([^$]+)\$$/)?.[1];
let nove = 0;
for (const [id, kam, svit, otazka, spravne, spatne, ok, chyba] of NAPOVEDY) {
  const e = ulohy.get(id);
  if (!e) { zle(id, "úloha není v databázi"); continue; }
  if (!Z[e.tema]) { zle(id, "téma nemá nápovědy"); continue; }
  for (const s of svit) {
    const i = e.zadani.indexOf(s);
    if (i < 0) zle(id, "v zadání není „" + s + "“");
    else if ((/^\d/.test(s) && /[\d,]/.test(e.zadani[i - 1] ?? "")) || (/\d$/.test(s) && /\d/.test(e.zadani[i + s.length] ?? ""))) zle(id, "chytí kus čísla " + s);
  }
  for (const s of [kam, ok, chyba]) for (const r of spatneRovnosti(s)) zle(id, r);
  const moznosti = [spravne, ...spatne];
  if (new Set(moznosti).size !== moznosti.length || moznosti.length < 2) zle(id, "možnosti");
  if (String(spravne).replace(/\s/g, "") === e.odpoved.replace(/\s/g, "")) zle(id, "Zkus sám má stejný výsledek jako úloha");
  const vo = otazka.match(/\$([^$=]+)\$$/)?.[1], vs = vzorec(spravne);
  if (vo && vs && /[a-z]/.test(vs.replace(/\\\w+/g, ""))) { if (!stejne(vo, vs)) zle(id, "zkus: správná nesedí"); for (const s of spatne) if (stejne(vo, vzorec(s))) zle(id, "zkus: chybná sedí " + s); }
  else if (vo && vs) { if (!stejne(vo, vs)) zle(id, "zkus: správná nesedí"); }
  if (/^(Ano|Ne|Pozor)\b/.test(ok) || /^(Ano|Ne|Pozor)\b/.test(chyba)) zle(id, "začátek ok/chyba");
  if (e.reseni_kroky.length < 3) zle(id, "postup má jen " + e.reseni_kroky.length + " kroky");
  const posun = [...id].reduce((s, c) => s + c.charCodeAt(0), 0) % moznosti.length, m = [...spatne]; m.splice(posun, 0, spravne);
  Z[e.tema][id] = { kam, ...(svit.length ? { svit } : {}), zkus: { otazka, moznosti: m, spravna: posun, ok, chyba } };
  nove++;
}
console.log(`nápovědy: nových ${nove}, přesunuto ${presunuto}, chyb ${chyb}`);
for (const t of TEMATA) { const bez = [...ulohy.values()].filter((e) => e.tema === t && !Z[t][e.id]).map((e) => e.id); if (bez.length) console.log(`bez nápovědy ${t} (${bez.length}):`, bez.slice(0, 40).join(" ")); }
if (!chyb && process.argv[2] === "zapis") { for (const t of TEMATA) fs.writeFileSync(`src/data/napovedy/${t}.json`, JSON.stringify(Z[t], null, 1) + "\n"); console.log("zapsáno"); }
process.exit(chyb ? 1 : 0);
