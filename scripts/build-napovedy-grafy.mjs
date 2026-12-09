// Nápověda po krocích, sedmá dávka: všech 132 úloh tématu Grafy a logika pro 9. třídu (stejný postup jako slovní úlohy).
// Posloupnosti se skládají podle typu (aritmetická, geometrická, druhé mocniny, součet dvou předchozích, rostoucí rozdíly,
// n-tý člen, počet členů, součty), u grafů, tabulek, obrazců a logických úloh je zápis psaný ručně.
// U každé úlohy: věta „kam se dívat“ (nesmí prozradit výsledek), co v zadání rozsvítit, „Zkus sám“ (stejný krok na jiných
// číslech, výsledek spočítaný programem) a tam, kde měl postup jen 1–2 kroky, nový postup ve třech krocích.
// Kontroly: rozsvícené části jsou v zadání a nepřekrývají se ani nechytí kus jiného čísla, „kam“ neobsahuje výsledek,
// „Zkus sám“ nemá stejný výsledek jako úloha, nový postup obsahuje čísla z odpovědi. Spuštění: node scripts/build-napovedy-grafy.mjs
import fs from "node:fs";

const TEMA = "grafy_logika";
const ulohy = new Map();
for (const soubor of ["databaze", "cermat-200", "konstrukce-interaktivni", "doplnky-uhly-souhrnne"]) {
  for (const e of JSON.parse(fs.readFileSync(`src/data/${soubor}.json`, "utf8")).examples) if (e.tema === TEMA && !ulohy.has(e.id)) ulohy.set(e.id, e);
}
let chyb = 0;
const chyba = (t) => { chyb++; console.log("CHYBA:", t); };
const f = (x) => (x < 0 ? "−" + String(-x) : String(x)).replace(".", ",");
const uniq = (a) => [...new Set(a)];
const ZA = { 1: "první", 2: "druhý", 3: "třetí", 4: "čtvrtý", 5: "pátý", 6: "šestý", 7: "sedmý", 8: "osmý", 9: "devátý", 10: "desátý" };

/** „Zkus sám“: číselné možnosti seřazené, bez duplicit, správná se dohledá. */
function zk(otazka, spravne, spatne, ok, chybaText) {
  const moznosti = uniq([String(spravne), ...spatne.map(String)]).filter((m) => m !== "NaN").slice(0, 3);
  if (moznosti.length < 2) chyba(`zkus „${otazka}“ má málo možností`);
  const num = (m) => parseFloat(m.replace("−", "-").replace(",", "."));
  if (moznosti.every((m) => !Number.isNaN(num(m)))) moznosti.sort((a, b) => num(a) - num(b));
  return { otazka, moznosti, spravna: moznosti.indexOf(String(spravne)), ok, chyba: chybaText, _vysledek: String(spravne) };
}
const seznam = (a) => a.map(f).join(", ");
const zapis = {};
const u = (id, kam, svit, zkus, kroky) => {
  if (zapis[id]) chyba(`${id} dvakrát`);
  zapis[id] = { kam, svit, zkus, ...(kroky ? { kroky } : {}) };
};

// ─── Posloupnosti podle typu ────────────────────────────────────────────────
const rozdily = (a) => a.slice(1).map((x, i) => x - a[i]);
/** Další člen aritmetické posloupnosti. zk = jiná posloupnost pro „Zkus sám“. */
function ar(id, s, z) {
  const d = s[1] - s[0], n = s.at(-1) + d;
  const zd = z[1] - z[0], zn = z.at(-1) + zd;
  u(id, "Porovnej vždy dvě sousední čísla. O kolik se každé další liší od předchozího? Je to pořád stejně?", [seznam(s)],
    zk(`Které číslo následuje: ${seznam(z)}, …?`, f(zn), [f(zn + zd), f(z.at(-1) + 2 * zd + 1), f(zn - 1)], `Ano: rozdíl je vždy ${f(Math.abs(zd))}, ${f(z.at(-1))} ${zd > 0 ? "+" : "−"} ${f(Math.abs(zd))} = ${f(zn)}.`, "Odečti dvě sousední čísla. Ten rozdíl se opakuje, přičti ho k poslednímu číslu."),
    [`Rozdíly sousedních čísel: ${rozdily(s).map((x) => f(x)).join("; ")}.`, `Každé další číslo je o ${f(Math.abs(d))} ${d > 0 ? "větší" : "menší"}.`, `${f(s.at(-1))} ${d > 0 ? "+" : "−"} ${f(Math.abs(d))} = ${f(n)}`]);
  return n;
}
function ge(id, s, z, svit) {
  const q = s[1] / s[0], n = s.at(-1) * q;
  const zq = z[1] / z[0], zn = z.at(-1) * zq;
  const slovo = (k) => (k >= 1 ? `${f(k)}krát větší` : `${f(1 / k)}krát menší`);
  const op = (x, k) => (k >= 1 ? `${f(x)} · ${f(k)}` : `${f(x)} : ${f(1 / k)}`);
  u(id, "Tady se sousední čísla neliší o stejné číslo. Zkus, kolikrát je každé další větší (nebo menší) než předchozí.", [svit ?? seznam(s)],
    zk(`Které číslo následuje: ${seznam(z)}, …?`, f(zn), zq >= 1 ? [f(z.at(-1) + (z.at(-1) - z.at(-2))), f(zn * zq), f(zn + 1)] : [f(z.at(-1) - 1), f(zn + 1), f(z.at(-1) * 2)], `Ano: každé další číslo je ${slovo(zq)}, ${op(z.at(-1), zq)} = ${f(zn)}.`, "Vyděl dvě sousední čísla. Kolikrát se číslo zvětší (zmenší), tolikrát ho změň i u posledního."),
    [`${op(s[0], q)} = ${f(s[1])}, ${op(s[1], q)} = ${f(s[2])}`, `Každé další číslo je ${slovo(q)} než předchozí.`, `${op(s.at(-1), q)} = ${f(n)}`]);
  return n;
}
function mocniny(id, s, start, exp, z0) {
  const n = (start + s.length) ** exp, jm = exp === 2 ? "druhé mocniny" : "třetí mocniny", zn = (z0 + 4) ** exp;
  const zs = [0, 1, 2, 3].map((i) => (z0 + i) ** exp);
  u(id, `Zkus u každého čísla najít, jaké číslo se samo se sebou ${exp === 2 ? "vynásobilo" : "vynásobilo třikrát"}. Nejsou to ${jm}?`, [seznam(s)],
    zk(`Které číslo následuje: ${seznam(zs)}, …?`, f(zn), [f(zs[3] + (zs[3] - zs[2])), f((z0 + 5) ** exp), f(zn - 1)], `Ano: jsou to ${jm} čísel ${z0} až ${z0 + 3}, další je ${z0 + 4}${exp === 2 ? "²" : "³"} = ${f(zn)}.`, `Napiš si pod čísla, čí ${jm} to jsou. Pokračuj dalším číslem.`),
    [`${s.map((x, i) => `${f(x)} = ${start + i}${exp === 2 ? "²" : "³"}`).join(", ")}`, `Jsou to ${jm} čísel ${start} až ${start + s.length - 1}, další je ${start + s.length}${exp === 2 ? "²" : "³"}.`, `${start + s.length}${exp === 2 ? "²" : "³"} = ${f(n)}`]);
  return n;
}
function souctem(id, s, k, z) {
  const n = s.slice(-k).reduce((a, b) => a + b, 0), zn = z.slice(-k).reduce((a, b) => a + b, 0);
  const kolik = k === 2 ? "dvou" : "tří";
  u(id, `Rozdíly tady pravidelné nejsou. Zkus sečíst ${k === 2 ? "dvě" : "tři"} čísla vedle sebe a porovnej s tím, co následuje.`, [seznam(s)],
    zk(`Každé číslo je součtem ${kolik} předchozích. Které následuje: ${seznam(z)}, …?`, f(zn), [f(z.at(-1) + (z.at(-1) - z.at(-2))), f(z.at(-1) * 2), f(zn + 1)], `Ano: ${z.slice(-k).map(f).join(" + ")} = ${f(zn)}.`, `Sečti posledních ${k === 2 ? "dvě" : "tři"} čísla.`),
    [`${s.slice(0, k).map(f).join(" + ")} = ${f(s[k])}, ${s.slice(1, k + 1).map(f).join(" + ")} = ${f(s[k + 1])}`, `Každé číslo je součtem ${kolik} předchozích.`, `${s.slice(-k).map(f).join(" + ")} = ${f(n)}`]);
  return n;
}
/** Rozdíly sousedních čísel rostou o stejné číslo. */
function rostouci(id, s, z) {
  const r = rozdily(s), dr = r[1] - r[0], dalsi = r.at(-1) + dr, n = s.at(-1) + dalsi;
  const zr = rozdily(z), zdal = zr.at(-1) + (zr[1] - zr[0]), zn = z.at(-1) + zdal;
  u(id, "Odečti sousední čísla a napiš si rozdíly pod sebe. Všimni si, jak se mění samotné rozdíly.", [seznam(s)],
    zk(`Které číslo následuje: ${seznam(z)}, …?`, f(zn), [f(z.at(-1) + zr.at(-1)), f(zn + (zr[1] - zr[0])), f(zn - 1)], `Ano: rozdíly jsou ${zr.join(", ")}, další je ${zdal}, ${f(z.at(-1))} + ${zdal} = ${f(zn)}.`, "Rozdíly sousedních čísel rostou pokaždé o stejné číslo. Najdi další rozdíl a přičti ho."),
    [`Rozdíly: ${r.join(", ")}`, `Rozdíly rostou vždy o ${dr}, další rozdíl je ${dalsi}.`, `${f(s.at(-1))} + ${dalsi} = ${f(n)}`]);
  return n;
}
/** n-tý člen aritmetické posloupnosti. */
function nAr(id, s, n, z, zn, svit) {
  const d = s[1] - s[0], v = s[0] + (n - 1) * d;
  const zd = z[1] - z[0], zv = z[0] + (zn - 1) * zd;
  u(id, `Od prvního čísla k ${n}. členu uděláš ${n - 1} stejných kroků. Jak velký je jeden krok?`, [svit ?? seznam(s)],
    zk(`Jaký je ${zn}. člen posloupnosti ${seznam(z)}, …?`, f(zv), [f(z[0] + zn * zd), f(zn * zd), f(zv + 1)], `Ano: ${f(z[0])} ${zd > 0 ? "+" : "−"} ${zn - 1} · ${f(Math.abs(zd))} = ${f(zv)}.`, `K prvnímu číslu přičti (počet členů − 1) krát rozdíl, tedy ${zn - 1} krát, ne ${zn} krát.`),
    [`Rozdíl sousedních členů je ${f(d)}.`, `Od 1. k ${n}. členu je to ${n - 1} kroků: ${n - 1} · ${f(Math.abs(d))} = ${f((n - 1) * Math.abs(d))}.`, `${f(s[0])} ${d > 0 ? "+" : "−"} ${f((n - 1) * Math.abs(d))} = ${f(v)}`]);
  return v;
}
function nGe(id, s, n, z, zn, svit) {
  const q = s[1] / s[0], v = s[0] * q ** (n - 1);
  const zq = z[1] / z[0], zv = z[0] * zq ** (zn - 1);
  const cl = (a, q0, m) => { const r = [...a]; while (r.length < m) r.push(r.at(-1) * q0); return r; };
  u(id, `Každý další člen dostaneš násobením stejným číslem. Kterým? Pak pokračuj až k ${n}. členu.`, [svit ?? seznam(s)],
    zk(`Jaký je ${zn}. člen posloupnosti ${seznam(z)}, …?`, f(zv), [f(zv * zq), f(zv / zq), f(z[0] + (zn - 1) * (z[1] - z[0]))], `Ano: ${seznam(cl(z, zq, zn))}.`, "Násob pořád stejným číslem a počítej členy, dokud nedojdeš k tomu správnému."),
    [`Každý další člen je ${f(q)}krát větší.`, `Členy: ${seznam(cl(s, q, n))}`, `${n}. člen je ${f(v)}.`]);
  return v;
}
function pocet(id, s, posledni, z, zpos) {
  const d = s[1] - s[0], v = (posledni - s[0]) / d + 1;
  const zd = z[1] - z[0], zv = (zpos - z[0]) / zd + 1;
  u(id, "Kolik kroků vede od prvního čísla k poslednímu? Pozor, členů je o jeden víc než kroků.", [`${seznam(s)}, ..., ${f(posledni)}`],
    zk(`Kolik členů má posloupnost ${seznam(z)}, …, ${zpos}?`, f(zv), [f(zv - 1), f(zv + 1)], `Ano: (${zpos} − ${z[0]}) : ${zd} = ${zv - 1} kroků, členů je ${zv}.`, "Spočítej kroky: (poslední − první) : rozdíl. Členů je o jeden víc."),
    [`Rozdíl je ${d}. Od ${s[0]} do ${posledni} je (${posledni} − ${s[0]}) : ${d} = ${v - 1} kroků.`, "Členů je o jeden víc než kroků.", `${v - 1} + 1 = ${v}`]);
  return v;
}
/** Součet aritmetické posloupnosti (Gaussův trik). */
function soucet(id, prvni, posledni, pocetCl, svit, z) {
  const v = ((prvni + posledni) * pocetCl) / 2;
  const [zp, zl, zc] = z, zv = ((zp + zl) * zc) / 2, zd = (zl - zp) / (zc - 1);
  u(id, "Sečti první a poslední číslo, pak druhé a předposlední. Čeho si všimneš? Kolik takových dvojic je?", [svit],
    zk(`Kolik je ${zp} + ${zp + zd} + … + ${zl}? (Je to ${zc} čísel, každé o ${zd} větší.)`, f(zv), [f((zp + zl) * zc), f(zv + zl), f(zv - zp)], `Ano: (${zp} + ${zl}) · ${zc} : 2 = ${f(zv)}.`, "Dvojice první + poslední dává pořád stejný součet. Vynásob ho počtem čísel a vyděl dvěma."),
    [`Čísel je ${pocetCl}. Dvojice první + poslední: ${prvni} + ${posledni} = ${prvni + posledni}.`, `Dvojic se stejným součtem je ${pocetCl} : 2 = ${f(pocetCl / 2)}.`, `${prvni + posledni} · ${f(pocetCl / 2)} = ${f(v)}`]);
  return v;
}

const S = (t) => t.split(",").map((x) => Number(x.trim()));
const KONTROLA = {}; // id → spočítaná odpověď (porovná se s uloženou)
const k = (id, v) => { KONTROLA[id] = v; };

k("CIS_001", ar("CIS_001", S("2,4,6,8"), S("3,6,9,12")));
k("CIS_002", ar("CIS_002", S("1,3,5,7"), S("2,5,8,11")));
k("CIS_003", ar("CIS_003", S("5,10,15,20"), S("4,8,12,16")));
k("CIS_004", ar("CIS_004", S("100,90,80,70"), S("90,84,78,72")));
k("CIS_005", ge("CIS_005", S("1,2,4,8"), S("1,3,9,27")));
k("CIS_006", ge("CIS_006", S("3,6,12,24"), S("2,6,18,54")));
k("CIS_007", mocniny("CIS_007", S("1,4,9,16"), 1, 2, 3));
k("CIS_008", ar("CIS_008", S("0,3,6,9,12"), S("1,5,9,13")));
k("CIS_009", ge("CIS_009", S("2,6,18,54"), S("1,4,16,64")));
k("CIS_010", ar("CIS_010", S("50,45,40,35"), S("60,56,52,48")));
k("CIS_011", souctem("CIS_011", S("1,1,2,3,5,8"), 2, S("2,2,4,6,10")));
k("CIS_012", mocniny("CIS_012", S("1,8,27,64"), 1, 3, 2));
k("CIS_013", ar("CIS_013", S("3,7,11,15"), S("2,8,14,20")));
k("CIS_014", rostouci("CIS_014", S("1,3,6,10,15"), S("2,4,7,11")));
k("CIS_015", souctem("CIS_015", S("2,3,5,8,13"), 2, S("1,4,5,9,14")));
k("CIS_016", ge("CIS_016", S("64,32,16,8"), S("81,27,9,3")));
k("CIS_017", nAr("CIS_017", S("3,7,11,15"), 5, S("2,5,8,11"), 6, "3, 7, 11, 15, ..."));
k("CIS_018", soucet("CIS_018", 1, 10, 10, "1 + 2 + 3 + ... + 10", [1, 20, 20]));
k("CIS_019", nGe("CIS_019", S("2,6,18"), 4, S("3,6,12"), 5, "2, 6, 18, ..."));
k("CIS_020", rostouci("CIS_020", S("1,2,4,7,11"), S("3,4,6,9,13")));
k("CIS_021", nAr("CIS_021", S("5,8,11"), 10, S("4,6,8"), 12, "5, 8, 11, ..."));
k("CIS_022", ge("CIS_022", S("5,10,20,40"), S("3,9,27,81")));
k("CIS_023", soucet("CIS_023", 2, 20, 10, "2 + 4 + 6 + ... + 20", [3, 30, 10]));
k("CIS_024", ge("CIS_024", S("256,128,64,32"), S("243,81,27,9")));
k("CIS_025", mocniny("CIS_025", S("1,4,9,16,25"), 1, 2, 4));
k("CIS_026", nAr("CIS_026", S("2,5,8"), 20, S("1,5,9"), 15, "2, 5, 8, ..."));
k("CIS_027", soucet("CIS_027", 1, 100, 100, "prvních 100 přirozených čísel", [1, 60, 60]));
k("CIS_028", nAr("CIS_028", S("10,7,4"), 15, S("20,16,12"), 10, "10, 7, 4, ..."));
// CIS_029: vzorec
{
  const id = "CIS_029";
  u(id, "Vzorec říká, co udělat s pořadím členu n. Dosaď za n číslo, které se ptá.", ["aₙ = n² + 1", "7. člen"],
    zk("Posloupnost aₙ = n² + 1. Jaký je 5. člen?", "26", ["11", "25", "36"], "Ano: 5² + 1 = 25 + 1 = 26.", "Za n dosaď 5: nejdřív umocni, pak přičti 1."), null);
  k(id, 50);
}
k("CIS_030", ge("CIS_030", S("3,9,27,81"), S("2,8,32,128")));
k("CIS_031", soucet("CIS_031", 1, 19, 10, "1+3+5+...+19", [1, 13, 7]));
// CIS_032: Fibonacci 6. člen
{
  u("CIS_032", "Každé číslo je součtem dvou předchozích. Pokračuj, dokud nedojdeš k šestému členu.", ["(1, 1, 2, 3, 5, ...)"],
    zk("Každé číslo je součtem dvou předchozích: 2, 2, 4, 6, … Jaký je 6. člen?", "16", ["10", "12", "18"], "Ano: 2, 2, 4, 6, 10, 16.", "Sečti vždy dvě poslední čísla a počítej členy."), null);
  k("CIS_032", 8);
}
k("CIS_033", pocet("CIS_033", S("5,8,11"), 50, S("4,9,14"), 49));
k("CIS_034", nGe("CIS_034", S("1,2,4,8"), 5, S("1,3,9"), 5, "1, 2, 4, 8, ..."));
// CIS_035: součet druhých mocnin
{
  u("CIS_035", "Nejdřív každé číslo umocni, teprve potom sčítej.", ["1² + 2² + 3² + 4² + 5²"],
    zk("Kolik je 1² + 2² + 3² + 4²?", "30", ["10", "20", "100"], "Ano: 1 + 4 + 9 + 16 = 30.", "Umocni každé číslo zvlášť (2² = 4, 3² = 9 …) a teprve pak sečti."),
    ["Umocníme: 1² = 1, 2² = 4, 3² = 9, 4² = 16, 5² = 25.", "Sečteme: 1 + 4 + 9 + 16 + 25.", "= 55"]);
  k("CIS_035", 55);
}
k("CIS_036", ar("CIS_036", S("4,8,12,16"), S("6,12,18,24")));
k("CIS_037", ar("CIS_037", S("30,25,20,15"), S("40,34,28,22")));
k("CIS_038", ge("CIS_038", S("2,4,8,16,32"), S("1,3,9,27,81")));
k("CIS_039", ge("CIS_039", S("1,10,100"), S("2,20,200")));
k("CIS_040", ar("CIS_040", S("7,14,21,28"), S("8,16,24,32")));
k("CIS_041", mocniny("CIS_041", S("36,49,64,81"), 6, 2, 3));
k("CIS_042", ar("CIS_042", S("2,5,8,11"), S("1,5,9,13")));
k("CIS_043", souctem("CIS_043", S("2,4,6,10,16"), 2, S("1,3,4,7,11")));
k("CIS_044", mocniny("CIS_044", S("4,9,16,25,36"), 2, 2, 4));
k("CIS_045", soucet("CIS_045", 3, 30, 10, "3 + 6 + 9 + ... + 30", [4, 40, 10]));
k("CIS_046", nAr("CIS_046", S("1,4,7,10"), 8, S("2,7,12"), 9, "1, 4, 7, 10, ..."));
k("CIS_047", souctem("CIS_047", S("1,1,2,4,7,13"), 3, S("1,2,3,6,11")));
// CIS_048: násobení 2, 3, 4, …
{
  u("CIS_048", "Vyděl každé číslo tím předchozím. Násobí se pořád stejným číslem, nebo se násobitel mění?", ["1, 2, 6, 24"],
    zk("Které číslo následuje: 2, 4, 12, 48, …? (násobí se 2, 3, 4, …)", "240", ["96", "192", "288"], "Ano: 48 · 5 = 240.", "Násobitel roste o jedna: ·2, ·3, ·4, takže teď ·5."),
    ["1 · 2 = 2, 2 · 3 = 6, 6 · 4 = 24", "Násobitel roste o jedna, teď násobíme pěti.", "24 · 5 = 120"]);
  k("CIS_048", 120);
}
k("CIS_049", nAr("CIS_049", S("100,95,90"), 12, S("90,86,82"), 10, "100, 95, 90, ..."));
k("CIS_050", soucet("CIS_050", 1, 28, 10, "1 + 4 + 7 + ... + 28", [2, 29, 10]));
k("CIS_051", soucet("CIS_051", 1, 50, 50, "součet prvních 50 přirozených čísel", [1, 40, 40]));
k("CIS_052", souctem("CIS_052", S("3,4,7,11,18,29"), 2, S("2,5,7,12,19")));
k("CIS_053", nAr("CIS_053", S("1,3,5"), 100, S("2,5,8"), 50, "1, 3, 5, ..."));
k("CIS_054", rostouci("CIS_054", S("0,1,3,6,10,15"), S("1,2,4,7,11")));
k("CIS_055", soucet("CIS_055", 1, 29, 15, "1 + 3 + 5 + ... + 29", [1, 21, 11]));
// CIS_056: součet prvních 10 členů
{
  u("CIS_056", "Nejdřív zjisti, jaký je 10. člen. Pak sečti první a desátý a použij dvojice.", ["prvních 10 členů", "2, 5, 8, ..."],
    zk("Jaký je součet prvních 5 členů posloupnosti 1, 4, 7, …?", "35", ["13", "30", "65"], "Ano: 5. člen je 13, (1 + 13) · 5 : 2 = 35.", "Najdi poslední (5.) člen, sečti ho s prvním a vynásob počtem dvojic."),
    ["10. člen: 2 + 9 · 3 = 29.", "První + desátý: 2 + 29 = 31, takových dvojic je 10 : 2 = 5.", "31 · 5 = 155"]);
  k("CIS_056", 155);
}
k("CIS_057", pocet("CIS_057", S("3,7,11"), 99, S("2,8,14"), 98));
{
  u("CIS_058", "Za n dosaď pořadí členu. Pozor na pořadí operací: nejdřív umocni, pak násob, nakonec odečti.", ["aₙ = 2n² − 1", "7. člen"],
    zk("Posloupnost aₙ = 2n² − 1. Jaký je 4. člen?", "31", ["15", "63", "7"], "Ano: 2 · 4² − 1 = 2 · 16 − 1 = 31.", "Nejdřív 4² = 16, pak · 2, nakonec − 1."),
    ["Dosadíme n = 7: 2 · 7² − 1.", "7² = 49, 2 · 49 = 98.", "98 − 1 = 97"]);
  k("CIS_058", 97);
}
// CIS_059: rozdíly jsou druhé mocniny
{
  u("CIS_059", "Odečti sousední čísla. Rozdíly nejsou stejné, ale znáš je: nejsou to druhé mocniny?", ["1, 5, 14, 30, 55"],
    zk("Rozdíly jsou druhé mocniny: 2, 3, 7, 16, … Které číslo následuje?", "32", ["25", "41", "48"], "Ano: rozdíly 1, 4, 9, další 16, 16 + 16 = 32.", "Rozdíly jsou 1², 2², 3², … Další rozdíl je další druhá mocnina."),
    ["Rozdíly: 4, 9, 16, 25, tedy 2², 3², 4², 5².", "Další rozdíl je 6² = 36.", "55 + 36 = 91"]);
  k("CIS_059", 91);
}
k("CIS_060", soucet("CIS_060", 10, 100, 10, "10 + 20 + 30 + ... + 100", [5, 50, 10]));
k("CIS_061", nGe("CIS_061", S("1,3,9,27"), 7, S("1,2,4"), 8, "1, 3, 9, 27, ..."));
{
  u("CIS_062", "Napiš si všech pět členů pod sebe a sečti je. Členy se pokaždé zdvojnásobí.", ["prvních 5 členů", "1, 2, 4, 8, 16"],
    zk("Jaký je součet prvních 4 členů posloupnosti 1, 3, 9, 27, …?", "40", ["27", "39", "81"], "Ano: 1 + 3 + 9 + 27 = 40.", "Sečti právě první čtyři členy."),
    ["Prvních 5 členů: 1, 2, 4, 8, 16.", "Sečteme: 1 + 2 + 4 + 8 + 16.", "= 31"]);
  k("CIS_062", 31);
}
{
  u("CIS_063", "Porovnej každé číslo s dvojnásobkem předchozího. O kolik se liší?", ["1, 3, 7, 15, 31"],
    zk("Pravidlo: číslo vynásob dvěma a přičti 1. Které následuje: 2, 5, 11, 23, …?", "47", ["35", "46", "48"], "Ano: 23 · 2 + 1 = 47.", "Vynásob poslední číslo dvěma a přičti jedna."),
    ["1 · 2 + 1 = 3, 3 · 2 + 1 = 7, 7 · 2 + 1 = 15", "Pravidlo: předchozí číslo · 2 + 1.", "31 · 2 + 1 = 63"]);
  k("CIS_063", 63);
}
k("CIS_064", nAr("CIS_064", S("2,4,6,8"), 50, S("3,6,9"), 40, "2, 4, 6, 8, ..."));
{
  u("CIS_065", "Umocni čísla od 1 do 10 a sčítej postupně. Pomůže, když si mocniny napíšeš do řady.", ["1² + 2² + 3² + ... + 10²"],
    zk("Kolik je 1² + 2² + 3² + 4² + 5² + 6²?", "91", ["21", "55", "126"], "Ano: 1 + 4 + 9 + 16 + 25 + 36 = 91.", "Umocni každé číslo a teprve pak sečti."),
    ["Mocniny: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100.", "Postupně: 1 + 4 + 9 + 16 + 25 = 55, 36 + 49 + 64 + 81 + 100 = 330.", "55 + 330 = 385"]);
  k("CIS_065", 385);
}
k("G08_01", ar("G08_01", S("5,8,11,14"), S("4,9,14,19")));
k("G08_02", nGe("G08_02", S("2,4,8,16"), 5, S("1,3,9"), 5, "2, 4, 8, 16"));
k("G08_08", nAr("G08_08", S("3,7,11,15"), 7, S("2,5,8"), 8, "3, 7, 11, 15"));
k("t10_01", rostouci("t10_01", S("2,5,10,17,26"), S("1,3,7,13,21")));
k("t10_19", (() => {
  u("t10_19", "Prvních 10 členů jsou druhé mocniny čísel 1 až 10. Napiš si je a sečti.", ["součet prvních 10 členů"],
    zk("Jaký je součet prvních 4 členů řady 1, 4, 9, 16, …?", "30", ["16", "26", "100"], "Ano: 1 + 4 + 9 + 16 = 30.", "Sečti první čtyři druhé mocniny."), null);
  return 385;
})());

// ─── Grafy a tabulky ────────────────────────────────────────────────────────
const proc = (p, z, ok, chybaT) => ({ p, z, ok, chybaT });
u("KOL_1", "Najdi v grafu výseč pro zaměstnání a její procenta. Kolik je to z celého dne, tedy z 24 hodin?", ["24 hodin", "v zaměstnání"],
  zk("Činnost zabírá 50 % dne (24 h). Kolik je to hodin?", "12", ["6", "8", "50"], "Ano: 50 % je polovina, 24 : 2 = 12 hodin.", "Celý den je 100 % = 24 hodin. Procenta převeď na část z 24."));
u("KOL_2", "Najdi v grafu výseč pro spánek. Kolik procent dne zabírá? Tolik procent ze 24 hodin spočítej.", ["24 hodin", "Kolik hodin denně spí?"],
  zk("Činnost zabírá 20 % dne (24 h). Kolik je to hodin?", "4,8", ["2,4", "4", "20"], "Ano: 24 · 0,2 = 4,8 hodiny.", "20 % je 0,2. Vynásob 24 · 0,2."));
u("KOL_3", "Podívej se do grafu, kolik procent volného času připadá na sport. Tolik procent ze 144 minut spočítej a zaokrouhli.", ["144 minut", "na sport"],
  zk("Volný čas trvá 120 minut, sport z něj zabírá 25 %. Kolik minut?", "30", ["25", "48", "95"], "Ano: 120 · 0,25 = 30 minut.", "25 % je čtvrtina, 120 : 4."));
u("KOL_4", "Najdi v grafu, kolik procent žáků má nejraději matematiku. Tolik procent ze 30 žáků spočítej.", ["30 žáků", "matematiku"],
  zk("Ve třídě je 20 žáků, 25 % z nich má rádo tělocvik. Kolik žáků?", "5", ["4", "10", "25"], "Ano: 20 · 0,25 = 5 žáků.", "25 % je čtvrtina. Vyděl 20 čtyřmi."));
u("SLO_1", "Najdi pod grafem popisek čtvrtka (Čt) a přečti, kam sahá jeho sloupec na svislé ose.", ["ve čtvrtek"],
  zk("Sloupec sahá přesně do poloviny mezi čáry 20 a 30. Jakou hodnotu ukazuje?", "25", ["20", "30", "50"], "Ano, přesně uprostřed mezi 20 a 30 je 25.", "Sloupec, který končí mezi dvěma čarami, ukazuje číslo mezi nimi."));
u("SLO_2", "Přečti z grafu dva sloupce, pátek a středu. Kolik je rozdíl mezi nimi?", ["v pátek", "ve středu", "O kolik více"],
  zk("V pondělí se prodalo 45 kusů a v úterý 28. O kolik víc v pondělí?", "17", ["13", "27", "73"], "Ano: 45 − 28 = 17.", "„O kolik více“ znamená odečíst menší od většího."));
u("SLO_3", "Přečti z grafu tři sloupce: pondělí, úterý a středu. Výsledek je jejich součet.", ["celkem od pondělí do středy"],
  zk("Prodej: pondělí 25, úterý 30, středa 20. Kolik celkem?", "75", ["55", "65", "80"], "Ano: 25 + 30 + 20 = 75.", "Sečti všechny tři dny."));
u("SLO_4", "Popisky pod sloupci jsou počty sourozenců. Najdi sloupec s popiskem 1 a přečti jeho výšku.", ["právě 1 sourozence"],
  zk("U popisku „2 sourozenci“ sahá sloupec k číslu 6. Kolik žáků má 2 sourozence?", "6", ["2", "8", "12"], "Ano, výška sloupce je počet žáků: 6.", "Popisek dole říká počet sourozenců, výška sloupce počet žáků."));
u("KOL_5", "Celý koláč je 100 %. Sečti procenta, která v grafu jsou, a zjisti, kolik zbývá.", ["chybí údaj u volného času"],
  zk("Koláč má části 40 %, 35 % a jednu chybějící. Kolik procent chybí?", "25", ["15", "35", "75"], "Ano: 100 − 40 − 35 = 25 %.", "Všechny části dohromady dávají 100 %."));
u("KOL_6", "Nejdřív zjisti, kolik procent chybí do 100 %. Teprve potom spočítej tolik procent z rozpočtu.", ["chybí podíl úspor", "12 000 Kč"],
  zk("Rozpočet 10 000 Kč: nájem 50 %, jídlo 30 %, zbytek úspory. Kolik Kč jsou úspory?", "2000", ["200", "3000", "5000"], "Ano: úspory jsou 20 %, 10 000 · 0,2 = 2 000 Kč.", "Nejdřív procenta úspor (100 − 50 − 30), pak tolik procent z 10 000."));
u("SLO_5", "Znáš součet za celý týden. Sečti dny, které v grafu jsou, a odečti je od celku.", ["celkem 140 kusů", "Údaj za úterý v grafu chybí"],
  zk("Za tři dny se prodalo 100 kusů. Pondělí 30, středa 45. Kolik v úterý?", "25", ["15", "55", "75"], "Ano: 100 − 30 − 45 = 25.", "Od celku odečti všechny dny, které znáš."));
u("MOZ_1", "Najdi v grafu výseč pro spánek a její procenta. Kolik je to hodin z 24?", ["spánek"],
  zk("Činnost zabírá 30 % dne (24 h). Kolik je to hodin?", "7,2", ["3", "7", "8"], "Ano: 24 · 0,3 = 7,2 hodiny.", "30 % je 0,3. Vynásob 24 · 0,3."));
u("TAB_1", "Celkem je 140. Sečti dny, které v tabulce jsou, a odečti je od celku.", ["celkem 140 kusů", "údaj v tabulce chybí"],
  zk("Celkem 90 kusů: Po 20, St 25, Čt 30, Út chybí. Kolik v úterý?", "15", ["25", "45", "75"], "Ano: 90 − 20 − 25 − 30 = 15.", "Od celku odečti všechny známé dny."));
u("TAB_2", "V tabulce najdi sloupec „1 pes“. Přečti číslo pro Severní a pro Jižní ulici a odečti je.", ["právě 1 psa", "Severní ulici", "Jižní ulici"],
  zk("Ve sloupci „2 psi“: Severní 1 rodina, Jižní 7 rodin. O kolik víc v Jižní?", "6", ["7", "8"], "Ano: 7 − 1 = 6.", "Odečti menší číslo od většího."));
u("TAB_3", "Najdi v tabulce teplotu v Brně. Ostrava byla o něco chladnější, tak od ní odečti.", ["o 2 °C méně než v Brně"],
  zk("V Praze bylo 8 °C a v Plzni o 3 °C méně. Kolik v Plzni?", "5", ["3", "11"], "Ano: 8 − 3 = 5 °C.", "„O 3 méně“ znamená odečíst 3."));
u("FIG_1", "Počítej čtverečky po řadách odshora a řady sečti.", ["Kolik čtverečků"],
  zk("Obrazec má řady po 1, 2 a 3 čtverečcích. Kolik čtverečků má?", "6", ["3", "5", "9"], "Ano: 1 + 2 + 3 = 6.", "Sečti čtverečky ve všech řadách."));
u("FIG_2", "Každý obrazec má o jednu řadu víc a řady mají 1, 3, 5, … krychliček. Jakou řadu přidá 4. obrazec?", ["řady 1, 3, 5, …", "4. obrazec"],
  zk("Obrazec má řady 1, 3, 5, 7, 9. Kolik má krychliček?", "25", ["16", "20", "36"], "Ano: 1 + 3 + 5 + 7 + 9 = 25 (= 5²).", "Sečti všechny řady. Součet prvních lichých čísel je druhá mocnina."));
u("FIG_3", "5. obrazec je 4. obrazec a k němu jedna nová spodní řada. Kolik krychliček má ta řada?", ["5. obrazec více než 4. obrazec"],
  zk("O kolik krychliček má 4. obrazec víc než 3. obrazec?", "7", ["5", "9", "16"], "Ano: přibude řada se 7 krychličkami.", "Řady mají 1, 3, 5, 7, … 4. obrazec přidá 4. řadu."));
u("GRA2_01", "Spočítej šedé čtverečky v prvních obrazcích a sleduj, o kolik jich pokaždé přibude.", ["Šedé čtverečky tvoří vždy rámeček", "šestý obrazec"],
  zk("Rámeček kolem čtverce 6 × 6 (jen okraj). Kolik má čtverečků?", "20", ["16", "24", "36"], "Ano: 36 − 4 · 4 = 36 − 16 = 20.", "Od všech čtverečků odečti vnitřní bílé (čtverec o 2 menší)."));
u("GRA2_02", "Přibude tolik šedých čtverců, kolik bylo bílých ve 3. obrazci. Kolik bílých čtverců tam je?", ["Třetí obrazec obsahuje 9 šedých čtverců", "čtvrtý obrazec"],
  zk("Kolik bílých čtverců má 3. obrazec? (1. má 1 bílý, každý bílý se rozpadne na 8 bílých a 1 šedý)", "64", ["8", "27", "72"], "Ano: 1, 8, 64 bílých.", "Každý bílý čtverec dá 8 nových bílých. Násob osmi."));
u("GRA3_03", "Rozdíl dvou po sobě jdoucích obrazců je počet bílých čtverců v tom předchozím. Který obrazec má 64 bílých?", ["se liší o 64"],
  zk("Bílých čtverců je v obrazcích 1, 8, 64, … Kolik jich bude v dalším obrazci?", "512", ["72", "128", "448"], "Ano: 64 · 8 = 512.", "Každý bílý čtverec se rozpadne na 8 bílých."));
u("GRA3_04", "Přečti z grafu dílky u fotbalu pro 6. a 7. třídy. „O kolik procent víc“ se počítá vzhledem k tomu menšímu.", ["O kolik procent více", "ve fotbalovém oddílu"],
  zk("6. třídy mají 10 dílků, 7. třídy 8 dílků. O kolik procent víc mají 6. třídy?", "25", ["20", "80"], "Ano: rozdíl 2, vzhledem k 8: 2 : 8 = 0,25 = 25 %.", "Rozdíl vyděl tím, s čím porovnáváš (7. třídy)."),
  ["Z grafu: ve fotbalovém oddílu mají 6. třídy 6 dílků a 7. třídy 4 dílky.", "Rozdíl 6 − 4 = 2 dílky, porovnáváme s 7. třídami: 2 : 4 = 0,5.", "0,5 = 50 %, žáků 6. tříd je o 50 % víc."]);
u("GRA3_05", "Dílky na ose nemají čísla. Fotbal má o 5 žáků víc než volejbal: o kolik dílků víc má v grafu?", ["o 5 žáků více než ve volejbalovém", "volejbalového oddílu"],
  zk("Rozdíl 2 dílků odpovídá 8 žákům. Kolik žáků je 5 dílků?", "20", ["10", "16", "40"], "Ano: 1 dílek = 4 žáci, 5 · 4 = 20.", "Nejdřív zjisti, kolik žáků je jeden dílek."));
u("GRA3_06", "Sečti dílky všech 6. tříd. Poměr 2 : 3 ti řekne, kolik dílků mají dohromady 7. třídy.", ["poměr počtu žáků 6. tříd ku počtu žáků 7. tříd 2 : 3", "v atletickém oddílu"],
  zk("6. tříd je 10 dílků a poměr 6. : 7. třídám je 2 : 3. Kolik dílků mají 7. třídy?", "15", ["5", "12", "20"], "Ano: 10 : 2 · 3 = 15.", "Jeden díl poměru je 10 : 2 = 5 dílků, 7. třídy mají 3 díly."));
const vylet = ["Do aquaparku chce jet 12 žáků", "do muzea 20 % žáků a do hor 50 % žáků"];
const zVylet = zk("30 % žáků je 9 žáků. Kolik je všech žáků?", "30", ["27", "39"], "Ano: 9 : 0,3 = 30.", "Počet žáků vyděl procenty jako desetinným číslem.");
u("GRA3_07", "Kolik procent žáků chce do aquaparku? Z toho a z 12 žáků zjistíš, kolik je všech žáků.", [...vylet, "7,5 % všech žáků"], zVylet);
u("GRA3_08", "Nejdřív zjisti, kolik procent žáků chce do aquaparku (zbytek do 100 %). Odtud spočítáš, kolik je všech žáků.", vylet, zVylet,
  ["Do aquaparku chce 100 % − 50 % − 20 % = 30 % žáků.", "30 % je 12 žáků, všech je 12 : 0,3 = 40.", "Žáků je přesně 40, ne více než 40. Tvrzení neplatí: Ne."]);
u("GRA3_09", "Spočítej všechny žáky, pak kolik jich chce do hor. Od nich odečti lyžaře a snowboardisty.", [...vylet, "Na lyžování se hlásí 5 žáků, na snowboarding 3 žáci"],
  zk("Do hor chce 15 žáků, lyžovat 6 a snowboard 2. Kolik chce na turistiku?", "7", ["9", "13", "23"], "Ano: 15 − 6 − 2 = 7.", "Od všech, kdo chtějí do hor, odečti lyžaře a snowboardisty."));
const sporty = zk("Chlapci zvolili sporty 5, 3 a 4krát, dívky 6, 2 a 4krát. Kolik je dívek?", "12", ["11", "24"], "Ano: 6 + 2 + 4 = 12.", "Sečti všechny sloupce dívek.");
u("GRA3_10", "Sečti zvlášť všechny sloupce chlapců a zvlášť všechny sloupce dívek.", ["stejný počet dívek jako chlapců"], sporty,
  ["Chlapci: 8 + 4 + 4 + 6 + 2 = 24.", "Dívky: 2 + 7 + 8 + 4 + 3 = 24.", "Počty jsou stejné, tvrzení platí: Ano."]);
u("GRA3_11", "Spočítej, kolik je všech žáků, a kolik zvolilo tenis (chlapci i dívky). Pak porovnej se čtvrtinou.", ["více než čtvrtina všech žáků"],
  zk("Žáků je 40 a sport zvolilo 10 z nich. Je to víc než čtvrtina?", "Ne, přesně čtvrtina", ["Ano, víc než čtvrtina", "Ne, méně než čtvrtina"], "Ano: čtvrtina ze 40 je 10, takže je to přesně čtvrtina.", "Čtvrtina ze 40 je 40 : 4 = 10. Porovnej."));
u("GRA3_12", "Přečti, kolik chlapců a kolik dívek zvolilo fotbal. „O kolik procent víc“ se počítá vzhledem k dívkám.", ["o 300 % větší"],
  zk("Chlapců je 6, dívek 3. O kolik procent je chlapců víc?", "100", ["50", "200"], "Ano: rozdíl 3, vzhledem k 3 je to 100 %.", "Rozdíl vyděl počtem dívek a převeď na procenta."),
  ["Fotbal zvolilo 8 chlapců a 2 dívky.", "Chlapců je o 8 − 2 = 6 víc, vzhledem k dívkám: 6 : 2 = 3.", "3 = 300 %, tvrzení platí: Ano."]);
const kruhy = ["Každý další obrazec vznikne přidáním další řady bílých kruhů"];
u("GRA3_13", "Kolik bílých kruhů má první, druhý a třetí obrazec? Každá nová řada má o kruh víc než předchozí.", [...kruhy, "desátý obrazec"],
  zk("Kolik bílých kruhů má 5. obrazec (řady 1, 2, 3, 4, 5)?", "15", ["10", "21", "25"], "Ano: 1 + 2 + 3 + 4 + 5 = 15.", "Sečti kruhy ve všech řadách."),
  ["n-tý obrazec má řady s 1, 2, 3, …, n bílými kruhy.", "Desátý obrazec: 1 + 2 + … + 10 = (1 + 10) · 10 : 2.", "= 55 bílých kruhů"]);
u("GRA3_14", "Spočítej tmavé kruhy v prvních obrazcích (0, 1, …). Nejsou to druhé mocniny?", ["225 tmavých kruhů"],
  zk("Tmavých kruhů je (n − 1)². Kolikátý obrazec má 49 tmavých kruhů?", "8", ["7", "49"], "Ano: (8 − 1)² = 49.", "Najdi číslo, jehož druhá mocnina je 49, a přičti 1."),
  ["Tmavých kruhů je v obrazcích 0, 1, 4, 9, tedy (n − 1)².", "(n − 1)² = 225, takže n − 1 = 15.", "n = 16, je to 16. obrazec"]);
u("GRA3_15", "O kolik bílých kruhů se liší sousední obrazce? Tolik kruhů má nová řada. Z toho zjistíš, kolikátý je poslední obrazec.", ["se liší o 17"],
  zk("Poslední obrazec má o 9 bílých kruhů víc než předposlední. Kolik má tmavých kruhů (n − 1)²?", "64", ["49", "81"], "Ano: je to 9. obrazec, (9 − 1)² = 64.", "Rozdíl je počet kruhů v nové řadě, tedy číslo obrazce."));
u("G06_57", "Najdi pod grafem popisek středy (St) a přečti výšku jejího sloupce.", ["ve středu"],
  zk("Sloupec pátku sahá k čáře 6. Kolik km uběhl v pátek?", "6", ["5", "7"], "Ano, výška sloupce je 6 km.", "Přečti číslo na svislé ose ve výšce konce sloupce."),
  ["Najdeme pod grafem popisek St (středa).", "Sledujeme vršek sloupce vodorovně ke svislé ose.", "Sloupec sahá k 8, Lukáš uběhl ve středu 8 km."]);
u("G06_58", "Najdi v koláči výseč s popiskem čtení a přečti její procenta.", ["čtení"],
  zk("Výseč „hry“ má popisek 35 %. Kolik procent volného času tvoří hry?", "35", ["25", "40"], "Ano, 35 %.", "Procenta jsou napsaná u výseče."),
  ["V koláči najdeme výseč s popiskem čtení.", "U výseče je napsané procento.", "Čtení tvoří 25 % volného času."]);
u("G06_59", "Najdi v tabulce řádek Pátek a přečti číslo vedle něj.", ["v pátek"],
  zk("V řádku Čtvrtek je 22. Kolik jablek sklidili ve čtvrtek?", "22", ["18", "25"], "Ano, 22 jablek.", "Najdi řádek se dnem a přečti číslo ve druhém sloupci."),
  ["V tabulce najdeme řádek Pátek.", "Ve druhém sloupci je počet jablek.", "V pátek sklidili 18 jablek."]);
u("G06_60", "Najdi v grafu procenta pro sport a spočítej tolik procent z 200 žáků.", ["200 žáků", "sport"],
  zk("Odpovědělo 200 žáků, hudbu zvolilo 25 %. Kolik žáků?", "50", ["25", "75"], "Ano: 200 · 0,25 = 50.", "25 % je čtvrtina. 200 : 4."),
  ["Z grafu: sport zvolilo 35 % žáků.", "35 % = 0,35, spočítáme 0,35 · 200.", "= 70 žáků"]);
u("G06_61", "Sečti zvlášť sloupec Jídelna a zvlášť sloupec Svačina. Pak oba součty odečti.", ["v jídelně než za svačiny"],
  zk("Jídelna: 50 + 60 Kč, svačiny: 20 + 25 Kč. O kolik víc v jídelně?", "65", ["45", "110"], "Ano: 110 − 45 = 65 Kč.", "Nejdřív oba součty, pak rozdíl."));
u("G06_62", "Skupina „méně než 60 bodů“ v grafu nemá číslo. Kolik procent zbývá do 100 %? Pak tolik procent ze 400.", ["400 žáků", "méně než 60 bodů"],
  zk("Koláč: 20 % a 50 %, zbytek chybí. Kolik je to žáků ze 300?", "90", ["60", "150", "210"], "Ano: chybí 30 %, 300 · 0,3 = 90.", "Nejdřív chybějící procenta, pak tolik procent ze 300."));
u("G06_63", "Znáš součet za celý týden. Sečti dny, které v grafu jsou, a odečti je od 240.", ["Celkem se prodalo 240 lístků", "v pátek"],
  zk("Celkem 100 lístků, Po 20, Út 30, St 25. Kolik ve čtvrtek?", "25", ["15", "75"], "Ano: 100 − 20 − 30 − 25 = 25.", "Od celku odečti všechny známé dny."),
  ["Z grafu: Po 30, Út 45, St 55, Čt 50 lístků.", "Pondělí až čtvrtek: 30 + 45 + 55 + 50 = 180.", "Na pátek zbývá 240 − 180 = 60 lístků."]);
u("G08_03", "Začni u prvního čísla a každým krokem 2 odečti. Kolik kroků vede ke třetímu členu?", ["První člen řady je 10", "o 2 menší"],
  zk("První člen je 20 a každý další je o 3 menší. Jaký je třetí člen?", "14", ["11", "17"], "Ano: 20 − 3 = 17, 17 − 3 = 14.", "Ke třetímu členu vedou dva kroky."),
  ["První člen je 10.", "Druhý: 10 − 2 = 8.", "Třetí: 8 − 2 = 6"]);
u("G08_04", "Přičítej po dvou zápalkách: první obrazec, druhý, třetí.", ["První obrazec má 3 zápalky", "o 2 zápalky víc"],
  zk("První obrazec má 4 zápalky, každý další o 3 víc. Kolik má třetí?", "10", ["7", "13"], "Ano: 4, 7, 10.", "Ke třetímu obrazci přičteš dvakrát."),
  ["První obrazec: 3 zápalky.", "Druhý: 3 + 2 = 5 zápalek.", "Třetí: 5 + 2 = 7 zápalek"]);
u("G08_05", "Ke druhému obrazci stačí jeden krok: k tečkám prvního obrazce přičti, o kolik jich přibude.", ["První obrazec má 2 tečky", "o 3 tečky víc"],
  zk("První obrazec má 4 tečky, každý další o 2 víc. Kolik má druhý?", "6", ["4", "8"], "Ano: 4 + 2 = 6.", "Přičti jednou."),
  ["První obrazec má 2 tečky.", "Druhý má o 3 víc: 2 + 3.", "= 5 teček"]);
u("G08_06", "Zkus najít jedno pravidlo, které z 4 udělá 9 a z 6 udělá 13. Napadne tě násobení a k tomu něco přičíst?", ["4 → 9, 6 → 13"],
  zk("Pravidlo: číslo · 3 − 1. Na co se změní 5?", "14", ["11", "16"], "Ano: 5 · 3 − 1 = 14.", "Nejdřív násob, pak odečti."),
  ["Zkusíme · 2 + 1: 4 · 2 + 1 = 9, 6 · 2 + 1 = 13. Sedí.", "Pravidlo je: číslo vynásob dvěma a přičti 1.", "8 · 2 + 1 = 17"]);
u("G08_07", "Obrazce mají 4, 8, 12, … čtverečků. Kolikrát čtyři má pátý obrazec?", ["o 4 čtverečky víc", "pátý obrazec"],
  zk("Obrazce mají 3, 6, 9, … čtverečků. Kolik má šestý?", "18", ["15", "21"], "Ano: 6 · 3 = 18.", "n-tý obrazec má n krát tolik, kolik má první."),
  ["Obrazce mají 4, 8, 12 čtverečků.", "n-tý obrazec má 4 · n čtverečků.", "Pátý: 4 · 5 = 20"]);
u("G08_09", "Kolik židlí patří k jedné lavici? Pravidlo platí pro každý řádek tabulky.", ["k 5 lavicím"],
  zk("K jednomu stolu patří 4 židle. Kolik židlí patří k 3 stolům?", "12", ["7", "16"], "Ano: 3 · 4 = 12.", "Počet stolů vynásob počtem židlí u jednoho."),
  ["Z tabulky: 1 → 2, 2 → 4, 3 → 6.", "Ke každé lavici patří 2 židle.", "5 · 2 = 10 židlí"]);
u("G08_10", "Představ si největší smůlu: kolik míčků můžeš vytáhnout tak, aby měl každý jinou barvu?", ["aspoň dva míčky stejné barvy"],
  zk("Ve skříňce jsou míčky 4 barev. Kolik jich nejméně vytáhneš, aby dva měly stejnou barvu?", "5", ["4", "8"], "Ano: při smůle 4 různé, pátý už barvu zopakuje.", "Počet barev + 1."),
  ["Barvy jsou 3: modrá, červená, zelená.", "Při největší smůle mají první 3 míčky každý jinou barvu.", "Čtvrtý už barvu zopakuje: 4 míčky"]);
u("G08_11", "Kolik teček má střed a kolik každé rameno? Jak se ramena prodlužují s číslem obrazce?", ["20. obrazec"],
  zk("Obrazce mají 4, 7, 10 teček (střed 1 a 3 ramena). Kolik má 10. obrazec?", "31", ["30", "34"], "Ano: 3 · 10 + 1 = 31.", "Ramena · číslo obrazce + střed."));
u("G08_12", "Hledáš největší číslo, jehož druhá mocnina je ještě menší než 200. Odhadni, které číslo umocněné dá kolem 200, a ověř i to o jedna větší.", ["menších než 200"],
  zk("Kolik druhých mocnin 1², 2², 3², … je menších než 50?", "7", ["5", "8"], "Ano: 7² = 49 < 50, 8² = 64 > 50.", "Najdi poslední mocninu pod 50."));
u("G08_13", "12 rozcestníků je jedno celé kolo. Kolik rozcestníků zbývá po celém kole?", ["12 rozcestníků", "ušel 15 rozcestníků"],
  zk("Okruh má 10 rozcestníků. Začneš u 2 a ujdeš 13. U kterého skončíš?", "5", ["3", "15"], "Ano: po 10 jsi zase u 2, zbývají 3: 2 + 3 = 5.", "Odečti celé kolo a zbytek přičti."));
u("t10_02", "Každý žák hraje aspoň jednu ze dvou her. Když jednu Karel nehraje, co mu zbývá?", ["šachy nebo fotbal", "Karel nehraje fotbal"],
  zk("Každý žák jezdí na kole nebo na koloběžce. Petra nejezdí na kole. Co platí?", "Jezdí na koloběžce", ["Nejezdí na ničem", "Jezdí na kole"], "Ano, jiná možnost jí nezbývá.", "„Nebo“ znamená aspoň jedno z toho. Když jedno vyloučíš, zbude druhé."));
u("t10_03", "Tady se sousední čísla neliší o stejné číslo. Zkus, kolikrát je každé další větší než předchozí.", ["3, 6, 12, 24"],
  zk("Které číslo patří na volné místo: 2, 6, 18, ___, 162?", "54", ["36", "72"], "Ano: 18 · 3 = 54 (a 54 · 3 = 162).", "Zjisti, kolikrát se číslo zvětší, a ověř i na čísle za mezerou."),
  ["3 · 2 = 6, 6 · 2 = 12, 12 · 2 = 24", "Každý člen je dvojnásobek předchozího.", "24 · 2 = 48 (kontrola: 48 · 2 = 96)"]);
u("t10_04", "Seřaď kluky podle výšky od nejvyššího. Kdo je na konci?", ["Adam je vyšší než Bořek", "Bořek je vyšší než Cecil"],
  zk("Eva je starší než Jana, Jana je starší než Lucie. Kdo je nejstarší?", "Eva", ["Jana", "Lucie"], "Ano: Eva > Jana > Lucie.", "Seřaď je za sebou podle obou vět."),
  ["Adam > Bořek (Adam je vyšší).", "Bořek > Cecil, tedy Adam > Bořek > Cecil.", "Nejmenší je Cecil"]);
u("t10_05", "Protilehlé stěny mají součet 7. Kolik musíš přičíst k číslu nahoře, aby vyšlo 7?", ["Protilehlé stěny dávají vždy 7", "Číslo 3 je nahoře"],
  zk("Protilehlé stěny dávají 7. Vpředu je 2. Co je vzadu?", "5", ["4", "6"], "Ano: 7 − 2 = 5.", "Od 7 odečti číslo na viditelné stěně."));
u("t10_06", "Najdi vztah mezi třemi čísly v řádku, který platí pro první i druhý řádek. Zkus sčítat.", ["[2, 5, 3], [4, 10, 6]"],
  zk("Platí a + c = b. Řádek [5, 12, ?]. Co je místo otazníku?", "7", ["6", "17"], "Ano: 5 + 7 = 12.", "Prostřední číslo je součet krajních. Odečti."));
u("t10_08", "Spočítej, kolik míst zaberou jednociferná čísla. Pak dvojciferná po dvou místech.", ["na 15. místě"],
  zk("Jaká číslice je na 12. místě řady 12345678910111213…?", "1", ["0", "2"], "Ano: 10. a 11. místo je 10, 12. místo je první číslice čísla 11.", "1–9 zabere 9 míst, pak každé číslo 2 místa."));
u("t10_09", "Začni tím, co víš jistě: kde je hračka. Kam pak může kniha?", ["Kniha není v červené", "Hračka je v modré"],
  zk("Tři šuplíky: horní, prostřední, dolní. Klíče jsou v prostředním, nůžky nejsou v horním. Kde jsou nůžky?", "V dolním", ["V horním", "V prostředním"], "Ano: prostřední zabraly klíče, horní je vyloučený.", "Vyškrtej, co je obsazené nebo zakázané."));
u("t10_10", "O kolik zápalek přibude s každým dalším čtverečkem? Kolik jich má první?", ["1 čtvereček = 4 zápalky", "10 čtverečků"],
  zk("1 trojúhelník = 3 zápalky, 2 = 5, 3 = 7. Kolik zápalek má 6 trojúhelníků?", "13", ["12", "18"], "Ano: 2 · 6 + 1 = 13.", "Každý další přidá 2 zápalky, první má 3."));
u("t10_12", "Každé číslo je součtem dvou předchozích. Která dvě čísla jsou poslední?", ["1, 1, 2, 3, 5, 8, 13, 21"],
  zk("Každé číslo je součtem dvou předchozích: 3, 4, 7, 11, … Které následuje?", "18", ["15", "22"], "Ano: 7 + 11 = 18.", "Sečti poslední dvě čísla."));
u("t10_14", "Jak se z prvního čísla v závorce stane druhé? Zkus ho vynásobit sebou samým.", ["(3, 9), (5, 25), (7, 49)"],
  zk("Druhé číslo je druhá mocnina prvního. (6, ?)", "36", ["12", "18"], "Ano: 6² = 36.", "6 · 6."));
u("t10_16", "Začni řádkem nebo sloupcem, kde chybí jen jedno číslo. Součet je vždy 15.", ["součet v každém řádku, sloupci i diagonále je 15", "Vlevo nahoře je 2, uprostřed 5 a pod dvojkou 7"],
  zk("V řádku magického čtverce (součet 15) jsou 8 a 1. Jaké číslo chybí?", "6", ["7", "9"], "Ano: 15 − 8 − 1 = 6.", "Od 15 odečti známá čísla."));
u("t10_18", "Začni podmínkami, které určují místo přesně: kdo je první a kdo poslední. Pak doplň zbytek.", ["(4) D skončil jako první", "(5) C skončil poslední"],
  zk("Tři běžci: X doběhl před Y, Z doběhl poslední. Jaké je pořadí?", "X, Y, Z", ["Y, X, Z", "Z, X, Y"], "Ano.", "Poslední je dané, zbývající seřaď podle první podmínky."));

// ─── Kontroly ────────────────────────────────────────────────────────────────
const cislaOdpovedi = (o) => (String(o).replace(/\(.*?\)/g, "").match(/\d+(?:,\d+)?/g) ?? []);
const vystup = {};
for (const [id, e] of ulohy) {
  const z = zapis[id];
  if (!z) { chyba(`${id} nemá zápis`); continue; }
  if (KONTROLA[id] !== undefined) {
    const ulozena = parseFloat(String(e.odpoved).replace("−", "-").replace(",", "."));
    if (Math.abs(ulozena - KONTROLA[id]) > 1e-9) chyba(`${id}: spočítáno ${KONTROLA[id]}, uloženo ${e.odpoved}`);
  }
  // svit: v zadání, nepřekrývá se, nechytí kus jiného čísla
  const rozsahy = [];
  for (const x of z.svit) {
    const i = e.zadani.indexOf(x);
    if (i < 0) { chyba(`${id}: „${x}“ není v zadání`); continue; }
    const pred = e.zadani[i - 1] ?? "", po = e.zadani[i + x.length] ?? "";
    if ((/^\d/.test(x) && /[\d,]/.test(pred)) || (/\d$/.test(x) && /\d/.test(po)) || (/\d$/.test(x) && /,\d/.test(e.zadani.slice(i + x.length, i + x.length + 2)))) chyba(`${id}: „${x}“ chytá kus jiného čísla`);
    if (rozsahy.some(([a, b]) => i < b && a < i + x.length)) chyba(`${id}: „${x}“ se překrývá`);
    rozsahy.push([i, i + x.length]);
  }
  // kam neprozradí výsledek
  for (const c of cislaOdpovedi(e.odpoved)) {
    if (new RegExp(`(^|[^\\d,])${c.replace(",", "\\,")}($|[^\\d,])`).test(z.kam) && !e.zadani.includes(c)) chyba(`${id}: kam obsahuje výsledek ${c}`);
  }
  if (/^(Ano|Ne)$/.test(String(e.odpoved)) && /\b(pravdivé|nepravdivé)\b/.test(z.kam)) chyba(`${id}: kam hodnotí tvrzení`);
  // Zkus sám: jiný výsledek než úloha
  if (z.zkus) {
    const v = z.zkus._vysledek; delete z.zkus._vysledek;
    if (z.zkus.spravna < 0) chyba(`${id}: zkus bez správné možnosti`);
    if (cislaOdpovedi(e.odpoved).join("|") && cislaOdpovedi(v).join("|") === cislaOdpovedi(e.odpoved).join("|")) chyba(`${id}: zkus má stejný výsledek jako úloha (${v})`);
  }
  const puvodni = (e.reseni_kroky ?? []).filter((x) => x.trim()).length;
  if (puvodni >= 3) delete z.kroky;
  else if (!z.kroky) chyba(`${id}: má ${puvodni} kroky a chybí nový postup`);
  else {
    if (z.kroky.length < 3) chyba(`${id}: nový postup má méně než 3 kroky`);
    for (const c of cislaOdpovedi(e.odpoved)) if (!z.kroky.join(" ").includes(c)) chyba(`${id}: nový postup neobsahuje ${c}`);
  }
  vystup[id] = z;
}
for (const id of Object.keys(zapis)) if (!ulohy.has(id)) chyba(`${id} není v tématu`);
const novych = Object.values(vystup).filter((z) => z.kroky).length;
fs.writeFileSync(`src/data/napovedy/${TEMA}.json`, JSON.stringify(vystup, null, 1) + "\n");
console.log(`${Object.keys(vystup).length} úloh, Zkus ${Object.values(vystup).filter((z) => z.zkus).length}, rozsvícení ${Object.values(vystup).filter((z) => z.svit?.length).length}, nový postup ${novych}, chyb ${chyb}`);
if (chyb) process.exit(1);
