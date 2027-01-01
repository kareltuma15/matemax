// Zápis schválené revize (Karel „Schvaluji“ 31. 12. 2026): databáze, nápovědy, seznam mimo trénink. Spuštění: node scripts/revize-5-2027-01/zapis.mjs
// Znovu spustit nejde: původní znění už v databázi není, skript to pozná a skončí.
import fs from "node:fs";
import { ZMENY, VYRADIT, PRESUNOUT } from "./zmeny.mjs";
import { upravena, puvodni } from "./kontrola.mjs";
import { NAPOVEDY } from "./napovedy.mjs";
const DB = "src/data/databaze-5.json", surove = fs.readFileSync(DB, "utf8"), crlf = surove.includes("\r\n"), db = JSON.parse(surove);
if (puvodni.get("P5_POC_06").odpoved !== "330") throw new Error("revize už je zapsaná");
const nove = new Map(ZMENY.map((c) => ["P5_" + c.id, upravena(c)])), bez = (k) => k.replace(/^\d+\. /, "");
for (const [id, e] of nove) {
  const s = e.konstrukce_scena;
  if (s) { if (s.steps.length !== e.reseni_kroky.length) throw new Error(id + ": počet kroků"); s.steps.forEach((k, i) => { k.text = bez(e.reseni_kroky[i]); }); }
  if (e.latex && !/\$/.test(JSON.stringify(e))) delete e.latex;
}
// RYN_19: C je průsečík kružnic se středy B a D (úhlopříčky kosočtverce páťák nezná)
{ const s = nove.get("P5_RYN_19").konstrukce_scena, [, k2, k3] = s.steps, bod = k3.draw.find((d) => d.t === "point"), stred = (j) => s.steps[0].draw.find((d) => d.label === j);
  k2.draw = ["B", "D"].map((j) => ({ t: "circle", cx: stred(j).x, cy: stred(j).y, r: 105 })); k3.draw = [bod]; }
nove.get("P5_SKL_19").image.alt = "Čtyřúhelník složený ze dvou rovnostranných trojúhelníků";
nove.get("P5_SIT_05").image.alt = "Čtvercová síť 8 krát 4 čtverečky, v ní čtyřúhelník s vrcholy uprostřed stran sítě";
db.examples = db.examples.map((e) => { const n = nove.get(e.id) ?? e, p = PRESUNOUT.find(([i]) => "P5_" + i === e.id); return p ? { ...n, podtema: p[2] } : n; });
const styl = surove.startsWith("{\n") || surove.startsWith("{\r\n") ? (surove.match(/\n( +)"/)?.[1].length ?? 0) : 0;
let ven = JSON.stringify(db, null, styl) + (/\n$/.test(surove) ? "\n" : ""); if (crlf) ven = ven.replace(/\n/g, "\r\n");
fs.writeFileSync(DB, ven);
let hotovo = 0;
for (const f of ["p5_pocitani", "p5_jednotky", "p5_obsah"]) { const c = `src/data/napovedy/${f}.json`, z = JSON.parse(fs.readFileSync(c, "utf8")); for (const [i, n] of Object.entries(NAPOVEDY)) if (z["P5_" + i]) { Object.assign(z["P5_" + i], n); hotovo++; } fs.writeFileSync(c, JSON.stringify(z, null, 1) + "\n"); }
if (hotovo !== Object.keys(NAPOVEDY).length) throw new Error("nápověda bez úlohy");
const M = "src/data/mimo-trenink.ts", m = fs.readFileSync(M, "utf8").replace(/\r\n/g, "\n");
fs.writeFileSync(M, m.replace("  ) },\n];", `  ) },\n  { trida: 5, duvod: "Mimo požadavky CERMATu 2027 a dvojníci (Karel schválil 31. 12.)", ids: ids(\n    "${VYRADIT.map(([i]) => "P5_" + i).join(" ")}",\n  ) },\n];`));
if (fs.readFileSync(M, "utf8") === m) throw new Error("mimo trénink se nezapsalo");
console.log("zapsáno", nove.size, "úprav,", VYRADIT.length, "vyřazení,", PRESUNOUT.length, "přesuny,", hotovo, "nápověd");
