// Společný základ generátorů nápověd 5. třídy: n() zapíše nápovědu k úloze a hned ji zkontroluje, Z() připraví „Zkus sám“,
// zapis() zkontroluje, že má nápovědu každá úloha okruhu, a uloží src/data/napovedy/<okruh>.json.
import fs from "node:fs";
import { f, spatneRovnosti, doTexu } from "./pocty-5.mjs";
import { spatneJednotky } from "./jednotky-5.mjs";

export const uniq = (a) => [...new Set(a)];
const holy = (t) => String(t).replace(/[\s$]/g, "").replace(/\\cdot/g, "·").replace(/−/g, "-");
const cisla = (t) => (String(t).match(/\d{1,3}(?: \d{3})+(?!\d)|\d+/g) ?? []).map((x) => x.replace(/ /g, ""));

export function generator(TEMA) {
  const ulohy = new Map(JSON.parse(fs.readFileSync("src/data/databaze-5.json", "utf8")).examples.filter((e) => e.tema === TEMA).map((e) => [e.id, e]));
  let chyb = 0, rovnosti = 0;
  const N = {};
  const chyba = (t) => { chyb++; console.log("CHYBA:", t); };

  /** „Zkus sám“: správná a dvě typické chyby, čísla seřazená podle hodnoty. */
  function Z(otazka, spravne, spatne, ok, chybaText) {
    const txt = (x) => (typeof x === "number" ? f(x) : x);
    const moznosti = uniq([spravne, ...spatne].map(txt)).slice(0, 3);
    if (moznosti.length < 3) chyba(`zkus „${otazka}“ má málo možností`);
    const h = (m) => { const c = m.match(/^(\d+):(\d\d)$/); return c ? c[1] * 60 + +c[2] : Number(m.replace(/ /g, "").match(/^\d+/)?.[0] ?? NaN); };
    if (moznosti.every((m) => !Number.isNaN(h(m)))) moznosti.sort((a, b) => h(a) - h(b));
    return { otazka, moznosti, spravna: moznosti.indexOf(txt(spravne)), ok, chyba: chybaText };
  }

  function n(id, kam, svit, zkus, kroky = null) {
    const e = ulohy.get(id);
    if (!e) return chyba(`${id} není v databázi`);
    if (N[id]) chyba(`${id} dvakrát`);
    for (const x of svit) {
      const i = e.zadani.indexOf(x);
      if (i < 0) { chyba(`${id}: rozsvícení „${x}“ v zadání není`); continue; }
      if (e.zadani.indexOf(x, i + 1) >= 0) chyba(`${id}: rozsvícení „${x}“ je v zadání víckrát`);
      if ((/^\d/.test(x) && /\d/.test(e.zadani[i - 1] ?? "")) || (/\d$/.test(x) && /\d/.test(e.zadani[i + x.length] ?? ""))) chyba(`${id}: rozsvícení „${x}“ chytí kus jiného čísla`);
    }
    for (const [i, a] of svit.entries()) for (const b of svit.slice(i + 1)) if (a.includes(b) || b.includes(a)) chyba(`${id}: rozsvícení „${a}“ a „${b}“ se překrývají`);
    const vZadani = new Set(cisla(e.zadani)), vKam = new Set(cisla(kam));
    if (/^\d/.test(e.odpoved) && vKam.has(holy(e.odpoved)) && !vZadani.has(holy(e.odpoved))) chyba(`${id}: kam prozrazuje výsledek ${e.odpoved}`);
    if (!zkus || zkus.spravna < 0) chyba(`${id}: Zkus sám bez správné možnosti`);
    else if (holy(zkus.moznosti[zkus.spravna]) === holy(e.odpoved)) chyba(`${id}: Zkus sám má stejný výsledek jako úloha (${e.odpoved})`);
    const postup = kroky ?? e.reseni_kroky;
    if (postup.length < 3) chyba(`${id}: postup má jen ${postup.length} krok(y)`);
    const spolu = postup.map(holy).join(" ");
    if (!e.moznosti && !e.tvrzeni && !e.prirazeni) for (const x of cisla(e.odpoved)) if (!spolu.includes(x)) chyba(`${id}: v postupu chybí ${x} z odpovědi`);
    for (const t of [kam, zkus?.ok, zkus?.chyba, ...postup]) for (const r of [spatneRovnosti(t ?? ""), spatneJednotky(t ?? "")]) { rovnosti += r.pocet; for (const x of r.vadne) chyba(`${id}: neplatí ${x}`); }
    // jen neutrální oslovení (žádné „vypočítal jsi“)
    for (const t of [kam, zkus?.otazka, zkus?.ok, zkus?.chyba, ...(kroky ?? [])]) if (/(?:^|[\s(])\S+[aeiouyáéěíóúů]l[ai]? jsi|jsi \S+[aeiouyáéěíóúů]l[ai]?(?![\p{L}])/u.test(t ?? "")) chyba(`${id}: rodové oslovení: ${t}`);
    const tx = (t) => (e.latex ? doTexu(t) : t);
    N[id] = {
      kam: tx(kam), ...(svit.length ? { svit } : {}),
      zkus: { ...zkus, otazka: tx(zkus.otazka), moznosti: zkus.moznosti.map(tx), ok: tx(zkus.ok), chyba: tx(zkus.chyba) },
      ...(kroky ? { kroky: kroky.map(tx) } : {}),
    };
  }

  function zapis() {
    const chybi = [...ulohy.keys()].filter((id) => !N[id]);
    if (chybi.length) chyba(`bez nápovědy (${chybi.length}): ${chybi.join(", ")}`);
    const h = Object.values(N);
    console.log(`nápovědy: ${h.length} úloh, Zkus sám ${h.filter((z) => z.zkus).length}, rozsvícení ${h.filter((z) => z.svit).length}, nový postup ${h.filter((z) => z.kroky).length}, přepočtených rovností ${rovnosti} | chyb: ${chyb}`);
    if (process.argv.includes("--ukaz")) for (const id of process.argv.slice(process.argv.indexOf("--ukaz") + 1)) console.log(id, ulohy.get(id).zadani, JSON.stringify(N[id], null, 1));
    if (chyb) process.exit(1);
    fs.writeFileSync(`src/data/napovedy/${TEMA}.json`, JSON.stringify(N, null, 1) + "\n");
    console.log(`zapsáno do src/data/napovedy/${TEMA}.json`);
  }
  return { ulohy, Z, n, chyba, zapis };
}
