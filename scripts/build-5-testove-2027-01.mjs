// 5. třída: 80 testových úloh ze všech osmi okruhů (leden 2027). Úroveň a stavba podle skutečných testů CERMAT 2022–2026, zadání i čísla jsou vlastní.
// Rozsah podle oficiálních požadavků CERMATu 2026/2027 pro osmiletá gymnázia: bez dělení dvojciferným číslem, společného násobku, krácení zlomků,
// kruhových a obrázkových grafů, decimetrů, tun a pojmu průměr; hlídá to regulární výraz slovo.
// Spuštění: node scripts/build-5-testove-2027-01.mjs          … jen kontrola a obrázky
//           node scripts/build-5-testove-2027-01.mjs nahled   … přidá dávku ke schválení na /nahled
//           node scripts/build-5-testove-2027-01.mjs zapis    … do databáze i s nápovědami (až po schválení)
import fs from "node:fs";
import { sady, napovedy, pocet } from "./varka-5-2027-01/spolecne.mjs";
import "./varka-5-2027-01/slovni.mjs";
import "./varka-5-2027-01/pocitani.mjs";
import "./varka-5-2027-01/zlomky.mjs";
import "./varka-5-2027-01/obrazce.mjs";
import "./varka-5-2027-01/grafy.mjs";
import { rysovani } from "./varka-5-2027-01/rysovani.mjs";
const DB = "src/data/databaze-5.json", rezim = process.argv[2], zapisNapoved = {};
const zname = new Set(JSON.parse(fs.readFileSync(DB, "utf8")).examples.map((e) => e.id));
let chyb = 0; const zle = (id, co) => { chyb++; console.log("CHYBA", id, co); };
const slovo = /dělitel|zbytek po dělení|kruhov|obrázkový graf|Thales|π|procent|průměr|základním tvaru|zároveň odje|odjedou oba|decimetr|\bdm\b|\btun[ay]?\b/i;
export const ulohy = [...Object.values(sady).flatMap((s) => s.out), ...rysovani];
for (const e of ulohy) {
  if (rezim !== "zapis" && zname.has(e.id)) zle(e.id, "id už v databázi je");
  const vse = [e.zadani, ...e.reseni_kroky, ...(e.podulohy ?? []).map((p) => p.otazka)].join(" ");
  if (slovo.test(vse)) zle(e.id, "mimo učivo: " + vse.match(slovo)[0]);
  for (const m of vse.matchAll(/ : (\d[\d ]*)/g)) { const d = Number(m[1].replace(/ /g, "")); if (d > 9 && !/^10+$/.test(String(d))) zle(e.id, "dělení dvojciferným číslem: " + m[0]); }
  if (e.reseni_kroky.length < 2 || (e.reseni_kroky.length < 3 && !e.podulohy)) zle(e.id, "krátký postup");
  if (e.tema === "p5_rysovani") continue;
  const h = napovedy[e.id]; if (!h) { zle(e.id, "chybí nápověda"); continue; }
  for (const s of h.svit) { const i = e.zadani.indexOf(s); if (i < 0) zle(e.id, `v zadání není „${s}“`); else if (/^\d/.test(s) && /[\d,]/.test(e.zadani[i - 1] ?? "")) zle(e.id, "rozsvícení chytí kus čísla " + s); if (e.zadani.indexOf(s, i + 1) >= 0) zle(e.id, `„${s}“ je v zadání víckrát`); }
  const m = [...h.spatne], posun = [...e.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 3; m.splice(posun, 0, h.spravne);
  if (new Set(m).size !== 3) zle(e.id, "Zkus sám: možnosti");
  if (h.spravne === e.odpoved) zle(e.id, "Zkus sám má stejný výsledek jako úloha");
  (zapisNapoved[e.tema] ??= {})[e.id] = { kam: h.kam, ...(h.svit.length ? { svit: h.svit } : {}), zkus: { otazka: h.otazka, moznosti: m, spravna: posun, ok: h.ok, chyba: h.chyba } };
}
if (new Set(ulohy.map((e) => e.id)).size !== ulohy.length) zle("", "id se opakuje");
console.log(`úloh ${ulohy.length}, nezávislých kontrol ${pocet.kontrol}, obrázků ${ulohy.filter((e) => e.image).length}`);
process.argv[2] = ""; for (const s of Object.values(sady)) await s.hotovo();
process.argv[2] = rezim;
if (chyb) { console.log(chyb, "chyb, nic nezapisuji"); process.exit(1); }
if (rezim === "nahled") {
  const s = "src/data/nahled-batch.json", b = JSON.parse(fs.readFileSync(s, "utf8")), ids = new Set(ulohy.map((e) => e.id));
  fs.writeFileSync(s, JSON.stringify({ nazev: "5. třída: 80 testových úloh", examples: [...(b.examples ?? []).filter((e) => !ids.has(e.id)), ...ulohy] }, null, 2));
}
if (rezim === "zapis") {
  const { pridej } = await import("./lib/pridej-ulohy.mjs"); pridej(DB, ulohy);
  for (const [tema, n] of Object.entries(zapisNapoved)) { const s = `src/data/napovedy/${tema}.json`, z = fs.existsSync(s) ? JSON.parse(fs.readFileSync(s, "utf8")) : {}; fs.writeFileSync(s, JSON.stringify({ ...z, ...n }, null, 1) + "\n"); }
}
export { zapisNapoved };
