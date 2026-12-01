// Nápověda po krocích, první dávka: všech 145 úloh tématu Zlomky pro 9. třídu (Karel schválil mockup a pořadí 1. 12. 2026).
// U každé úlohy: věta „kam se dívat“ (nesmí prozradit výsledek), co v zadání rozsvítit, u většiny „Zkus sám“
// (stejný krok na jiných číslech, možnosti spočítané programem) a tam, kde byl postup moc stručný, nový postup.
// Výstup: src/data/napovedy/zlomky.json. Skript kontroluje, že rozsvícené části v zadání opravdu jsou, že správná možnost
// „Zkus sám“ sedí s výpočtem a že věta „kam se dívat“ neobsahuje výsledek. Spuštění: node scripts/build-napovedy-zlomky.mjs
import fs from "node:fs";

// Stejné zdroje a pořadí jako src/data/examples.ts (úloha se stejným id: platí první)
const ulohy = new Map();
for (const soubor of ["databaze", "cermat-200", "konstrukce-interaktivni", "doplnky-uhly-souhrnne"]) {
  for (const e of JSON.parse(fs.readFileSync(`src/data/${soubor}.json`, "utf8")).examples) if (e.tema === "zlomky" && !ulohy.has(e.id)) ulohy.set(e.id, e);
}
let chyb = 0;
const chyba = (t) => { chyb++; console.log("CHYBA:", t); };

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => (a / gcd(a, b)) * b;
const f = (a, b) => `$\\frac{${a}}{${b}}$`;
const fz = (a, b) => { const g = gcd(a, b); return f(a / g, b / g); };
const mix = (n, a, b) => `$${n}\\frac{${a}}{${b}}$`;
const uniq = (arr) => [...new Set(arr)];

/** „Zkus sám“: možnosti se seřadí, správná se dohledá podle hodnoty. */
function zk(otazka, spravne, spatne, ok, chybaText) {
  const moznosti = uniq([spravne, ...spatne]).slice(0, 3);
  if (moznosti.length < 2) chyba(`zkus „${otazka}“ má málo možností`);
  // pořadí podle délky textu a abecedy, ať správná není vždy první
  moznosti.sort((a, b) => a.length - b.length || a.localeCompare(b));
  return { otazka, moznosti, spravna: moznosti.indexOf(spravne), ok, chyba: chybaText };
}
const Z = {
  stejny: (a, b, c, op = "+") => zk(`Kolik je ${f(a, c)} ${op} ${f(b, c)}?`, f(op === "+" ? a + b : a - b, c), [f(op === "+" ? a + b : a - b, 2 * c), f(op === "+" ? a * b : Math.abs(a - b) + 1, c)], `Ano, při stejném jmenovateli se ${op === "+" ? "sčítají" : "odčítají"} jen čitatelé.`, `Jmenovatel zůstává stejný, ${op === "+" ? "sečti" : "odečti"} jen čitatele.`),
  nsn: (a, b) => zk(`Jaký je nejmenší společný jmenovatel pro jmenovatele ${a} a ${b}?`, String(lcm(a, b)), [String(a * b === lcm(a, b) ? a * b * 2 : a * b), String(a + b)], `Ano, ${lcm(a, b)} je nejmenší číslo, které jde vydělit ${a} i ${b}.`, `Hledej nejmenší číslo, které jde vydělit ${a} i ${b}. Zkus násobky většího z nich.`),
  rozsir: (a, b, c) => zk(`Rozšiř ${f(a, b)} na zlomek se jmenovatelem ${c}.`, f((a * c) / b, c), [f(a, c), f(a + c - b, c)], `Ano, čitatel i jmenovatel jsme vynásobili ${c / b}.`, `Čitatel i jmenovatel vynásob stejným číslem: ${c} : ${b} = ${c / b}.`),
  nasob: (a, b, c, d) => zk(`Kolik je ${f(a, b)} · ${f(c, d)}? (zkrať, jestli to jde)`, fz(a * c, b * d), [f(a + c, b + d), fz(a * d, b * c)], "Ano: čitatel krát čitatel, jmenovatel krát jmenovatel.", "Vynásob čitatele mezi sebou a jmenovatele mezi sebou."),
  prevrat: (a, b) => zk(`Dělíš zlomkem ${f(a, b)}. Jakým zlomkem budeš místo toho násobit?`, f(b, a), [f(a, b), `$-\\frac{${a}}{${b}}$`], "Ano, dělit zlomkem znamená násobit převráceným zlomkem.", "Převrať zlomek: čitatel a jmenovatel si vymění místo."),
  smis: (n, a, b) => zk(`Kolik je ${mix(n, a, b)} jako nepravý zlomek?`, f(n * b + a, b), [f(n + a, b), f(n * a + b, b), f(n * b - a, b), f(n * b, b)], `Ano: ${n} · ${b} + ${a} = ${n * b + a}.`, `Celou část vynásob jmenovatelem a přičti čitatel: ${n} · ${b} + ${a}.`),
  naSmis: (a, b) => { const q = Math.floor(a / b), r = a % b; return zk(`Kolik je ${f(a, b)} jako smíšené číslo?`, mix(q, r, b), [mix(q + 1, r, b), mix(r, q, b)], `Ano: ${a} : ${b} = ${q}, zbytek ${r}.`, "Vyděl čitatel jmenovatelem: podíl jsou celé, zbytek je nový čitatel."); },
  nsd: (a, b) => { const g = gcd(a, b); const mensi = [2, 3, 4, 5, 6].find((d) => d < g && a % d === 0 && b % d === 0); return zk(`Jakým největším číslem jde zkrátit ${f(a, b)}?`, String(g), [String(mensi ?? g + 1), String(g * 2)], `Ano, ${g} dělí ${a} i ${b} a větší společný dělitel nemají.`, `Hledej největší číslo, kterým jde vydělit ${a} i ${b}.`); },
  porovnej: (a, b, c, d) => { const v = a * d - c * b; return zk(`Který zlomek je větší: ${f(a, b)}, nebo ${f(c, d)}?`, v > 0 ? f(a, b) : f(c, d), [v > 0 ? f(c, d) : f(a, b), "jsou stejné"], `Ano. Po převedení na ${lcm(b, d)}-tiny: ${f((a * lcm(b, d)) / b, lcm(b, d))} a ${f((c * lcm(b, d)) / d, lcm(b, d))}.`, `Převeď oba zlomky na stejný jmenovatel ${lcm(b, d)} a porovnej čitatele.`); },
  cast: (k, n, celek) => zk(`Kolik je ${f(k, n)} z ${celek}?`, String((celek / n) * k), [String(celek / n), String(celek * k)], `Ano: ${celek} : ${n} = ${celek / n}, krát ${k} je ${(celek / n) * k}.`, `Nejdřív jednu část: ${celek} : ${n}. Pak ji vezmi ${k}krát.`),
  prednost: () => zk("Co spočítáš jako první v příkladu $\\frac{1}{2} + \\frac{1}{3} \\cdot 6$?", "násobení", ["sčítání", "zleva doprava"], "Ano, násobení a dělení mají přednost před sčítáním a odčítáním.", "Násobení a dělení mají přednost. Sčítá se až potom."),
  zavorka: () => zk("Co spočítáš jako první v příkladu $\\left(\\frac{1}{2} + \\frac{1}{4}\\right) \\cdot 4$?", "závorku", ["násobení", "zleva doprava"], "Ano, závorka má přednost před vším ostatním.", "Nejdřív vždy závorka, potom násobení."),
  slozeny: () => zk("Složený zlomek $\\dfrac{\\frac{1}{2}}{\\frac{3}{4}}$ znamená…", "$\\frac{1}{2} : \\frac{3}{4}$", ["$\\frac{1}{2} \\cdot \\frac{3}{4}$", "$\\frac{1}{2} - \\frac{3}{4}$"], "Ano, hlavní zlomková čára znamená dělení: horní část děleno dolní.", "Hlavní zlomková čára znamená dělení: čitatel děleno jmenovatelem."),
  desetinne: (d, a, b) => zk(`Jaký zlomek je ${d}?`, f(a, b), [f(a, b * 10), f(b, a)], `Ano, ${d} = ${f(a, b)}.`, `Zapiš číslo jako desetiny nebo setiny a zkrať: ${d}.`),
  minusKrat: () => zk("Jaké znaménko má součin dvou záporných čísel?", "+ (kladné)", ["− (záporné)", "záleží na číslech"], "Ano, minus krát minus je plus.", "Dvě záporná čísla dají kladný součin."),
  rovnice: (a, b) => zk(`Čím vynásobíš rovnici $\\frac{x}{${a}} + \\frac{x}{${b}} = 1$, aby zmizely zlomky?`, String(lcm(a, b)), [String(a + b), String(a * b === lcm(a, b) ? a * b * 2 : Math.min(a, b))], `Ano, ${lcm(a, b)} je nejmenší společný násobek ${a} a ${b}.`, `Násob nejmenším společným násobkem jmenovatelů ${a} a ${b}.`),
  zbytek: (k, n) => zk(`Kolik zbude z celku, když se vezme ${f(k, n)}?`, f(n - k, n), [f(k, n), f(n - k, 2 * n)], `Ano: celek je ${f(n, n)}, ${f(n, n)} − ${f(k, n)} = ${f(n - k, n)}.`, `Celek je ${f(n, n)}. Odečti od něj ${f(k, n)}.`),
};

const N = {};
/** Zápis nápovědy: kam, co rozsvítit (části zadání v TeXu nebo textu), zkus, vlastní kroky. */
function n(id, kam, svit = [], zkus = null, kroky = null) {
  const e = ulohy.get(id);
  if (!e) return chyba(`${id} není v databázi`);
  if (N[id]) chyba(`${id} dvakrát`);
  const svitOk = [];
  for (const s of svit) {
    const kandidati = [s, s.replaceAll("\\frac", "\\dfrac")];
    const nalezeny = kandidati.find((k) => e.zadani.includes(k));
    if (!nalezeny) chyba(`${id}: rozsvícení „${s}“ v zadání není`);
    else svitOk.push(nalezeny);
  }
  for (const a of svitOk) for (const b of svitOk) if (a !== b && a.includes(b)) chyba(`${id}: rozsvícení se překrývá (${b} je v ${a})`);
  const o = e.odpoved.replace(/\s+/g, "");
  const m = o.match(/^(-?\d+)\/(\d+)$/);
  const vKam = kam.replace(/\s+/g, "");
  if (m && (vKam.includes(`\\frac{${m[1]}}{${m[2]}}`) || vKam.includes(o))) chyba(`${id}: kam prozrazuje výsledek ${e.odpoved}`);
  if (/GCD|LSJ/.test(kam + (kroky ?? []).join(" "))) chyba(`${id}: anglická zkratka`);
  N[id] = { kam, ...(svitOk.length ? { svit: svitOk } : {}), ...(zkus ? { zkus } : {}), ...(kroky ? { kroky } : {}) };
}

// ═════ Sčítání a odčítání se stejným jmenovatelem ═════
n("ZLO_001", "Oba zlomky mají stejný jmenovatel. Co se pak sčítá?", ["\\frac{1}{3} + \\frac{1}{3}"], Z.stejny(2, 3, 7));
n("ZLO_002", "Jmenovatelé jsou stejné, sečti čitatele. Nezapomeň výsledek zkrátit.", ["\\frac{1}{4} + \\frac{1}{4}"], Z.stejny(1, 3, 8), ["Jmenovatelé jsou stejné, sečteme čitatele: $1 + 1 = 2$, tedy $\\frac{2}{4}$.", "Zkrátíme dvěma: $\\frac{2}{4} = \\frac{1}{2}$."]);
n("ZLO_003", "Stejný jmenovatel znamená, že stačí sečíst čitatele.", ["\\frac{2}{5} + \\frac{1}{5}"], Z.stejny(3, 2, 7));
n("ZLO_006", "Stejný jmenovatel: odečti čitatele a výsledek zkrať.", ["\\frac{3}{4} - \\frac{1}{4}"], Z.stejny(5, 2, 8, "−"), ["Jmenovatelé jsou stejné, odečteme čitatele: $3 - 1 = 2$, tedy $\\frac{2}{4}$.", "Zkrátíme dvěma: $\\frac{2}{4} = \\frac{1}{2}$."]);
n("ZLO_007", "Jmenovatel je u obou 6. Odečti čitatele a pak zkus zkrátit.", ["\\frac{5}{6} - \\frac{1}{6}"], Z.stejny(7, 3, 9, "−"), ["Jmenovatelé jsou stejné, odečteme čitatele: $5 - 1 = 4$, tedy $\\frac{4}{6}$.", "Zkrátíme dvěma: $\\frac{4}{6} = \\frac{2}{3}$."]);
n("SES_ZLO_01", "Obě části pizzy jsou v devítinách. Sečti, kolik devítin snědli dohromady, a výsledek zkrať.", ["\\frac{2}{9}", "\\frac{4}{9}"], Z.stejny(3, 4, 10), ["Jmenovatel je u obou 9, sečteme čitatele: $2 + 4 = 6$, tedy $\\frac{6}{9}$.", "Zkrátíme třemi: $\\frac{6}{9} = \\frac{2}{3}$."]);
n("SES_ZLO_02", "Stejný jmenovatel 10: odečti čitatele a výsledek zkrať.", ["\\frac{7}{10} − \\frac{3}{10}"], Z.stejny(9, 4, 12, "−"), ["Jmenovatel je u obou 10, odečteme čitatele: $7 - 3 = 4$, tedy $\\frac{4}{10}$.", "Zkrátíme dvěma: $\\frac{4}{10} = \\frac{2}{5}$."]);
n("SES_ZLO_06", "Šestiny od šestin: odečti čitatele a zkrať.", ["\\frac{5}{6} − \\frac{1}{6}"], Z.stejny(7, 2, 10, "−"), ["Jmenovatel je u obou 6, odečteme čitatele: $5 - 1 = 4$, tedy $\\frac{4}{6}$.", "Zkrátíme dvěma: $\\frac{4}{6} = \\frac{2}{3}$."]);
n("G05_01", "Modrá i červená část jsou v pětinách. Sečti pětiny.", ["\\frac{1}{5} + \\frac{2}{5}"], Z.stejny(2, 3, 7));
n("G05_02", "Čtvrtiny od čtvrtin: odečti čitatele a výsledek zkrať.", ["\\frac{3}{4} - \\frac{1}{4}"], Z.stejny(5, 1, 8, "−"));
n("G05_03", "Chybějící zlomek najdeš odečtením: od výsledku odečti to, co už máš.", ["\\frac{5}{6}", "\\frac{1}{6} + \\square"], Z.stejny(7, 3, 9, "−"));

// ═════ Sčítání a odčítání s různým jmenovatelem ═════
const kroky2 = (a, b, c, d, op) => { const L = lcm(b, d), x = (a * L) / b, y = (c * L) / d, v = op === "+" ? x + y : x - y, g = gcd(v, L); const k = [`Najdeme nejmenší společný jmenovatel čísel ${b} a ${d}: je to ${L}.`, `Převedeme: $\\frac{${a}}{${b}} = \\frac{${x}}{${L}}$ a $\\frac{${c}}{${d}} = \\frac{${y}}{${L}}$.`, `${op === "+" ? "Sečteme" : "Odečteme"} čitatele: $\\frac{${x}}{${L}} ${op === "+" ? "+" : "-"} \\frac{${y}}{${L}} = \\frac{${v}}{${L}}$${g > 1 ? `, zkrátíme ${g}: $\\frac{${v / g}}{${L / g}}$` : ""}.`]; return k; };
n("ZLO_004", "Třetiny a čtvrtiny se sečíst nedají. Nejdřív najdi společný jmenovatel.", ["\\frac{1}{3}", "\\frac{1}{4}"], Z.nsn(2, 5), kroky2(1, 3, 1, 4, "+"));
n("ZLO_005", "Šestka je násobek dvojky. Převeď polovinu na šestiny.", ["\\frac{1}{2}"], Z.rozsir(1, 3, 6), kroky2(1, 2, 1, 6, "+"));
n("ZLO_008", "Čtyřka je násobek dvojky: převeď $\\frac{1}{2}$ na čtvrtiny.", ["\\frac{1}{2}"], Z.rozsir(1, 3, 9), kroky2(3, 4, 1, 2, "-"));
n("ZLO_011", "Jmenovatelé 3 a 4 jsou různé. Jaký je jejich nejmenší společný násobek?", ["\\frac{2}{3}", "\\frac{3}{4}"], Z.nsn(3, 5), kroky2(2, 3, 3, 4, "+"));
n("ZLO_012", "Čtvrtiny a pětiny: najdi společný jmenovatel a oba zlomky rozšiř.", ["\\frac{1}{4}", "\\frac{2}{5}"], Z.nsn(3, 4), kroky2(1, 4, 2, 5, "+"));
n("ZLO_013", "Jmenovatelé 6 a 4. Pozor, nejmenší společný jmenovatel není 24.", ["\\frac{5}{6}", "\\frac{3}{4}"], Z.nsn(6, 8), kroky2(5, 6, 3, 4, "+"));
n("ZLO_016", "Šestka je násobek trojky. Převeď $\\frac{2}{3}$ na šestiny.", ["\\frac{2}{3}"], Z.rozsir(1, 4, 8), kroky2(5, 6, 2, 3, "-"));
n("ZLO_017", "Osmička je násobek čtyřky: převeď čtvrtiny na osminy.", ["\\frac{3}{4}"], Z.rozsir(2, 3, 9), kroky2(7, 8, 3, 4, "-"));
n("ZLO_018", "Čtvrtiny a třetiny: společný jmenovatel je násobek 4 i 3.", ["\\frac{5}{4}", "\\frac{2}{3}"], Z.nsn(3, 5), kroky2(5, 4, 2, 3, "-"));
n("ZLO_041", "Jmenovatelé 8 a 12. Hledej nejmenší číslo, které jde vydělit oběma.", ["\\frac{3}{8}", "\\frac{5}{12}"], Z.nsn(6, 8), kroky2(3, 8, 5, 12, "+"));
n("ZLO_042", "Dvanáctiny a osminy: nejmenší společný jmenovatel je 24, ne 96.", ["\\frac{11}{12}", "\\frac{3}{8}"], Z.nsn(6, 9), kroky2(11, 12, 3, 8, "-"));
n("ZLO_047", "Devítka je násobek trojky: převeď $\\frac{2}{3}$ na devítiny.", ["\\frac{2}{3}"], Z.rozsir(1, 3, 9), kroky2(5, 9, 2, 3, "+"));
n("ZLO_048", "Desítka je násobek pětky. Převeď pětiny na desetiny a pak výsledek zkrať.", ["\\frac{4}{5}"], Z.rozsir(3, 5, 10), kroky2(4, 5, 3, 10, "-"));
const kroky3 = (zl, ops) => { const L = zl.reduce((s, [, b]) => lcm(s, b), 1); const x = zl.map(([a, b]) => (a * L) / b); let v = x[0]; ops.forEach((o, i) => { v = o === "+" ? v + x[i + 1] : v - x[i + 1]; }); const g = gcd(v, L); const vyraz = x.map((c, i) => (i ? ` ${ops[i - 1] === "+" ? "+" : "-"} ` : "") + `\\frac{${c}}{${L}}`).join(""); return [`Nejmenší společný jmenovatel čísel ${zl.map(([, b]) => b).join(", ")} je ${L}.`, `Převedeme: ${zl.map(([a, b], i) => `$\\frac{${a}}{${b}} = \\frac{${x[i]}}{${L}}$`).join(", ")}.`, `Spočítáme čitatele: $${vyraz} = \\frac{${v}}{${L}}$${g > 1 ? (L / g === 1 ? ` $= ${v / g}$` : `, zkrátíme ${g}: $\\frac{${v / g}}{${L / g}}$`) : ""}.`]; };
n("ZLO_014", "Tři různé jmenovatele 3, 4 a 6. Najdi číslo, které jde vydělit všemi třemi.", ["\\frac{2}{3} + \\frac{3}{4} - \\frac{1}{6}"], Z.nsn(4, 6), kroky3([[2, 3], [3, 4], [1, 6]], ["+", "-"]));
n("ZLO_015", "Jmenovatelé 2, 3 a 6: šestka jde vydělit dvojkou i trojkou.", ["\\frac{1}{2} + \\frac{1}{3} + \\frac{1}{6}"], Z.rozsir(2, 3, 6), kroky3([[1, 2], [1, 3], [1, 6]], ["+", "+"]));
n("ZLO_035", "Jmenovatelé 6, 4 a 3. Jaké nejmenší číslo jde vydělit všemi?", ["\\frac{1}{6} + \\frac{1}{4} + \\frac{1}{3}"], Z.nsn(4, 6), kroky3([[1, 6], [1, 4], [1, 3]], ["+", "+"]));
n("SES_ZLO_07", "Tři zlomky s jmenovateli 6, 4 a 8. Najdi společný jmenovatel pro všechny tři.", ["\\frac{5}{6}", "\\frac{3}{4}", "\\frac{1}{8}"], Z.nsn(6, 8), kroky3([[5, 6], [3, 4], [1, 8]], ["-", "+"]));
n("G05_06", "Dvanáctka jde vydělit 6 i 3. Převeď všechno na dvanáctiny.", ["\\frac{5}{6}", "\\frac{1}{3}"], Z.rozsir(2, 3, 12));
n("ZLO_061", "Čtyři zlomky se jmenovateli 3, 4, 6 a 8. Převeď je všechny na stejný jmenovatel a pak počítej zleva.", ["\\frac{2}{3} - \\frac{1}{4} + \\frac{5}{6} - \\frac{3}{8}"], Z.nsn(6, 8), kroky3([[2, 3], [1, 4], [5, 6], [3, 8]], ["-", "+", "-"]));
n("G05_07", "Nejdřív spočítej zvlášť součet a zvlášť rozdíl. Teprve pak je od sebe odečti.", ["\\frac{3}{8}", "\\frac{1}{2}", "\\frac{5}{6}", "\\frac{1}{3}"], Z.rozsir(1, 2, 8));
n("G05_05", "Hledané číslo je rozdíl: od $\\frac{1}{4}$ odečti $-\\frac{3}{5}$. Odečíst záporné číslo je totéž jako přičíst kladné.", ["-\\frac{3}{5}", "\\frac{1}{4}"], Z.nsn(4, 3));

// ═════ Násobení a dělení ═════
const kNas = (a, b, c, d) => { const p = a * c, q = b * d, g = gcd(p, q); return ["Násobíme čitatel čitatelem a jmenovatel jmenovatelem.", `$\\frac{${a} \\cdot ${c}}{${b} \\cdot ${d}} = \\frac{${p}}{${q}}$`, g > 1 ? `Zkrátíme ${g}: $\\frac{${p}}{${q}} = ${q / g === 1 ? p / g : `\\frac{${p / g}}{${q / g}}`}$.` : `Zlomek $\\frac{${p}}{${q}}$ už zkrátit nejde.`]; };
const kDel = (a, b, c, d) => { const p = a * d, q = b * c, g = gcd(p, q); return [`Dělit zlomkem znamená násobit převráceným zlomkem: $\\frac{${a}}{${b}} : \\frac{${c}}{${d}} = \\frac{${a}}{${b}} \\cdot \\frac{${d}}{${c}}$.`, `$\\frac{${a} \\cdot ${d}}{${b} \\cdot ${c}} = \\frac{${p}}{${q}}$`, g > 1 ? `Zkrátíme ${g}: $${q / g === 1 ? p / g : `\\frac{${p / g}}{${q / g}}`}$.` : `Zlomek už zkrátit nejde.`]; };
n("ZLO_009", "U násobení zlomků není potřeba společný jmenovatel. Násob přímo.", ["\\frac{1}{2} \\times \\frac{1}{3}"], Z.nasob(1, 3, 1, 4));
n("ZLO_010", "Násob čitatele a jmenovatele zvlášť. Trojka nahoře i dole se dá zkrátit hned.", ["\\frac{2}{3} \\times \\frac{3}{4}"], Z.nasob(3, 5, 5, 6), kNas(2, 3, 3, 4));
n("ZLO_019", "Pětka je v čitateli i ve jmenovateli. Můžeš ji zkrátit ještě před násobením.", ["\\frac{3}{5} \\times \\frac{5}{6}"], Z.nasob(2, 7, 7, 8), kNas(3, 5, 5, 6));
n("ZLO_020", "Sedmička nahoře i dole: zkrať ji předem a počítání bude snazší.", ["\\frac{4}{7} \\times \\frac{7}{8}"], Z.nasob(3, 4, 4, 9), kNas(4, 7, 7, 8));
n("ZLO_021", "Násob čitatele a jmenovatele. Než začneš, podívej se, co jde zkrátit křížem.", ["\\frac{2}{3} \\times \\frac{9}{10}"], Z.nasob(3, 4, 8, 9), kNas(2, 3, 9, 10));
n("ZLO_039", "Velká čísla nenásob hned. Nejdřív zkrať křížem: 5 s 25 a 12 s 6.", ["\\frac{5}{6} \\times \\frac{12}{25}"], Z.nasob(3, 4, 8, 15), kNas(5, 6, 12, 25));
n("ZLO_050", "Než vynásobíš, zkrať křížem: 3 s 9 a 8 se 4.", ["\\frac{3}{4} \\times \\frac{8}{9}"], Z.nasob(2, 5, 15, 16), kNas(3, 4, 8, 9));
n("SES_ZLO_05", "Násob čitatel čitatelem a jmenovatel jmenovatelem, potom zkrať.", ["\\frac{3}{5} \\cdot \\frac{1}{3}"], Z.nasob(2, 7, 1, 2), kNas(3, 5, 1, 3));
n("G05_08", "Násobení zlomků: čitatel krát čitatel, jmenovatel krát jmenovatel.", ["\\frac{1}{2} \\cdot \\frac{3}{5}"], Z.nasob(1, 3, 2, 5));
n("G05_10", "Celé číslo 7 si představ jako $\\frac{7}{1}$. Co se pak zkrátí?", ["\\frac{2}{7} \\cdot 7"], Z.nasob(3, 5, 5, 1));
n("ZLO_022", "Dělení zlomkem se převádí na násobení. Kterým zlomkem budeš násobit?", ["\\div \\frac{1}{2}"], Z.prevrat(2, 5), kDel(3, 4, 1, 2));
n("ZLO_023", "Dělíš zlomkem $\\frac{4}{9}$: převrať ho a násob.", ["\\div \\frac{4}{9}"], Z.prevrat(3, 7), kDel(2, 3, 4, 9));
n("ZLO_024", "Dělení převeď na násobení převráceným zlomkem. Pětky se pak zkrátí.", ["\\div \\frac{5}{4}"], Z.prevrat(5, 6), kDel(5, 8, 5, 4));
n("ZLO_040", "Převrať dělitele $\\frac{7}{4}$ a násob. Sedmičky se zkrátí.", ["\\div \\frac{7}{4}"], Z.prevrat(3, 8), kDel(7, 8, 7, 4));
n("G05_09", "Dělit zlomkem $\\frac{1}{2}$ je totéž jako násobit převráceným zlomkem.", [": \\frac{1}{2}"], Z.prevrat(1, 3));
n("G05_13", "Hledaný zlomek dostaneš dělením: výsledek děleno tím, co už znáš.", ["\\frac{8}{15}", "\\frac{4}{9}"], Z.prevrat(8, 15));
n("G05_11", "Nejdřív závorka. Než začneš násobit, zkrať křížem 14 s 21 a 25 s 15.", ["\\left(\\frac{14}{15} \\cdot \\frac{25}{21}\\right)"], Z.nasob(14, 15, 5, 7));
n("G05_12", "Dělení převeď na násobení převráceným zlomkem. Pak si všimni, kolik je v příkladu záporných čísel.", [": \\frac{9}{8}"], Z.minusKrat());
n("SES_ZLO_08", "Násobení má přednost před odčítáním. Začni součinem.", ["\\frac{3}{5} \\cdot \\frac{10}{9}"], Z.prednost());
n("ZLO3_01", "Nejdřív dělení a násobení, odčítání až nakonec. Dělení převeď na násobení převráceným zlomkem.", ["\\frac{8}{9} : \\frac{16}{15}", "\\frac{5}{6} \\cdot \\frac{4}{5}"], Z.prevrat(16, 15));
n("ZLO3_02", "Desetinné číslo převeď na zlomek: $2{,}5$ jsou dvě a půl, tedy $\\frac{5}{2}$. Pak násobení před sčítáním.", ["(-2{,}5)"], Z.desetinne("$0{,}5$", 1, 2));
n("ZLO3_09", "Dělení má přednost před odčítáním. Pozor na znaménko: odčítáš záporné číslo.", ["\\frac{5}{6} : \\left(-\\frac{10}{9}\\right)"], Z.prevrat(10, 9));

// ═════ Smíšená čísla ═════
n("ZLO_025", "Dvě celé jsou kolik čtvrtin? Přičti k nim ještě tři čtvrtiny.", ["2\\frac{3}{4}"], Z.smis(1, 2, 5));
n("ZLO_026", "Kolik pětin jsou tři celé? Přičti k nim dvě pětiny.", ["3\\frac{2}{5}"], Z.smis(2, 1, 3));
n("ZLO_027", "Kolikrát se trojka vejde do sedmi? To jsou celé, zbytek je čitatel.", ["\\frac{7}{3}"], Z.naSmis(9, 4));
n("ZLO_028", "Kolikrát se čtyřka vejde do jedenácti? Zbytek zůstane jako zlomek.", ["\\frac{11}{4}"], Z.naSmis(8, 3));
n("SES_ZLO_04", "Vyděl 13 čtyřmi: podíl jsou celé, zbytek je čitatel.", ["\\frac{13}{4}"], Z.naSmis(11, 3));
n("ZLO_031", "Obě smíšená čísla převeď na nepravé zlomky se stejným jmenovatelem, nebo sečti zvlášť celé a zvlášť zlomky.", ["3\\frac{1}{2}", "1\\frac{3}{4}"], Z.smis(2, 1, 2), ["Sečteme celé: $3 + 1 = 4$.", "Sečteme zlomky: $\\frac{1}{2} + \\frac{3}{4} = \\frac{2}{4} + \\frac{3}{4} = \\frac{5}{4} = 1\\frac{1}{4}$.", "Dohromady: $4 + 1\\frac{1}{4} = 5\\frac{1}{4}$."]);
n("ZLO_032", "Převeď obě smíšená čísla na třetiny. Pak odečti čitatele.", ["5\\frac{1}{3}", "2\\frac{2}{3}"], Z.smis(4, 1, 3), ["Převedeme na nepravé zlomky: $5\\frac{1}{3} = \\frac{16}{3}$ a $2\\frac{2}{3} = \\frac{8}{3}$.", "Odečteme: $\\frac{16}{3} - \\frac{8}{3} = \\frac{8}{3}$.", "Převedeme zpět: $\\frac{8}{3} = 2\\frac{2}{3}$."]);
n("ZLO_033", "Smíšené číslo nejdřív převeď na nepravý zlomek. Pak násob.", ["1\\frac{1}{2}"], Z.smis(2, 1, 2), ["Převedeme: $1\\frac{1}{2} = \\frac{3}{2}$.", "Násobíme: $\\frac{3}{2} \\cdot \\frac{2}{3} = \\frac{6}{6}$.", "$\\frac{6}{6} = 1$."]);
n("ZLO_034", "Převeď $2\\frac{1}{4}$ na čtvrtiny a dělení na násobení převráceným zlomkem.", ["2\\frac{1}{4}"], Z.smis(1, 3, 4), ["Převedeme: $2\\frac{1}{4} = \\frac{9}{4}$.", "Dělení je násobení převráceným: $\\frac{9}{4} \\cdot \\frac{4}{3} = \\frac{36}{12}$.", "$\\frac{36}{12} = 3$."]);
n("ZLO_043", "Převeď obě čísla na nepravé zlomky. Potom najdi společný jmenovatel.", ["2\\frac{3}{4}", "1\\frac{1}{2}"], Z.smis(1, 3, 4), ["Převedeme: $2\\frac{3}{4} = \\frac{11}{4}$ a $1\\frac{1}{2} = \\frac{3}{2} = \\frac{6}{4}$.", "Sečteme: $\\frac{11}{4} + \\frac{6}{4} = \\frac{17}{4}$.", "Převedeme zpět: $\\frac{17}{4} = 4\\frac{1}{4}$."]);
n("ZLO_044", "Obě čísla jsou v třetinách. Převeď je na nepravé zlomky a odečti.", ["3\\frac{1}{3}", "1\\frac{2}{3}"], Z.smis(2, 2, 3), ["Převedeme: $3\\frac{1}{3} = \\frac{10}{3}$ a $1\\frac{2}{3} = \\frac{5}{3}$.", "Odečteme: $\\frac{10}{3} - \\frac{5}{3} = \\frac{5}{3}$.", "Převedeme zpět: $\\frac{5}{3} = 1\\frac{2}{3}$."]);
n("ZLO_045", "Smíšená čísla se nenásobí po částech. Nejdřív z obou udělej nepravé zlomky.", ["2\\frac{1}{5}", "1\\frac{2}{3}"], Z.smis(1, 3, 5), ["Převedeme: $2\\frac{1}{5} = \\frac{11}{5}$ a $1\\frac{2}{3} = \\frac{5}{3}$.", "Násobíme a pětky zkrátíme: $\\frac{11}{5} \\cdot \\frac{5}{3} = \\frac{11}{3}$.", "Převedeme zpět: $\\frac{11}{3} = 3\\frac{2}{3}$."]);
n("ZLO_046", "Převeď obě smíšená čísla na nepravé zlomky a dělení na násobení převráceným.", ["3\\frac{3}{4}", "1\\frac{1}{2}"], Z.smis(2, 1, 4), ["Převedeme: $3\\frac{3}{4} = \\frac{15}{4}$ a $1\\frac{1}{2} = \\frac{3}{2}$.", "Násobíme převráceným: $\\frac{15}{4} \\cdot \\frac{2}{3} = \\frac{30}{12} = \\frac{5}{2}$.", "Převedeme zpět: $\\frac{5}{2} = 2\\frac{1}{2}$."]);
n("SES_ZLO_09", "Smíšená čísla převeď na nepravé zlomky. Čtvrtiny a třetiny pak převeď na dvanáctiny.", ["\\frac{1}{4}", "\\frac{2}{3}"], Z.smis(1, 3, 4));
n("G05_04", "Vidíš smíšená čísla? Nejdřív z nich udělej nepravé zlomky, pak hledej společný jmenovatel.", ["2\\frac{1}{3}", "1\\frac{5}{6}"], Z.smis(1, 5, 6));
n("G05_14", "Obě smíšená čísla převeď na pětiny. Pak dělení jako násobení převráceným zlomkem.", ["1\\frac{3}{5}", "2\\frac{2}{5}"], Z.smis(2, 1, 5));
n("ZLO3_04", "Nejdřív závorka. Smíšená čísla převeď na nepravé zlomky.", ["\\left(1\\frac{1}{2} - \\frac{5}{6}\\right)", "2\\frac{1}{4}"], Z.smis(1, 1, 2));
n("SES_ZLO_16", "Začni čitatelem velkého zlomku: převeď $2\\frac{1}{3}$ na šestiny. Velká zlomková čára znamená dělení.", ["2\\frac{1}{3} - \\frac{5}{6}"], Z.slozeny());

// ═════ Krácení ═════
const kZkr = (a, b) => { const g = gcd(a, b); return [`Hledáme největšího společného dělitele čísel ${a} a ${b}: je to ${g}.`, `Vydělíme čitatel i jmenovatel: $${a} : ${g} = ${a / g}$, $${b} : ${g} = ${b / g}$.`, `Základní tvar: $\\frac{${a / g}}{${b / g}}$.`]; };
n("ZLO_029", "Najdi největší číslo, kterým jde vydělit 12 i 18.", ["\\frac{12}{18}"], Z.nsd(16, 24), kZkr(12, 18));
n("ZLO_030", "Číslo 15 i 25 končí pětkou nebo nulou. Čím je tedy obě vydělíš?", ["\\frac{15}{25}"], Z.nsd(14, 21), kZkr(15, 25));
n("ZLO_038", "Najdi největšího společného dělitele 24 a 36. Klidně zkracuj po menších krocích.", ["\\frac{24}{36}"], Z.nsd(18, 30), kZkr(24, 36));
n("ZLO_049", "Velká čísla zkracuj postupně: nejdřív třeba dvěma, pak dál.", ["\\frac{48}{72}"], Z.nsd(36, 48), kZkr(48, 72));
n("SES_ZLO_03", "Které největší číslo dělí 18 i 24?", ["\\frac{18}{24}"], Z.nsd(20, 30), kZkr(18, 24));
n("G05_15", "Šestka i devítka jsou v násobilce trojky.", ["\\frac{6}{9}"], Z.nsd(10, 15));

// ═════ Porovnávání ═════
n("ZLO_036", "Převeď oba zlomky na stejný jmenovatel. Pak stačí porovnat čitatele.", ["\\frac{3}{4}", "\\frac{5}{6}"], Z.porovnej(2, 3, 3, 5));
n("ZLO_037", "Osminy a šestiny: převeď je na čtyřiadvacetiny a porovnej čitatele.", ["\\frac{7}{8}", "\\frac{5}{6}"], Z.porovnej(3, 4, 4, 5));
n("ZLO_P01", "Jmenovatelé jsou stejné. Rozhoduje jen čitatel.", ["\\frac{2}{5}", "\\frac{3}{5}"], Z.porovnej(4, 7, 6, 7));
n("ZLO_P02", "Stejný čitatel: představ si koláč rozdělený na 2 a na 3 díly. Který díl je větší?", ["\\frac{1}{2}", "\\frac{1}{3}"], Z.porovnej(1, 4, 1, 5));
n("ZLO_P03", "Převeď zlomek na desetinné číslo: kolik je 3 děleno 4?", ["\\frac{3}{4}"], Z.desetinne("$0{,}25$", 1, 4));
n("ZLO_P04", "Zlomek převeď na desetinné číslo vydělením čitatele jmenovatelem.", ["\\frac{2}{3}"], Z.desetinne("$0{,}2$", 1, 5));
n("ZLO_P05", "Sedminy a desetiny: převeď je na stejný jmenovatel 70.", ["\\frac{5}{7}", "\\frac{7}{10}"], Z.porovnej(3, 7, 2, 5));
n("ZLO_P06", "U záporných čísel je větší to, které leží blíž nule. Porovnej nejdřív $\\frac{2}{3}$ a $\\frac{3}{4}$ bez minusu.", ["-\\frac{2}{3}", "-\\frac{3}{4}"], Z.porovnej(3, 5, 2, 3));
n("G05_17", "Převeď poloviny i třetiny na šestiny a porovnej čitatele.", [], Z.porovnej(2, 5, 1, 3));
n("G05_18", "Všechny možnosti jsou záporné. Nejmenší je ta, která je nejdál od nuly. Převeď je na dvanáctiny.", [], Z.porovnej(5, 6, 3, 4));
n("G05_66", "Převeď všechny tři zlomky na stejný jmenovatel. Pak je seřaď podle čitatele.", ["\\frac{5}{8}", "\\frac{3}{5}", "\\frac{7}{12}"], Z.porovnej(5, 8, 3, 5));
n("ZLO_065", "Tři zlomky porovnáš, když je převedeš na stejný jmenovatel. Jmenovatelé 4, 3 a 10 mají společný násobek 60.", ["\\frac{3}{4}, \\frac{2}{3}, \\frac{7}{10}"], Z.porovnej(2, 3, 7, 10));

// ═════ Číselná osa a část obrazce ═════
n("ZLN1_01", "Spočítej, na kolik stejných dílů je obdélník rozdělený a kolik z nich je šedých.", ["šedá"], Z.zbytek(3, 8));
n("ZLN1_02", "Spočítej všechny výseče a šedé výseče. Zlomek pak zkrať.", ["šedé výseče"], Z.nsd(4, 6));
n("ZLN1_03", "Ptáme se na část, která NENÍ šedá. Spočítej bílé čtverečky.", ["není šedá"], Z.zbytek(6, 9));
n("ZLN1_04", "Na kolik dílků je rozdělený úsek od 0 do 1? Pak spočítej dílky od nuly k bodu X.", ["bodu X"], null);
n("ZLN1_07", "Ptáme se na bílou část. Od všech dílků odečti červené a modré.", ["bílá"], Z.zbytek(7, 12));
n("G05_16", "Na kolik stejných dílků je rozdělený úsek od 0 do 1? Jeden dílek je jaký zlomek?", [], null);
n("G05_19", "Bod leží mezi 1 a 2. Na kolik dílků je tento úsek rozdělený?", [], Z.smis(1, 1, 3));
n("G05_20", "Číslo uprostřed mezi dvěma čísly je jejich průměr: sečti je a vyděl dvěma.", ["\\frac{2}{3}", "\\frac{3}{4}"], Z.nsn(3, 4));
n("ZLO_070", "Číslo uprostřed je průměr: sečti oba zlomky a výsledek vyděl dvěma.", ["\\frac{1}{4}", "\\frac{3}{4}"], Z.stejny(1, 3, 4), ["Číslo uprostřed je průměr obou zlomků.", "Součet: $\\frac{1}{4} + \\frac{3}{4} = \\frac{4}{4} = 1$.", "Polovina: $1 : 2 = \\frac{1}{2}$."]);

// ═════ Přednost operací, závorky, složené zlomky ═════
n("G05_21", "Pozor na pořadí: násobení má přednost před sčítáním.", ["\\frac{1}{4} \\cdot 2"], Z.prednost());
n("G05_22", "Nejdřív závorka, potom násobení.", ["\\left(\\frac{1}{3} + \\frac{1}{6}\\right)"], Z.zavorka());
n("G05_23", "Spočítej zvlášť obě závorky. Potom dělení převeď na násobení převráceným zlomkem.", ["\\left(\\frac{3}{4} - \\frac{1}{6}\\right)", "\\left(\\frac{1}{2} + \\frac{1}{3}\\right)"], Z.zavorka());
n("G05_25", "Nejdřív závorka, pak násobení a odčítání až nakonec.", ["\\left(\\frac{1}{2} + \\frac{5}{6}\\right)"], Z.prednost());
n("ZLO_051", "Spočítej každou závorku zvlášť. Výsledky pak vynásob.", ["(\\frac{3}{4} + \\frac{1}{3})", "(2 - \\frac{1}{2})"], Z.zavorka());
n("ZLO_052", "Obě závorky spočítej zvlášť. Dělení pak převeď na násobení převráceným zlomkem.", ["(\\frac{5}{6} - \\frac{1}{4})", "(\\frac{1}{3} + \\frac{1}{4})"], Z.zavorka());
n("ZLO_058", "Dvě závorky: v každé najdi společný jmenovatel. Výsledky pak vynásob.", ["(\\frac{1}{2} + \\frac{1}{3})", "(\\frac{1}{4} + \\frac{1}{6})"], Z.nsn(4, 6));
n("ZLO_067", "Nejdřív umocni zlomek: na druhou se umocní čitatel i jmenovatel.", ["(\\frac{2}{3})^{2}"], zk("Kolik je $\\left(\\frac{3}{5}\\right)^2$?", f(9, 25), [f(6, 10), f(9, 5)], "Ano, čitatel i jmenovatel se umocní na druhou.", "Umocni čitatel i jmenovatel: $3 \\cdot 3$ a $5 \\cdot 5$."));
n("ZLO3_06", "Nejdřív závorka, pak druhá mocnina a dělení až nakonec. Pozor: mocnina záporného čísla na druhou je kladná.", ["\\left(\\frac{2}{3} - \\frac{3}{4}\\right)^{2}"], Z.minusKrat());
n("ZLO3_10", "Desetinná čísla převeď na zlomky: $0{,}25$ je čtvrtina a $1{,}2$ je $\\frac{6}{5}$. Pak nejdřív závorka.", ["0{,}25", "1{,}2"], Z.desetinne("$0{,}75$", 3, 4));
n("ZLO3_05", "Spočítej zvlášť A a zvlášť B. Průměr dvou čísel je jejich součet děleno dvěma.", ["A = \\frac{5}{6} - \\frac{1}{4}", "B = \\frac{5}{6} : \\frac{1}{4}"], Z.prevrat(1, 4));
n("SES_ZLO_12", "Velká zlomková čára znamená dělení. Nejdřív spočítej čitatel nahoře.", ["\\frac{3}{4} - \\frac{1}{2}"], Z.slozeny());
n("SES_ZLO_13", "Spočítej zvlášť horní a dolní část. V každé má násobení a dělení přednost.", ["\\frac{4}{9} \\cdot \\left(-\\frac{3}{6}\\right)", "\\frac{5}{6} \\div \\frac{5}{4}"], Z.slozeny());
n("SES_ZLO_14", "Spočítej zvlášť čitatel a jmenovatel velkého zlomku. Dole má dělení přednost před sčítáním.", ["\\frac{6}{7} \\div 2"], Z.slozeny());
n("SES_ZLO_15", "Spočítej horní a dolní část zvlášť. Dole nejdřív násobení, pak odčítání.", ["1 - \\frac{1}{4}", "2 \\cdot \\frac{5}{8} - 2"], Z.slozeny());
n("ZLO3_03", "Velká zlomková čára je dělení. Spočítej zvlášť horní součet a dolní rozdíl.", ["\\frac{3}{8} + \\frac{5}{12}", "\\frac{7}{6} - \\frac{3}{4}"], Z.slozeny());
n("ZLO3_07", "Spočítej horní a dolní část složeného zlomku. Pak vyděl a nakonec vynásob.", ["1 - \\frac{2}{5}", "1 + \\frac{3}{10}"], Z.slozeny());
n("ZLO3_08", "Začni úplně dole: $2 + \\frac{1}{3}$. Pak jednička děleno tímto číslem.", ["2 + \\frac{1}{3}"], zk("Kolik je $1 : \\frac{4}{3}$?", f(3, 4), [f(4, 3), f(1, 3)], "Ano, jedna děleno zlomkem je převrácený zlomek.", "Dělit zlomkem znamená násobit převráceným: $1 \\cdot \\frac{3}{4}$."));
n("G05_24", "Velká zlomková čára je dělení. Spočítej horní součet a porovnej ho se spodním číslem.", ["\\frac{2}{3} + \\frac{1}{4}"], Z.slozeny());
n("ZLO_057", "Postupuj od konce: nejdřív $\\frac{3}{5}$ z 90, potom třetina z výsledku.", ["\\frac{3}{5}"], Z.cast(3, 5, 40));
n("ZLO_063", "Postupuj odzadu: nejdřív $\\frac{4}{7}$ z 35, pak $\\frac{3}{5}$ z výsledku.", ["\\frac{4}{7}"], Z.cast(2, 7, 28));
n("ZLO_068", "Spočítej zvlášť čtvrtinu a třetinu ze 48. Obě pak odečti od 48.", [], Z.cast(1, 4, 60), ["Čtvrtina ze 48: $48 : 4 = 12$.", "Třetina ze 48: $48 : 3 = 16$.", "Zbyde: $48 - 12 - 16 = 20$."]);
n("ZLO_059", "Část z celku zapiš jako zlomek: kolik ku kolika. Pak zkrať.", [], Z.nsd(30, 40), ["Část zapíšeme zlomkem: $\\frac{45}{60}$.", "Největší společný dělitel 45 a 60 je 15.", "Zkrátíme: $\\frac{45}{60} = \\frac{3}{4}$."]);
n("ZLO_062", "Druhé číslo dostaneš odečtením: součet minus to, které znáš.", ["\\frac{5}{3}", "\\frac{7}{12}"], Z.rozsir(2, 3, 12));

// ═════ Rovnice se zlomky ═════
n("ZLO_053", "Zlomků se zbavíš, když celou rovnici vynásobíš společným jmenovatelem 3 a 4.", ["\\frac{x}{3} + \\frac{x}{4}"], Z.rovnice(2, 5), ["Vynásobíme celou rovnici dvanácti (společný jmenovatel 3 a 4).", "$4x + 3x = 84$, tedy $7x = 84$.", "$x = 84 : 7 = 12$."]);
n("ZLO_054", "Vynásob obě strany rovnice nejmenším společným násobkem 2 a 5.", ["\\frac{x}{2} - \\frac{x}{5}"], Z.rovnice(3, 4), ["Vynásobíme celou rovnici deseti.", "$5x - 2x = 30$, tedy $3x = 30$.", "$x = 30 : 3 = 10$."]);
n("ZLO_055", "Jmenovatelé jsou 3 a 4. Vynásob jejich společným násobkem celou rovnici.", ["\\frac{2}{3} x", "\\frac{1}{4}", "\\frac{3}{4}"], Z.rovnice(3, 4), ["Vynásobíme celou rovnici dvanácti: $8x + 3 = 9$.", "Odečteme 3: $8x = 6$.", "$x = \\frac{6}{8} = \\frac{3}{4}$."]);
n("ZLO_060", "Vynásob obě strany čísly ve jmenovatelích (3 a 4). Zbavíš se tak zlomků.", ["(x-1)/3", "(x+1)/4"], Z.rovnice(3, 4), ["Vynásobíme obě strany dvanácti: $4(x - 1) = 3(x + 1)$.", "Roznásobíme: $4x - 4 = 3x + 3$.", "Převedeme: $4x - 3x = 3 + 4$, tedy $x = 7$."]);
n("ZLO_066", "Dva zlomky s jedničkou v čitateli se rovnají, když se rovnají jmenovatelé.", ["1/(x+1)"], null, ["Oba zlomky mají v čitateli 1, musí se tedy rovnat jmenovatelé.", "$x + 1 = 4$", "$x = 3$"]);
n("ZLO_069", "Jmenovatelé 4 a 6 mají nejmenší společný násobek 12. Tím vynásob celou rovnici.", ["\\frac{x}{4} + \\frac{x}{6}"], Z.rovnice(2, 3), ["Vynásobíme celou rovnici dvanácti.", "$3x + 2x = 60$, tedy $5x = 60$.", "$x = 60 : 5 = 12$."]);
n("ZLO_056", "Číslo označ x. Jeho polovina je $\\frac{x}{2}$. Sestav rovnici.", ["jeho polovinu"], zk("Číslo zvětšené o svou třetinu je 8. Která rovnice to popisuje?", "$x + \\frac{x}{3} = 8$", ["$\\frac{x}{3} = 8$", "$x + 3 = 8$"], "Ano: číslo plus jeho třetina.", "Číslo je x, jeho třetina je $\\frac{x}{3}$, dohromady 8."), ["Číslo označíme x, jeho polovina je $\\frac{x}{2}$: $x + \\frac{x}{2} = 15$.", "Vynásobíme dvěma: $2x + x = 30$, tedy $3x = 30$.", "$x = 10$."]);

// ═════ Slovní úlohy ═════
n("ZLO_064", "Sečti, kolik snědli dohromady. Zbytek je to, co chybí do celé pizzy.", ["\\frac{3}{8}", "\\frac{1}{4}"], Z.zbytek(5, 8));
n("SES_ZLO_10", "Sečti tulipány a růže. Trávník je zbytek do celé zahrady.", ["\\frac{3}{8}", "\\frac{1}{4}"], Z.zbytek(5, 8));
n("SES_ZLO_11", "Převeď všechny zlomky na dvanáctiny. Dolití přičti, odčerpání odečti.", ["\\frac{7}{12}", "\\frac{1}{6}", "\\frac{1}{4}"], Z.rozsir(1, 6, 12));
n("SES_ZLO_17", "Na začátku je plná nádoba, tedy 1. Vypité a odčerpané odečti, dolité přičti.", ["\\frac{3}{8}", "\\frac{1}{4}", "\\frac{1}{6}"], Z.nsn(8, 6));
n("SES_ZLO_18", "Pozor: $\\frac{1}{3}$ je ze zbytku, ne z celku. Zjisti, jaká část celku zbyla na třetí den.", ["ze zbytku", "18 kg"], Z.zbytek(2, 5));
n("ZLO_L1_S1", "Kolik dílků má celá pizza? To je jmenovatel. Kolik jich Anička snědla? To je čitatel.", ["8 stejných dílků", "3 dílky"], null);
n("ZLO_L1_S2", "Část zapiš jako zlomek: dal jsi 4 kostičky z kolika? Pak zlomek zkrať.", ["12 kostiček", "4 kostičky"], Z.nsd(4, 12));
n("ZLO_L1_S3", "Sečti díly, které jste snědli. Kolik dílů má celý dort?", ["6 stejných dílů"], Z.nsd(3, 6));
n("ZLO_L1_S4", "Kolik dětí ze všech nosí brýle? Zapiš to zlomkem a zkrať.", ["20 dětí", "5 z nich"], Z.nsd(5, 20));
n("ZLO_L1_S5", "Od toho, co máš, odečti, co vypiješ. Oba zlomky jsou ve čtvrtinách.", ["\\frac{3}{4}", "\\frac{1}{4}"], Z.stejny(3, 1, 4, "−"));
n("G05_26", "Celá čokoláda jsou $\\frac{4}{4}$. Odečti snědenou část.", ["\\frac{1}{4}"], Z.zbytek(1, 3));
n("G05_27", "Nejdřív zjisti jednu pětinu z 20 žáků. Pak vezmi dvě pětiny.", ["\\frac{2}{5}"], Z.cast(3, 4, 20));
n("G05_28", "Třetiny a šestiny: převeď dopolední část na šestiny a sečti.", ["\\frac{1}{3}", "\\frac{1}{6}"], Z.rozsir(1, 3, 6));
n("G05_29", "Pozor na „ze zbývající vody“: druhá část se počítá ze zbytku, ne z 24 litrů.", ["ze zbývající vody"], Z.cast(1, 4, 24));
n("G05_30", "Sečti, jakou část knihy přečetla za dva dny. Zbytek pak přepočítej na strany.", ["\\frac{2}{5}", "\\frac{1}{3}"], Z.nsn(5, 3));

// ═════ Testové úlohy (cermat-200) ═════
n("t02_01", "Čtvrtiny a šestiny: najdi nejmenší číslo, které jde vydělit 4 i 6.", ["\\frac{1}{4} + \\frac{1}{6}"], Z.nsn(6, 9));
n("t02_02", "Pětiny a čtvrtiny se odečíst nedají. Převeď je na společný jmenovatel.", ["\\frac{3}{5} − \\frac{1}{4}"], Z.nsn(3, 4));
n("t02_03", "Trojka nahoře i dole: zkrať ji ještě před násobením.", ["\\frac{2}{3} \\times \\frac{3}{4}"], Z.nasob(3, 5, 5, 6));
n("t02_04", "Dělení převeď na násobení převráceným zlomkem. Pětky se pak zkrátí.", ["\\div \\frac{5}{3}"], Z.prevrat(5, 3));
n("t02_05", "Dvojku zapiš jako sedminy. Kolik sedmin jsou dvě celé?", ["2 + \\frac{3}{7}"], Z.smis(2, 3, 7));
n("t02_06", "Kolik pětin jsou tři celé? Přičti k nim dvě pětiny.", ["\\frac{2}{5}"], Z.smis(2, 1, 4));
n("t02_07", "Osminy a dvanáctiny převeď na stejný jmenovatel 24 a porovnej čitatele.", ["\\frac{5}{8}", "\\frac{7}{12}"], Z.porovnej(3, 8, 5, 12));
n("t02_08", "„Třetina z“ znamená krát $\\frac{1}{3}$. Vynásob oba zlomky.", ["jedna třetina z tří čtvrtin"], Z.nasob(1, 2, 2, 5));
n("t02_09", "Devítka je násobek trojky. Převeď $\\frac{1}{3}$ na devítiny.", ["\\frac{1}{3}"], Z.rozsir(2, 3, 9));
n("t02_10", "Násob jen čitatel: $4 \\cdot 10$. Pak vyděl jmenovatelem.", ["\\frac{4}{5} \\times 10"], Z.cast(3, 5, 20));
n("t02_11", "Smíšená čísla převeď na nepravé zlomky. Třetiny a čtvrtiny pak na dvanáctiny.", ["2\\frac{1}{3}", "1\\frac{3}{4}"], Z.smis(1, 2, 3));
n("t02_12", "Nejdřív závorka se společným jmenovatelem. Násobení dvanácti až potom.", ["(\\frac{3}{4} − \\frac{1}{6})"], Z.zavorka());
n("t02_13", "Nejdřív dělení v závorce: převrať $\\frac{4}{9}$ a násob. Odečítání až potom.", ["(\\frac{2}{3} \\div \\frac{4}{9})"], Z.prevrat(4, 9));
n("t02_14", "Sečti, kolik přečetla za dva dny. Zbývá to, co chybí do celé knihy.", ["\\frac{2}{5}", "\\frac{1}{4}"], Z.zbytek(13, 20));
n("t02_15", "Jmenovatelé 6, 8 a 24: čtyřiadvacítka jde vydělit šesti i osmi.", ["\\frac{5}{6} − \\frac{3}{8} + \\frac{7}{24}"], Z.rozsir(5, 6, 24));
n("t02_16", "Nejdřív zjisti jednu osminu z 56. Pak vezmi tři osminy.", ["\\frac{3}{8}"], Z.cast(3, 8, 40));
n("t02_17", "Vynásob celou rovnici společným jmenovatelem 3 a 4. Zlomky zmizí.", ["\\frac{x}{3} + \\frac{x}{4}"], Z.rovnice(2, 5), ["Vynásobíme celou rovnici dvanácti (společný jmenovatel 3 a 4).", "$4x + 3x = 84$, tedy $7x = 84$.", "$x = 84 : 7 = 12$."]);
n("t02_18", "Spočítej obě závorky zvlášť. Potom dělení a násobení zleva doprava.", ["(\\frac{2}{3} + \\frac{1}{2})", "(\\frac{5}{6} − \\frac{1}{4})"], Z.zavorka());
n("t02_19", "Zjisti, jakou část nádrže naplní každé potrubí za 1 hodinu. Pak části sečti.", ["za 6 h", "za 4 h", "za 12 h"], zk("Potrubí naplní nádrž za 5 hodin. Jakou část naplní za 1 hodinu?", f(1, 5), [f(5, 1), f(1, 10)], "Ano, za hodinu pětinu nádrže.", "Za 5 hodin celou nádrž, za 1 hodinu tedy pětinu."));
n("t02_20", "Začni od C, které znáš. Pozor: „o $\\frac{1}{3}$ menší“ znamená odečíst třetinu z C.", ["C = 60"], Z.cast(1, 3, 60));

// ═════ Gemini 08 (Začínám) ═════
n("G08_16", "Polovinu převeď na čtvrtiny. Pak sečti čtvrtiny.", ["\\dfrac{1}{2}"], Z.rozsir(1, 3, 6));
n("G08_17", "Hlavní zlomková čára znamená dělení: horní zlomek děleno dolním.", [], Z.slozeny());

// ── kontrola a zápis ──
const chybi = [...ulohy.keys()].filter((id) => !N[id]);
if (chybi.length) chyba(`bez nápovědy: ${chybi.join(", ")}`);
for (const [id, z] of Object.entries(N)) {
  if (z.zkus && (z.zkus.spravna < 0 || z.zkus.spravna >= z.zkus.moznosti.length)) chyba(`${id}: zkus bez správné možnosti`);
  const kroky = z.kroky ?? ulohy.get(id).reseni_kroky;
  if (/GCD|LSJ/.test(kroky.join(" "))) chyba(`${id}: postup s anglickou zkratkou`);
}
const pocty = { ulohy: Object.keys(N).length, zkus: Object.values(N).filter((z) => z.zkus).length, svit: Object.values(N).filter((z) => z.svit).length, kroky: Object.values(N).filter((z) => z.kroky).length };
console.log(`nápovědy: ${pocty.ulohy} úloh, „Zkus sám“ ${pocty.zkus}, rozsvícení ${pocty.svit}, nový postup ${pocty.kroky} | chyb: ${chyb}`);
if (chyb) process.exit(1);
fs.mkdirSync("src/data/napovedy", { recursive: true });
fs.writeFileSync("src/data/napovedy/zlomky.json", JSON.stringify(N, null, 1) + "\n");
console.log("zapsáno do src/data/napovedy/zlomky.json");
