// Nápověda po krocích, šestá dávka: všech 283 slovních úloh pro 9. třídu (Karel 9. 12. 2026: „začni nápovědami“).
// U každé úlohy: věta „kam se dívat“ (nesmí prozradit výsledek), co v zadání rozsvítit, „Zkus sám“ (stejný typ úlohy
// na jiných číslech, správnou možnost spočítá program) a tam, kde měl postup jen 1–2 kroky, nový postup ve třech krocích.
// Pravidelné typy (procenta, sleva a zdražení, pohyb, přímá a nepřímá úměra, měřítko) skládají šablony a přepočítají
// uloženou odpověď; ostatní úlohy jsou psané ručně. Všechny slovní úlohy jsou bez LaTeXu (obyčejný text).
// Spuštění: node scripts/build-napovedy-slovni.mjs [--ukaz ID …]
import fs from "node:fs";

const TEMA = "slovni_ulohy";
const ulohy = new Map();
for (const soubor of ["databaze", "cermat-200", "konstrukce-interaktivni", "doplnky-uhly-souhrnne"]) {
  for (const e of JSON.parse(fs.readFileSync(`src/data/${soubor}.json`, "utf8")).examples) if (e.tema === TEMA && !ulohy.has(e.id)) ulohy.set(e.id, e);
}
let chyb = 0;
const chyba = (t) => { chyb++; console.log("CHYBA:", t); };

// ── čísla a texty ──
const r6 = (x) => Math.round(x * 1e6) / 1e6;
/** Číslo česky: desetinná čárka, mezera po tisících, mínus jako −. */
const f = (x) => { const r = r6(x); const [i, d] = String(Math.abs(r)).split("."); return (r < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + (d ? "," + d : ""); };
const uniq = (a) => [...new Set(a)];
/** Jednotka času se správným tvarem: 1 den, 2–4 dny, 5 dní, 2,5 dne. */
const jed = (x, cas) => (["dní", "dny", "den"].includes(cas) ? (r6(x) === 1 ? "den" : !Number.isInteger(r6(x)) ? "dne" : x >= 2 && x <= 4 ? "dny" : "dní") : cas);
const cisla = (t) => (String(t).match(/\d[\d\s]*(?:,\d+)?/g) ?? []).map((x) => x.replace(/\s+/g, "")).filter((x) => x !== "");
/** První číslo v textu (odpověď „27 000 Kč“ → 27000). */
const prvni = (t) => { const m = String(t).replace(/−/g, "-").match(/-?\d[\d ]*(?:,\d+)?/); return m ? Number(m[0].replace(/\s+/g, "").replace(",", ".")) : NaN; };

/** „Zkus sám“: 2–3 možnosti, číselné seřazené podle hodnoty. */
function Z(otazka, spravne, spatne, ok, chybaText) {
  const moznosti = uniq([spravne, ...spatne].map(String)).slice(0, 3);
  if (moznosti.length < 2) chyba(`zkus „${otazka}“ má málo možností`);
  if (moznosti.every((m) => !Number.isNaN(prvni(m)))) moznosti.sort((a, b) => prvni(a) - prvni(b));
  return { otazka, moznosti, spravna: moznosti.indexOf(String(spravne)), ok, chyba: chybaText };
}

const N = {};
/** Zápis nápovědy. over = číslo, které musí dát uložená odpověď (první číslo v ní). */
function n(id, kam, svit = [], zkus = null, kroky = null, over = null) {
  const e = ulohy.get(id);
  if (!e) return chyba(`${id} není v databázi`);
  if (N[id]) chyba(`${id} dvakrát`);
  if (e.latex) chyba(`${id}: úloha je v LaTeXu, generátor počítá s obyčejným textem`);
  for (const x of svit) if (!e.zadani.includes(x)) chyba(`${id}: rozsvícení „${x}“ v zadání není`);
  for (const x of svit) for (let i = e.zadani.indexOf(x); i >= 0; i = e.zadani.indexOf(x, i + 1)) {
    const pred = e.zadani[i - 1] ?? "", po = e.zadani[i + x.length] ?? "";
    if ((/^\d/.test(x) && /[\d,]/.test(pred)) || (/\d$/.test(x) && /[\d]/.test(po)) || (/\d$/.test(x) && /,\d/.test(e.zadani.slice(i + x.length, i + x.length + 2)))) chyba(`${id}: rozsvícení „${x}“ chytí i kus jiného čísla`);
  }
  for (const a of svit) for (const b of svit) if (a !== b && a.includes(b)) chyba(`${id}: rozsvícení se překrývá (${b} je v ${a})`);
  const vZadani = new Set(cisla(e.zadani));
  const kamCisla = new Set(cisla(kam));
  for (const x of cisla(e.odpoved)) if (!vZadani.has(x) && kamCisla.has(x)) chyba(`${id}: kam prozrazuje výsledek ${x}`);
  if (zkus) {
    const spravna = zkus.moznosti[zkus.spravna];
    if (zkus.spravna < 0) chyba(`${id}: Zkus sám bez správné možnosti`);
    else {
      const a = spravna.replace(/\s+/g, ""), b = String(e.odpoved).replace(/\s+/g, "");
      if (a === b || (cisla(spravna).length === 1 && cisla(e.odpoved).length === 1 && r6(prvni(spravna)) === r6(prvni(e.odpoved)))) chyba(`${id}: Zkus sám má stejný výsledek jako úloha (${spravna})`);
    }
  }
  if (kroky) {
    const spolu = kroky.join(" ").replace(/\s+/g, "");
    for (const x of cisla(e.odpoved)) if (!spolu.includes(x)) chyba(`${id}: v novém postupu chybí číslo ${x} z odpovědi „${e.odpoved}“`);
    if (kroky.length < 3) chyba(`${id}: nový postup má méně než 3 kroky`);
  }
  if (over !== null && over !== undefined) {
    const o = prvni(e.odpoved);
    const tol = /\d,\d/.test(String(e.odpoved)) ? 0.051 : 1e-6; // zaokrouhlené odpovědi mají desetinnou čárku
    if (Number.isNaN(o) || Math.abs(o - over) > tol) chyba(`${id}: uložená odpověď „${e.odpoved}“ nesedí, výpočet dává ${f(over)}`);
  }
  N[id] = { kam, ...(svit.length ? { svit } : {}), ...(zkus ? { zkus } : {}), ...(kroky ? { kroky } : {}) };
}
/** Postup: nový jen tam, kde měla úloha méně než 3 kroky (jinak zůstává dnešní). */
const kratky = (id) => (ulohy.get(id)?.reseni_kroky ?? []).length < 3;
/** Ruční zápis: kroky se použijí jen u úloh s krátkým postupem. */
const u = (id, kam, svit, zkus, kroky = null, over = null) => n(id, kam, svit, zkus, kroky && kratky(id) ? kroky : null, over);
/** Typické špatné možnosti: kladné, různé od správné, zaokrouhlené. */
const spatne = (spr, ...x) => uniq(x.filter((v) => Number.isFinite(v) && v > 0 && Math.abs(v - spr) > 1e-9).map((v) => r6(Math.round(v * 100) / 100)));

// ═════ Šablony: procenta ═════
/** Kolik je p % (‰) z čísla Z. */
function pZ(id, o = {}) {
  const e = ulohy.get(id);
  const m = e.zadani.match(/((\d+(?:,\d+)?)\s*(%|‰))\s*z čísla\s*(\d[\d ]*\d|\d)/);
  const pTxt = o.pTxt ?? m?.[1], p = o.p ?? Number(m?.[2].replace(",", ".")), zn = o.zn ?? m?.[3] ?? "%", Ztxt = o.Ztxt ?? m?.[4], Zc = o.Z ?? prvni(Ztxt);
  if (!pTxt || !Ztxt) return chyba(`${id}: šablona p % z čísla nepasuje`);
  const del = zn === "‰" ? 1000 : 100, v = (Zc * p) / del, jed = o.j ? " " + o.j : "";
  const pevne = { 10: "10 % je desetina celku, stačí vydělit deseti.", 25: "25 % je čtvrtina celku.", 50: "50 % je polovina celku.", 75: "75 % jsou tři čtvrtiny celku.", 100: "100 % je celý celek.", 200: "200 % je dvojnásobek celku.", 150: "150 % je celek a ještě jeho polovina.", 1: "1 % je setina celku: vyděl stem." };
  const kam = o.kam ?? (zn === "‰" ? `Promile (‰) je tisícina celku. Spočítej 1 ‰ (vyděl tisícem) a vynásob počtem promile.` : pevne[p] ?? `Procento je setina celku. Najdi 1 % (vyděl stem) a vynásob ho počtem procent.`);
  let Z2 = o.Z2;
  if (!Z2) for (const k of [Zc * 2, Zc + 100, Zc + 40, Zc * 3]) { const w = (k * p) / del; if (Math.abs(r6(w * 100) - Math.round(w * 100)) < 1e-6 && r6(w) !== r6(v)) { Z2 = k; break; } }
  const v2 = (Z2 * p) / del;
  const zkus = Z(`Kolik je ${pTxt} z čísla ${f(Z2)}?`, f(v2), spatne(v2, v2 * 10, v2 / 10, Z2 - v2).slice(0, 2).map(f), `Ano: ${f(Z2)} : ${del} · ${f(p)} = ${f(v2)}.`, zn === "‰" ? "Promile je tisícina: vyděl tisícem a vynásob počtem promile." : "Procento je setina: nejdřív vyděl stem, pak vynásob počtem procent.");
  const kroky = [`${pTxt} = ${f(p)}/${del} = ${f(p / del)}.`, `Vynásobíme celek: ${f(Zc)} · ${f(p / del)} = ${f(v)}${jed}.`, `Kontrola: 1 ${zn} z ${f(Zc)} je ${f(Zc / del)}, ${f(p)}krát víc je ${f(v)}${jed}.`];
  u(id, kam, o.svit ?? [pTxt, Ztxt], zkus, kroky, v);
}
/** Kolik procent je část a z celku b. */
function kP(id, a, b, svit, a2, b2, o = {}) {
  const v = (a / b) * 100, v2 = (a2 / b2) * 100;
  const kam = o.kam ?? `Procenta říkají, kolik setin celku tvoří část. Vyděl část celkem a výsledek vynásob stem.`;
  const zkus = Z(o.zq ?? `Kolik procent je ${f(a2)} z ${f(b2)}?`, `${f(v2)} %`, spatne(v2, (b2 / a2) * 100, b2 - a2, a2).slice(0, 2).map((x) => `${f(x)} %`), `Ano: ${f(a2)} : ${f(b2)} = ${f(a2 / b2)}, to je ${f(v2)} %.`, "Část vyděl celkem (ne naopak) a výsledek vynásob stem.");
  const kroky = [`Celek je ${f(b)}, část je ${f(a)}.`, `Podíl části a celku: ${f(a)} : ${f(b)} = ${f(a / b)}.`, `Na procenta vynásobíme stem: ${f(a / b)} · 100 = ${f(v)} %.`];
  u(id, kam, svit, zkus, kroky, v);
}
/** p % z čísla je c, jaké je číslo. */
function zC(id, p, c, svit, p2, c2, o = {}) {
  const Zc = (c * 100) / p, Z2 = (c2 * 100) / p2;
  const kam = o.kam ?? `Znáš jen část celku a víš, kolik procent tvoří. Zjisti, kolik je 1 %, a pak celých 100 %.`;
  const zkus = Z(o.zq ?? `${f(p2)} % z čísla je ${f(c2)}. Jaké je číslo?`, f(Z2), spatne(Z2, (c2 * p2) / 100, c2 + p2, c2 * p2).slice(0, 2).map(f), `Ano: 1 % je ${f(c2)} : ${f(p2)} = ${f(c2 / p2)}, 100 % je ${f(Z2)}.`, "Hledáš celek (100 %), ne procenta z čísla. Nejdřív 1 % = část : počet procent.");
  const kroky = [`${f(p)} % … ${f(c)}, hledáme celek, tedy 100 %.`, `1 % je ${f(c)} : ${f(p)} = ${f(c / p)}.`, `100 % je 100 · ${f(c / p)} = ${f(Zc)}.`];
  u(id, kam, svit, zkus, kroky, Zc);
}
/** Sleva / zdražení o p % z hodnoty z: nová hodnota, nebo jen rozdíl v korunách. */
function zmena(id, z, p, smer, kam, svit, zkusData, o = {}) {
  const d = (z * p) / 100, nova = z + smer * d, j = o.j ?? "Kč";
  const [zq, z2, p2] = zkusData, d2 = (z2 * p2) / 100, nova2 = z2 + smer * d2;
  let zkus, kroky, over;
  if (o.rozdil) {
    zkus = Z(zq, `${f(d2)} ${j}`, spatne(d2, z2 - d2, z2 / p2, d2 * 10).slice(0, 2).map((x) => `${f(x)} ${j}`), `Ano: ${f(p2)} % z ${f(z2)} je ${f(z2)} · ${f(p2 / 100)} = ${f(d2)} ${j}.`, "Ptá se jen na procenta z původní hodnoty: hodnota · počet procent : 100.");
    kroky = [`${o.co ?? "Sleva"} je ${f(p)} % z ${f(z)} ${j}.`, `${f(p)} % = ${f(p / 100)}.`, `${f(z)} · ${f(p / 100)} = ${o.vysl ?? f(d)} ${j}.`];
    over = d;
  } else {
    zkus = Z(zq, `${f(nova2)} ${j}`, spatne(nova2, d2, z2 - smer * d2, z2 + smer * p2).slice(0, 2).map((x) => `${f(x)} ${j}`), `Ano: ${f(z2)} ${smer < 0 ? "−" : "+"} ${f(d2)} = ${f(nova2)} ${j} (${f(100 + smer * p2)} % z ${f(z2)}).`, smer < 0 ? "Slevu nejdřív spočítej v korunách a pak ji od ceny odečti." : "Zdražení nejdřív spočítej v korunách a pak ho k ceně přičti.");
    kroky = [`${f(p)} % z ${f(z)} ${j} je ${f(z)} · ${f(p / 100)} = ${f(d)} ${j}.`, smer < 0 ? `Odečteme: ${f(z)} − ${f(d)}.` : `Přičteme: ${f(z)} + ${f(d)}.`, `${o.nove ?? "Nová cena"}: ${f(nova)} ${j} (= ${f(100 + smer * p)} % z ${f(z)} ${j}).`];
    over = nova;
  }
  u(id, kam, svit, zkus, kroky, over);
}
/** Po slevě / zdražení o p % je hodnota c, jaká byla původní. */
function zpet(id, c, p, smer, svit, zkusData, o = {}) {
  const q = 100 + smer * p, Zc = (c / q) * 100, j = o.j ?? "Kč", co = smer < 0 ? (o.co ?? "slevě") : (o.co ?? "zdražení");
  const kam = o.kam ?? `${f(c)} ${j} není původní hodnota, je to stav po ${co}: jen ${f(q)} % původní hodnoty. Hledáš celých 100 %.`;
  const [zq, c2, p2] = zkusData, q2 = 100 + smer * p2, Z2 = (c2 / q2) * 100;
  const zkus = Z(zq, `${f(Z2)} ${j}`, spatne(Z2, c2 * (1 - smer * p2 / 100), c2 - smer * p2).slice(0, 2).map((x) => `${f(x)} ${j}`), `Ano: ${f(c2)} ${j} je ${f(q2)} %, 1 % je ${f(c2 / q2)}, 100 % je ${f(Z2)} ${j}.`, `Procenta ${smer < 0 ? "slevy" : "zdražení"} se počítají z původní ceny, ne z té nové. Nová cena je ${f(q2)} % původní.`);
  const kroky = [`Po ${co} je to 100 % ${smer < 0 ? "−" : "+"} ${f(p)} % = ${f(q)} % původní hodnoty.`, `${f(q)} % … ${f(c)} ${j}, takže 1 % je ${f(c)} : ${f(q)} = ${f(c / q)}.`, `100 % je 100 · ${f(c / q)} = ${f(Zc)} ${j}.`];
  u(id, kam, svit, zkus, kroky, Zc);
}
/** O kolik procent se hodnota změnila z a na b (vzhledem k a). */
function oKolik(id, a, b, svit, a2, b2, o = {}) {
  const d = Math.abs(b - a), r = (d / a) * 100, d2 = Math.abs(b2 - a2), r2 = (d2 / a2) * 100;
  const kam = o.kam ?? `Nejdřív zjisti, o kolik se hodnota změnila. Procenta pak počítej z ${o.zaklad ?? "původní hodnoty"}, ne z té druhé.`;
  const zkus = Z(o.zq ?? `Cena se změnila z ${f(a2)} Kč na ${f(b2)} Kč. O kolik procent?`, `${f(r2)} %`, spatne(r2, (d2 / b2) * 100, d2).slice(0, 2).map((x) => `${f(x)} %`), `Ano: změna ${f(d2)}, ${f(d2)} : ${f(a2)} = ${f(d2 / a2)}, to je ${f(r2)} %.`, `Rozdíl vyděl ${o.zaklad ?? "původní hodnotou"}, ne tou novou.`);
  const kroky = [`Změna: ${f(Math.max(a, b))} − ${f(Math.min(a, b))} = ${f(d)}.`, `Porovnáme se základem ${f(a)}: ${f(d)} : ${f(a)} = ${f(d / a)}.`, `${f(d / a)} · 100 = ${f(r)} %.`];
  u(id, kam, svit, zkus, kroky, r);
}

// ═════ Šablony: pohyb, úměra, měřítko ═════
/** Dráha, čas, rychlost: druh „s“, „t“, nebo „v“. */
function sVT(id, druh, s, v, t, svit, zkusData, o = {}) {
  const [zq, s2, v2, t2] = zkusData;
  const doTxt = o.dovetek ? ` ${o.dovetek}` : "";
  let kam, kroky, zkus, over;
  if (druh === "s") {
    kam = "Dráha = rychlost · čas. Rychlost říká, kolik kilometrů ujedeš za 1 hodinu.";
    kroky = [`Za 1 hodinu ujede ${f(v)} km.`, `Za ${f(t)} h ujede ${f(t)}krát víc: ${f(v)} · ${f(t)}.`, `${f(v)} · ${f(t)} = ${f(s)} km.`];
    zkus = Z(zq, `${f(v2 * t2)} km`, spatne(v2 * t2, v2 / t2, v2 + t2).slice(0, 2).map((x) => `${f(x)} km`), `Ano: ${f(v2)} · ${f(t2)} = ${f(v2 * t2)} km.`, "Rychlost (km za hodinu) vynásob počtem hodin.");
    over = s;
  } else if (druh === "t") {
    kam = "Čas = dráha : rychlost. Zjisti, kolikrát se kilometry za hodinu vejdou do celé dráhy.";
    kroky = [`Za každou hodinu ujede ${f(v)} km.`, `Na ${f(s)} km potřebuje ${f(s)} : ${f(v)} hodin.`, `${f(s)} : ${f(v)} = ${f(t)} h.${doTxt}`];
    zkus = Z(zq, `${f(s2 / v2)} h`, spatne(s2 / v2, s2 * v2, v2 / s2, s2 - v2).slice(0, 2).map((x) => `${f(x)} h`), `Ano: ${f(s2)} : ${f(v2)} = ${f(s2 / v2)} h.`, "Dráhu vyděl rychlostí, ne naopak.");
    over = t;
  } else {
    kam = "Průměrná rychlost = dráha : čas, tedy kolik kilometrů připadá na 1 hodinu.";
    kroky = [`Celá dráha ${f(s)} km, celý čas ${f(t)} h.`, `Na 1 hodinu připadá ${f(s)} : ${f(t)} km.`, `${f(s)} : ${f(t)} = ${f(v)} km/h.`];
    zkus = Z(zq, `${f(s2 / t2)} km/h`, spatne(s2 / t2, s2 * t2, t2 / s2 * 100, s2 - t2).slice(0, 2).map((x) => `${f(x)} km/h`), `Ano: ${f(s2)} : ${f(t2)} = ${f(s2 / t2)} km/h.`, "Dráhu vyděl časem v hodinách.");
    over = v;
  }
  u(id, kam, svit, zkus, kroky, over);
}
/** Dva proti sobě (proti = true), nebo od sebe: vzdálenost se mění o součet rychlostí. */
function vstric(id, s, v1, v2, proti, svit, zkusData) {
  const t = s / (v1 + v2);
  const [zq, s2, w1, w2] = zkusData, t2 = s2 / (w1 + w2);
  const kam = proti ? "Jdou proti sobě, takže se každou hodinu přiblíží o součet svých rychlostí." : "Jdou opačnými směry, takže se každou hodinu vzdálí o součet svých rychlostí.";
  const zkus = Z(zq, `${f(t2)} h`, spatne(t2, s2 / Math.abs(w1 - w2 || 1), s2 / Math.max(w1, w2)).slice(0, 2).map((x) => `${f(x)} h`), `Ano: ${f(s2)} : (${f(w1)} + ${f(w2)}) = ${f(t2)} h.`, proti ? "Když jdou proti sobě, rychlosti se sčítají." : "Když jdou od sebe, vzdálenost roste součtem rychlostí.");
  const kroky = [`Vzdálenost mezi nimi se každou hodinu ${proti ? "zmenší" : "zvětší"} o ${f(v1)} + ${f(v2)} = ${f(v1 + v2)} km.`, `${proti ? "Překonat" : "Získat"} potřebují ${f(s)} km: ${f(s)} : ${f(v1 + v2)}.`, `${f(s)} : ${f(v1 + v2)} = ${f(t)} h.`];
  u(id, kam, svit, zkus, kroky, t);
}
/** Přímá úměra: a jednotek … A, kolik na b jednotek. */
function prima(id, a, A, b, jed, jedB, jedA, svit, zkusData) {
  const B = (A / a) * b, [zq, a2, A2, b2] = zkusData, B2 = (A2 / a2) * b2;
  const kam = `Přímá úměra: kolikrát víc, tolikrát víc. Zjisti nejdřív, kolik připadá na 1 ${jed}.`;
  const zkus = Z(zq, `${f(B2)} ${jedA}`, spatne(B2, A2 + b2 - a2, (A2 * a2) / b2).slice(0, 2).map((x) => `${f(x)} ${jedA}`), `Ano: na 1 je ${f(A2)} : ${f(a2)} = ${f(A2 / a2)}, na ${f(b2)} je ${f(B2)} ${jedA}.`, "Nepřičítej rozdíl. Zjisti, kolik připadá na jeden kus, a vynásob.");
  const kroky = [`Na 1 ${jed} připadá ${f(A)} : ${f(a)} = ${f(A / a)} ${jedA}.`, `Na ${f(b)} ${jedB} je to ${f(b)}krát víc: ${f(b)} · ${f(A / a)}.`, `${f(b)} · ${f(A / a)} = ${f(B)} ${jedA}.`];
  u(id, kam, svit, zkus, kroky, B);
}
/** Nepřímá úměra: n1 pracovníků za t1; hledá se čas pro n2, nebo počet pro čas t2. */
function neprima(id, n1, t1, { n2, t2 }, kdo, cas, jedn, svit, zkusData) {
  const P = n1 * t1;
  const kam = `Nepřímá úměra: víc ${kdo} znamená kratší dobu. Celá práce (počet · doba) zůstává stejná.`;
  const [zq, m1, s1, m2, s2] = zkusData, P2 = m1 * s1;
  let kroky, zkus, over;
  if (n2 !== undefined) {
    const t = P / n2, w = P2 / m2;
    kroky = [`Celá práce: ${f(n1)} · ${f(t1)} = ${f(P)} ${jedn}.`, n2 === 1 ? `Jeden ji dělá sám, takže potřebuje všech ${f(P)} ${jedn}.` : `Rozdělíme ji na ${f(n2)}: ${f(P)} : ${f(n2)}.`, `${f(P)} : ${f(n2)} = ${f(t)} ${jed(t, cas)}.`];
    zkus = Z(zq, `${f(w)} ${jed(w, cas)}`, spatne(w, (s1 * m2) / m1, s1 - (m2 - m1), s1 + m1 - m2).slice(0, 2).map((x) => `${f(x)} ${jed(x, cas)}`), `Ano: ${f(m1)} · ${f(s1)} = ${f(P2)}, ${f(P2)} : ${f(m2)} = ${f(w)} ${jed(w, cas)}.`, "Víc pracovníků práci zrychlí, doba se zkrátí. Celá práce = počet · doba.");
    over = t;
  } else {
    const k = P / t2, w = P2 / s2;
    kroky = [`Celá práce: ${f(n1)} · ${f(t1)} = ${f(P)} ${jedn}.`, `Má být hotová za ${f(t2)} ${jed(t2, cas)}: ${f(P)} : ${f(t2)}.`, `${f(P)} : ${f(t2)} = ${f(k)}. Tolik ${kdo} je potřeba.`];
    zkus = Z(zq, f(w), spatne(w, (m1 * s2) / s1, m1 + (s1 - s2), w + 1).filter(Number.isInteger).slice(0, 2).map(f), `Ano: ${f(m1)} · ${f(s1)} = ${f(P2)}, ${f(P2)} : ${f(s2)} = ${f(w)}.`, "Kratší doba znamená víc pracovníků. Celá práce = počet · doba.");
    over = k;
  }
  u(id, kam, svit, zkus, kroky, over);
}
/** Měřítko mapy 1 : M, na mapě d cm, skutečnost v km. */
function meritko(id, d, M, svit, d2) {
  const cm = d * M, cm2 = d2 * M;
  const kam = "Měřítko 1 : … říká, kolikrát je skutečnost větší než mapa. Vynásob a centimetry převeď na kilometry (1 km = 100 000 cm).";
  const zkus = Z(`Na mapě 1 : ${f(M)} měří úsek ${f(d2)} cm. Kolik km je to ve skutečnosti?`, `${f(cm2 / 100000)} km`, spatne(cm2 / 100000, cm2 / 10000, cm2 / 1000000).slice(0, 2).map((x) => `${f(x)} km`), `Ano: ${f(d2)} · ${f(M)} = ${f(cm2)} cm = ${f(cm2 / 100000)} km.`, "1 km = 1 000 m = 100 000 cm. Hlídej počet nul.");
  const kroky = [`Skutečnost: ${f(d)} cm · ${f(M)} = ${f(cm)} cm.`, `${f(cm)} cm = ${f(cm / 100)} m.`, `${f(cm / 100)} m = ${f(cm / 100000)} km.`];
  u(id, kam, svit, zkus, kroky, cm / 100000);
}

// ═════ Procenta PRO_0xx ═════
for (const id of ["PRO_001", "PRO_002", "PRO_003", "PRO_004", "PRO_005", "PRO_006", "PRO_007", "PRO_008", "PRO_013", "PRO_014", "PRO_015", "PRO_033", "PRO_034", "PRO_040", "PRO_056", "PRO_058", "PRO_064", "t03_01", "t03_06"]) pZ(id);
pZ("PRO_045", { pTxt: "64 %", p: 64, Ztxt: "200", kam: "Ptá se na 64 % z 200 uchazečů. Procento je setina: najdi 1 % a vynásob." , svit: ["200 uchazečů", "64 %"] });
pZ("PRO_066", { pTxt: "80 %", p: 80, Ztxt: "25", kam: "Správně odpověděl na 80 % z 25 otázek. 80 % jsou čtyři pětiny celku.", svit: ["25 otázek", "80 %"] });
pZ("G06_43", { pTxt: "20 %", p: 20, Ztxt: "250 Kč", Z: 250, j: "Kč", kam: "20 % je pětina celku. Nebo spočítej 10 % (vyděl deseti) a zdvojnásob.", svit: ["250 Kč", "20 %"] });
pZ("t03_10", { pTxt: "3,5 ‰", p: 3.5, zn: "‰", Ztxt: "2 000 litrů", Z: 2000, j: "l", kam: "Promile (‰) je tisícina. Spočítej 1 ‰ z průtoku (vyděl tisícem) a vynásob 3,5.", svit: ["2 000 litrů", "3,5 ‰"] });

kP("PRO_009", 15, 50, ["15", "50"], 9, 45);
kP("PRO_010", 12, 60, ["12", "60"], 18, 40);
kP("PRO_011", 3, 4, ["3", "4"], 1, 4);
kP("PRO_012", 1, 8, ["1", "8"], 3, 8);
kP("PRO_035", 34, 40, ["34 bodů z 40"], 18, 20, { zq: "Žák dostal 18 bodů z 20. Kolik % úspěšnosti?" });
kP("PRO_042", 42, 60, ["42 bodů z 60"], 45, 50, { zq: "Výsledek testu: 45 bodů z 50. Kolik % úspěšnosti?" });
kP("PRO_050", 7, 20, ["7/20"], 3, 25, { zq: "Vyjádři jako procento: 3/25", kam: "Zlomek je podíl čitatele a jmenovatele. Vyděl je a vynásob stem (nebo rozšiř zlomek na jmenovatel 100)." });
kP("PRO_059", 7, 28, ["7 z 28"], 9, 60);
kP("PRO_062", 126, 150, ["150 studentů", "126"], 45, 60, { zq: "Z 60 studentů splnilo zkoušku 45. Kolik procent?" });
kP("PRO_070", 3, 12, ["3 kusy", "12 kusů"], 6, 30);
kP("t03_07", 36, 450, ["450 žáků", "36 žáků"], 30, 600, { zq: "Ve škole je 600 žáků, 30 z nich hraje šachy. Kolik procent?" });
kP("t03_09", 45, 180, ["45", "180"], 30, 150);
// opravit rozsvícení „3“ a „4“ u PRO_011 (překrývají se s ničím) – čísla v zadání stojí samostatně

zC("PRO_016", 25, 15, ["25 %", "15"], 25, 12);
zC("PRO_017", 10, 8, ["10 %", "8"], 10, 6);
zC("PRO_018", 30, 18, ["30 %", "18"], 20, 9);
zC("PRO_021", 60, 180, ["60 %", "180 dívek"], 40, 100, { zq: "40 % žáků školy jsou chlapci, to je 100 chlapců. Kolik žáků má škola?" });
zC("PRO_036", 80, 64, ["80 %", "64"], 40, 18);
zC("PRO_037", 60, 150, ["150 kusů", "60 %"], 75, 120, { zq: "Obchod prodal 120 kusů, což je 75 % skladu. Kolik kusů je na skladě?" });
zC("PRO_044", 45, 27, ["45 %", "27"], 35, 14);
zC("t03_03", 20, 14, ["20 %", "14"], 20, 9);

zmena("PRO_022", 800, 25, -1, "Sleva 25 % znamená, že zaplatíš jen 75 % ceny. Spočítej slevu v korunách a odečti ji.", ["800 Kč", "25 %"], ["Zboží za 600 Kč je se slevou 20 %. Kolik zaplatíš?", 600, 20]);
zmena("PRO_023", 350, 30, -1, "Ptá se na ušetřenou částku, tedy jen na slevu v korunách, ne na novou cenu.", ["350 Kč", "30 %"], ["Bunda stojí 900 Kč, sleva 20 %. Kolik ušetříš?", 900, 20], { rozdil: true });
zmena("PRO_026", 25000, 8, +1, "Zvýšení o 8 % znamená 108 % původního platu. Spočítej 8 % a přičti je.", ["25 000 Kč", "8 %"], ["Plat 20 000 Kč se zvýšil o 5 %. Jaký je nový plat?", 20000, 5], { nove: "Nový plat" });
zmena("PRO_027", 10000, 3, +1, "Za rok přibude úrok 3 % z vkladu. Ptá se, kolik dostaneš celkem, tedy vklad i úrok.", ["10 000 Kč", "3 %"], ["Vložíš 20 000 Kč na 2 % ročně na 1 rok. Kolik dostaneš?", 20000, 2], { nove: "Celkem dostaneš" });
zmena("PRO_028", 20000, 5, +1, "Úrok za rok je 5 % z půjčené částky. Ptá se jen na úrok, ne na celou částku.", ["20 000 Kč", "5 %"], ["Úvěr 30 000 Kč, 4 % ročně. Kolik zaplatíš úroků za rok?", 30000, 4], { rozdil: true, co: "Úrok" });
zmena("PRO_043", 450, 15, -1, "Ptá se na slevu v korunách, ne na novou cenu. Spočítej 15 % z původní ceny.", ["450 Kč", "15 %"], ["Původní cena 300 Kč, sleva 15 %. Jaká je sleva v korunách?", 300, 15], { rozdil: true, vysl: "67,50" });
zmena("PRO_052", 700, 30, +1, "Marže 30 % se přičítá k nákupní ceně: prodejní cena je 130 % nákupní.", ["30 %", "700 Kč"], ["Nákupní cena je 400 Kč, marže 25 %. Prodejní cena?", 400, 25], { nove: "Prodejní cena" });
zmena("SLD1_06", 280, 25, -1, "25 % je čtvrtina ceny. Spočítej slevu v korunách a odečti ji od ceny.", ["280 Kč", "25 %"], ["Mikina stojí 360 Kč, sleva 25 %. Kolik zaplatíme?", 360, 25]);
zmena("SLD1_07", 20000, 3, +1, "Úrok za rok jsou 3 % z uložené částky. Ptá se jen na úrok.", ["3 %", "20 000 Kč"], ["Na účet s úrokem 2 % ročně uložíš 15 000 Kč. Kolik korun úroku dostaneš za rok?", 15000, 2], { rozdil: true, co: "Úrok" });
zmena("SLD1_09", 400, 15, +1, "Zdražení o 15 % znamená 115 % původní ceny. Spočítej 15 % a přičti je.", ["400 Kč", "15 %"], ["Kniha stála 300 Kč a zdražila o 10 %. Kolik stojí nyní?", 300, 10]);
zmena("G06_44", 600, 10, -1, "10 % je desetina ceny. Spočítej ji a odečti od původní ceny.", ["600 Kč", "10 %"], ["Batoh stál 800 Kč a zlevnil o 10 %. Kolik stojí po slevě?", 800, 10]);
zmena("G06_45", 120, 25, +1, "25 % je čtvrtina ceny. Spočítej ji a přičti k původní ceně.", ["120 Kč", "25 %"], ["Lístek stál 160 Kč a zdražil o 25 %. Kolik stojí teď?", 160, 25]);
zmena("t03_04", 800, 25, -1, "Sleva 25 % znamená, že zaplatíš jen 75 % ceny. Spočítej slevu a odečti ji.", ["800 Kč", "25 %"], ["Bunda za 1 200 Kč je zlevněná o 25 %. Jaká je nová cena?", 1200, 25]);
zmena("t03_05", 25000, 8, +1, "Zvýšení o 8 % znamená 108 % původního platu. Spočítej 8 % a přičti je.", ["25 000 Kč", "8 %"], ["Plat 30 000 Kč se zvýší o 10 %. Jaký je nový plat?", 30000, 10], { nove: "Nový plat" });
zmena("t03_12", 1200, 21, +1, "DPH se přičítá k ceně bez daně: zaplatíš 121 % ceny.", ["1 200 Kč", "21 %"], ["Cena bez DPH je 500 Kč, DPH 21 %. Kolik zaplatíte?", 500, 21], { nove: "Cena s DPH" });

zpet("PRO_019", 320, 20, -1, ["20 %", "320 Kč"], ["Po slevě 25 % stojí zboží 450 Kč. Kolik stálo původně?", 450, 25]);
zpet("PRO_020", 575, 15, +1, ["15 %", "575 Kč"], ["Po zdražení o 20 % stojí produkt 360 Kč. Kolik stál dřív?", 360, 20]);
zpet("PRO_057", 19000, 5, -1, ["o 5 %", "19 000"], ["Počet obyvatel klesl o 10 % na 9 000. Jaký byl původní počet?", 9000, 10], { j: "obyvatel", co: "poklesu", kam: "19 000 obyvatel je stav po poklesu o 5 %, tedy jen 95 % původního počtu. Hledáš celých 100 %." });
zpet("PRO_069", 280, 40, +1, ["o 40 % vyšší", "280 Kč"], ["Prodejní cena je o 25 % vyšší než výrobní a činí 500 Kč. Jaká je výrobní cena?", 500, 25], { kam: "Prodejní cena 280 Kč je 140 % výrobní ceny. Hledáš výrobní cenu, tedy 100 %." });
zpet("t03_08", 350, 30, -1, ["30 %", "350 Kč"], ["Po slevě 20 % stojí zboží 240 Kč. Jaká byla původní cena?", 240, 20]);
zpet("t03_13", 2300, 15, +1, ["o 15 %", "2 300 Kč"], ["Cena po zdražení o 10 % je 1 100 Kč. Jaká byla původní cena?", 1100, 10]);

oKolik("PRO_024", 240, 180, ["240 Kč", "180 Kč"], 200, 170);
oKolik("PRO_025", 500, 600, ["500 Kč", "600 Kč"], 400, 500);
oKolik("PRO_032", 1200, 960, ["1 200 Kč", "960 Kč"], 800, 600);
oKolik("PRO_038", 60, 75, ["75", "60"], 40, 46, { zaklad: "čísla 60, se kterým porovnáváš", zq: "O kolik procent je 46 větší než 40?" });
oKolik("PRO_039", 100, 80, ["80", "100"], 50, 35, { zaklad: "čísla 100, se kterým porovnáváš", zq: "O kolik procent je 35 menší než 50?" });
oKolik("PRO_060", 40, 46, ["40 Kč", "46 Kč"], 30, 36, { zq: "Káva zdražila z 30 Kč na 36 Kč. O kolik procent?" });
oKolik("t03_15", 520, 494, ["520 žáků", "494"], 400, 360, { zq: "Škola měla loni 400 žáků, letos 360. O kolik procent klesl počet žáků?" });

// Procenta ručně
u("PRO_029", "Ptá se na chlapce, ne na dívky. Spočítej dívky a odečti je, nebo rovnou: chlapci tvoří zbytek do 100 %.", ["30 žáků", "40 % dívek"], Z("Ve třídě 20 žáků je 45 % dívek. Kolik je chlapců?", "11", ["9", "10"], "Ano: chlapci tvoří 55 %, 0,55 · 20 = 11.", "Spočítal jsi dívky. Chlapci jsou zbytek: 100 % − 45 % = 55 %."), ["Dívek je 40 % z 30: 0,4 · 30 = 12.", "Chlapci jsou zbytek: 30 − 12 = 18.", "Nebo rovnou: chlapci tvoří 100 % − 40 % = 60 % a 0,6 · 30 = 18."], 30 * 0.6);
u("PRO_030", "Ptá se na dospělé. Děti tvoří 35 %, dospělí zbytek do 100 %.", ["1200 obyvatel", "35 %"], Z("Obec má 800 obyvatel, 15 % jsou děti. Kolik je dospělých?", "680", ["120", "785"], "Ano: děti 0,15 · 800 = 120, dospělí 800 − 120 = 680.", "Spočítej děti a odečti je od všech obyvatel."), ["Děti: 35 % z 1 200 = 0,35 · 1 200 = 420.", "Dospělí jsou zbytek: 1 200 − 420 = 780.", "Kontrola: dospělí tvoří 65 % a 0,65 · 1 200 = 780."], 1200 * 0.65);
u("PRO_031", "Druhé procento se počítá z už zdražené ceny, ne z původní. Proto se změny nevyruší. Převeď je na násobení.", ["zdražilo o 10 %", "zlevnilo o 10 %"], Z("Zboží zdražilo o 20 %, pak zlevnilo o 20 %. Kolik procent původní ceny stojí?", "96 %", ["100 %", "104 %"], "Ano: 1,2 · 0,8 = 0,96, tedy 96 %.", "Zlevnění se počítá z vyšší ceny, proto ubere víc, než zdražení přidalo."), ["Zdražení o 10 % = násobení 1,10, zlevnění o 10 % = násobení 0,90.", "1,10 · 0,90 = 0,99, zboží stojí 99 % původní ceny.", "Výsledná změna je −1 % (zlevnilo o 1 %)."]);
u("PRO_041", "Druhé zdražení se počítá z už zdražené ceny. Převeď obě změny na násobení a vynásob je.", ["o 25 %", "o dalších 20 %"], Z("Cena vzrostla o 10 % a pak o dalších 10 %. Celkové navýšení?", "21 %", ["20 %", "11 %"], "Ano: 1,1 · 1,1 = 1,21.", "Procenta se nesčítají, změny se násobí: 1,1 · 1,1."), ["Zdražení o 25 % = násobení 1,25, o 20 % = násobení 1,20.", "1,25 · 1,20 = 1,50.", "Cena je 150 % původní, celkové navýšení je 50 % (ne 45 %)."], 50);
u("PRO_046", "Druhé zvýšení o 4 % se počítá z už zvýšeného platu, ne z 30 000 Kč.", ["30 000 Kč", "o 5 %", "o 4 %"], Z("Plat 20 000 Kč vzrostl o 10 %, pak o 5 %. Výsledný plat?", "23 100 Kč", ["23 000 Kč", "22 000 Kč"], "Ano: 20 000 · 1,1 = 22 000 a 22 000 · 1,05 = 23 100 Kč.", "Druhé zvýšení počítej z už zvýšeného platu."), ["Po prvním zvýšení: 30 000 · 1,05 = 31 500 Kč.", "Druhé zvýšení je 4 % z 31 500 Kč: 31 500 · 1,04.", "31 500 · 1,04 = 32 760 Kč."], 30000 * 1.05 * 1.04);
u("PRO_047", "Každý rok klesá cena o 10 % z ceny předchozího roku, ne z původní. Každý rok tedy násobíš 0,9.", ["o 10 %", "3 letech", "1 000 Kč"], Z("Cena 2 000 Kč klesá každý rok o 10 %. Kolik bude po 2 letech?", "1 620 Kč", ["1 600 Kč", "1 800 Kč"], "Ano: 2 000 · 0,9 = 1 800 a 1 800 · 0,9 = 1 620 Kč.", "Druhý rok se odečítá 10 % z už snížené ceny."), ["Po 1. roce: 1 000 · 0,9 = 900 Kč.", "Po 2. roce: 900 · 0,9 = 810 Kč.", "Po 3. roce: 810 · 0,9 = 729 Kč."], 1000 * 0.9 ** 3);
u("PRO_048", "Každý rok auto ztratí 15 % z hodnoty na začátku roku. Zbude 85 %, násob tedy 0,85.", ["300 000 Kč", "15 %", "2 letech"], Z("Auto za 200 000 Kč ztrácí každý rok 10 % hodnoty. Hodnota po 2 letech?", "162 000 Kč", ["160 000 Kč", "180 000 Kč"], "Ano: 200 000 · 0,9 · 0,9 = 162 000 Kč.", "Druhý rok ztratí 10 % z už nižší hodnoty."), ["Každý rok zůstane 100 % − 15 % = 85 % hodnoty.", "Po 1. roce: 300 000 · 0,85 = 255 000 Kč.", "Po 2. roce: 255 000 · 0,85 = 216 750 Kč."], 300000 * 0.85 ** 2);
u("PRO_049", "Rozdíl porovnávej s menším číslem 3/4, z toho se procenta počítají.", ["5/4", "3/4"], Z("O kolik procent je 3/2 větší než 1/2?", "200 %", ["100 %", "300 %"], "Ano: rozdíl 1, a 1 : 1/2 = 2, tedy 200 %.", "Rozdíl vyděl tím menším číslem a vynásob stem."), ["Rozdíl: 5/4 − 3/4 = 2/4 = 1/2.", "Porovnáme s menším číslem: (1/2) : (3/4) = 1/2 · 4/3 = 2/3.", "2/3 · 100 ≈ 66,7 %."], 66.7);
u("PRO_051", "Složené úročení: úrok se každý rok přičte a další rok se úročí i on. Každý rok násobíš 1,04.", ["50 000 Kč", "4 %", "3 letech"], Z("Vložíš 10 000 Kč na 10 % ročně. Kolik bude na účtu po 2 letech (složené úročení)?", "12 100 Kč", ["12 000 Kč", "11 000 Kč"], "Ano: 10 000 · 1,1 · 1,1 = 12 100 Kč.", "Druhý rok se úročí i úrok z prvního roku."), ["Po 1. roce: 50 000 · 1,04 = 52 000 Kč.", "Po 2. roce: 52 000 · 1,04 = 54 080 Kč.", "Po 3. roce: 54 080 · 1,04 = 56 243,20 Kč."], 50000 * 1.04 ** 3);
u("PRO_053", "Obě slevy převeď na násobení: po slevě 20 % zbude 0,8 ceny, po slevě 25 % zbude 0,75 z už zlevněné ceny.", ["20 % a 25 %", "360 Kč"], Z("Po dvou slevách 10 % a 50 % stojí zboží 90 Kč. Původní cena?", "200 Kč", ["144 Kč", "225 Kč"], "Ano: 0,9 · 0,5 = 0,45 a 90 : 0,45 = 200 Kč.", "Slevy se nesčítají. Zbylé části ceny vynásob (0,9 · 0,5) a cenou vyděl."), null, 360 / 0.6);
u("PRO_054", "Původní počet žáků označ x. Napiš, kolik bylo chlapců a co platí po příchodu 3 chlapců (přibudou i do celé třídy).", ["40 %", "3 noví chlapci", "polovinu"], Z("Ve třídě je x žáků, 40 % jsou chlapci. Kolik chlapců bude po příchodu 3 nových chlapců?", "0,4x + 3", ["0,4(x + 3)", "0,4x"], "Ano: k původním 0,4x chlapcům přibudou 3.", "Noví chlapci se přičtou k počtu chlapců; 40 % se počítá jen z původní třídy."), null, 15);
u("PRO_055", "Každý rok násobíš 1,06. Hledáš, kolikátá mocnina čísla 1,06 poprvé přesáhne 1,3 (13 000 : 10 000).", ["10 000 Kč", "6%", "13 000 Kč"], Z("Kolik bude 10 000 Kč s výnosem 6 % ročně po 2 letech?", "11 236 Kč", ["11 200 Kč", "11 000 Kč"], "Ano: 10 000 · 1,06 · 1,06 = 11 236 Kč.", "Výnos druhého roku se počítá i z výnosu prvního roku."), null, 5);
u("PRO_061", "Zlevnění o 20 % se počítá z už zdražené ceny, takže se změny nevyruší. Převeď je na násobení.", ["zdražilo o 20 %", "zlevnilo o 20 %"], Z("Zboží zdražilo o 50 % a pak zlevnilo o 50 %. Kolik procent původní ceny stojí?", "75 %", ["100 %", "50 %"], "Ano: 1,5 · 0,5 = 0,75.", "Zlevnění se počítá z vyšší ceny, proto ubere víc."), null, 96);
u("PRO_063", "Každá sleva se počítá z už zlevněné ceny. Spočítej, kolik procent ceny po všech slevách zbude.", ["10 %, 5 %, 2 %", "1 000 Kč"], Z("Dvě slevy 10 % a 10 % z ceny 1 000 Kč. Kolik zaplatíš?", "810 Kč", ["800 Kč", "900 Kč"], "Ano: 1 000 · 0,9 · 0,9 = 810 Kč.", "Druhá sleva je z už zlevněné ceny 900 Kč."), null, 1000 - 1000 * 0.9 * 0.95 * 0.98);
u("PRO_065", "Úrok 12 % je za celý rok. Půjčka trvá jen část roku, tak zjisti jakou.", ["5 000 Kč", "12 %", "6 měsíců"], Z("Půjčka 10 000 Kč na 6 % ročně na 3 měsíce. Kolik zaplatíš úroků?", "150 Kč", ["600 Kč", "300 Kč"], "Ano: roční úrok 600 Kč, 3 měsíce jsou čtvrtina roku: 150 Kč.", "Roční úrok vynásob částí roku (3 měsíce = 1/4 roku)."), ["Roční úrok: 12 % z 5 000 Kč = 0,12 · 5 000 = 600 Kč.", "6 měsíců je polovina roku.", "Úrok za půl roku: 600 : 2 = 300 Kč."], 5000 * 0.12 * 0.5);
u("PRO_067", "Nejdřív zjisti celé číslo (100 %) z toho, že 15 % je 12. Teprve z něj spočítej 40 %.", ["15 %", "je 12", "40 %"], Z("10 % čísla je 7. Jaké je 30 % tohoto čísla?", "21", ["70", "2,1"], "Ano: celé číslo je 70 a 30 % z něj je 21.", "Nejdřív celek (100 %), pak z něj nová procenta."), ["1 % čísla je 12 : 15 = 0,8.", "Celé číslo (100 %) je 100 · 0,8 = 80.", "40 % z 80 je 0,4 · 80 = 32."], (12 / 15) * 100 * 0.4);

// ═════ Pohyb ═════
sVT("SLO_001", "s", 160, 80, 2, ["2 hodiny", "80 km/h"], ["Autem jedeš 3 hodiny rychlostí 70 km/h. Jakou vzdálenost ujedeš?", 0, 70, 3]);
sVT("SLO_002", "v", 45, 15, 3, ["45 km", "3 hodiny"], ["Běžec uběhne 24 km za 2 hodiny. Jaká je jeho průměrná rychlost?", 24, 0, 2]);
sVT("SLO_003", "t", 120, 60, 2, ["120 km", "60 km/h"], ["Autem jedete 150 km rychlostí 50 km/h. Jak dlouho jedete?", 150, 50, 0]);
sVT("SLO_031", "s", 120, 40, 3, ["40 km/h", "3 hodiny"], ["Auto jede 50 km/h. Kolik urazí za 4 hodiny?", 0, 50, 4]);
sVT("SLO_051", "t", 90, 30, 3, ["30 km/h", "90 km"], ["Kočár jede 20 km/h. Za kolik hodin ujede 50 km?", 50, 20, 0]);
sVT("G06_49", "s", 54, 18, 3, ["3 hodiny", "18 km/h"], ["Cyklista jede 2 hodiny rychlostí 16 km/h. Kolik km ujede?", 0, 16, 2]);
sVT("G06_50", "t", 120, 60, 2, ["120 km", "60 km/h"], ["Vlak ujel 180 km rychlostí 60 km/h. Kolik hodin jel?", 180, 60, 0]);
sVT("G06_51", "v", 12, 6, 2, ["12 km", "2 hodiny"], ["Běžec uběhl 15 km za 3 hodiny. Jakou měl průměrnou rychlost?", 15, 0, 3]);
sVT("t08_01", "s", 45, 18, 2.5, ["18 km/h", "2,5 hodiny"], ["Cyklista jede rychlostí 20 km/h po dobu 1,5 hodiny. Jakou vzdálenost ujede?", 0, 20, 1.5]);
sVT("t08_02", "t", 120, 80, 1.5, ["120 km", "80 km/h"], ["Vzdálenost je 150 km, auto jede 60 km/h. Za jak dlouho dojede?", 150, 60, 0], { dovetek: "To je 1 h 30 min." });
sVT("t08_03", "v", 210, 60, 3.5, ["210 km", "3,5 hodiny"], ["Vlak ujel 175 km za 2,5 hodiny. Jaká je jeho průměrná rychlost?", 175, 0, 2.5]);
vstric("SLO_005", 15, 4, 6, true, ["15 km", "4 km/h a 6 km/h"], ["Dva pěší jdou proti sobě ze vzdálenosti 20 km rychlostmi 3 a 5 km/h. Za jak dlouho se setkají?", 20, 3, 5]);
vstric("SLO_066", 90, 25, 20, true, ["90 km", "25 a 20 km/h"], ["Dva cyklisté jedou proti sobě ze vzdálenosti 60 km rychlostmi 18 a 22 km/h. Za jak dlouho se setkají?", 60, 18, 22]);
vstric("t08_06", 24, 4, 2, true, ["24 km", "4 km/h", "2 km/h"], ["Dva chodci jdou proti sobě ze vzdálenosti 18 km rychlostmi 5 a 4 km/h. Za jak dlouho se setkají?", 18, 5, 4]);
vstric("SLO_057", 50, 5, 20, false, ["opačnými směry", "5 km/h", "20 km/h", "50 km"], ["Dva jdou opačnými směry rychlostmi 4 a 6 km/h. Za jak dlouho jsou 15 km od sebe?", 15, 4, 6]);
vstric("SLO_069", 300, 35, 25, false, ["opačných směrech", "35 a 25 km/h", "300 km"], ["Dvě lodě plují od sebe rychlostmi 30 a 20 km/h. Za jak dlouho jsou 200 km od sebe?", 200, 30, 20]);

u("SLO_004", "Druhý vlak vyjíždí o hodinu později, první má proto náskok. Druhý ho dohání rozdílem rychlostí.", ["8:00", "100 km/h", "9:00", "150 km/h"], Z("První vlak má náskok 60 km a jede 80 km/h, druhý 100 km/h za ním. Za kolik hodin ho dožene?", "3 h", ["0,75 h", "2 h"], "Ano: přibližuje se o 20 km/h, 60 : 20 = 3 h.", "Při dohánění se rychlosti odečítají: 100 − 80 = 20 km/h."), null, 11);
u("SLO_006", "Průměrná rychlost není průměr 80 a 120. Spočítej čas tam a čas zpět, pak celá dráha : celý čas.", ["200 km", "80 km/h", "120 km/h"], Z("Tam 60 km rychlostí 30 km/h, zpět rychlostí 60 km/h. Průměrná rychlost?", "40 km/h", ["45 km/h", "90 km/h"], "Ano: 2 h + 1 h = 3 h, 120 km : 3 h = 40 km/h.", "Spočítej oba časy; pomalejší úsek trvá déle, proto průměr není 45."), null, 96);
u("SLO_007", "Nejdřív převeď 45 minut na hodiny, pak zjisti rychlost (nebo kolik ujde za 15 minut).", ["3 km", "45 minut", "2 hodiny"], Z("Chodec ujde 2 km za 30 minut. Jak daleko ujde za 3 hodiny?", "12 km", ["6 km", "4 km"], "Ano: rychlost 4 km/h, za 3 h ujde 12 km.", "30 minut je půl hodiny, rychlost je tedy 2 · 2 = 4 km/h."), null, 8);
u("SLO_008", "Po proudu se rychlost lodi a proudu sčítá, proti proudu odečítá. Rozdíl obou rychlostí jsou dva proudy.", ["40 km/h", "24 km/h"], Z("Po proudu 30 km/h, proti proudu 20 km/h. Rychlost proudu?", "5 km/h", ["10 km/h", "25 km/h"], "Ano: rozdíl 10 km/h jsou dva proudy, jeden je 5 km/h.", "Rozdíl rychlostí je dvojnásobek proudu, ještě ho vyděl dvěma."), null, 8);
u("SLO_009", "Jedou proti sobě, přibližují se součtem rychlostí. Z času setkání pak spočítej, kolik ujel vlak A.", ["60 km/h", "90 km/h", "300 km"], Z("Vlaky 40 km/h a 60 km/h jedou proti sobě, vzdálenost 250 km. Za jak dlouho se setkají?", "2,5 h", ["12,5 h", "6,25 h"], "Ano: 250 : (40 + 60) = 2,5 h.", "Proti sobě se rychlosti sčítají: 40 + 60 = 100 km/h."), null, 2);
u("SLO_010", "Čas převeď na hodiny: 30 minut je půl hodiny. Pak dráha : čas.", ["42,2 km", "3h 30 min"], Z("Běžec uběhl 10 km za 1 h 15 min. Průměrná rychlost?", "8 km/h", ["8,7 km/h", "7,5 km/h"], "Ano: 1 h 15 min = 1,25 h a 10 : 1,25 = 8 km/h.", "15 minut je čtvrt hodiny: 1 h 15 min = 1,25 h, ne 1,15 h."), null, 42.2 / 3.5);
u("SLO_032", "Jedou proti sobě, přibližují se součtem rychlostí. Čas setkání přičti k 9:00; desetiny hodiny převeď na minuty.", ["180 km", "9:00", "90 km/h", "60 km/h"], Z("Města jsou 100 km od sebe. Auta vyjedou proti sobě v 8:00 rychlostmi 30 a 50 km/h. Kdy se setkají?", "9:15", ["9:25", "10:00"], "Ano: 100 : 80 = 1,25 h = 1 h 15 min, tedy v 9:15.", "1,25 h není 1 h 25 min: 0,25 h je čtvrt hodiny, 15 minut."), ["Přibližují se rychlostí 90 + 60 = 150 km/h.", "Setkají se za 180 : 150 = 1,2 h = 1 h 12 min (0,2 h = 12 min).", "9:00 + 1 h 12 min = 10:12."]);
u("SLO_037", "Rychlost je v kilometrech za hodinu, čas v minutách. Převeď 45 minut na část hodiny.", ["800 km/h", "45 minut"], Z("Letadlo letí 600 km/h. Kolik uletí za 20 minut?", "200 km", ["120 km", "300 km"], "Ano: 20 minut je třetina hodiny, 600 : 3 = 200 km.", "20 minut je 1/3 hodiny, ne 0,2 hodiny."), null, 600);
u("SLO_038", "2 h 30 min není 2,3 h. Převeď minuty na část hodiny a pak dráha : čas.", ["160 km", "2 h 30 min"], Z("Autobus ujel 90 km za 1 h 30 min. Průměrná rychlost?", "60 km/h", ["69,23 km/h", "90 km/h"], "Ano: 1 h 30 min = 1,5 h a 90 : 1,5 = 60 km/h.", "30 minut je půl hodiny: 1 h 30 min = 1,5 h."), ["30 minut je půl hodiny: 2 h 30 min = 2,5 h.", "Rychlost = dráha : čas = 160 : 2,5.", "160 : 2,5 = 64 km/h."], 160 / 2.5);
u("SLO_041", "Zjisti, jak dlouho cesta trvá (dráha : rychlost), převeď to na minuty a odečti od času příjezdu.", ["5 km daleko", "15 km/h", "9:55"], Z("Do školy je 3 km, jdeš 6 km/h a chceš tam být v 8:00. Kdy vyrazíš?", "7:30", ["7:50", "8:30"], "Ano: cesta trvá půl hodiny, 8:00 − 30 min = 7:30.", "Čas cesty odečti od času příjezdu, nepřičítej ho."), ["Cesta trvá 5 : 15 = 1/3 hodiny.", "1/3 hodiny je 60 : 3 = 20 minut.", "9:55 − 20 min = 9:35."]);
u("SLO_042", "Do 9:00 získají výletníci náskok. Auto je pak dohání rozdílem rychlostí. Výsledek převeď na minuty.", ["8:00", "rychlostí 6 km/h", "9:00", "66 km/h"], Z("Chodec má náskok 8 km a jde 4 km/h, auto ho dohání rychlostí 44 km/h. Za kolik minut ho dožene?", "12 min", ["10 min", "20 min"], "Ano: 8 : (44 − 4) = 0,2 h = 12 min.", "Při dohánění se rychlosti odečítají; 0,2 h je 12 minut."), null, 6);
u("SLO_048", "Průměrná rychlost není průměr 20 a 25. Spočítej čas každého kola, pak celá dráha : celý čas.", ["10 km", "20 km/h", "25 km/h"], Z("Okruh 12 km: 1. kolo 12 km/h, 2. kolo 24 km/h. Průměrná rychlost?", "16 km/h", ["18 km/h", "36 km/h"], "Ano: časy 1 h a 0,5 h, 24 km : 1,5 h = 16 km/h.", "Pomalejší kolo trvá déle, proto průměr není 18."), ["Čas 1. kola: 10 : 20 = 0,5 h, čas 2. kola: 10 : 25 = 0,4 h.", "Celkem 20 km za 0,9 h.", "Průměrná rychlost: 20 : 0,9 ≈ 22,2 km/h."], 22.2);
u("SLO_053", "Jedou proti sobě, přibližují se součtem rychlostí. Z času setkání spočítej, kolik ujel první vlak.", ["360 km", "80 a 100 km/h"], Z("Města jsou 200 km od sebe, vlaky jedou proti sobě 40 a 60 km/h. Kde se setkají od prvního města?", "80 km", ["100 km", "120 km"], "Ano: setkají se za 2 h, první ujede 40 · 2 = 80 km.", "Pomalejší vlak ujede méně, nesetkají se v polovině."), ["Přibližují se rychlostí 80 + 100 = 180 km/h.", "Setkají se za 360 : 180 = 2 h.", "První vlak ujede 80 · 2 = 160 km."], 160);
u("SLO_067", "Spočítej rychlost vlaku i autobusu (dráha : čas) a odečti je.", ["360 km za 3 h", "za 6 h"], Z("Auto ujede 240 km za 3 h, kolo za 10 h. O kolik km/h je auto rychlejší?", "56 km/h", ["80 km/h", "24 km/h"], "Ano: 80 − 24 = 56 km/h.", "Spočítej obě rychlosti a pak je odečti."), null, 60);
u("SLO_068", "Za 30 minut získá auto náskok. Motocykl ho dohání rozdílem rychlostí.", ["80 km/h", "o 30 min později", "120 km/h"], Z("Auto jede 60 km/h a má náskok 45 km. Motorka jede 90 km/h. Za jak dlouho ho dožene?", "1,5 h", ["0,5 h", "0,3 h"], "Ano: 45 : (90 − 60) = 1,5 h.", "Při dohánění se rychlosti odečítají: 90 − 60 = 30 km/h."), null, 1);
u("SLO2_04", "Měřítko je na obrázku. Vzdálenost z mapy převeď na skutečnou v km, pak čas = dráha : rychlost.", ["12 cm", "6 km/h"], Z("Chodec jde 4 km/h. Za kolik minut ujde 3 km?", "45 min", ["75 min", "12 min"], "Ano: 3 : 4 = 0,75 h = 45 minut.", "Dráhu vyděl rychlostí a hodiny převeď na minuty (· 60)."), null, 30);
u("SLO2_07", "Auto jede od 8:00 samo, motorka až od 8:30. Zjisti, kolik auto ujelo za půl hodiny; pak se vozidla sbližují součtem rychlostí.", ["8:00", "60 km/h", "8:30", "90 km/h", "270 km"], Z("Dvě auta jedou proti sobě rychlostmi 40 a 60 km/h, vzdálenost 150 km. Za jak dlouho se potkají?", "1,5 h", ["3,75 h", "7,5 h"], "Ano: 150 : 100 = 1,5 h.", "Proti sobě se rychlosti sčítají."), null, 10);
u("SLO2_08", "Zvol si délku trasy (třeba 360 km), spočítej čas na obou úsecích a pak celá dráha : celý čas. Průměr 90 a 120 nestačí.", ["první třetinu", "90 km/h", "dvě třetiny", "120 km/h"], Z("Auto jelo 1 hodinu rychlostí 60 km/h a 1 hodinu rychlostí 90 km/h. Průměrná rychlost?", "75 km/h", ["72 km/h", "150 km/h"], "Ano: 150 km za 2 h = 75 km/h.", "Celou dráhu vyděl celým časem."), null, 108);
u("SLO3_24", "Z Petrovy rychlosti zjisti, kolik mu po 30 minutách zbývalo. Jana měla stejný zbytek, takže víš, kolik ujela za 30 minut.", ["12kilometrové", "60 minut", "13,5kilometrovou", "po 30 minutách"], Z("Petr ujede 12 km za 60 minut. Kolik ujede za 20 minut?", "4 km", ["6 km", "3 km"], "Ano: 20 minut je třetina hodiny, 12 : 3 = 4 km.", "Stálá rychlost: za třetinu času ujede třetinu dráhy."), null, 54);
u("t08_09", "Za hodinu získá chodec náskok. Cyklista ho dohání rozdílem rychlostí.", ["8:00", "rychlostí 5 km/h", "O hodinu později", "15 km/h"], Z("Chodec má náskok 3 km a jde 4 km/h, cyklista jede 16 km/h. Za kolik minut ho dohoní?", "15 min", ["9 min", "45 min"], "Ano: 3 : (16 − 4) = 0,25 h = 15 minut.", "Při dohánění se rychlosti odečítají."), null, 9);
u("t08_11", "Jedou proti sobě, přibližují se součtem rychlostí. Z času setkání spočítej, kolik ujel vlak A.", ["80 km/h", "60 km/h", "350 km"], Z("Vlaky 50 a 70 km/h jedou proti sobě ze vzdálenosti 240 km. Za jak dlouho se setkají?", "2 h", ["12 h", "4,8 h"], "Ano: 240 : 120 = 2 h.", "Proti sobě se rychlosti sčítají."), null, 2.5);
u("t08_14", "Průměrná rychlost není průměr 60 a 90. Spočítej čas tam i zpět a pak celá dráha : celý čas.", ["60 km/h", "90 km/h", "180 km"], Z("Tam 120 km rychlostí 40 km/h, zpět 60 km/h. Průměrná rychlost?", "48 km/h", ["50 km/h", "100 km/h"], "Ano: 3 h + 2 h = 5 h, 240 : 5 = 48 km/h.", "Spočítej oba časy, pomalejší úsek trvá déle."), null, 72);
u("t08_16", "Vlak předjíždí chodce, takže vůči němu jede rozdílem rychlostí a musí ujet svou délku. Metry za sekundu převeď na km/h.", ["4 km/h", "200 m", "18 sekund"], Z("Kolik km/h je 10 m/s?", "36 km/h", ["10 km/h", "600 km/h"], "Ano: 10 m/s = 36 000 m za hodinu = 36 km/h.", "Hodina má 3 600 s: m/s vynásob 3,6."), null, 44);
u("t08_18", "Jdou opačnými směry, takže se vzdalují součtem rychlostí. Z času pak spočítej dráhu každého.", ["5 km/h", "3 km/h", "32 km"], Z("Dva jdou od sebe rychlostmi 4 a 6 km/h. Za jak dlouho jsou 25 km od sebe?", "2,5 h", ["12,5 h", "6,25 h"], "Ano: 25 : 10 = 2,5 h.", "Od sebe se vzdálenost zvětšuje součtem rychlostí."), null, 4);
u("t08_20", "Do 10:30 jede auto samo a získá náskok. Motocykl ho pak dohání rozdílem rychlostí.", ["9:00", "90 km/h", "10:30", "120 km/h"], Z("Auto má náskok 60 km a jede 80 km/h, motorka 100 km/h. Za kolik hodin ho dohoní?", "3 h", ["0,6 h", "0,75 h"], "Ano: 60 : (100 − 80) = 3 h.", "Při dohánění se rychlosti odečítají."), null, 15);
u("SLO_027", "Vlak přejede most, až z něj sjede i jeho konec: ujede délku mostu i svou. Rychlost převeď na metry za sekundu.", ["500 m", "100 m", "60 km/h"], Z("Vlak dlouhý 50 m přejíždí most 250 m rychlostí 36 km/h (10 m/s). Za kolik sekund ho přejede?", "30 s", ["25 s", "8,33 s"], "Ano: 300 m : 10 m/s = 30 s.", "Připočti i délku vlaku: 250 + 50 = 300 m."), ["Vlak musí ujet most i svou délku: 500 + 100 = 600 m.", "60 km/h = 60 000 m za 60 minut, tedy 1 000 m za minutu.", "600 m ujede za 0,6 minuty = 36 sekund."], 36);

// ═════ Společná práce, plnění a vyprazdňování ═════
u("SLO_011", "Celá zeď je jeden celek a staví se rovnoměrně, každý den stejný díl.", ["6 dní", "1 den"], Z("Kohoutek naplní nádrž za 5 hodin. Jakou část naplní za 2 hodiny?", "2/5", ["1/5", "5/2"], "Ano: za hodinu 1/5, za 2 hodiny 2/5.", "Za jednu hodinu je to 1/5 nádrže, za dvě hodiny dvakrát víc."), ["Celou zeď (1 celek) postaví za 6 dní.", "Každý den postaví stejný díl: 1 : 6.", "Za 1 den postaví 1/6 zdi."]);
u("SLO_012", "Neporovnávej časy, ale výkony: kolik práce udělá každý za hodinu. Výkony sečti.", ["4 h", "6 h"], Z("A zvládne práci za 3 h, B za 6 h. Jak dlouho ji zvládnou spolu?", "2 h", ["4,5 h", "9 h"], "Ano: 1/3 + 1/6 = 1/2 za hodinu, celá práce za 2 h.", "Časy se nesčítají ani neprůměrují. Sečti výkony 1/3 + 1/6."));
u("SLO_070", "Neporovnávej časy, ale výkony: kolik práce udělá každý za hodinu. Výkony sečti.", ["4 h", "6 h"], Z("Petr dodělá práci za 2 h, Pavel za 6 h. Za jak dlouho spolu?", "1,5 h", ["4 h", "8 h"], "Ano: 1/2 + 1/6 = 2/3 za hodinu, celá práce za 1,5 h.", "Sečti výkony 1/2 + 1/6 a celek (1) jimi vyděl."));
u("t08_05", "Neporovnávej časy, ale výkony: kolik práce udělá každý za hodinu. Výkony sečti.", ["6 hodin", "3 hodiny"], Z("Adam zvládne práci za 4 hodiny, Bořek za 12 hodin. Jak dlouho spolu?", "3 h", ["8 h", "16 h"], "Ano: 1/4 + 1/12 = 4/12 = 1/3 za hodinu, tedy 3 h.", "Časy se nesčítají ani neprůměrují. Sečti výkony 1/4 + 1/12."));
u("t08_12", "Neporovnávej časy, ale výkony: kolik nádrže vypumpuje každé čerpadlo za hodinu. Výkony sečti.", ["6 h", "4 h"], Z("Čerpadla vypumpují nádrž za 3 h a za 6 h. Jak dlouho spolu?", "2 h", ["4,5 h", "9 h"], "Ano: 1/3 + 1/6 = 1/2, tedy 2 h.", "Sečti výkony a celek jimi vyděl."));
u("SLO_013", "Kohoutek za hodinu přidá 1/3 nádrže, výpust ubere 1/5. Odečti a zjisti, kolik přibude za hodinu.", ["3 h", "5 h"], Z("Kohoutek plní nádrž za 2 h, výpust ji vyprazdňuje za 6 h. Za jak dlouho se naplní?", "3 h", ["4 h", "1,5 h"], "Ano: 1/2 − 1/6 = 1/3 za hodinu, tedy 3 h.", "Výpust práci ubírá, její výkon odečti."));
u("SLO_015", "Výkon B označ b, výkon A je pak 3b. Spolu za hodinu udělají 4b a za 3 hodiny celou práci.", ["3× rychleji", "3 hodiny"], Z("A pracuje 2× rychleji než B. Spolu dokončí práci za 2 hodiny. Za jak dlouho by ji dokončil B sám?", "6 h", ["4 h", "3 h"], "Ano: 3b = 1/2, b = 1/6, B sám za 6 h.", "Výkon B je b, A je 2b, spolu 3b za hodinu."));
u("SLO_028", "Zahradník udělá za hodinu 1/4 louky. Zjisti, kolik zbylo po první hodině a kolik z toho za další hodinu udělal pomocník.", ["4 hodiny", "Po 1 hodině", "za další hodinu"], Z("Zahradník pokosí louku za 6 hodin. Jakou část pokosí za 2 hodiny?", "1/3", ["1/2", "1/4"], "Ano: 2/6 = 1/3.", "Za hodinu 1/6 louky, za dvě hodiny 2/6."));
u("SLO_033", "Spočítej, jakou část bazénu napustí obě čerpadla za hodinu, a zjisti, kolikrát se vejde do 3/4.", ["6 h", "4 h", "3/4"], Z("Dvě čerpadla napustí bazén každé za 2 h. Za jak dlouho spolu napustí polovinu?", "0,5 h", ["1 h", "2 h"], "Ano: spolu za hodinu celý bazén, polovinu za půl hodiny.", "Spolu za hodinu 1/2 + 1/2 = 1 bazén."), ["Za hodinu: 1/6 + 1/4 = 2/12 + 3/12 = 5/12 bazénu.", "Na 3/4 bazénu: 3/4 : 5/12 = 3/4 · 12/5 = 9/5 h = 1,8 h.", "1,8 h = 1 h + 0,8 · 60 min = 1 h 48 min."]);
u("SLO_058", "Za den udělá stavitel 1/120 domu, oba spolu 1/80. Výkon pomocníka je rozdíl.", ["120 dní", "80 dní"], Z("Malíř vymaluje byt za 6 dní, s pomocníkem za 4 dny. Za kolik dní by to pomocník udělal sám?", "12 dní", ["2 dny", "10 dní"], "Ano: 1/4 − 1/6 = 1/12, tedy 12 dní.", "Odečti výkony, ne dny: 1/4 − 1/6."), ["Stavitel za den: 1/120 domu, oba spolu: 1/80 domu.", "Pomocník za den: 1/80 − 1/120 = 3/240 − 2/240 = 1/240 domu.", "Sám by dům postavil za 240 dní."], 240);
u("SLO_071", "Čerpadlo A za hodinu přidá 1/8 nádrže, B ubere 1/12. Odečti a zjisti, kolik přibude za hodinu.", ["8 h", "12 h"], Z("Kohoutek plní nádrž za 4 h, výpust ji vyprazdňuje za 6 h. Za jak dlouho se naplní?", "12 h", ["2 h", "10 h"], "Ano: 1/4 − 1/6 = 1/12, tedy 12 h.", "Výkon výpusti odečti od výkonu kohoutku."), ["Za hodinu přiteče 1/8 a odteče 1/12 nádrže.", "Za hodinu přibude 1/8 − 1/12 = 3/24 − 2/24 = 1/24 nádrže.", "Nádrž se naplní za 24 hodin."], 24);
u("SLO2_10", "Za hodinu spočítej, kolik přitečou obě trubky a kolik odteče. Přítoky sečti, odtok odečti.", ["6 hodin", "12 hodin", "8 hodin"], Z("Přítok naplní bazén za 3 h, odtok ho vypustí za 6 h. Oba otevřené, za jak dlouho se naplní?", "6 h", ["2 h", "9 h"], "Ano: 1/3 − 1/6 = 1/6, tedy 6 h.", "Odtok výkon ubírá, odečti ho."), null, 8);
u("SLO2_11", "Spočítej, jakou část zakázky udělají spolu za 5 dní. Zbytek dělá truhlář sám svým tempem.", ["12 dní", "20 dní", "5 dní"], Z("Truhlář udělá zakázku za 12 dní. Jakou část udělá za 3 dny?", "1/4", ["1/3", "1/9"], "Ano: 3/12 = 1/4.", "Za den 1/12, za 3 dny třikrát víc."), null, 4);
u("SLD3_09", "Za hodinu vyčerpají spolu 1/6 + 1/12 bazénu. Zjisti, kolik zbude po 2 hodinách; zbytek čerpá jen první čerpadlo.", ["6 hodin", "12 hodin", "2 hodiny"], Z("Čerpadla vyčerpají za hodinu 1/3 a 1/6 bazénu. Kolik vyčerpají spolu za hodinu?", "1/2", ["1/9", "2/9"], "Ano: 1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2.", "Zlomky převeď na společný jmenovatel a sečti."), null, 5);
u("SLD3_10", "A a B spolu za den udělají 1/12 + 1/6 práce. Zjisti, kolik zbylo po 3 dnech; tu část udělal C za 2 dny.", ["12 dní", "6 dní", "3 dny", "2 dny"], Z("C udělá 1/5 práce za 2 dny. Za kolik dní udělá celou práci?", "10 dní", ["2,5 dne", "7 dní"], "Ano: celá práce je 5 pětin, 5 · 2 = 10 dní.", "Pětina práce trvá 2 dny, celá práce pětkrát déle."), null, 8);
u("G06_53", "Celý plot natře za 8 hodin, každou hodinu stejný díl.", ["8 hodin", "2 hodiny"], Z("Petr natře plot za 6 hodin. Jakou část natře za 2 hodiny?", "1/3", ["1/4", "2/3"], "Ano: 2/6 = 1/3.", "Za hodinu 1/6 plotu, za dvě hodiny 2/6, zkrať."), ["Za 1 hodinu natře 1/8 plotu.", "Za 2 hodiny 2/8 plotu.", "Zkrátíme: 2/8 = 1/4."]);
u("G06_54", "Jeden trávník trvá 4 hodiny. Kolikrát se to vejde do 12 hodin?", ["4 hodiny", "12 hodin"], Z("Trávník posekají za 3 hodiny. Kolik trávníků posekají za 15 hodin?", "5", ["12", "45"], "Ano: 15 : 3 = 5.", "Celý čas vyděl časem na jeden trávník."), ["Jeden trávník trvá 4 hodiny.", "12 hodin je 12 : 4 = 3krát víc času.", "Posekají 3 trávníky."], 3);
u("G06_55", "Spočítej, jakou část bytu uklidí spolu za hodinu. Zbytek pak uklízí jen Filip svým tempem.", ["6 hodin", "3 hodiny", "Hodinu"], Z("Filip uklidí byt za 3 hodiny. Kolik hodin potřebuje na třetinu bytu?", "1 h", ["3 h", "9 h"], "Ano: třetina bytu trvá třetinu času, 1 hodinu.", "Za hodinu uklidí 1/3 bytu."), null, 1.5);
u("G06_56", "Zjisti, kolik nádrže napustí obě čerpadla za první hodinu. Zbytek pak napouští jen první čerpadlo.", ["6 hodin", "3 hodiny", "po 1 hodině"], Z("Čerpadlo napustí nádrž za 6 hodin. Za kolik hodin napustí polovinu?", "3 h", ["12 h", "2 h"], "Ano: polovina nádrže za polovinu času.", "Za hodinu 1/6 nádrže, polovina jsou 3/6."), null, 4);
u("t08_08", "Výkon je část nádrže za hodinu: první kohoutek 1/4, druhý 1/3. Doba 1,5 hodiny na poměr výkonů nemá vliv.", ["4 hodiny", "3 hodiny"], Z("Jeden kohoutek naplní nádrž za 2 h, druhý za 6 h. Poměr jejich výkonů?", "3 : 1", ["1 : 3", "2 : 6"], "Ano: 1/2 : 1/6 = 3 : 1.", "Rychlejší kohoutek má větší výkon: porovnej 1/2 a 1/6."), null, 3);
u("t08_15", "Spočítej, kolik díla udělá A za 4 hodiny. Zbytek udělá B za 8 hodin.", ["4 hodiny", "8 hodin", "12 hodin"], Z("A udělá dílo za 10 hodin. Kolik díla udělá za 2 hodiny?", "1/5", ["1/2", "2/5"], "Ano: 2/10 = 1/5.", "Za hodinu 1/10 díla, za 2 hodiny dvakrát víc."), null, 12);
u("t08_19", "Zjisti, kolik nádrže napustí A za první 2 hodiny. Zbytek pak plní obě pumpy spolu.", ["8 h", "12 h", "2 h sám"], Z("Pumpy plní nádrž za 6 h a za 12 h. Kolik nádrže napustí spolu za hodinu?", "1/4", ["1/18", "1/9"], "Ano: 2/12 + 1/12 = 3/12 = 1/4.", "Výkony 1/6 a 1/12 sečti přes společný jmenovatel."), null, 5.6);

// ═════ Úměra ═════
prima("SLD1_01", 3, 84, 5, "kg", "kg", "Kč", ["3 kg", "84 Kč", "5 kg"], ["2 kg hrušek stojí 70 Kč. Kolik stojí 3 kg?", 2, 70, 3]);
prima("SLD1_02", 100, 6, 250, "km", "km", "l", ["100 km", "6 litrů", "250 km"], ["Auto spotřebuje 5 l na 100 km. Kolik litrů na 400 km?", 100, 5, 400]);
prima("SLD1_04", 12, 300, 20, "sendvič", "sendvičů", "g", ["12 sendvičů", "300 g", "20 sendvičů"], ["Na 10 palačinek je potřeba 200 g mouky. Kolik na 15 palačinek?", 10, 200, 15]);
prima("G06_48", 3, 90, 5, "sešit", "sešitů", "Kč", ["Tři stejné sešity", "90 Kč", "5 takových sešitů"], ["4 sešity stojí 100 Kč. Kolik stojí 7 sešitů?", 4, 100, 7]);
prima("t01_06", 4, 60, 7, "hodinu", "hodin", "výrobků", ["4 hodiny", "60 výrobků", "7 hodin"], ["Za 3 hodiny vyrobí 45 výrobků. Kolik za 5 hodin?", 3, 45, 5]);
prima("t01_07", 4, 320, 6, "porci", "porcí", "g", ["4 porce", "320 g", "6 porcí"], ["Na 2 porce je potřeba 150 g rýže. Kolik na 5 porcí?", 2, 150, 5]);
prima("t01_13", 2, 80, 7.5, "hodinu", "hodiny", "ks", ["80 ks za 2 hodiny", "7,5 hodiny"], ["Stroj vyrobí 30 ks za 2 hodiny. Kolik za 5 hodin?", 2, 30, 5]);
prima("t08_07", 100, 7, 350, "km", "km", "l", ["7 l na 100 km", "350 km"], ["Auto spotřebuje 6 l na 100 km. Kolik na 250 km?", 100, 6, 250]);
neprima("SLD1_03", 4, 6, { n2: 8 }, "dělníků", "dny", "dělníkodnů", ["Čtyři dělníci", "6 dní", "osm"], ["3 dělníci to zvládnou za 8 dní. Za kolik dní 6 dělníků?", 3, 8, 6]);
neprima("SLD1_12", 2, 10, { n2: 1 }, "pracovníků", "dní", "dní práce", ["Dva stejně rychlí pracovníci", "10 dní", "jeden z nich sám"], ["Tři stejně rychlí pracovníci udělají práci za 4 dny. Za kolik dní ji udělá jeden?", 3, 4, 1]);
neprima("SLD1_14", 3, 4, { n2: 6 }, "kopáčů", "hodiny", "kopáčohodin", ["Tři stejně rychlí kopáči", "4 hodiny", "šest kopáčů"], ["2 kopáči vykopou jámu za 9 hodin. Za jak dlouho 3 kopáči?", 2, 9, 3]);
neprima("G06_52", 1, 6, { n2: 2 }, "malířů", "h", "hodin práce", ["Jeden malíř", "6 hodin", "dva stejně rychlí malíři"], ["Jeden malíř to zvládne za 8 hodin. Za kolik hodin 4 malíři?", 1, 8, 4]);
neprima("SLO_014", 5, 8, { n2: 4 }, "dělníků", "dní", "dělníkodnů", ["5 dělníků", "8 dní", "4 dělníci"], ["6 dělníků dokončí práci za 4 dny. Kolik dní potřebují 3 dělníci?", 6, 4, 3]);
neprima("t01_16", 6, 8, { n2: 4 }, "dělníků", "dní", "dělníkodnů", ["6 dělníků", "8 dní", "4 dělníci"], ["4 dělníci to zvládnou za 9 dní. Za kolik dní 6 dělníků?", 4, 9, 6]);
neprima("t08_04", 5, 12, { n2: 1 }, "dělníků", "dní", "dělníkodnů", ["5 dělníků", "12 dní", "1 dělník"], ["4 dělníci postaví zeď za 5 dní. Kolik dní potřebuje 1 dělník?", 4, 5, 1]);
neprima("t08_10", 1, 8, { t2: 2 }, "tkadlen", "dny", "dní práce", ["1 tkadlena", "8 dní", "2 dny"], ["Jeden zedník postaví zeď za 6 dní. Kolik zedníků ji postaví za 2 dny?", 1, 6, null, 2]);
neprima("SLO_043", 15, 10, { t2: 6 }, "dělníků", "dní", "dělníkodnů", ["10 dní", "15 dělníků", "6 dní"], ["8 dělníků postaví most za 6 dní. Kolik dělníků je třeba na 4 dny?", 8, 6, null, 4]);
neprima("SLD2_04", 15, 8, { t2: 5 }, "kopáčů", "dní", "kopáčodnů", ["Patnáct kopáčů", "8 dní", "5 dní"], ["12 kopáčů vykope příkop za 5 dní. Kolik kopáčů je třeba na 3 dny?", 12, 5, null, 3]);
u("SLD1_05", "Délka výletu se nemění. Zjisti ji (rychlost · čas) a vyděl novou rychlostí.", ["4 km/h", "3 hodiny", "6 km/h"], Z("Rychlostí 5 km/h trvá cesta 4 hodiny. Jak dlouho rychlostí 8 km/h?", "2,5 h", ["6,4 h", "1 h"], "Ano: cesta má 20 km, 20 : 8 = 2,5 h.", "Rychleji znamená kratší dobu: nejdřív délka cesty, pak : nová rychlost."), ["Délka výletu: 4 · 3 = 12 km.", "Rychlostí 6 km/h: 12 : 6.", "12 : 6 = 2 hodiny."], 2);
u("SLD1_08", "Nejdřív spočítej, kolik stojí tři sešity. Zbytek z 88 Kč připadá na dvě tužky.", ["3 sešity a 2 tužky", "88 Kč", "24 Kč"], Z("Za 2 sešity a 3 tužky zaplatíme 70 Kč, sešit stojí 20 Kč. Kolik stojí tužka?", "10 Kč", ["30 Kč", "15 Kč"], "Ano: tužky stojí 70 − 40 = 30 Kč, jedna 10 Kč.", "Od celkové ceny odečti sešity a zbytek vyděl počtem tužek."), ["Tři sešity: 3 · 24 = 72 Kč.", "Na dvě tužky zbývá 88 − 72 = 16 Kč.", "Jedna tužka: 16 : 2 = 8 Kč."], 8);
u("SLD1_10", "Zjisti, kolik ušetří za jeden měsíc (třetina kapesného), a vynásob počtem měsíců v roce.", ["1 500 Kč", "třetinu", "za rok"], Z("Kapesné je 800 Kč měsíčně a čtvrtinu z něj šetří. Kolik ušetří za rok?", "2 400 Kč", ["200 Kč", "3 200 Kč"], "Ano: měsíčně 200 Kč, za rok 12 · 200 = 2 400 Kč.", "Nejdřív úspora za měsíc, pak · 12."), ["Za měsíc ušetří 1 500 : 3 = 500 Kč.", "Rok má 12 měsíců.", "Za rok ušetří 12 · 500 = 6 000 Kč."], 6000);
u("SLD1_11", "Zjisti, kolikrát se doba jednoho pokoje vejde do 18 hodin.", ["6 hodin", "18 hodin"], Z("Malíř vymaluje pokoj za 4 hodiny. Kolik pokojů za 20 hodin?", "5", ["16", "80"], "Ano: 20 : 4 = 5.", "Celý čas vyděl časem na jeden pokoj."), ["Jeden pokoj trvá 6 hodin.", "Za 18 hodin: 18 : 6.", "18 : 6 = 3 pokoje."], 3);
u("SLD1_13", "Každou minutu naplní stejný díl vany. Celá vana trvá 12 minut.", ["12 minut", "3 minuty"], Z("Kohoutek naplní vanu za 10 minut. Jakou část naplní za 4 minuty?", "2/5", ["1/4", "5/2"], "Ano: 4/10 = 2/5.", "Za minutu 1/10 vany, za 4 minuty 4/10, zkrať."), ["Za 1 minutu naplní 1/12 vany.", "Za 3 minuty naplní 3krát víc: 3/12 vany.", "3/12 = 1/4 vany."]);
u("SLD2_01", "Z tabulky zjisti cenu jednoho sešitu (cena : počet sešitů) a vynásob dvanácti.", ["12 sešitů"], Z("5 sešitů stojí 45 Kč. Kolik stojí 8 sešitů?", "72 Kč", ["48 Kč", "81 Kč"], "Ano: jeden sešit 9 Kč, 8 · 9 = 72 Kč.", "Nejdřív cena jednoho sešitu, pak · počet."), ["Z tabulky: 5 sešitů stojí 40 Kč.", "Jeden sešit: 40 : 5 = 8 Kč.", "12 sešitů: 12 · 8 = 96 Kč."], 96);
u("SLD2_02", "Celá práce je 6 · 10 hodin čerpadla. Odečti, co se udělalo za první 4 hodiny, a zbytek rozděl mezi zbylá čerpadla.", ["Šest čerpadel", "10 hodin", "Po 4 hodinách", "dvě čerpadla"], Z("4 čerpadla vyčerpají nádrž za 6 hodin. Za kolik hodin ji vyčerpají 3 čerpadla?", "8 h", ["7 h", "4,5 h"], "Ano: 4 · 6 = 24 hodin čerpadla, 24 : 3 = 8 h.", "Méně čerpadel znamená delší dobu (nepřímá úměra)."), ["Celá práce: 6 · 10 = 60 hodin čerpadla.", "Za 4 hodiny se udělalo 6 · 4 = 24, zbývá 60 − 24 = 36.", "Čtyři čerpadla: 36 : 4 = 9 hodin."], 9);
u("SLD2_03", "Nejdřív převeď kilogramy na dekagramy (1 kg = 100 dkg). Pak přímá úměra.", ["75 dkg", "30 koláčů", "2 kg"], Z("Z 50 dkg mouky je 20 koláčů. Kolik koláčů je z 1 kg mouky?", "40", ["70", "100"], "Ano: 1 kg = 100 dkg, dvakrát víc mouky, dvakrát víc koláčů.", "Převeď kg na dkg: 1 kg = 100 dkg."), ["2 kg = 200 dkg.", "Z 1 dkg je 30 : 75 = 0,4 koláče.", "Z 200 dkg: 200 · 0,4 = 80 koláčů."], 80);
u("SLD3_01", "Zásoba = počet turistů · počet dní. Odečti, co spotřebovali za 3 dny, a zbytek rozděl mezi všechny turisty.", ["12 turistů", "15 dní", "Po 3 dnech", "dalších 6 turistů"], Z("Zásoba vystačí 10 lidem na 6 dní. Na kolik dní vystačí 15 lidem?", "4 dny", ["9 dní", "1 den"], "Ano: 10 · 6 = 60, 60 : 15 = 4 dny.", "Víc lidí, méně dní (nepřímá úměra)."), ["Celá zásoba: 12 · 15 = 180 turistodnů.", "Za 3 dny spotřebovali 12 · 3 = 36, zbývá 180 − 36 = 144.", "Turistů je teď 18: 144 : 18 = 8 dní."], 8);
u("SLD3_02", "Zjisti, kolik housek upeče jeden pekař za jednu hodinu. Pak vynásob počtem pekařů i hodin.", ["Osm pekařů", "6 hodin", "480 housek", "pět pekařů", "8 hodin"], Z("4 pekaři upečou za 5 hodin 200 housek. Kolik upeče 1 pekař za 1 hodinu?", "10", ["40", "50"], "Ano: 200 : (4 · 5) = 10.", "Vyděl počtem pekařů i počtem hodin."), ["Jeden pekař za hodinu: 480 : (8 · 6) = 480 : 48 = 10 housek.", "Pět pekařů za 8 hodin odpracuje 5 · 8 = 40 pekařohodin.", "40 · 10 = 400 housek. Správně je D)."], 400);
u("SLD3_03", "Dráha se nemění. Spočítej ji, pak novou dobu jízdy a porovnej ji s původními 3 hodinami.", ["80 km/h", "3 hodiny", "100 km/h"], Z("Cesta trvá 2 hodiny při 60 km/h. Jak dlouho trvá při 80 km/h?", "1,5 h", ["2,67 h", "1 h"], "Ano: 120 km : 80 = 1,5 h.", "Rychleji znamená kratší dobu: délka cesty : nová rychlost."), null, 20);
u("SLD3_04", "Počet strojů · počet hodin je stálý (nepřímá úměra). Spočítej ho z tabulky a vyděl čtyřmi.", ["Čtyři stroje", "16 hodin"], Z("Tři stroje to zvládnou za 20 hodin. Za kolik hodin dva stroje?", "30 h", ["13,33 h", "19 h"], "Ano: 3 · 20 = 60, 60 : 2 = 30 h.", "Méně strojů znamená delší dobu."), ["Z tabulky: 3 stroje · 20 hodin = 60 strojohodin (stejně v ostatních sloupcích).", "Čtyři stroje: 60 : 4 = 15 hodin.", "15 hodin není 16 hodin, tvrzení je nepravdivé — Ne."]);
u("SLD3_05", "Počet strojů · počet hodin je stálý (nepřímá úměra). Spočítej ho z tabulky a vyděl osmi.", ["Osm strojů", "7,5 hodiny"], Z("Tři stroje to zvládnou za 20 hodin. Za kolik hodin pět strojů?", "12 h", ["15 h", "33,33 h"], "Ano: 60 : 5 = 12 h.", "Víc strojů znamená kratší dobu: 60 : počet strojů."), ["Z tabulky: 3 · 20 = 60 strojohodin.", "Osm strojů: 60 : 8 = 7,5 hodiny.", "Souhlasí s tvrzením — Ano."]);
u("SLD3_06", "Víc strojů práci zrychlí. Co se stane s dobou, když je strojů dvakrát víc?", ["dvojnásobném počtu strojů"], Z("Dva stroje to zvládnou za 12 hodin. Kolik hodin potřebují čtyři stroje?", "6 h", ["24 h", "12 h"], "Ano: dvakrát víc strojů, poloviční doba.", "Nepřímá úměra: dvakrát víc strojů, poloviční čas."), ["Počet strojů · doba = 60 je stálé, jde o nepřímou úměru.", "Např. 3 stroje 20 h, 6 strojů 10 h: dvakrát víc strojů, poloviční doba.", "Doba se zkrátí na polovinu, nezdvojnásobí se — Ne."]);
u("SLD3_07", "První hodina stojí 120 Kč, zbylé hodiny (je jich x − 1) po 80 Kč. Zapiš to a roznásob.", ["první hodina stojí 120 Kč", "každá další hodina 80 Kč"], Z("První hodina stojí 100 Kč, každá další 50 Kč. Kolik stojí půjčení na 4 hodiny?", "250 Kč", ["300 Kč", "200 Kč"], "Ano: 100 + 3 · 50 = 250 Kč.", "Další hodiny jsou jen 3, první se platí zvlášť."), ["První hodina 120 Kč, dalších x − 1 hodin po 80 Kč.", "Cena: 120 + 80 · (x − 1) = 120 + 80x − 80.", "Výsledek 80x + 40. Správně je B)."]);
u("SLD3_08", "Cena za n hodin je 80n + 40. Zapiš cenu pro Evu (x hodin) a pro Janu (x + 2 hodin) a obě sečti.", ["x + 2 hodin", "1 360 Kč"], Z("Cena za n hodin je 80n + 40 Kč. Kolik stojí 5 hodin?", "440 Kč", ["400 Kč", "600 Kč"], "Ano: 80 · 5 + 40 = 440 Kč.", "Za n dosaď 5 a nezapomeň přičíst 40."), null, 7);
u("SLO_039", "Zjisti, kolik kusů vyrobí jeden stroj za jednu hodinu. Pak spočítej, kolik strojů je třeba.", ["3 stroje", "300 ks za 5 hodin", "400 ks za 4 hodiny"], Z("2 stroje vyrobí 120 ks za 3 hodiny. Kolik kusů vyrobí 1 stroj za 1 hodinu?", "20", ["60", "40"], "Ano: 120 : (2 · 3) = 20.", "Vyděl počtem strojů i počtem hodin."), ["Jeden stroj za hodinu: 300 : (3 · 5) = 20 ks.", "Na 400 ks za 4 hodiny je potřeba 400 : 4 = 100 ks za hodinu.", "100 : 20 = 5 strojů."], 5);
u("SLO_049", "Spočítej, kolik hodin odpracují všichni dohromady, a vynásob hodinovou mzdou.", ["6 lidí", "8 hodin", "250 Kč/h"], Z("4 lidé pracují 5 hodin za 200 Kč/h. Celkové náklady?", "4 000 Kč", ["1 800 Kč", "2 000 Kč"], "Ano: 4 · 5 = 20 hodin, 20 · 200 = 4 000 Kč.", "Nejdřív hodiny všech dohromady (lidé · hodiny), pak · mzda."), null, 12000);
u("SLO_052", "Za každou hodinu přibude stejný počet kusů. Kolik hodin pracuje?", ["15 kusů za hodinu", "4 hodiny"], Z("Pekař upeče 12 rohlíků za minutu. Kolik za 7 minut?", "84", ["19", "70"], "Ano: 12 · 7 = 84.", "Počet za minutu vynásob počtem minut."), ["Za 1 hodinu udělá 15 kusů.", "Za 4 hodiny udělá 4krát víc: 4 · 15.", "4 · 15 = 60 kusů."], 60);
u("SLO2_13", "Zásoba je stálá: počet koní · počet dní. Odečti, co spotřebovali za prvních 8 dní.", ["6 koní", "Po 8 dnech", "2 koně"], Z("Zásoba vystačí 5 koním na 12 dní. Na kolik dní vystačí 3 koním?", "20 dní", ["10 dní", "7,2 dne"], "Ano: 5 · 12 = 60, 60 : 3 = 20 dní.", "Méně koní, víc dní (nepřímá úměra)."), null, 18);
u("SLO2_14", "Zjisti, kolik chleba sní jedno dítě za jeden den. Pak vynásob počtem dětí i dní.", ["15 dětí", "3 dny", "45 kg", "20 dětí", "6 dní"], Z("10 dětí sní za 2 dny 20 kg chleba. Kolik sní 5 dětí za 4 dny?", "20 kg", ["10 kg", "40 kg"], "Ano: dítě za den 1 kg, 5 · 4 · 1 = 20 kg.", "Spotřeba roste s počtem dětí i dní."), null, 120);
u("SLO2_15", "Víc dělníků znamená méně dní (nepřímá úměra). Celá práce je počet dělníků · počet dní.", ["Deset dělníků", "12 dní", "o 4 dny dříve"], Z("6 dělníků to zvládne za 10 dní. Kolik dělníků je třeba na 5 dní?", "12", ["11", "3"], "Ano: 6 · 10 = 60, 60 : 5 = 12.", "Neodečítej ani nepřičítej dny, počítej přes celou práci."), null, 15);
u("t08_13", "Zásoba = počet vojáků · počet dní. Nemění se, jen se rozdělí mezi víc vojáků.", ["12 vojákům", "30 dní", "6 nových vojáků"], Z("Zásoba vystačí 8 lidem na 9 dní. Na kolik dní vystačí 12 lidem?", "6 dní", ["13,5 dne", "5 dní"], "Ano: 8 · 9 = 72, 72 : 12 = 6 dní.", "Víc lidí, méně dní."), null, 20);
u("t08_17", "Spasení louky = počet krav · počet dní (stejné pro obě stáda). Rozděl ho na 6 dní.", ["10 krav", "12 dní", "6 dní"], Z("Louku spase 8 ovcí za 6 dní. Kolik ovcí ji spase za 4 dny?", "12", ["10", "3"], "Ano: 8 · 6 = 48, 48 : 4 = 12.", "Kratší doba, víc zvířat."), null, 20);

// ═════ Poměr a měřítko ═════
meritko("GEO_058", 3, 50000, ["1:50 000", "3 cm"], 4);
meritko("SLD1_16", 6, 50000, ["1 : 50 000", "6 cm"], 8);
meritko("G06_46", 4, 50000, ["1 : 50 000", "4 cm"], 6);
meritko("t01_03", 6, 50000, ["1 : 50 000", "6 cm"], 5);
u("SLD1_15", "Sečti díly poměru, zjisti hmotnost jednoho dílu. Štěrk tvoří 3 díly.", ["2 : 3", "20 kg"], Z("Písek a štěrk jsou v poměru 1 : 4. Kolik kg štěrku je ve 30 kg směsi?", "24 kg", ["7,5 kg", "6 kg"], "Ano: 5 dílů, díl 6 kg, štěrk 4 · 6 = 24 kg.", "Dílů je 1 + 4 = 5, ne 4."), ["Směs má 2 + 3 = 5 dílů.", "Jeden díl váží 20 : 5 = 4 kg.", "Štěrk tvoří 3 díly: 3 · 4 = 12 kg."], 12);
u("SLD1_17", "Chlapci jsou 3 díly. Z jejich počtu zjisti, kolik žáků je jeden díl.", ["3 : 2", "Chlapců je 15"], Z("Poměr chlapců a dívek je 4 : 5, chlapců je 12. Kolik je dívek?", "15", ["13", "9,6"], "Ano: díl je 3 žáci, dívek 5 · 3 = 15.", "Jeden díl = počet chlapců : jejich díly."), ["Chlapci tvoří 3 díly, to je 15 žáků.", "Jeden díl: 15 : 3 = 5 žáků.", "Dívky tvoří 2 díly: 2 · 5 = 10."], 10);
u("SLD1_18", "4 cm na plánu odpovídají 12 km. Na 1 cm připadá čtvrtina.", ["12 km", "4 cm"], Z("Na plánu odpovídá 20 km úsečce 5 cm. Kolik km je 1 cm?", "4 km", ["100 km", "15 km"], "Ano: 20 : 5 = 4 km.", "Skutečnou vzdálenost vyděl počtem centimetrů."), ["4 cm na plánu odpovídají 12 km ve skutečnosti.", "1 cm je čtyřikrát méně: 12 : 4.", "12 : 4 = 3 km."], 3);
u("G06_47", "Sečti díly poměru, zjisti, kolik je jeden díl. Menší část má 2 díly.", ["60 jablek", "2 : 3"], Z("Rozděl 40 jablek v poměru 3 : 5. Kolik bude v menší části?", "15", ["25", "24"], "Ano: 8 dílů, díl 5, menší část 3 · 5 = 15.", "Dílů je 3 + 5 = 8."), ["Celkem je 2 + 3 = 5 dílů.", "Jeden díl: 60 : 5 = 12 jablek.", "Menší část má 2 díly: 2 · 12 = 24 jablek."], 24);
u("SLO_079", "Sečti díly poměru, zjisti, kolik je jeden díl, a vynásob jím každé číslo poměru.", ["2:3:5", "součet 80"], Z("Rozděl 60 v poměru 1 : 2 : 3.", "10, 20, 30", ["20, 20, 20", "6, 12, 18"], "Ano: 6 dílů, díl 10.", "Dílů je 1 + 2 + 3 = 6."), ["Dílů je 2 + 3 + 5 = 10.", "Jeden díl: 80 : 10 = 8.", "Čísla: 2 · 8 = 16, 3 · 8 = 24, 5 · 8 = 40."], 16);
u("GEO_053", "Při zvětšení se obě strany násobí stejným číslem. Zjisti ho z kratší strany.", ["10×15 cm", "25 cm"], Z("Fotka 9×12 cm se zvětší, kratší strana bude 18 cm. Jak dlouhá bude delší strana?", "24 cm", ["21 cm", "27 cm"], "Ano: zvětšení 2krát, 12 · 2 = 24 cm.", "Strany se násobí, nepřičítá se k nim stejné číslo."), ["Kratší strana 10 cm se zvětší na 25 cm.", "Zvětšení: 25 : 10 = 2,5krát.", "Delší strana: 15 · 2,5 = 37,5 cm."], 37.5);
u("t01_01", "Sečti díly poměru, zjisti, kolik je jeden díl, a vynásob jím obě čísla poměru.", ["90", "2 : 3"], Z("Rozděl číslo 40 v poměru 1 : 3.", "10 a 30", ["20 a 20", "13,3 a 26,7"], "Ano: 4 díly, díl 10.", "Dílů je 1 + 3 = 4."));
u("t01_02", "Celkem jsou 1 + 3 díly. Jan dostane 3 díly.", ["120 Kč", "1 : 3"], Z("Dva si rozdělí 100 Kč v poměru 2 : 3. Kolik dostane druhý?", "60 Kč", ["40 Kč", "75 Kč"], "Ano: 5 dílů po 20 Kč, druhý 3 · 20 = 60 Kč.", "Dílů je 2 + 3 = 5."));
u("t01_04", "Skutečnou délku převeď na centimetry a vyděl číslem z měřítka.", ["12 km", "1 : 200 000"], Z("Silnice měří 5 km. Jak dlouhá je na mapě 1 : 100 000?", "5 cm", ["50 cm", "0,5 cm"], "Ano: 500 000 cm : 100 000 = 5 cm.", "1 km = 100 000 cm, pak vyděl měřítkem."), ["12 km = 12 000 m = 1 200 000 cm.", "Na mapě je to 200 000krát kratší: 1 200 000 : 200 000.", "1 200 000 : 200 000 = 6 cm."], 6);
u("t01_05", "Najdi největší číslo, kterým jdou vydělit obě čísla, a obě jím vyděl.", ["36 : 48"], Z("Zjednoduš poměr 24 : 36.", "2 : 3", ["4 : 6", "3 : 4"], "Ano: obě čísla vydělíme 12.", "Děl největším společným dělitelem, ať už nejde dál krátit."));
u("t01_08", "Dívky napiš první (15 : 12) a oba členy vyděl jejich největším společným dělitelem.", ["15 dívek", "12 chlapců"], Z("Ve třídě je 12 dívek a 18 chlapců. Poměr dívek k chlapcům v základním tvaru?", "2 : 3", ["3 : 2", "12 : 18"], "Ano: 12 : 18, vyděleno šesti, je 2 : 3.", "Pořadí je dívky : chlapci a krať, dokud to jde."));
u("t01_09", "Každý rozměr vynásob 50 a centimetry převeď na metry.", ["1 : 50", "6 cm × 4 cm"], Z("Plán v měřítku 1 : 100, stůl na plánu měří 2 cm. Skutečná délka?", "2 m", ["20 m", "0,2 m"], "Ano: 2 · 100 = 200 cm = 2 m.", "Vynásob měřítkem a převeď cm na m (: 100)."), ["Délka: 6 · 50 = 300 cm.", "Šířka: 4 · 50 = 200 cm.", "300 cm = 3 m a 200 cm = 2 m, pokoj má 3 m × 2 m."], 3);
u("t01_10", "Sečti díly poměru, zjisti objem jednoho dílu. Líh tvoří 3 díly.", ["7 : 3", "20 litrech"], Z("Šťáva a voda jsou v poměru 1 : 4, celkem 10 l. Kolik je šťávy?", "2 l", ["2,5 l", "8 l"], "Ano: 5 dílů po 2 l, šťáva 1 díl.", "Dílů je 1 + 4 = 5."));
u("t01_11", "Sečti všechny díly, zjisti hodnotu jednoho dílu a vynásob jí každé číslo poměru.", ["360 Kč", "2 : 3 : 4"], Z("Rozděl 120 Kč v poměru 1 : 2 : 3.", "20, 40, 60 Kč", ["40, 40, 40 Kč", "10, 20, 30 Kč"], "Ano: 6 dílů po 20 Kč.", "Dílů je 1 + 2 + 3 = 6."));
u("t01_12", "Vzdálenost z mapy převeď na skutečnou v km, pak čas = dráha : rychlost a převeď na minuty.", ["1 : 25 000", "8,4 cm", "5 km/h"], Z("Turista jde 4 km/h. Za kolik minut ujde 2 km?", "30 min", ["8 min", "50 min"], "Ano: 2 : 4 = 0,5 h = 30 minut.", "Hodiny převeď na minuty (· 60)."));
u("t01_14", "Z obvodu zjisti součet délky a šířky (polovina obvodu). Ten rozděl v poměru 5 : 3.", ["5 : 3", "80 cm"], Z("Poměr stran obdélníku je 1 : 2, obvod 30 cm. Kratší strana?", "5 cm", ["10 cm", "7,5 cm"], "Ano: a + b = 15, 3 díly po 5 cm.", "Obvod jsou dvě délky a dvě šířky; nejdřív ho vyděl dvěma."));
u("t01_15", "Výšku budovy převeď na centimetry a zjisti, kolikrát je větší než na fotografii.", ["45 m", "9 cm"], Z("Strom vysoký 10 m je na fotce 4 cm. V jakém měřítku je fotka?", "1 : 250", ["1 : 25", "1 : 2,5"], "Ano: 1 000 cm : 4 = 250.", "Obě délky musí být ve stejných jednotkách (cm)."), ["45 m = 4 500 cm.", "Skutečnost je 4 500 : 9 = 500krát větší.", "Měřítko je 1 : 500."]);
u("t01_17", "Spočítej čistou látku v každém roztoku (objem · koncentrace) a vyděl ji celkovým objemem.", ["3 litry s 20% koncentrací", "7 litrů s 60% koncentrací"], Z("Smíchá se 1 l 10% a 3 l 50% roztoku. Výsledná koncentrace?", "40 %", ["30 %", "60 %"], "Ano: 0,1 + 1,5 = 1,6 l látky ve 4 l, to je 40 %.", "Neprůměruj procenta, každý roztok má jiný objem."));
u("t01_18", "Spočítej hodnotu jednoho dílu. Rozdíl Pavla a Simony je 7 − 3 dílů.", ["3 : 5 : 7", "180 000 Kč"], Z("Zisk 60 000 Kč se dělí v poměru 1 : 2 : 3. O kolik dostane třetí víc než první?", "20 000 Kč", ["30 000 Kč", "10 000 Kč"], "Ano: díl 10 000 Kč, rozdíl 2 díly.", "Rozdíl je (3 − 1) dílů."));
u("t01_19", "Nejdřív převeď oba rozměry na skutečné metry, teprve pak spočítej obsah.", ["1 : 500", "6 cm × 4 cm"], Z("Na plánu 1 : 100 má čtverec stranu 3 cm. Jaký je skutečný obsah?", "9 m²", ["3 m²", "900 m²"], "Ano: strana 3 m, obsah 9 m².", "Nejdřív strany na metry, pak násob."));
u("t01_20", "Věky zapiš jako 7k a 2k. Za 6 let přibude 6 oběma a poměr bude 8 : 3.", ["7 : 2", "Za 6 let", "8 : 3"], Z("Otec a syn mají věky v poměru 7 : 2 a jeden díl je 5 let. Kolik je otci?", "35", ["14", "10"], "Ano: 7 · 5 = 35.", "Otec má 7 dílů."));
u("SLO2_06", "Nejdřív převeď obě strany na skutečné metry, pak spočítej obsah a převeď na ary.", ["6 cm a 4 cm", "1 : 500", "1 a = 100 m²"], Z("Na plánu 1 : 1 000 měří strana 2 cm. Kolik metrů ve skutečnosti?", "20 m", ["2 m", "200 m"], "Ano: 2 000 cm = 20 m.", "Vynásob měřítkem a cm převeď na m."), null, 6);

// ═════ Směsi a roztoky ═════
u("SLO_016", "Spočítej, kolik čisté látky je v každém roztoku (objem · koncentrace). Pak celkem látky : celkový objem.", ["3 litry 20% roztoku", "2 litry 50% roztoku"], Z("Smísíme 1 l 10% a 1 l 30% roztoku. Výsledná koncentrace?", "20 %", ["40 %", "15 %"], "Ano: 0,4 l látky ve 2 l, to je 20 %.", "Látku sečti, objemy sečti a vyděl."));
u("SLO_017", "Neznámé množství 30% roztoku označ x. Látka z obou roztoků dohromady se rovná látce ve výsledku (x + 6 litrů).", ["30% roztoku", "6 litrům 10% roztoku", "20%"], Z("Kolik čisté látky je ve 4 litrech 30% roztoku?", "1,2 l", ["0,3 l", "12 l"], "Ano: 4 · 0,3 = 1,2 l.", "Objem vynásob koncentrací jako desetinným číslem (30 % = 0,3)."));
u("SLO_018", "Označ x gramů drahého čaje, levného je pak 200 − x. Cena směsi = cena drahé části + cena levné části.", ["120 Kč/100g", "80 Kč/100g", "200g za 95 Kč/100g"], Z("Smícháme 100 g čaje za 120 Kč/100 g a 100 g čaje za 80 Kč/100 g. Kolik stojí 100 g směsi?", "100 Kč", ["200 Kč", "95 Kč"], "Ano: 200 g stojí 200 Kč, 100 g tedy 100 Kč.", "Sečti ceny obou dílů a vyděl dvěma (je jich stejně)."), ["200 g směsi za 95 Kč/100 g stojí 190 Kč. Gram drahého čaje stojí 1,20 Kč, levného 0,80 Kč.", "Drahého x g: 1,2x + 0,8 · (200 − x) = 190, tedy 0,4x + 160 = 190.", "0,4x = 30, x = 75 g drahého a 200 − 75 = 125 g levného."], 75);
u("SLO_019", "Označ x gramů první slitiny, druhé je 100 − x. Měď z obou slitin dohromady se rovná mědi ve výsledku.", ["20% Cu", "80% Cu", "100g s 50% Cu"], Z("Kolik gramů mědi je ve 40 g slitiny s 20 % Cu?", "8 g", ["20 g", "2 g"], "Ano: 40 · 0,2 = 8 g.", "Hmotnost vynásob podílem mědi (20 % = 0,2)."));
u("SLO_020", "Vodou se množství soli nezmění. Spočítej sůl v původním roztoku a vyděl ji novým objemem.", ["200 ml vody", "300 ml 15% roztoku"], Z("K 100 ml 20% roztoku přidáme 100 ml vody. Nová koncentrace?", "10 %", ["20 %", "5 %"], "Ano: 20 ml soli ve 200 ml, to je 10 %.", "Sůl zůstává, objem se zvětší."));
u("SLO_034", "Procenta sirupu počítej z celé směsi (voda i sirup dohromady), ne jen z vody.", ["10 l vody", "5 l sirupu"], Z("3 l vody a 1 l sirupu. Kolik procent tvoří sirup?", "25 %", ["33,3 %", "75 %"], "Ano: 1 : 4 = 0,25.", "Celek je voda i sirup: 3 + 1 = 4 l."));
u("SLO_044", "Vodou se množství kyseliny nezmění. Spočítej čistou kyselinu a vyděl ji novým objemem.", ["4 l vody", "1 l 60% kyseliny"], Z("K 1 l 50% kyseliny přilijeme 1 l vody. Výsledná koncentrace?", "25 %", ["50 %", "10 %"], "Ano: 0,5 l kyseliny ve 2 l.", "Kyselina zůstává, objem se zvětší."));
u("SLO_072", "Spočítej čistou látku v každém roztoku (objem · koncentrace) a vyděl ji celkovým objemem.", ["3 l 40% roztoku", "2 l 20% roztoku"], Z("1 l 60% roztoku a 1 l 20% roztoku. Výsledná koncentrace?", "40 %", ["80 %", "30 %"], "Ano: 0,8 l látky ve 2 l.", "Látky sečti, objemy sečti a vyděl."), ["Látka: 3 · 0,4 = 1,2 l a 2 · 0,2 = 0,4 l.", "Celkem 1,2 + 0,4 = 1,6 l látky v 5 l roztoku.", "1,6 : 5 = 0,32 = 32 %."], 32);
u("SLO_073", "Přidaný cukr zvýší množství cukru i hmotnost celého roztoku. Označ ho x a napiš: cukr : celý roztok = 0,5.", ["200 g 30% roztoku", "50% roztok"], Z("Ve 100 g roztoku je 20 g cukru. Přidáme 10 g cukru. Kolik procent cukru má nový roztok?", "27,27 %", ["30 %", "20 %"], "Ano: 30 g cukru ve 110 g roztoku.", "Přidaný cukr zvětší i celou hmotnost roztoku."), ["Cukru je 0,3 · 200 = 60 g.", "Přidáme x g cukru: (60 + x) : (200 + x) = 0,5, tedy 60 + x = 100 + 0,5x.", "0,5x = 40, x = 80 g."], 80);

// ═════ Věk, peníze, rovnice ═════
u("SLO_021", "Za 5 let zestárne o 5 let otec i syn. Označ věk syna s, otce 4s, a napiš, co platí za 5 let.", ["4× starší", "Za 5 let", "3× starší"], Z("Synovi je s let, otec je 4× starší. Kolik let bude otci za 5 let?", "4s + 5", ["4(s + 5)", "4s"], "Ano: k dnešnímu věku 4s přibude 5 let.", "Za 5 let přibude 5 let k věku otce, nenásobí se."));
u("SLO_022", "Za x let přibude x let matce i dceři. Napiš: věk matky za x let = 2 · věk dcery za x let.", ["36 let", "dceři 12", "2× starší"], Z("Matce je 40 let, dceři 10. Za kolik let bude matka 3× starší?", "5 let", ["10 let", "20 let"], "Ano: 40 + 5 = 45 = 3 · 15.", "Obě osoby zestárnou o stejný počet let."));
u("SLO_023", "Synův věk označ s, otec je s + 30. Dohromady mají 54.", ["54", "o 30 let starší"], Z("Součet věků matky a dcery je 50, matka je o 24 let starší. Kolik je dceři?", "13 let", ["24 let", "37 let"], "Ano: 2d + 24 = 50, d = 13.", "Rozdíl odečti a zbytek rozděl na dva stejné díly."));
u("SLO_024", "Před x lety byli oba o x let mladší. Napiš: babiččin věk tehdy = 7 · vnukův věk tehdy.", ["60 let", "vnukovi 12", "7× více"], Z("Otci je 40 let, synovi 16. Před kolika lety byl otec 4× starší?", "8 let", ["6 let", "10 let"], "Ano: před 8 lety 32 = 4 · 8.", "Od obou věků odečti stejný počet let."));
u("SLO_025", "Průměr 14 u tří sourozenců znamená, že součet jejich věků je 3 · 14. Nejstaršího dopočítáš z nejmladšího.", ["14 let", "o 6 let starší", "11 let"], Z("Průměrný věk tří dětí je 10 let. Dvěma je 8 a 9 let. Kolik je třetímu?", "13 let", ["10 let", "11 let"], "Ano: součet 30, 30 − 8 − 9 = 13.", "Z průměru nejdřív spočítej součet (průměr · počet)."), ["Součet věků tří sourozenců: 3 · 14 = 42 let.", "Nejmladší 11 let, nejstarší 11 + 6 = 17 let.", "Střední: 42 − 11 − 17 = 14 let."], 14);
u("SLO_035", "Před t lety byli oba o t let mladší. Napiš: Evin věk tehdy = 2 · Adamův věk tehdy.", ["15 let", "9 let", "2× více"], Z("Janě je 20 let, bratrovi 12. Před kolika lety byla 2× starší?", "4 roky", ["8 let", "2 roky"], "Ano: 16 = 2 · 8.", "Od obou věků odečti stejný počet let."));
u("SLO_045", "Rozdíl věků se s léty nemění. Když bude Pavel za 4 roky o 8 let starší, je o 8 let starší už teď.", ["2× starší", "Za 4 roky", "o 8 let starší"], Z("Jana je 3× starší než Eva a je o 10 let starší. Kolik je Evě?", "5 let", ["10 let", "15 let"], "Ano: 3e − e = 10, e = 5.", "Rozdíl 3e − e = 2e se rovná deseti."), ["Rozdíl věků zůstává stejný, takže už teď je Pavel o 8 let starší: p − t = 8.", "Pavel je 2× starší: p = 2t, tedy 2t − t = 8 a t = 8.", "Tomášovi je 8 let, Pavlovi 2 · 8 = 16 let."], 8);
u("SLO_074", "Za x let přibude x let otci i synovi. Napiš: otcův věk za x let = 3 · synův věk za x let.", ["Otci 42", "synovi 12", "3× tolik"], Z("Otci je 50 let, synovi 20. Za kolik let bude otec 2× starší?", "10 let", ["5 let", "15 let"], "Ano: 60 = 2 · 30.", "Oba zestárnou o stejný počet let."));
u("SLO_075", "Věk vnučky označ v, babičce je 5v. Kolik let mají dohromady?", ["5× tolik", "72 let"], Z("Otci je 4× tolik co synovi, dohromady mají 50 let. Kolik je synovi?", "10 let", ["12,5 let", "40 let"], "Ano: 5s = 50, s = 10.", "Dohromady je to s + 4s = 5s."));
u("SLO_077", "Petrovy peníze označ P, Jan má 2P. Po předání 100 Kč má Jan o 100 méně a Petr o 100 víc.", ["2× více peněz", "100 Kč", "stejně"], Z("Eva má 3× víc kuliček než Ida. Eva dá Idě 10 kuliček a mají stejně. Kolik kuliček měla Ida?", "10", ["20", "30"], "Ano: 3i − 10 = i + 10, i = 10.", "Eva ubude 10 a Idě 10 přibude."));
u("SLO_078", "Počet chlapců označ c, dívek je 30 − c. Součet bodů všech = 30 · 7,2 = 7c + 7,5 · (30 − c).", ["30 žáků", "7,2 b", "Chlapci 7 b", "7,5 b"], Z("Ve skupině 10 žáků je průměr 8 bodů. Kolik bodů mají všichni dohromady?", "80", ["18", "8"], "Ano: 10 · 8 = 80.", "Součet = průměr · počet."));
u("SLO_046", "Sečti oba nákupy (dostaneš cenu 8 jablek a 8 hrušek) a odečti je (rozdíl jablko − hruška).", ["5 jablek a 3 hrušky", "37 Kč", "3 jablka a 5 hrušek", "35 Kč"], Z("Jablko a hruška stojí dohromady 9 Kč, jablko je o 1 Kč dražší. Kolik stojí hruška?", "4 Kč", ["5 Kč", "8 Kč"], "Ano: 2h + 1 = 9, h = 4 Kč.", "Hruška h, jablko h + 1."));
u("SLO_047", "Cenu dětské vstupenky označ c. Dospělá je 2c, takže jeden dospělý stojí jako dvě děti.", ["2× cena dětské", "2 dospělé a 3 děti", "350 Kč"], Z("Dospělá vstupenka je 2× dražší než dětská. 2 dospělí a 1 dítě zaplatí 200 Kč. Dětská cena?", "40 Kč", ["80 Kč", "100 Kč"], "Ano: 4c + c = 5c = 200, c = 40 Kč.", "Dospělí jsou 2 · 2c = 4c."), ["Dětská vstupenka c, dospělá 2c.", "2 dospělí a 3 děti: 2 · 2c + 3c = 7c = 350.", "c = 350 : 7 = 50 Kč."], 50);
u("SLO_056", "Počet gólů v 1. zápase označ g. Ve 2. zápase padl o gól víc a dohromady byly 3 góly.", ["3 góly", "2 zápasy", "méně o 1 gól"], Z("Za 2 zápasy dal tým 7 gólů, ve 2. zápase o 3 víc než v 1. Kolik gólů padlo v 1. zápase?", "2", ["4", "5"], "Ano: 2g + 3 = 7, g = 2.", "1. zápas g, 2. zápas g + 3."), ["V 1. zápase g gólů, ve 2. zápase g + 1.", "g + (g + 1) = 3, tedy 2g = 2 a g = 1.", "V 1. zápase 1 gól, ve 2. zápase 2 góly, zapsáno 1:2."]);
u("SLO_059", "Cenu dětské vstupenky označ c, dospělá je c + 60. Dohromady 180.", ["180 Kč", "o 60 Kč dražší"], Z("Dvě vstupenky stojí dohromady 150 Kč, jedna je o 50 Kč dražší. Kolik stojí levnější?", "50 Kč", ["100 Kč", "75 Kč"], "Ano: 2c + 50 = 150, c = 50 Kč.", "Levnější c, dražší c + 50."), ["Dětská c, dospělá c + 60.", "c + (c + 60) = 180, tedy 2c = 120.", "c = 60 Kč (dospělá 120 Kč)."], 60);
u("SLO_060", "Prodej 1. dne označ d. Další dny jsou d + 20 a d + 40. Součet je 480 kg.", ["3 dnech", "480 kg", "o 20 kg více"], Z("Za 3 dny prodali 90 kg, každý den o 10 kg víc než předchozí. Kolik 1. den?", "20 kg", ["30 kg", "10 kg"], "Ano: 3d + 30 = 90, d = 20.", "Dny jsou d, d + 10, d + 20."), ["1. den d, 2. den d + 20, 3. den d + 40.", "d + (d + 20) + (d + 40) = 3d + 60 = 480.", "3d = 420, d = 140 kg."], 140);
u("SLO_061", "Číslo označ x. „O 3 větší než jeho polovina“ zapiš jako x/2 + 3.", ["o 3 větší", "polovina"], Z("Číslo je o 6 větší než jeho třetina. Jaké je to číslo?", "9", ["18", "12"], "Ano: 9 = 3 + 6.", "x = x/3 + 6, tedy 2x/3 = 6."));
u("SLO_062", "Dvě po sobě jdoucí čísla jsou n a n + 1. Hledej dvě sousední čísla se součinem 72 (pomůže odmocnina z 72).", ["po sobě jdoucích", "72"], Z("Součin dvou po sobě jdoucích přirozených čísel je 30. Jaká jsou?", "5 a 6", ["3 a 10", "2 a 15"], "Ano: 5 · 6 = 30.", "Po sobě jdoucí čísla se liší o 1."));
u("SLO_063", "Šířku označ x, délka je x + 7. Obsah x · (x + 7) = 60. Zkus dvojice čísel s rozdílem 7 a součinem 60.", ["60 cm²", "o 7 cm větší"], Z("Obdélník má obsah 24 cm² a délka je o 2 cm větší než šířka. Rozměry?", "4 × 6 cm", ["3 × 8 cm", "2 × 12 cm"], "Ano: 4 · 6 = 24 a 6 − 4 = 2.", "Hledej součin 24 s rozdílem 2."), ["Šířka x, délka x + 7: x · (x + 7) = 60.", "Hledáme dvě čísla s rozdílem 7 a součinem 60: 5 · 12 = 60.", "Šířka 5 cm, délka 12 cm."]);
u("SLO_064", "Číslo označ x: x² + 3x = 40. Zkoušej malá kladná čísla, nebo vyřeš kvadratickou rovnici.", ["čtverce čísla", "trojnásobku", "40"], Z("Součet čtverce čísla a dvojnásobku téhož čísla je 15. Jaké je kladné číslo?", "3", ["5", "7,5"], "Ano: 9 + 6 = 15.", "Dosaď a zkontroluj: x² + 2x = 15."), ["Rovnice: x² + 3x = 40, tedy x² + 3x − 40 = 0.", "Rozklad: (x + 8)(x − 5) = 0, kořeny 5 a −8.", "Kladné číslo je 5 (zkouška: 25 + 15 = 40)."], 5);
u("SLO_065", "Původní stranu označ x. Nový obdélník má strany x + 4 a x + 2 a obsah 120 m².", ["o 4 m", "o 2 m", "120 m²"], Z("Čtverec o straně x se v jednom směru prodlouží o 1 m a ve druhém o 2 m, obsah je 30 m². Původní strana?", "4 m", ["5 m", "3 m"], "Ano: 5 · 6 = 30.", "Strany jsou x + 1 a x + 2."), ["Rovnice: (x + 4) · (x + 2) = 120.", "Hledáme dvě čísla s rozdílem 2 a součinem 120: 12 · 10 = 120, tedy x + 4 = 12.", "x = 8 m (zkouška: 12 · 10 = 120)."], 8);
u("SLO_076", "Počet dospělých označ d, dětí je 60 − d. Tržba = 50 · d + 30 · (60 − d).", ["60 vstupenek", "50 Kč", "30 Kč", "2400 Kč"], Z("Prodáno 10 vstupenek po 40 Kč a po 20 Kč, tržba 300 Kč. Kolik bylo vstupenek za 40 Kč?", "5", ["10", "7,5"], "Ano: 40d + 20(10 − d) = 300, d = 5.", "Dražších d, levnějších 10 − d."), ["Dospělých d, dětí 60 − d.", "50d + 30 · (60 − d) = 2 400, tedy 20d + 1 800 = 2 400.", "20d = 600, d = 30 dospělých."], 30);
u("SLO_054", "Průměr = součet všech věků : počet lidí. Lidí je 5.", ["80 let", "třem dětem", "30 let"], Z("Dvěma rodičům je dohromady 70 let, dvěma dětem dohromady 22 let. Průměrný věk rodiny?", "23 let", ["46 let", "30,67 let"], "Ano: 92 : 4 = 23.", "Dělíš počtem lidí, ne počtem skupin."));
u("SLO_055", "Ptá se na chlapce. Dívky tvoří 60 %, chlapci zbytek do 100 %.", ["25 žáků", "60 % dívek"], Z("Ve třídě 20 žáků je 55 % dívek. Kolik je chlapců?", "9", ["11", "45"], "Ano: chlapci 45 %, 0,45 · 20 = 9.", "Spočítal jsi dívky. Chlapci jsou zbytek do 100 %."));
u("SLO_036", "Spočítej cenu každého druhu zvlášť (kilogramy · cena za kg) a sečti.", ["25, 30 a 40 Kč/kg", "2 kg prvního, 3 kg druhého, 1 kg třetího"], Z("Koupíme 2 kg jablek za 20 Kč/kg a 1 kg hrušek za 35 Kč/kg. Kolik zaplatíme?", "75 Kč", ["55 Kč", "110 Kč"], "Ano: 40 + 35 = 75 Kč.", "Každý druh zvlášť: kg · cena, pak sečti."));
u("SLO_026", "Kilometry převeď na metry. Každá otáčka posune kolo o jeden obvod.", ["2 m", "10 km"], Z("Kolo má obvod 1,5 m. Kolik otáček udělá na 3 km?", "2 000", ["2", "4 500"], "Ano: 3 000 m : 1,5 m = 2 000.", "Nejdřív km na metry (· 1 000), pak : obvod."));
u("SLO_029", "Obsah je délka krát šířka. Prodloužení o 20 % je násobení 1,2, zúžení o 10 % násobení 0,9.", ["o 20 %", "o 10 %"], Z("Délka i šířka obdélníku se zvětší o 10 %. Jak se změní obsah?", "o 21 %", ["o 20 %", "o 10 %"], "Ano: 1,1 · 1,1 = 1,21.", "Změny délky a šířky se násobí, nesčítají."), ["Nová délka 1,2a, nová šířka 0,9b.", "Nový obsah: 1,2a · 0,9b = 1,08ab.", "Obsah je 108 % původního, zvětšil se o 8 % (ne o 10 %)."]);
u("SLO_030", "Druhý den se počítá z toho, co zbylo po prvním dni, ne z celé trasy.", ["60 km", "2/5", "1/3 zbytku"], Z("Turisté mají ujít 40 km. První den ujdou 1/4 trasy. Kolik km zbývá?", "30 km", ["10 km", "36 km"], "Ano: 1/4 ze 40 je 10, zbývá 30 km.", "Spočítej ušlou část a odečti ji od celé trasy."));
u("SLO_040", "Zisk porovnej s nákupní cenou: procenta se tu počítají ze 200 Kč.", ["200 Kč", "280 Kč"], Z("Zboží koupené za 500 Kč se prodává za 600 Kč. O kolik procent je prodejní cena vyšší než nákupní?", "20 %", ["100 %", "16,67 %"], "Ano: zisk 100 Kč, 100 : 500 = 0,2.", "Zisk vyděl nákupní cenou."));
u("SLO_050", "Cenu výrobku ber jako 1. Materiál je 0,6 a práce 0,4. Každou část zdraž zvlášť a sečti.", ["60 %", "40 %", "o 10 %", "o 15 %"], Z("Výrobek: materiál 50 %, práce 50 %. Materiál zdraží o 10 %, práce o 20 %. Nárůst ceny?", "15 %", ["30 %", "10 %"], "Ano: 0,55 + 0,6 = 1,15.", "Každou část zdraž zvlášť podle jejího podílu, pak sečti."));
u("SLO_080", "Druhá sleva se počítá z už zlevněné ceny. Převeď slevy na násobení.", ["o 20 %", "o dalších 10 %"], Z("Zboží se zlevní o 10 % a pak o dalších 10 %. Celkové zlevnění?", "19 %", ["20 %", "1 %"], "Ano: 0,9 · 0,9 = 0,81, sleva 19 %.", "Procenta se nesčítají, zbylé části ceny se násobí."));

// ═════ Testové úlohy SLO2 a SLO3 ═════
u("SLO2_01", "Autem jezdí 15 % třídy a to je 6 žáků. Z toho zjisti, kolik žáků má celá třída. Podíl autobusu dopočítej do 100 %.", ["Autem jezdí do školy 6 žáků", "autobusem nebo pěšky"], Z("10 % třídy jsou 3 žáci. Kolik žáků má třída?", "30", ["13", "300"], "Ano: 1 % je 0,3 žáka, 100 % je 30.", "Z části (3 žáci = 10 %) dopočítej celých 100 %."), null, 24);
u("SLO2_02", "Z grafu sečti prodeje prvních tří čtvrtletí, spočítej jejich průměr a zvětši ho o 20 %. Nakonec sečti všechna čtyři čtvrtletí.", ["o 20 % více", "průměr prvních tří čtvrtletí", "za celý rok"], Z("Průměr je 200 kol. Kolik je o 20 % více?", "240", ["220", "40"], "Ano: 200 · 1,2 = 240.", "20 % z 200 je 40 a přičti je."), null, 630);
u("SLO2_03", "Zdražení o 25 % a pak zlevnění o 20 % převeď na násobení. Co vyjde, když ta dvě čísla vynásobíš?", ["o 25 %", "o 20 %", "o 50 Kč", "1 150 Kč"], Z("Cena 1 000 Kč se zvýší o 25 % a pak sníží o 20 %. Kolik stojí?", "1 000 Kč", ["1 050 Kč", "950 Kč"], "Ano: 1,25 · 0,8 = 1, cena se nezmění.", "Změny se násobí: 1,25 · 0,8."), null, 1200);
u("SLO2_16", "Cenu obou tarifů zapiš jako výraz s počtem minut x (paušál + cena za minutu · x) a polož je rovno.", ["dva tarify", "stejně drahé"], Z("Tarif A: 100 Kč + 2 Kč za minutu, tarif B: 200 Kč + 1 Kč za minutu. Při kolika minutách jsou stejně drahé?", "100 minut", ["300 minut", "50 minut"], "Ano: 100 + 2x = 200 + x, x = 100.", "Polož ceny rovno a vyřeš rovnici."), null, 150);
u("SLO2_17", "Druhá sleva se počítá z už zlevněné ceny a kupón se odečítá až nakonec. Ptá se na úsporu, ne na cenu.", ["12 000 Kč", "o 15 %", "o dalších 10 %", "500 Kč"], Z("Kolo za 10 000 Kč zlevní o 10 % a pak o dalších 10 %. Kolik stojí?", "8 100 Kč", ["8 000 Kč", "9 000 Kč"], "Ano: 10 000 · 0,9 · 0,9 = 8 100 Kč.", "Druhá sleva je z ceny 9 000 Kč."), null, 3320);
u("SLO2_18", "Doplatek je zbytek ceny po záloze, tedy 70 %. Z něj zjisti celou cenu, zlevni ji o 10 % a spočítej 30 %.", ["zálohu 30 % ceny", "14 700 Kč", "o 10 % levnější"], Z("Doplatek 70 % ceny je 7 000 Kč. Jaká je celá cena?", "10 000 Kč", ["4 900 Kč", "9 100 Kč"], "Ano: 1 % je 100 Kč, 100 % je 10 000 Kč.", "Doplatek je 70 %, ne 100 %."), null, 5670);
u("SLO3_19", "Počet míst pro trenéry se nemění. Spočítej loňskou kapacitu (24 je osmina) a letošní (24 je 5 %), pak je odečti.", ["24 míst", "jednu osminu", "5 %"], Z("10 míst je 5 % kapacity. Jaká je kapacita?", "200", ["50", "500"], "Ano: 1 % jsou 2 místa, 100 % je 200.", "Část vyděl procenty a vynásob stem."), null, 288);
u("SLO3_20", "Pšenice a žito mají v diagramu svůj podíl. Oves a ječmen jsou zbytek do 100 %. Kolik procent jsou dvě pětiny?", ["dvě pětiny"], Z("Kolik procent jsou tři pětiny?", "60 %", ["35 %", "30 %"], "Ano: 3/5 = 0,6 = 60 %.", "Jedna pětina je 20 %."));
u("SLO3_21", "Nejdřív zjisti celkovou hmotnost: oves a ječmen tvoří zbytek do 100 %. Pak spočítej žito a pšenici z jejich procent.", ["48 tun ovsa", "42 tun ječmene", "1 : 2"], Z("Žita je 30 t, pšenice 90 t. Jaký je poměr žita k pšenici?", "1 : 3", ["3 : 1", "1 : 2"], "Ano: 30 : 90 = 1 : 3.", "Pořadí je žito : pšenice a zkrať."));
u("SLO3_22", "Oves a ječmen dohromady tvoří zbytek do 100 %. Z jejich hmotnosti zjisti celek a porovnej ho s 210 t.", ["48 tun ovsa", "42 tun ječmene", "210 tun"], Z("90 t je 30 % nákladu. Kolik tun má celý náklad?", "300 t", ["270 t", "120 t"], "Ano: 90 : 0,3 = 300 t.", "Část vyděl podílem (30 % = 0,3)."));
u("SLO3_23", "Počty chlapců a dívek zapiš jako 2k a 3k. Po změně (chlapci + 3, dívky − 2) se mají rovnat.", ["2 : 3", "3 noví chlapci", "2 dívky"], Z("Chlapců a dívek je v poměru 1 : 2, celkem 12 žáků. Kolik je dívek?", "8", ["6", "4"], "Ano: 3 díly po 4, dívky 2 díly.", "Dílů je 1 + 2 = 3."), null, 25);
u("SLO3_25", "Celá stezka je x. Eva ušla jen část a ptá se na zbytek do celku.", ["pět šestin"], Z("Cesta má délku x, ujdeš tři čtvrtiny. Který výraz udává zbytek?", "x/4", ["3x/4", "x/3"], "Ano: x − 3x/4 = x/4.", "Zbytek = celek − ušlá část."), ["Ke studánce ušla 5/6 délky stezky: 5/6 · x = 5x/6.", "Zbytek je celá délka minus ušlý úsek: x − 5x/6.", "x − 5x/6 = x/6. Správně je A)."]);
u("SLO3_26", "Celou délku stezky označ x. Zapiš, kde Eva klíče našla (5/6 x minus čtvrtina z toho), a že odtud zbývalo 9 km.", ["pět šestin", "o čtvrtinu vzdálenosti", "9 km"], Z("Stezka měří 24 km. Kolik km je 5/6 z ní?", "20 km", ["4 km", "28,8 km"], "Ano: 24 : 6 · 5 = 20 km.", "Vyděl jmenovatelem a vynásob čitatelem."), null, 34);
u("SLO3_27", "Postupuj sekundu po sekundě: každou sekundu +2, v násobcích 3 ještě +6, v násobcích 4 ještě −8.", ["2 kuličky", "6 kuliček", "8 kuliček", "12. sekundy"], Z("Kolik kuliček je v nádobě na konci 4. sekundy?", "6", ["14", "8"], "Ano: 2, 4, 12, pak 14 − 8 = 6.", "Ve 3. sekundě přidá i robot B, ve 4. odebere robot C."), null, 24);
u("SLO3_28", "Pokračuj v počítání po sekundách. Hlídej, kdy nastanou akce B (násobky 3) a C (násobky 4).", ["přesáhl 30"], Z("Kolik kuliček je v nádobě na konci 6. sekundy?", "16", ["10", "22"], "Ano: 2, 4, 12, 6, 8, 16.", "V 6. sekundě přidá robot A i robot B."), null, 15);
u("SLO3_29", "Poplatek se platí jednou za rok, vstupné za každý vstup zvlášť. Kolik zaplatí za x vstupů?", ["800 Kč", "za každý vstup platí 90 Kč"], Z("Roční poplatek je 500 Kč a vstup 50 Kč. Kolik zaplatíš za 10 vstupů?", "1 000 Kč", ["5 500 Kč", "550 Kč"], "Ano: 500 + 10 · 50 = 1 000 Kč.", "Poplatek jen jednou, vstupné · počet vstupů."), ["Jednorázový poplatek: 800 Kč (jen jednou).", "Za x vstupů po 90 Kč: 90 · x = 90x Kč.", "Celkem 800 + 90x. Správně je B)."]);
u("SLO3_30", "Počet vstupů označ x. Zapiš, kolik zaplatil Tomáš (poplatek + vstupy) a kolik Lucie, a že Lucie zaplatila o 700 Kč víc.", ["800 Kč", "90 Kč", "150 Kč", "o 700 Kč více"], Z("Tomáš zaplatí 800 + 90x Kč, Lucie 150x Kč. Kolik zaplatí Lucie za 10 vstupů?", "1 500 Kč", ["1 700 Kč", "2 300 Kč"], "Ano: 150 · 10 = 1 500 Kč.", "Lucie platí jen vstupné, žádný poplatek."), null, 25);

// ═════ Test: procenta t03 ═════
u("t03_02", "Ptá se na chybějící. Nejdřív zjisti, kolik žáků chybělo, pak kolik procent je to ze 40.", ["40 žáků", "24"], Z("Ze 20 žáků bylo 15 přítomno. Kolik procent žáků chybělo?", "25 %", ["75 %", "5 %"], "Ano: chybělo 5 z 20, to je 25 %.", "Spočítal jsi přítomné. Chybějící = všichni − přítomní."), ["Chybělo 40 − 24 = 16 žáků.", "Podíl chybějících: 16 : 40 = 0,4.", "0,4 · 100 = 40 %."], 40);
u("t03_11", "Druhé zdražení se počítá z už zdražené ceny. Zvol původní cenu 100 a počítej postupně.", ["o 10 % a pak ještě o 10 %"], Z("Cena vzrostla o 20 % a pak ještě o 20 %. O kolik procent celkem?", "44 %", ["40 %", "20 %"], "Ano: 1,2 · 1,2 = 1,44.", "Procenta se nesčítají, změny se násobí."), null, 21);
u("t03_16", "Složené úročení: druhý rok se úročí i úrok z prvního roku. Každý rok násob 1,05.", ["10 000 Kč", "2 roky", "5 %"], Z("Vklad 1 000 Kč na 10 % ročně, složeně na 2 roky. Kolik bude na účtu?", "1 210 Kč", ["1 200 Kč", "1 100 Kč"], "Ano: 1 000 · 1,1 · 1,1 = 1 210 Kč.", "Druhý rok se úročí i úrok z prvního roku."), ["Každý rok se částka zvětší na 105 %, tedy násobí 1,05.", "Po 1. roce: 10 000 · 1,05 = 10 500 Kč.", "Po 2. roce: 10 500 · 1,05 = 11 025 Kč."], 10000 * 1.05 ** 2);
u("t03_17", "Znáš část (1,2 g), která tvoří 0,8 ‰ celku. Hledáš celek: nejdřív 1 ‰, pak celých 1 000 ‰.", ["0,8 ‰", "1,2 gramu"], Z("2 g jsou 4 ‰ celku. Kolik gramů je celek?", "500 g", ["8 g", "50 g"], "Ano: 1 ‰ je 0,5 g, celek 1 000 · 0,5 = 500 g.", "Promile je tisícina, celek je 1 000 ‰."), null, 1500);
u("t03_18", "Každý rok zbyde 85 % hodnoty z předchozího roku. Násob 0,85 třikrát.", ["15 %", "400 000 Kč", "3 letech"], Z("Auto za 100 000 Kč ztrácí ročně 20 % hodnoty. Hodnota po 2 letech?", "64 000 Kč", ["60 000 Kč", "80 000 Kč"], "Ano: 100 000 · 0,8 · 0,8 = 64 000 Kč.", "Druhý rok ztratí 20 % z už nižší hodnoty."), null, 245650);
u("t03_19", "Obě slevy převeď na násobení (0,8 a 0,75) a zjisti, kolik procent původní ceny zbude.", ["20 % a 25 %", "480 Kč"], Z("Po dvou slevách 50 % a 20 % stojí zboží 400 Kč. Jaká byla původní cena?", "1 000 Kč", ["1 333,33 Kč", "571,43 Kč"], "Ano: 0,5 · 0,8 = 0,4 a 400 : 0,4 = 1 000 Kč.", "Slevy se nesčítají; zbylé části ceny vynásob."), null, 800);
u("t03_20", "Zlevnění se počítá z už zdražené ceny. Zvol původní cenu 100 a počítej postupně.", ["zvýšila cenu o 20 %", "snížila o 20 %"], Z("Cena 200 Kč se zvýší o 10 % a pak sníží o 10 %. Kolik stojí?", "198 Kč", ["200 Kč", "202 Kč"], "Ano: 200 · 1,1 · 0,9 = 198 Kč.", "Snížení je z vyšší ceny, proto ubere víc."));

// ── kontrola a zápis ──
const chybi = [...ulohy.keys()].filter((id) => !N[id]);
if (chybi.length) chyba(`bez nápovědy (${chybi.length}): ${chybi.join(", ")}`);
for (const [id, z] of Object.entries(N)) {
  if (z.zkus && (z.zkus.spravna < 0 || z.zkus.spravna >= z.zkus.moznosti.length)) chyba(`${id}: zkus bez správné možnosti`);
  const kroky = z.kroky ?? ulohy.get(id).reseni_kroky;
  if (kroky.length < 3) chyba(`${id}: postup má jen ${kroky.length} krok(y), chybí stupně`);
}
const pocty = { ulohy: Object.keys(N).length, zkus: Object.values(N).filter((z) => z.zkus).length, svit: Object.values(N).filter((z) => z.svit).length, kroky: Object.values(N).filter((z) => z.kroky).length };
console.log(`nápovědy: ${pocty.ulohy} úloh, „Zkus sám“ ${pocty.zkus}, rozsvícení ${pocty.svit}, nový postup ${pocty.kroky} | chyb: ${chyb}`);
if (process.argv.includes("--ukaz")) for (const id of process.argv.slice(process.argv.indexOf("--ukaz") + 1)) console.log(id, JSON.stringify(N[id], null, 1));
if (chyb) process.exit(1);
fs.mkdirSync("src/data/napovedy", { recursive: true });
fs.writeFileSync(`src/data/napovedy/${TEMA}.json`, JSON.stringify(N, null, 1) + "\n");
console.log(`zapsáno do src/data/napovedy/${TEMA}.json`);
