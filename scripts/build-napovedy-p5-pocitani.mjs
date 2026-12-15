// Nápověda po krocích pro 5. třídu, první dávka: všech 148 úloh okruhu Počítání (Karel 14. 12. 2026: „začni nápovědami
// pro 5. třídu“; Počítání má u páťáků nejvíc odpovědí i nejvíc použitých nápověd).
// Výrazy (pořadí operací) rozebírá program: jedna operace = jeden krok a hned ukáže, co z výrazu zbývá. Ostatní úlohy
// jsou psané ručně. Program přepočítá každou rovnost v textech a uložené odpovědi výrazů.
// Spuštění: node scripts/build-napovedy-p5-pocitani.mjs [--ukaz ID …]
import fs from "node:fs";
import { tokeny, rozbor, zapis, zleva, bezZavorek, f, spatneRovnosti, doTexu } from "./lib/pocty-5.mjs";

const TEMA = "p5_pocitani";
const ulohy = new Map(JSON.parse(fs.readFileSync("src/data/databaze-5.json", "utf8")).examples.filter((e) => e.tema === TEMA).map((e) => [e.id, e]));
let chyb = 0, rovnosti = 0;
const chyba = (t) => { chyb++; console.log("CHYBA:", t); };
const uniq = (a) => [...new Set(a)];
const holy = (t) => String(t).replace(/[\s$]/g, "").replace(/\\cdot/g, "·").replace(/−/g, "-");
const cisla = (t) => (String(t).match(/\d{1,3}(?: \d{3})+(?!\d)|\d+/g) ?? []).map((x) => x.replace(/ /g, ""));

/** „Zkus sám“: správná a dvě typické chyby, čísla seřazená podle hodnoty. */
function Z(otazka, spravne, spatne, ok, chybaText) {
  const txt = (x) => (typeof x === "number" ? f(x) : x);
  const moznosti = uniq([spravne, ...spatne].map(txt)).slice(0, 3);
  if (moznosti.length < 3) chyba(`zkus „${otazka}“ má málo možností`);
  const h = (m) => Number(m.replace(/ /g, "").match(/^\d+/)?.[0] ?? NaN);
  if (moznosti.every((m) => !Number.isNaN(h(m)))) moznosti.sort((a, b) => h(a) - h(b));
  return { otazka, moznosti, spravna: moznosti.indexOf(txt(spravne)), ok, chyba: chybaText };
}

const N = {};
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
  const vZadani = new Set(cisla(e.zadani)), vKam = new Set(cisla(kam));
  if (!/^[A-F\d–; ]+$/.test(e.odpoved) || /^\d/.test(e.odpoved)) for (const x of cisla(e.odpoved)) if (!vZadani.has(x) && vKam.has(x)) chyba(`${id}: kam prozrazuje výsledek ${x}`);
  if (!zkus || zkus.spravna < 0) chyba(`${id}: Zkus sám bez správné možnosti`);
  else if (holy(zkus.moznosti[zkus.spravna]) === holy(e.odpoved)) chyba(`${id}: Zkus sám má stejný výsledek jako úloha (${e.odpoved})`);
  const postup = kroky ?? e.reseni_kroky;
  if (postup.length < 3) chyba(`${id}: postup má jen ${postup.length} krok(y)`);
  const spolu = postup.map(holy).join(" ");
  if (!e.moznosti && !e.tvrzeni && !e.prirazeni) for (const x of cisla(e.odpoved)) if (!spolu.includes(x)) chyba(`${id}: v postupu chybí ${x} z odpovědi`);
  for (const t of [kam, zkus?.ok, zkus?.chyba, ...postup]) { const r = spatneRovnosti(t ?? ""); rovnosti += r.pocet; for (const x of r.vadne) chyba(`${id}: neplatí ${x}`); }
  const tx = (t) => (e.latex ? doTexu(t) : t);
  N[id] = {
    kam: tx(kam), ...(svit.length ? { svit } : {}),
    zkus: { ...zkus, otazka: tx(zkus.otazka), moznosti: zkus.moznosti.map(tx), ok: tx(zkus.ok), chyba: tx(zkus.chyba) },
    ...(kroky ? { kroky: kroky.map(tx) } : {}),
  };
}

// ═════ Pořadí operací: rozbor výrazu ═════
const NAZEV = { "·": "násobení", ":": "dělení", "+": "sčítání", "−": "odčítání" };
const UDELEJ = { "·": "vynásob", ":": "vyděl", "+": "sečti", "−": "odečti" };
const vyp = (k) => `${f(k.a)} ${k.op} ${f(k.b)} = ${f(k.vysl)}`;
const nas = (op) => op === "·" || op === ":";

/** Věta ke kroku: proč je na řadě právě tahle operace. */
function veta(k, i, vsechny) {
  const posledni = i === vsechny.length - 1, pred = vsechny[i - 1];
  if (posledni) return `Nakonec ${UDELEJ[k.op]}: ${vyp(k)}.`;
  if (k.zavorka) {
    const kde = k.zavorka === "[" ? "hranaté závorce" : "závorce";
    const pokracuje = pred && pred.zavorka === k.zavorka && !pred.hotova;
    const uvod = pokracuje && !k.hotova ? `V ${kde} pokračuj: ` : pokracuje ? `Dokonči ${k.zavorka === "[" ? "hranatou závorku" : "závorku"}: ` : nas(k.op) && k.smisene ? `V ${kde} má přednost ${NAZEV[k.op]}: ` : `${i === 0 ? "Začni v" : "Teď spočítej, co je v"} ${kde}: `;
    return `${uvod}${vyp(k)}. Zbývá ${zapis(k.zbyva)}.`;
  }
  if (nas(k.op)) return `${k.smisene ? (pred && !pred.zavorka && nas(pred.op) ? (k.jenNasobeni ? "Pokračuj násobením a dělením" : `Potom ${UDELEJ[k.op]}`) : `${NAZEV[k.op][0].toUpperCase()}${NAZEV[k.op].slice(1)} má přednost`) : "Počítej zleva"}: ${vyp(k)}. Zbývá ${zapis(k.zbyva)}.`;
  return `Zbývá jen sčítání a odčítání, počítej zleva: ${vyp(k)}. Zbývá ${zapis(k.zbyva)}.`;
}

/** Cvičné výrazy „Zkus sám“ podle toho, na čem je úloha postavená. Správný výsledek i chyby spočítá program. */
const CVICNE = {
  plusNas: [["2 + 3 · 5", "4 + 2 · 6", "10 + 5 · 3", "7 + 3 · 3"], "Násobení má přednost před sčítáním. Nejdřív vynásob, pak přičti."],
  minusNas: [["30 − 5 · 4", "20 − 3 · 5", "50 − 10 · 3", "40 − 6 · 5"], "Násobení má přednost před odčítáním. Nejdřív vynásob, pak odečti."],
  plusDel: [["10 + 20 : 5", "6 + 12 : 3", "8 + 16 : 4", "12 + 18 : 6"], "Dělení má přednost před sčítáním. Nejdřív vyděl, pak přičti."],
  minusDel: [["30 − 12 : 3", "18 − 12 : 6", "24 − 20 : 4", "40 − 20 : 5"], "Dělení má přednost před odčítáním. Nejdřív vyděl, pak odečti."],
  dveNas: [["12 : 3 + 2 · 5", "20 : 4 + 3 · 6", "18 : 6 + 4 · 7", "30 : 5 + 2 · 8"], "Nejdřív spočítej zvlášť dělení a násobení, teprve pak výsledky sečti."],
  zleva: [["24 : 6 · 2", "40 : 8 · 5", "36 : 9 · 3", "60 : 10 · 2"], "Násobení a dělení jsou stejně silné, počítej je zleva doprava."],
  zav: [["(8 + 12) : 4", "(15 − 6) · 2", "(4 + 6) · 3", "(30 − 12) : 6"], "Závorka má přednost přede vším. Nejdřív spočítej ji."],
  predZav: [["20 − 2 · (3 + 4)", "50 − 4 · (2 + 8)", "30 − 3 · (9 − 4)", "60 − 5 · (6 + 3)"], "Nejdřív závorka, pak násobení a odčítání až nakonec."],
  vZav: [["(4 + 2 · 3) · 2", "(20 − 4 · 3) : 2", "(6 + 3 · 4) : 9", "(2 + 4 · 2) · 5"], "I v závorce má násobení přednost před sčítáním a odčítáním."],
  vZavDel: [["(12 : 4 + 2) · 3", "(20 − 12 : 4) · 2", "(18 : 3 + 4) · 5", "(30 − 20 : 2) : 4"], "I v závorce má dělení přednost před sčítáním a odčítáním."],
  dveZav: [["(3 + 5) · (9 − 6)", "(10 + 8) : (7 − 4)", "(12 − 4) · (2 + 3)", "(20 + 4) : (9 − 3)"], "Spočítej každou závorku zvlášť a teprve pak s výsledky pokračuj."],
  hran: [["20 − [2 + 3 · (5 − 1)]", "[10 − (1 + 2) · 2] · 4", "30 − [4 + 2 · (7 − 2)]", "[4 + (8 − 2) · 2] : 8"], "Začni kulatou závorkou uvnitř, pak dokonči hranatou."],
};
const citac = {};
function cvicny(druh, odpoved, id) {
  const [vyrazy, rada] = CVICNE[druh];
  for (let pokus = 0; pokus < vyrazy.length; pokus++) {
    const v = vyrazy[(citac[druh] = (citac[druh] ?? -1) + 1) % vyrazy.length];
    const tok = tokeny(v), r = rozbor(tok);
    if (f(r.vysledek) === f(odpoved)) continue;
    const kandidati = [zleva(tok), bezZavorek(tok), zleva(tok.filter((x) => !"()[]".includes(x))), r.vysledek + r.kroky[0].vysl, r.vysledek + 10, r.kroky[0].vysl + 1];
    const spatne = uniq(kandidati.filter((x) => Number.isInteger(x) && x > 0 && x !== r.vysledek));
    return Z(`Kolik je ${v}?`, r.vysledek, spatne, `Ano: ${r.kroky.map(vyp).join(", pak ")}.`, rada);
  }
  chyba(`${id}: cvičný výraz ${druh} má vždy stejný výsledek`);
}

function vyraz(id, o = {}) {
  const e = ulohy.get(id);
  const raw = e.zadani.replace(/^Vypočítej:\s*/, "").replace(/\$/g, "");
  const tok = tokeny(raw), r = tok && rozbor(tok);
  if (!r) return chyba(`${id}: výraz se nepodařilo rozebrat`);
  const odp = Number(String(e.odpoved).replace(/ /g, ""));
  if (r.vysledek !== odp) chyba(`${id}: uložená odpověď ${e.odpoved}, výpočet dává ${r.vysledek}`);
  const k = r.kroky, prvni = k[0];
  const kul = tok.filter((x) => x === "(").length, hranata = tok.includes("["), opy = tok.filter((x) => "·:+−".includes(x));
  // druh úlohy → věta „kam se dívat“ a cvičný výraz
  let kam, druh;
  const z = prvni.zavorka;
  if (hranata) { kam = `Jsou tu závorky v závorce. Najdi tu nejvíc uvnitř (kulatou) a začni v ní${prvni.smisene ? `, i tam má ${NAZEV[prvni.op]} přednost` : ""}. Hranatá přijde na řadu potom.`; druh = "hran"; }
  else if (kul > 1) { kam = `Vidíš dvě závorky. Spočítej každou zvlášť${k.some((x) => x.zavorka && x.smisene && nas(x.op)) ? " (i v závorce má násobení a dělení přednost)" : ""} a teprve pak pokračuj.`; druh = "dveZav"; }
  else if (z && prvni.smisene) { kam = `Začni v závorce. Pozor, i v ní má ${NAZEV[prvni.op]} přednost před ${opy.includes("−") && prvni.zavorka && tok.slice(tok.indexOf("("), tok.indexOf(")")).includes("−") ? "odčítáním" : "sčítáním"}.`; druh = prvni.op === "·" ? "vZav" : "vZavDel"; }
  else if (z) {
    const zbytek = k[1]?.zbyva && k.slice(1);
    druh = tok.indexOf("(") > 1 && opy[0] === "−" ? "predZav" : "zav";
    kam = druh === "predZav" ? "Svádí to počítat hned od začátku, ale první je závorka. Co přijde na řadu po ní a co až úplně nakonec?" : `Začni v závorce. Dokud ji nespočítáš, zbytek počká.${zbytek.some((x) => nas(x.op)) && zbytek.some((x) => !nas(x.op)) ? " Co má potom přednost?" : ""}`;
  } else {
    const nasobeni = opy.filter(nas), scitani = opy.filter((x) => !nas(x));
    if (/[·:] \d+ [·:]/.test(zapis(tok))) { druh = "zleva"; kam = "Závorka tu není. Přednost má násobení a dělení, a když jsou hned za sebou, počítají se zleva."; }
    else if (nasobeni.length > 1) { druh = "dveNas"; kam = `Závorka tu není. Najdi ve výrazu násobení i dělení a spočítej je zvlášť. ${scitani.length > 1 ? "Sčítání a odčítání přijdou" : scitani[0] === "+" ? "Sčítání přijde" : "Odčítání přijde"} na řadu až potom.`; }
    else { druh = (scitani[0] === "−" ? "minus" : "plus") + (nasobeni[0] === "·" ? "Nas" : "Del"); if (nas(opy[0]) && scitani[0] === "−") druh = "minusNas"; kam = nas(opy[0]) ? `Závorka tu není, takže první je na řadě ${NAZEV[nasobeni[0]]}. Co uděláš až potom?` : `Nepočítej hned zleva. Co má přednost: ${NAZEV[scitani[0]]}, nebo ${NAZEV[nasobeni[0]]}?`; }
  }
  // rozsvítit: obsah nejvnitřnější závorky, jinak každý součin nebo podíl
  const svit = [];
  if (z) {
    for (const m of raw.matchAll(/\(([^()[\]]+)\)/g)) svit.push(m[1]);
    if (hranata) svit.length = 1;
  } else for (const m of raw.matchAll(/\d+(?:\s*(?:\\cdot|:|·)\s*\d+)+/g)) svit.push(m[0]);
  // postup: jedna operace = jeden krok; výraz se dvěma operacemi dostane mezikrok s dosazením
  let kroky = k.map((x, i) => veta(x, i, k));
  if (k.length === 2) kroky = [`${prvni.zavorka ? "Nejdřív závorka" : `${NAZEV[prvni.op][0].toUpperCase()}${NAZEV[prvni.op].slice(1)} má přednost`}: ${vyp(prvni)}.`, `Místo ${prvni.zavorka ? "závorky" : `${f(prvni.a)} ${prvni.op} ${f(prvni.b)}`} napiš ${f(prvni.vysl)}. Zbývá ${zapis(prvni.zbyva)}.`, veta(k[1], 1, k)];
  if (o.kroky) kroky = o.kroky;
  n(id, o.kam ?? kam, o.svit ?? svit, o.zkus ?? cvicny(o.druh ?? druh, odp, id), kroky);
}
// Výraz s násobením nulou se nepočítá po jedné operaci (15 · 120 je zbytečná práce)
const VLASTNI = {
  P5_TN2_01: { kam: "Vidíš dvě závorky, spočítej každou zvlášť. V té druhé si všimni nuly: co udělá v součinu?", kroky: ["První závorka, nejdřív násobení: 21 · 4 = 84, potom 12 + 84 = 96.", "Druhá závorka: 2 · 3 = 6. Součin s nulou je nula: 15 · 120 · 0 = 0. Závorka je 6 − 0 = 6.", "Dělení má přednost před sčítáním: 96 : 6 = 16.", "Nakonec sečti: 16 + 2 = 18."] },
};
for (const [id, e] of ulohy) if (e.podtema === "poradi_operaci" && e.zadani.startsWith("Vypočítej: ")) vyraz(id, VLASTNI[id]);

n("P5_POC_12", "Oba výrazy mají stejná čísla, liší se jen závorkou. Spočítej každý zvlášť a výsledky nakonec odečti.", ["(6 + 4 \\cdot 5) : 2"], Z("O kolik se liší (2 + 4) · 3 od 2 + 4 · 3?", 4, [0, 6], "Ano: (2 + 4) · 3 = 18 a 2 + 4 · 3 = 14, rozdíl je 4.", "Spočítej oba výrazy zvlášť: v prvním je na řadě závorka, ve druhém násobení."));
n("P5_VIC_02", "U každého výpočtu se nejdřív podívej, jestli je v něm závorka. Když není, má přednost násobení.", ["pořadí početních operací"], Z("Kolik je 2 + 4 · 5?", 22, [30, 11], "Ano: 4 · 5 = 20 a 2 + 20 = 22.", "Násobení má přednost před sčítáním."));
n("P5_VIC_11", "Nejdřív spočítej hodnotu každého výrazu a až potom ji hledej v nabídce. Pozor na závorku.", ["přiřaď jeho hodnotu"], Z("Kolik je (1 + 4) · 6?", 30, [25, 11], "Ano: 1 + 4 = 5 a 5 · 6 = 30.", "Nejdřív spočítej závorku."));
n("P5_VIC_17", "Každý příklad si spočítej sám a až pak porovnej s tím, co je napsané.", ["jsou jednotlivé výpočty správně"], Z("Platí 6 · 9 = 56?", "ne, je to 54", ["ano", "ne, je to 63"], "Ano, neplatí: 6 · 9 = 54.", "Spočítej si to: 6 · 10 je 60, o jednu šestku míň."));

// ═════ Doplň číslo ═════
n("P5_POC_09", "Vpravo znáš všechna čísla, začni tam. Až budeš vědět, kolik vyjde vpravo, zjistíš □ opačnou operací k dělení.", ["(12 + 3 \\cdot 4) - 18"], Z("Které číslo patří do □ : 5 = 4?", 20, [9, 1], "Ano: 4 · 5 = 20 a 20 : 5 = 4.", "Opačná operace k dělení je násobení."));
n("P5_POC_10", "Zakryj si celé 54 : (2 + □) prstem. Kolik musíš odečíst od 100, aby vyšlo 91?", ["54 : (2 + \\square)"], Z("Které číslo patří do 30 : □ = 6?", 5, [180, 24], "Ano: 30 : 5 = 6.", "Dělitele zjistíš taky dělením: 30 : 6."));
n("P5_POC_23", "Pravou stranu umíš spočítat celou. Pak hledáš číslo, které krát 8 dá tenhle výsledek.", ["480 : 2"], Z("Které číslo patří do □ · 6 = 120 : 2?", 10, [60, 20], "Ano: 120 : 2 = 60 a 60 : 6 = 10.", "Nejdřív spočítej pravou stranu, pak ji vyděl šesti."));
n("P5_POC_25", "Nejdřív spočítej pravou stranu. Pak zjisti, kolik musí vyjít celá závorka, a teprve potom □.", ["3 \\cdot 5 - 7"], Z("(□ + 2) : 3 = 4. Kolik musí vyjít závorka?", 12, [7, 10], "Ano: 12 : 3 = 4, závorka je 4 · 3 = 12.", "Něco děleno třemi je 4, takže to něco je 4 · 3 = 12."));
n("P5_POC_26", "Závorku ber jako jedno neznámé číslo. Které číslo krát 6 dá 108?", ["(\\square - 14)"], Z("(□ − 5) · 4 = 40. Kolik je závorka?", 10, [36, 160], "Ano: 40 : 4 = 10 a □ je potom 15.", "Opačná operace k násobení je dělení: 40 : 4 = 10."));
n("P5_POC_34", "Jdi od konce: naposledy se přičítala šestka. Kolik bylo před ní?", ["+ 6 = 14"], Z("□ : 3 + 2 = 7. Kolik je □ : 3?", 5, [9, 15], "Ano: 7 − 2 = 5 a □ je potom 15.", "Před přičtením dvojky bylo o 2 méně: 7 − 2 = 5."),
  ["Naposledy se přičítala šestka a vyšlo 14. Předtím tedy bylo 14 − 6 = 8.", "Platí □ : 15 = 8. Opačná operace k dělení je násobení.", "□ je 8 · 15 = 120. Zkouška: 120 : 15 + 6 = 14."]);
n("P5_POC_36", "Pravou stranu umíš spočítat celou. Pak zjisti, kolikrát se 25 vejde do výsledku.", ["3000 : 4"], Z("Které číslo patří do □ · 25 = 200?", 8, [4, 175], "Ano: do sta se 25 vejde čtyřikrát, do dvou set osmkrát.", "Kolikrát se 25 vejde do 100? A do 200 dvakrát tolik."));
n("P5_POC_37", "Zakryj si celé 4 · (□ + 3). Kolik musíš odečíst od 60, aby zbylo 28?", ["4 \\cdot (\\square + 3)"], Z("50 − 2 · (□ + 1) = 30. Kolik je 2 · (□ + 1)?", 20, [80, 10], "Ano: 50 − 20 = 30.", "Odečítá se 50 − 30 = 20."));
n("P5_G03_04", "K nějakému číslu se přičetlo 18 a vyšlo 45. Jak se vrátíš zpátky?", ["\\square + 18 = 45"], Z("Které číslo patří do □ + 12 = 30?", 18, [42, 22], "Ano: 30 − 12 = 18.", "Opačná operace ke sčítání je odčítání."),
  ["Opačná operace ke sčítání je odčítání.", "Od výsledku odečti 18: 45 − 18 = 27.", "Zkouška: 27 + 18 = 45."]);
n("P5_G03_05", "Které číslo krát 6 je 42? Vzpomeň si na násobilku šesti, nebo použij opačnou operaci.", ["\\square \\cdot 6 = 42"], Z("Které číslo patří do □ · 4 = 36?", 9, [32, 8], "Ano: 36 : 4 = 9.", "Opačná operace k násobení je dělení: 36 : 4."),
  ["Opačná operace k násobení je dělení.", "Výsledek vyděl šesti: 42 : 6 = 7.", "Zkouška: 7 · 6 = 42."]);
n("P5_TN2_04", "Podívej se na hotový příklad nahoře: číslo pod dvěma políčky je jejich součet. Stejně zapiš prázdná políčka pod šedými.", ["součet dvou sousedních čísel", "stejné číslo"], Z("Vedle sebe jsou 5 a dvakrát stejné číslo: 5, 2, 2. Co bude úplně dole?", 11, [9, 14], "Ano: 5 + 2 = 7 a 2 + 2 = 4, dole je 7 + 4 = 11.", "Nejdřív sečti sousedy (7 a 4), pak sečti tyhle dva součty."));

// ═════ Výběr výrazu ═════
n("P5_POC_11", "Čísla jsou všude stejná, rozhoduje pořadí operací. Spočítej výrazy jeden po druhém, dokud nevyjde 20.", ["hodnotu 20"], Z("Který výraz má hodnotu 12?", "(2 + 2) · 3", ["2 + 2 · 3", "2 · 2 + 3"], "Ano: 2 + 2 = 4 a 4 · 3 = 12.", "Spočítej každý zvlášť: první je závorka, pak násobení a sčítání nakonec."),
  ["Výraz A: nejdřív násobení 4 · 4 = 16, pak 4 + 16 = 20. To je ono.", "Ostatní pro kontrolu: B) (4 + 4) · 4 = 32, C) 4 · 4 − 4 = 12, D) 4 + 4 : 4 = 5, E) 4 · (4 + 4) − 4 = 28.", "Hodnotu 20 má jen výraz A)."]);
n("P5_POC_22", "Výrazy nepočítej od oka. U každého si řekni, co má přednost, a výsledky si napiš pod sebe.", ["největší hodnotu"], Z("Který výraz má největší hodnotu?", "(3 + 4) · 5", ["3 + 4 · 5", "3 · 4 + 5"], "Ano: (3 + 4) · 5 = 35, zbylé dva mají 23 a 17.", "Spočítej všechny tři: závorka má přednost, jinak násobení."),
  ["Výrazy bez závorky, násobení má přednost: A) 8 · 7 − 5 = 51, B) 8 + 7 · 5 = 43, E) 8 · 7 + 5 = 61.", "Výrazy se závorkou: C) (8 + 7) · 5 = 75, D) 8 · (7 − 5) = 16.", "Největší je 75, správně je C)."]);
n("P5_POC_27", "Ve všech výrazech jsou stejná čísla. Spočítej je jeden po druhém a hlídej, co má přednost.", ["hodnotu 36"], Z("Který výraz má hodnotu 22?", "2 · 6 + 10", ["2 · (6 + 10)", "2 + 6 · 10"], "Ano: 2 · 6 = 12 a 12 + 10 = 22.", "Nejdřív závorka, pak násobení a nakonec sčítání."),
  ["Výrazy bez závorky: A) 4 + 6 · 12 = 76, D) 4 · 6 + 12 = 36, E) 4 · 6 · 12 = 288.", "Výrazy se závorkou: B) 4 · (6 + 12) = 72, C) (4 + 6) · 12 = 120.", "Hodnotu 36 má jen výraz D)."]);

// ═════ Velká čísla ═════
n("P5_POC_13", "Přičítej po částech: nejdřív tisíce, pak stovky, pak desítky.", ["2780"], Z("Kolik je 3 600 + 1 700?", 5300, [4300, 5200], "Ano: 3 600 + 1 000 = 4 600 a 4 600 + 700 = 5 300.", "Přičti nejdřív tisíc, pak 700. Pozor na přechod přes tisícovku."),
  ["Číslo 2 780 je 2 000 + 700 + 80. Nejdřív tisíce: 4 350 + 2 000 = 6 350.", "Stovky: 6 350 + 700 = 7 050.", "Desítky: 7 050 + 80 = 7 130."]);
n("P5_POC_14", "Odečítej po částech: nejdřív tisíce, pak stovky a nakonec zbytek.", ["3475"], Z("Kolik je 5 000 − 1 250?", 3750, [4750, 3850], "Ano: 5 000 − 1 000 = 4 000 a 4 000 − 250 = 3 750.", "Odečti nejdřív 1 000 a od výsledku ještě 250."),
  ["Číslo 3 475 je 3 000 + 400 + 75. Nejdřív tisíce: 9 000 − 3 000 = 6 000.", "Stovky: 6 000 − 400 = 5 600.", "Zbytek: 5 600 − 75 = 5 525. Zkouška: 5 525 + 3 475 = 9 000."]);
n("P5_POC_15", "Číslo 35 si rozděl na 30 a 5. S každou částí násob zvlášť.", ["35"], Z("Kolik je 12 · 15?", 180, [125, 150], "Ano: 12 · 10 = 120, 12 · 5 = 60 a 120 + 60 = 180.", "Rozděl 15 na 10 a 5, vynásob obě části dvanácti a sečti."),
  ["Rozděl 35 na 30 a 5. Nejdřív 24 · 30 = 720.", "Pak 24 · 5 = 120.", "Sečti obě části: 720 + 120 = 840."]);
n("P5_POC_16", "Rozděl 432 na dvě čísla, která se šesti dělí snadno. Kolik desítek se dá rozdělit šesti?", ["432"], Z("Kolik je 265 : 5?", 53, [503, 50], "Ano: 250 : 5 = 50, 15 : 5 = 3 a 50 + 3 = 53.", "Rozděl 265 na 250 a 15 a vyděl každou část."),
  ["Rozděl 432 na 420 a 12. Nejdřív 420 : 6 = 70.", "Pak 12 : 6 = 2.", "Sečti: 70 + 2 = 72. Zkouška: 72 · 6 = 432."]);
n("P5_POC_18", "Rozděl 18 na 10 a 8. U osmičky pomůže, že 8 · 125 je hezké kulaté číslo.", ["18", "125"], Z("Kolik je 12 · 25?", 300, [250, 270], "Ano: 10 · 25 = 250, 2 · 25 = 50 a 250 + 50 = 300.", "Rozděl 12 na 10 a 2, vynásob obě části a sečti."),
  ["Rozděl 18 na 10 a 8. Nejdřív 10 · 125 = 1 250.", "Pak 8 · 125 = 1 000.", "Sečti: 1 250 + 1 000 = 2 250."]);
n("P5_POC_19", "Nuly si na chvíli odmysli: 5600 je 56 stovek. Kolik je 56 děleno 7?", ["5600"], Z("Kolik je 3 600 : 9?", 400, [40, 4000], "Ano: 36 : 9 = 4, takže 36 stovek děleno devíti jsou 4 stovky.", "3 600 je 36 stovek. 36 : 9 = 4, jsou to stovky."),
  ["Číslo 5 600 je 56 stovek.", "Vyděl stovky: 56 : 7 = 8, vyjde 8 stovek.", "5 600 : 7 = 800. Zkouška: 800 · 7 = 5 600."]);
n("P5_POC_21", "Rozděl 306 na 300 a 6. Pozor na nulu uprostřed, žádné desítky tam nejsou.", ["306"], Z("Kolik je 204 · 3?", 612, [72, 642], "Ano: 200 · 3 = 600, 4 · 3 = 12 a 600 + 12 = 612.", "Rozděl 204 na 200 a 4 a vynásob každou část."),
  ["Rozděl 306 na 300 a 6. Nejdřív 300 · 5 = 1 500.", "Pak 6 · 5 = 30.", "Sečti: 1 500 + 30 = 1 530."]);
n("P5_G03_16", "Rozděl si název na dvě části: kolik slyšíš desítek a kolik jednotek?", ["osmdesát šest"], Z("Jak se číslicemi píše sedmdesát dva?", 72, [27, 702], "Ano: sedm desítek a dvě jednotky.", "Desítky se píšou první, jednotky za ně. Nulu nepřidávej."),
  ["Osmdesát je 8 desítek, na první místo napiš 8.", "Šest je 6 jednotek, na druhé místo napiš 6.", "Číslo je 86."]);
n("P5_G03_18", "Porovnávej nejdřív číslice na místě desítek. Jednotky rozhodují, jen když jsou desítky stejné.", ["79, 97, 89, 78"], Z("Které z čísel 58, 85, 69 je největší?", 85, [58, 69], "Ano: 85 má 8 desítek, ostatní méně.", "Podívej se na první číslici: 5, 8 a 6."),
  ["Napiš si, kolik má každé číslo desítek: 79 má 7, 97 má 9, 89 má 8 a 78 má 7.", "Nejvíc desítek je 9.", "Největší číslo je 97."]);
n("P5_G07_33", "Číslo si nejdřív napiš. Za tisíci musí být přesně tři číslice, prázdná místa doplň nulami.", ["tři sta pět tisíc sedmdesát"], Z("Jak se číslicemi píše dva tisíce čtyřicet?", 2040, [240, 2400], "Ano: 2 tisíce a 040, stovky chybí, proto nula.", "Za tisíci musí být tři číslice: stovky, desítky, jednotky."),
  ["Tisíce: tři sta pět tisíc je 305 a za ním tři místa.", "Sedmdesát na třech místech je 070. Celé číslo je 305 070.", "Spočítej nuly v zápisu 305 070: jsou 3."]);

// ═════ Zaokrouhlování ═════
n("P5_POC_17", "Najdi číslici na místě stovek. O tom, jestli půjdeš nahoru, nebo dolů, rozhodne číslice hned za ní.", ["4678"], Z("Zaokrouhli 3 240 na stovky.", 3200, [3300, 3000], "Ano: za stovkami je 4, zaokrouhluje se dolů.", "Za stovkami je číslice 4. U 0 až 4 se jde dolů, u 5 až 9 nahoru."),
  ["Na místě stovek je 6, hned za ní je na místě desítek 7.", "Sedmička je 5 nebo víc, proto se zaokrouhluje nahoru: ze 6 stovek bude 7.", "Desítky a jednotky nahraď nulami: 4 700."]);
n("P5_POC_20", "Každé číslo zaokrouhli zvlášť a až potom sčítej. Rozhodne vždy číslice na místě stovek.", ["4560", "2480"], Z("Zaokrouhli 3 490 na tisíce.", 3000, [4000, 3500], "Ano: na místě stovek je 4, jde se dolů.", "Rozhoduje jen číslice hned za tisíci, tedy stovky: 4."));
n("P5_POC_30", "Najdi číslici na místě tisíců a podívej se na tu hned za ní.", ["5892"], Z("Zaokrouhli 7 310 na tisíce.", 7000, [8000, 7300], "Ano: na místě stovek je 3, jde se dolů.", "Za tisíci je číslice 3. U 0 až 4 se jde dolů."),
  ["Na místě tisíců je 5, hned za ní je na místě stovek 8.", "Osmička je 5 nebo víc, proto se zaokrouhluje nahoru: z 5 tisíc bude 6 tisíc.", "Ostatní místa nahraď nulami: 6 000."]);
n("P5_VIC_08", "U každé otázky najdi místo, na které se zaokrouhluje, a podívej se na číslici hned za ním.", ["48 725"], Z("Zaokrouhli 36 480 na tisíce.", 36000, [37000, 36500], "Ano: na místě stovek je 4, jde se dolů.", "Rozhoduje číslice na místě stovek: 4."));
n("P5_VIC_22", "Každé tvrzení ověř zvlášť. Při zaokrouhlování rozhoduje číslice hned za místem, na které zaokrouhluješ.", ["63 482"], Z("Zaokrouhli 5 271 na desítky.", 5270, [5280, 5300], "Ano: na místě jednotek je 1, jde se dolů.", "Rozhoduje číslice na místě jednotek: 1."));
n("P5_G03_17", "Mezi kterými dvěma desítkami číslo leží? Ke které má blíž?", ["67"], Z("Zaokrouhli 43 na desítky.", 40, [50, 45], "Ano: 43 je blíž ke 40 než k 50.", "Na místě jednotek je 3, zaokrouhluje se dolů."),
  ["Číslo 67 leží mezi 60 a 70.", "Na místě jednotek je 7, to je 5 nebo víc, proto se jde nahoru.", "Zaokrouhlené číslo je 70."]);
n("P5_G03_19", "Hledej největší číslo, které se ještě zaokrouhlí na 4 500. Jaké desítky smí mít, aby nešlo nahoru?", ["4 500", "největší celé číslo"], Z("Jaké největší celé číslo se na desítky zaokrouhlí na 60?", 64, [65, 59], "Ano: 64 jde dolů na 60, ale 65 už jde na 70.", "Číslo 65 už se zaokrouhlí na 70, zkus o jedna menší."));
n("P5_G03_20", "Nejmenší číslo začíná nejmenší číslicí, ale nula na začátku být nesmí. Kam ji dáš?", ["3, 0, 8, 5, 1", "nejmenší pěticiferné číslo"], Z("Jaké nejmenší trojciferné číslo složíš z číslic 4, 0, 2?", 204, [24, 240], "Ano: první je 2, pak 0 a nakonec 4.", "Nulou začít nejde. Dej první nejmenší jinou číslici a nulu hned za ni."),
  ["Seřaď číslice od nejmenší: 0, 1, 3, 5, 8. Nula na začátku být nemůže, první bude 1 a nula hned za ní.", "Nejmenší číslo je 10 358.", "Na místě stovek je 3, zaokrouhluje se dolů na 10 000."]);
n("P5_G03_21", "Jsou to dva kroky: nejdřív zjisti, kolik diváků přišlo, a až výsledek zaokrouhli.", ["o 2 890 diváků méně", "na stovky"], Z("Kolik je 5 400 − 1 250, zaokrouhleno na stovky?", 4200, [4100, 4000], "Ano: 5 400 − 1 250 = 4 150 a pětka na místě desítek jde nahoru.", "Vyjde 4 150. Na místě desítek je 5, jde se nahoru."),
  ["Diváků bylo o 2 890 méně než míst: 18 640 − 2 890 = 15 750.", "Na místě desítek je 5, zaokrouhluje se nahoru.", "Výsledek je 15 800."]);
n("P5_G03_22", "Najdi obě krajní čísla: nejmenší, které jde ještě nahoru na 7 000, a největší, které jde ještě dolů.", ["nejmenším", "7 000"], Z("Jaké nejmenší celé číslo se na stovky zaokrouhlí na 300?", 250, [251, 299], "Ano: 250 jde nahoru na 300, 249 už dolů na 200.", "Nahoru jdou čísla s pětkou na místě desítek. Nejmenší takové je 250."),
  ["Nejmenší číslo: na 7 000 jde nahoru už 6 950 (na místě desítek je 5).", "Největší číslo: dolů na 7 000 jde ještě 7 049, ale 7 050 už ne.", "Rozdíl: 7 049 − 6 950 = 99."]);
n("P5_G07_32", "Obě podmínky zkoušej postupně: nejdřív škrtni čísla, která nedají 49 000, a ze zbylých vyber podle stovek.", ["na tisíce 49 000", "na stovky 48 700"], Z("Které číslo dá na stovky 600 a na desítky 560?", 562, [548, 620], "Ano: 562 dá na stovky 600 a na desítky 560.", "Ověř obě podmínky: 548 dá na desítky 550, 620 dá 620."));
n("P5_G07_34", "Hledej nejmenší číslo, které se ještě zaokrouhlí nahoru. Jakou číslici musí mít na místě desítek?", ["3 500", "nejmenší číslo"], Z("Jaké nejmenší celé číslo se na desítky zaokrouhlí na 80?", 75, [76, 71], "Ano: 75 jde nahoru na 80, 74 už dolů na 70.", "Nahoru jde i číslo s pětkou na konci."));

// ═════ Logika a neznámé číslo ═════
n("P5_POC_24", "Po sobě jdoucí čísla se liší o 1. Když od největšího ubereš jedna a dáš ji nejmenšímu, kolikrát budeš mít prostřední číslo?", ["87"], Z("Součet tří po sobě jdoucích čísel je 30. Které je prostřední?", 10, [9, 15], "Ano: 30 : 3 = 10, jsou to 9, 10 a 11.", "Součet je třikrát prostřední číslo: 30 : 3."));
n("P5_POC_38", "Jdi od konce: naposledy se přičítala čtyřka. Co bylo před ní?", ["40"], Z("Číslo vynásobíš samo sebou, přičteš 1 a vyjde 26. Které to je?", 5, [25, 13], "Ano: 26 − 1 = 25 a 5 · 5 = 25.", "Nejdřív odečti 1, pak hledej číslo, které krát samo sebe dá 25."));
n("P5_POC_39", "Nakresli si dospělé jako jeden dílek. Kolik dílků jsou děti a kolik dílků je rozdíl 40?", ["40"], Z("Jablek je třikrát víc než hrušek a je jich o 10 víc. Kolik je hrušek?", 5, [10, 15], "Ano: rozdíl jsou 2 dílky, 10 : 2 = 5.", "Jablka jsou 3 dílky, hrušky 1. Rozdíl jsou 2 dílky a to je 10."));
n("P5_POC_40", "Číslo začíná trojkou. Jak musí končit, aby se četlo stejně z obou stran? A které číslice si ještě můžeš zvolit?", ["73937"], Z("Kolik trojciferných čísel tvaru 2 □ 2 se čte zleva i zprava stejně?", 10, [9, 100], "Ano: prostřední číslice může být 0 až 9, to je 10 možností.", "Prostřední číslice může být kterákoli od 0 do 9, i nula."));
n("P5_POC_41", "Co se stane se součinem, když jedno číslo zvětšíš třikrát? A když potom druhé zmenšíš šestkrát?", ["240"], Z("Součin je 100. Jedno číslo zvětšíš dvakrát a druhé zmenšíš čtyřikrát. Kolik bude součin?", 50, [200, 25], "Ano: 100 · 2 = 200 a 200 : 4 = 50.", "Součin vynásob dvěma a pak vyděl čtyřmi."));
n("P5_POC_42", "Jdi od konce k začátku a každou operaci obrať: místo dělení násob, místo odčítání přičítej.", ["12"], Z("Číslo vynásobím dvěma, odečtu 3 a vyjde 7. Které to je?", 5, [2, 11], "Ano: 7 + 3 = 10 a 10 : 2 = 5.", "Pozpátku: nejdřív přičti 3, pak vyděl dvěma."));
n("P5_G03_07", "Jdi od konce: poslední bylo dělení třemi. Každou operaci obrať.", ["vynásobí čtyřmi", "přičte 15", "vydělí třemi", "dostane 17"], Z("Číslo vynásobíš dvěma, přičteš 4 a dostaneš 20. Které to je?", 8, [12, 44], "Ano: 20 − 4 = 16 a 16 : 2 = 8.", "Pozpátku: nejdřív odečti 4, pak vyděl dvěma."));

// ═════ Hvězdičky ═════
const HV = "Nejdřív se podívej na sloupec jednotek, jestli se nepřenáší do desítek. Pak najdi sloupec, kde je hvězdička.";
n("P5_POC_43", `${HV} Hvězdičky jsou tam dvě a obě stejné.`, ["za všechny hvězdičky"], Z("Ve sloupci je ★ + ★ a má vyjít 6. Nic se nepřenáší. Které číslo je ★?", 3, [6, 2], "Ano: 3 + 3 = 6.", "Dvě stejná čísla dají 6, jedno je polovina."));
n("P5_POC_44", "Začni sloupcem jednotek, jestli se nepůjčuje. Pak se podívej na desítky: tam má po odečtení vyjít nula. Kdy při odčítání vyjde nula?", ["za všechny hvězdičky"], Z("Ve sloupci je 7 − ★ a má vyjít 2. Nic se nepůjčuje. Které číslo je ★?", 5, [9, 2], "Ano: 7 − 5 = 2.", "Hledej číslo, které od 7 odečteš, aby zbyly 2."));
n("P5_POC_45", "Začni jednotkami: 5 + hvězdička má na konci 1. Samotná 1 vyjít nemůže, tak které číslo to musí být?", ["za všechny hvězdičky"], Z("Jednotky: 7 + ★ končí číslicí 2. Které číslo je ★?", 5, [9, 4], "Ano: 7 + 5 = 12, napíše se 2 a jedna se přenáší.", "Má vyjít 12, protože 2 je méně než 7."),
  ["Jednotky: 5 + hvězdička musí končit číslicí 1. Samotná 1 to být nemůže, musí to být 11.", "Platí 5 + 6 = 11, hvězdička je 6.", "Zkouška: 6365 + 2646 = 9011 ✓"]);
n("P5_POC_46", "Začni tisíci: 7 − hvězdička má dát 4. Nezapomeň, že se mohlo půjčovat, takže jsou dvě možnosti.", ["za všechny hvězdičky"], Z("Tisíce: 9 − ★ = 5, ale jedna se z devítky půjčila. Které číslo je ★?", 3, [4, 5], "Ano: po půjčení zbylo 8 a 8 − 3 = 5.", "Po půjčení zbyde z devítky jen 8."));
n("P5_POC_47", "Začni tisíci: hvězdička − 2 má dát 4. Nezapomeň, že se mohlo půjčovat, takže jsou dvě možnosti.", ["za všechny hvězdičky"], Z("Tisíce: ★ − 3 = 4 a jedna se půjčila. Které číslo je ★?", 8, [7, 1], "Ano: 8 bez půjčené jedničky je 7 a 7 − 3 = 4.", "Bez půjčení by to bylo 7. Půjčená jednička znamená o 1 víc."));
n("P5_POC_48", "Začni tisíci: hvězdička − 1 má dát 6. Nezapomeň, že se mohlo půjčovat, takže jsou dvě možnosti.", ["za všechny hvězdičky"], Z("Tisíce: ★ − 2 = 3 a jedna se půjčila. Které číslo je ★?", 6, [5, 1], "Ano: 6 bez půjčené jedničky je 5 a 5 − 2 = 3.", "Bez půjčení by to bylo 5. Půjčená jednička znamená o 1 víc."));
n("P5_G03_08", "Začni jednotkami: 4 + 8 je víc než 10, takže se něco přenáší do desítek. Pak řeš sloupec s hvězdičkami.", ["3★4 + 2★8"], Z("Ve sloupci je ★ + ★ + 1 a končí číslicí 5. Může být ★ číslo 7?", "ano, vyjde 15", ["ne, vyjde 14", "ne, vyjde 8"], "Ano: 7 + 7 + 1 = 15 a 15 končí pětkou.", "Sečti to: 7 + 7 + 1 = 15."));

// ═════ Řetězec rámečků ═════
const RET = "Začni na konci řetězce a jdi proti šipkám. U každé šipky udělej opačnou operaci.";
const retZ = (i) => [
  Z("Číslo · 2 + 4 = 14. Co uděláš jako první, když jdeš pozpátku?", "odečteš 4", ["vydělíš dvěma", "přičteš 4"], "Ano: 14 − 4 = 10 a teprve potom 10 : 2 = 5.", "Pozpátku se začíná poslední operací a obrátí se: místo + 4 odečti 4."),
  Z("Číslo − 5 a pak : 2 dá 6. Které číslo to bylo?", 17, [7, 8], "Ano: 6 · 2 = 12 a 12 + 5 = 17.", "Pozpátku: místo : 2 násob dvěma, místo − 5 přičti 5."),
  Z("Číslo · 3 a pak + 6 dá 21. Které číslo to bylo?", 5, [9, 69], "Ano: 21 − 6 = 15 a 15 : 3 = 5.", "Pozpátku: nejdřív odečti 6, pak vyděl třemi."),
][i % 3];
n("P5_POC_49", RET, ["číslo 30"], retZ(0));
n("P5_POC_50", RET, ["číslo 9"], retZ(1));
n("P5_POC_51", RET, ["číslo 10"], retZ(2));
n("P5_POC_52", RET, ["číslo 80"], retZ(1));
n("P5_POC_53", `${RET} Šipky jsou čtyři, výsledky si piš do rámečků.`, ["číslo 15"], retZ(2));
n("P5_POC_54", "Na začátku i na konci má být stejné číslo. Zkus nějaké kulaté číslo dosadit a podívej se, jestli na konci vyjde moc, nebo málo.", ["stejné číslo x"], Z("Číslo x · 2 − 5 má dát zase x. Vyhovuje 5?", "ano, vyjde 5", ["ne, vyjde 10", "ne, vyjde 0"], "Ano: 5 · 2 = 10 a 10 − 5 = 5.", "Dosaď pětku: 5 · 2 = 10 a 10 − 5 = 5."));
n("P5_G03_06", "Jdi po šipkách zleva. Výsledek první šipky je číslo, se kterým pokračuješ ve druhé.", ["na konci řetězce šipek"], Z("Řetězec: 10, pak + 8, pak : 2. Co je na konci?", 9, [14, 18], "Ano: 10 + 8 = 18 a 18 : 2 = 9.", "Počítej postupně: nejdřív 10 + 8, výsledek vyděl dvěma."),
  ["První šipka: 15 + 9 = 24. Číslo patří do prázdného kroužku.", "S číslem 24 pokračuj druhou šipkou, ta dělí třemi.", "Druhá šipka: 24 : 3 = 8."]);

// ═════ Číselná osa ═════
const OSA = "Nejdřív zjisti, kolik je jeden dílek. Vezmi dvě čísla, která na ose znáš, a spočítej dílky mezi nimi.";
const osaZ = (i) => [
  Z("Mezi čísly 0 a 40 jsou 4 dílky. Kolik je jeden dílek?", 10, [4, 36], "Ano: 40 : 4 = 10.", "Rozdíl čísel vyděl počtem dílků: 40 : 4."),
  Z("Mezi čísly 20 a 50 je 6 dílků. Kolik je jeden dílek?", 5, [6, 30], "Ano: 50 − 20 = 30 a 30 : 6 = 5.", "Nejdřív rozdíl 50 − 20 = 30, pak ho vyděl šesti."),
  Z("Jeden dílek je 25. Které číslo je 3 dílky za číslem 100?", 175, [125, 103], "Ano: 3 · 25 = 75 a 100 + 75 = 175.", "Tři dílky jsou 75, přičti je ke stovce."),
  Z("Mezi čísly 100 a 220 jsou 4 dílky. Kolik je jeden dílek?", 30, [55, 120], "Ano: 220 − 100 = 120 a 120 : 4 = 30.", "Nejdřív rozdíl 220 − 100 = 120, pak ho vyděl čtyřmi."),
][i % 4];
n("P5_POC_55", OSA, ["čísla 0 a 50"], osaZ(1), ["Mezi 0 a 50 je 5 dílků, jeden dílek je 50 : 5 = 10.", "A je 8 dílků od nuly.", "8 · 10 = 80, v místě A je 80."]);
n("P5_POC_56", OSA, ["čísla 100 a 200"], osaZ(1), ["Mezi 100 a 200 je 10 dílků, jeden dílek je 100 : 10 = 10.", "A je 3 dílky za číslem 100, to je 3 · 10 = 30.", "100 + 30 = 130, v místě A je 130."]);
n("P5_POC_57", OSA, ["čísla 40 a 70"], osaZ(3), ["Mezi 40 a 70 je rozdíl 30 a 5 dílků, jeden dílek je 30 : 5 = 6.", "A je 3 dílky za číslem 70, to je 3 · 6 = 18.", "70 + 18 = 88, v místě A je 88."]);
n("P5_POC_58", OSA, ["čísla 300 a 500"], osaZ(3), ["Mezi 300 a 500 je rozdíl 200 a 4 dílky, jeden dílek je 200 : 4 = 50.", "A je 4 dílky za číslem 500, to je 4 · 50 = 200.", "500 + 200 = 700, v místě A je 700."]);
n("P5_POC_59", `${OSA} Pak dojdi k A i k B.`, ["čísla 26 a 62", "součet čísel A a B"], osaZ(3));
n("P5_POC_60", `${OSA} Samotná čísla A a B ani znát nemusíš, stačí dílky mezi nimi.`, ["čísla 1200 a 1500", "O kolik je číslo B větší"], Z("Jeden dílek je 20. Mezi body A a B je 6 dílků. O kolik je B větší než A?", 120, [26, 20], "Ano: 6 · 20 = 120.", "Počet dílků mezi A a B vynásob velikostí dílku."));
n("P5_G03_09", OSA, ["u otazníku"], osaZ(1), ["Mezi 0 a 10 je 5 dílků, jeden dílek je 10 : 5 = 2.", "Otazník je 3 dílky za číslem 10, to je 3 · 2 = 6.", "10 + 6 = 16, u otazníku je 16."]);
n("P5_G03_10", "Jak daleko je od 20 ke 40? Přesně uprostřed je polovina téhle vzdálenosti.", ["přesně uprostřed", "20 a 40"], Z("Které číslo leží přesně uprostřed mezi 60 a 100?", 80, [40, 70], "Ano: vzdálenost je 40, polovina 20 a 60 + 20 = 80.", "Polovinu vzdálenosti (20) přičti k menšímu číslu."),
  ["Vzdálenost je 40 − 20 = 20.", "Polovina vzdálenosti je 20 : 2 = 10.", "Od menšího čísla jdi o polovinu dál: 20 + 10 = 30."]);
n("P5_G03_11", "Zjisti, kolik je jeden dílek. Pomůžou ti popsaná čísla 0 a 15. Pak spočítej, jak daleko je od 15 ke 35.", ["15 a 35"], Z("Jeden dílek je 10. Kolik dílků je mezi 20 a 80?", 6, [60, 8], "Ano: 80 − 20 = 60 a 60 : 10 = 6.", "Rozdíl čísel vyděl velikostí jednoho dílku."),
  ["Od 0 do 15 jsou 3 dílky, jeden dílek je 15 : 3 = 5.", "Od 15 do 35 je 35 − 15 = 20.", "Dílků je 20 : 5 = 4."]);
n("P5_G03_12", "Vzdálenost od C k B je dvakrát větší než od C k A. Na kolik stejných dílů si celou úsečku rozdělíš?", ["dvakrát blíž než od bodu B"], Z("Bod A je na 0, B na 90. C je k A dvakrát blíž než k B. Kde je C?", 30, [45, 60], "Ano: díly jsou tři, 90 : 3 = 30.", "Jeden díl k A a dva k B, dohromady tři díly: 90 : 3."));
n("P5_G03_13", "Nejdřív zjisti, kolik je od 48 do 132, a rozděl to na 7 dílků. Pak spočítej, na kolikáté značce je otazník.", ["48 a 132", "7 stejných dílků"], osaZ(3), ["Od 48 do 132 je 132 − 48 = 84.", "Dílků je 7, jeden je 84 : 7 = 12.", "Otazník je na 4. značce: 48 + 4 · 12 = 96."]);
n("P5_G03_14", "Nakresli si osu. Nejdřív najdi X uprostřed, až pak Y uprostřed mezi X a druhým číslem.", ["250 a 410", "uprostřed mezi nimi", "číslem 410"], Z("Které číslo je přesně uprostřed mezi 100 a 180?", 140, [130, 80], "Ano: (100 + 180) : 2 = 140.", "Čísla sečti a vyděl dvěma: 280 : 2."),
  ["Bod X je uprostřed mezi 250 a 410: (250 + 410) : 2 = 330.", "Bod Y je uprostřed mezi 330 a 410, sečti je: 330 + 410 = 740.", "Y je polovina: 740 : 2 = 370."]);
n("P5_G03_15", "Znáš čísla na obou koncích. Spočítej všechny dílky mezi nimi, i ty za bodem M.", ["Všechny dílky na ose jsou stejně dlouhé"], osaZ(1));
n("P5_G07_35", OSA, ["k otazníku"], osaZ(1), ["Od 0 do 100 je 10 dílků, jeden dílek je 100 : 10 = 10.", "Otazník je 4 dílky za nulou.", "4 · 10 = 40, u otazníku je 40."]);
n("P5_G07_36", "Zjisti, kolik je jeden dílek. Pomůžou ti popsaná čísla 0 a 20. Pak spočítej, jak daleko je od 20 k 60.", ["20 a 60"], Z("Jeden dílek je 5. Kolik dílků je mezi 10 a 40?", 6, [30, 8], "Ano: 40 − 10 = 30 a 30 : 5 = 6.", "Rozdíl čísel vyděl velikostí jednoho dílku."),
  ["Od 0 do 20 jsou 2 dílky, jeden dílek je 20 : 2 = 10.", "Od 20 do 60 je 60 − 20 = 40.", "Dílků je 40 : 10 = 4."]);
n("P5_G07_37", OSA, ["bod A"], osaZ(3), ["Od 200 do 300 je 100 a 5 dílků, jeden dílek je 100 : 5 = 20.", "Bod A je 2 dílky za číslem 200, to je 2 · 20 = 40.", "200 + 40 = 240, bod A je 240."]);
n("P5_G07_38", "Zjisti, kolik je jeden dílek, a najdi značky vlevo a vpravo od otazníku. Přesně uprostřed je půl dílku.", ["přesně uprostřed mezi dvěma značkami"], Z("Které číslo je přesně uprostřed mezi 300 a 400?", 350, [305, 340], "Ano: polovina ze 100 je 50 a 300 + 50 = 350.", "Uprostřed je o polovinu dílku dál: 300 + 50."));
n("P5_G07_39", OSA, ["od 500 do 800", "6 stejných dílků"], osaZ(1), ["Od 500 do 800 je 300, jeden dílek je 300 : 6 = 50.", "Otazník je 4 dílky za číslem 500, to je 4 · 50 = 200.", "500 + 200 = 700, u otazníku je 700."]);

// ── kontrola a zápis ──
const chybi = [...ulohy.keys()].filter((id) => !N[id]);
if (chybi.length) chyba(`bez nápovědy (${chybi.length}): ${chybi.join(", ")}`);
const h = Object.values(N);
console.log(`nápovědy: ${h.length} úloh, Zkus sám ${h.filter((z) => z.zkus).length}, rozsvícení ${h.filter((z) => z.svit).length}, nový postup ${h.filter((z) => z.kroky).length}, přepočtených rovností ${rovnosti} | chyb: ${chyb}`);
if (process.argv.includes("--ukaz")) for (const id of process.argv.slice(process.argv.indexOf("--ukaz") + 1)) console.log(id, ulohy.get(id).zadani, JSON.stringify(N[id], null, 1));
if (chyb) process.exit(1);
fs.writeFileSync(`src/data/napovedy/${TEMA}.json`, JSON.stringify(N, null, 1) + "\n");
console.log(`zapsáno do src/data/napovedy/${TEMA}.json`);
