// Nápověda po krocích, čtvrtá dávka: všech 166 úloh tématu Rovnice pro 9. třídu (stejný postup jako zlomky, geometrie
// a úhly, plán z 4. 12. 2026: „ruční nápovědy k úhlům a rovnicím“).
// U každé úlohy: věta „kam se dívat“ (nesmí prozradit výsledek), co v zadání rozsvítit, „Zkus sám“ (stejné pravidlo
// na jiných číslech, výsledek spočítá program) a tam, kde měl postup jen 1–2 kroky, nový postup ve třech krocích.
// Kontroly: rozsvícené části jsou v zadání (u LaTeXu uvnitř $…$ a se spárovanými závorkami), „kam“ neobsahuje výsledek,
// „Zkus sám“ nemá stejný výsledek jako úloha, nový postup obsahuje čísla z odpovědi a u úloh s ověřením (ov) se
// uložená odpověď dosadí zpět do rovnice (tak se 4. 12. našly dvě chybné odpovědi). Spuštění: node scripts/build-napovedy-rovnice.mjs
import fs from "node:fs";

const TEMA = "rovnice";
const ulohy = new Map();
for (const soubor of ["databaze", "cermat-200", "konstrukce-interaktivni", "doplnky-uhly-souhrnne"]) {
  for (const e of JSON.parse(fs.readFileSync(`src/data/${soubor}.json`, "utf8")).examples) if (e.tema === TEMA && !ulohy.has(e.id)) ulohy.set(e.id, e);
}
let chyb = 0;
const chyba = (t) => { chyb++; console.log("CHYBA:", t); };

/** Číslo česky: desetinná čárka, mínus jako −. */
const f = (x) => { const r = Math.round(x * 1000) / 1000; const t = String(Math.abs(r)).replace(".", ","); return (r < 0 ? "−" : "") + t; };
const uniq = (arr) => [...new Set(arr)];
const ciselne = (s) => { const m = String(s).replace(/−/g, "-").replace(",", ".").match(/-?\d+(\.\d+)?/); return m ? Number(m[0]) : NaN; };
const nsn2 = (a, b) => { const g = (x, y) => (y ? g(y, x % y) : x); return (a * b) / g(a, b); };
const nsn = (...d) => d.reduce(nsn2);
const seznam = (d) => (d.length === 2 ? `${d[0]} a ${d[1]}` : `${d.slice(0, -1).join(", ")} a ${d[d.length - 1]}`);
/** Člen s x: 1 → x, −1 → −x, 3 → 3x. */
const cx = (k, v = "x") => (k === 1 ? v : k === -1 ? `−${v}` : `${f(k)}${v}`);
/** Výraz k·x ± c. */
const vyr = (k, c, v = "x") => `${cx(k, v)} ${c < 0 ? "−" : "+"} ${f(Math.abs(c))}`;

/** „Zkus sám“: 2–3 možnosti, číselné seřazené, správná se dohledá podle textu. */
function zk(otazka, spravne, spatne, ok, chybaText) {
  const moznosti = uniq([spravne, ...spatne]).slice(0, 3);
  if (moznosti.length < 2) chyba(`zkus „${otazka}“ má málo možností`);
  if (moznosti.every((m) => !Number.isNaN(ciselne(m)) && /^[−\-\d]/.test(m))) moznosti.sort((a, b) => ciselne(a) - ciselne(b));
  else moznosti.sort((a, b) => a.localeCompare(b, "cs"));
  return { otazka, moznosti, spravna: moznosti.indexOf(spravne), ok, chyba: chybaText };
}

const Z = {
  plus: (b, c) => zk(`Vyřeš: x + ${b} = ${c}`, f(c - b), [f(c + b), f(c)], `Ano: x = ${c} − ${b} = ${f(c - b)}.`, "Číslo, které se k x přičítá, odečti od obou stran."),
  minus: (b, c) => zk(`Vyřeš: x − ${b} = ${c}`, f(c + b), [f(c - b), f(c)], `Ano: x = ${c} + ${b} = ${f(c + b)}.`, "Číslo, které se od x odečítá, k oběma stranám přičti."),
  krat: (a, c) => zk(`Vyřeš: ${cx(a)} = ${f(c)}`, f(c / a), [f(-c / a), f(c * a), f(c - a)], `Ano: x = ${f(c)} : ${a < 0 ? `(${f(a)})` : a} = ${f(c / a)}.`, "Obě strany vyděl číslem, které násobí x, i se znaménkem."),
  del: (d, c) => zk(`Vyřeš: x/${d} = ${c}`, f(c * d), [f(c + d), Number.isInteger(c / d) ? f(c / d) : f(c * d + d)], `Ano: x = ${c} · ${d} = ${f(c * d)}.`, "Dělení zrušíš násobením: obě strany vynásob jmenovatelem."),
  lin: (a, b, c) => zk(`Vyřeš: ${vyr(a, b)} = ${f(c)}`, f((c - b) / a), [f((c + b) / a), f(c / a - b)], `Ano: ${cx(a)} = ${f(c - b)}, x = ${f((c - b) / a)}.`, "Nejdřív se zbav čísla, které se přičítá nebo odečítá, a teprve potom děl."),
  minusX: (c, a, d) => zk(`Vyřeš: ${c} − ${cx(a)} = ${f(d)}`, f((c - d) / a), [f((d - c) / a), f((c + d) / a)], `Ano: ${c} − ${f(d)} = ${cx(a)}, x = ${f((c - d) / a)}.`, "Převeď člen s x na druhou stranu, ať je kladný. Pak už jen dělíš."),
  obe: (a, b, c, d) => zk(`Vyřeš: ${vyr(a, b)} = ${vyr(c, d)}`, f((d - b) / (a - c)), [f((d + b) / (a - c)), f((d - b) / (a + c))], `Ano: ${cx(a - c)} = ${f(d - b)}, x = ${f((d - b) / (a - c))}.`, "Členy s x převeď na jednu stranu, čísla na druhou, a teprve pak děl."),
  zav: (a, b, c) => zk(`Vyřeš: ${a}(${vyr(1, b)}) = ${c}`, f(c / a - b), [f(c / a + b), f(c - b)], `Ano: ${vyr(1, b)} = ${f(c / a)}, x = ${f(c / a - b)}.`, "Obě strany nejdřív vyděl číslem před závorkou, nebo závorku roznásob."),
  zlomPlus: (d, b, c) => zk(`Vyřeš: x/${d} + ${b} = ${c}`, f((c - b) * d), [f(c * d - b), f((c + b) * d)], `Ano: x/${d} = ${c - b}, x = ${f((c - b) * d)}.`, "Nejdřív odečti číslo, které se přičítá, a potom vynásob jmenovatelem."),
  zlomek: (b, d, c) => zk(`Vyřeš: (${vyr(1, b)})/${d} = ${c}`, f(c * d - b), [f(c * d + b), f(c / d - b)], `Ano: ${vyr(1, b)} = ${c * d}, x = ${f(c * d - b)}.`, "Celý čitatel je dělený jmenovatelem. Nejdřív obě strany vynásob jmenovatelem."),
  zlomekA: (a, b, d, c) => zk(`Vyřeš: (${vyr(a, b)})/${d} = ${c}`, f((c * d - b) / a), [f((c * d + b) / a), f(c * d - b)], `Ano: ${vyr(a, b)} = ${c * d}, x = ${f((c * d - b) / a)}.`, "Nejdřív obě strany vynásob jmenovatelem, pak řeš jako obyčejnou rovnici."),
  nsn: (...d) => { const l = nsn(...d); const soucin = d.reduce((a, b) => a * b, 1); return zk(`Rovnice má zlomky se jmenovateli ${seznam(d)}. Kterým nejmenším číslem ji vynásobíš, aby zlomky zmizely?`, String(l), [String(soucin === l ? l * 2 : soucin), String(d.reduce((a, b) => a + b, 0))], `Ano: ${l} je nejmenší číslo dělitelné ${seznam(d)}.`, "Hledáš nejmenší společný násobek jmenovatelů, ne jejich součet."); },
  roznasob: (a, k, c) => { const ok = vyr(a * k, a * c); return zk(`Roznásob: ${f(a)}(${vyr(k, c)})`, ok, [vyr(a * k, c), vyr(a * k, -a * c)], `Ano: ${ok}.`, "Číslo před závorkou násobí oba členy uvnitř, i se znaménkem."); },
  minusZav: (pred, k, c) => { const p = pred === null ? "" : `${pred} `; const ok = `${p}${pred === null ? cx(-k) : `− ${cx(k)}`} ${c < 0 ? "+" : "−"} ${f(Math.abs(c))}`; return zk(`Odstraň závorku: ${p}−(${vyr(k, c)})`, ok, [`${p}${pred === null ? cx(-k) : `− ${cx(k)}`} ${c < 0 ? "−" : "+"} ${f(Math.abs(c))}`, `${p}${pred === null ? cx(k) : `+ ${cx(k)}`} ${c < 0 ? "−" : "+"} ${f(Math.abs(c))}`], `Ano: ${ok}.`, "Mínus před závorkou otočí znaménko u každého členu uvnitř."); },
  soustSecti: (s, r) => zk(`Vyřeš soustavu x + y = ${s} a x − y = ${r}. Kolik je x?`, f((s + r) / 2), [f((s - r) / 2), f(s - r)], `Ano: sečtením 2x = ${s + r}, x = ${f((s + r) / 2)}.`, "Rovnice sečti, y se vyruší."),
  soustOdecti: (a, s1, s2) => zk(`Vyřeš soustavu ${cx(a)} + y = ${s1} a x + y = ${s2}. Kolik je x?`, f((s1 - s2) / (a - 1)), [f((s1 + s2) / (a + 1)), f(s1 - s2)], `Ano: odečtením ${cx(a - 1)} = ${s1 - s2}, x = ${f((s1 - s2) / (a - 1))}.`, "y je v obou rovnicích stejné. Odečti jednu rovnici od druhé."),
  soustDosad: (k, s) => zk(`Vyřeš soustavu x = ${k}y a x + y = ${s}. Kolik je y?`, f(s / (k + 1)), [f(s / k), f(s - k)], `Ano: ${k}y + y = ${s}, y = ${f(s / (k + 1))}.`, "Místo x dosaď do druhé rovnice to, čemu se x rovná."),
  soustDosadY: (k, s) => zk(`Vyřeš soustavu y = ${k}x a x + y = ${s}. Kolik je x?`, f(s / (k + 1)), [f(s / k), f(s - k)], `Ano: x + ${k}x = ${s}, x = ${f(s / (k + 1))}.`, "Místo y dosaď do druhé rovnice to, čemu se y rovná."),
  nasobitel: (r1, r2, spravne, spatne) => zk(`Kterým číslem vynásobíš rovnici ${r1}, aby se y vyrušilo s rovnicí ${r2}?`, String(spravne), spatne.map(String), `Ano, pak budou u y stejná čísla s opačným znaménkem a sečtením zmizí.`, "Podívej se na čísla u y v obou rovnicích. Jedno musí po vynásobení vyjít stejně jako druhé, jen s opačným znaménkem."),
  dosazeni: (v, rov, lev, prav) => zk(`Je číslo ${f(v)} řešením rovnice ${rov}?`, lev === prav ? "Ano" : "Ne", [lev === prav ? "Ne" : "Ano"], lev === prav ? `Ano: obě strany vyjdou ${f(lev)}.` : `Správně: vlevo vyjde ${f(lev)}, vpravo ${f(prav)}.`, "Dosaď číslo místo x do levé i pravé strany a porovnej je."),
  pocetReseni: (rov, spravne) => zk(`Kolik řešení má rovnice ${rov}?`, spravne, ["žádné", "právě jedno", "nekonečně mnoho"].filter((x) => x !== spravne), "Ano. Po převedení členů s x na jednu stranu se x vyruší a rozhodne, jestli zbylá rovnost platí.", "Převeď členy s x na jednu stranu. Když se x vyruší, zbylá rovnost buď platí vždy (nekonečně mnoho řešení), nebo nikdy (žádné)."),
  dily: (otazka, k, s, jednotka = "") => zk(otazka, f(s / (k + 1)) + jednotka, [f(s / k) + jednotka, f(s - k) + jednotka], `Ano: ${k + 1} dílů je ${s}, jeden díl ${f(s / (k + 1))}.`, `Menší je jeden díl, větší ${k} díly. Dohromady je to ${k + 1} dílů.`),
  obvod: (o, r) => zk(`Obdélník má obvod ${o} cm a délka je o ${r} cm větší než šířka. Jaká je šířka?`, f((o / 2 - r) / 2) + " cm", [f((o / 2 + r) / 2) + " cm", f(o / 4) + " cm"], `Ano: délka + šířka = ${o / 2}, 2 · šířka = ${o / 2 - r}, šířka ${f((o / 2 - r) / 2)} cm.`, "Polovina obvodu je délka + šířka. Délku zapiš jako šířka + rozdíl."),
  nohy: (h, n, zvire2, ptat) => { const k = (n - 2 * h) / 2; const r = ptat === "druhe" ? k : h - k; return zk(`Na dvoře jsou kachny a ${zvire2}, dohromady ${h} hlav a ${n} nohou. Kolik je ${ptat === "druhe" ? zvire2 : "kachen"}?`, f(r), [f(ptat === "druhe" ? h - k : k), f(n / 4)], `Ano: kdyby byly všechno kachny, měly by ${2 * h} nohou. Chybí ${n - 2 * h} nohou, každé čtyřnohé zvíře přidá 2, takže čtyřnohých je ${k}.`, "Představ si, že všechna zvířata mají jen dvě nohy. Kolik nohou chybí a kolik jich přidá každé čtyřnohé zvíře?"); },
  mysl: (p, k, v) => zk(`Myslím si číslo. Přičtu k němu ${p} a výsledek vynásobím ${k}. Dostanu ${v}. Jaké číslo si myslím?`, f(v / k - p), [f(v / k + p), f((v - p) / k)], `Ano: ${k}(x + ${p}) = ${v}, x + ${p} = ${f(v / k)}, x = ${f(v / k - p)}.`, "Zapiš větu po kouscích: přičtu → x + číslo, vynásobím → celá závorka krát číslo. Pak ruš operace odzadu."),
  zaXlet: (jm1, a, jm2, b, k) => zk(`${jm1} je ${a} let a ${jm2} ${b} let. Za kolik let bude ${jm2.replace(/ovi$/, "")} ${k === 2 ? "dvakrát" : k === 3 ? "třikrát" : k + "krát"} starší?`, f((b - k * a) / (k - 1)), [f((b - a) / k), f(b - k * a)], `Ano: ${b} + x = ${k}(${a} + x), x = ${f((b - k * a) / (k - 1))}.`, "Za x let přibude x let oběma. Pak zapiš, že starší má být k-krát starší."),
  vek: (otazka, k1, za, k2) => zk(otazka, f((za * (k2 - 1)) / (k1 - k2)), [f(za / (k1 - k2)), f((za * k2) / k1)], `Ano: ${k1}d + ${za} = ${k2}(d + ${za}), d = ${f((za * (k2 - 1)) / (k1 - k2))}.`, "Teď má mladší d let, starší několikrát víc. Za daný počet let přičti ten počet oběma."),
  vlastni: (otazka, spravne, spatne, ok, chybaText) => zk(otazka, spravne, spatne, ok, chybaText),
};

/** Čísla z textu (i \frac{a}{b} jako a/b, {,} jako čárka). */
const normal = (t) => String(t).replace(/\\d?frac\{(-?\d+)\}\{(\d+)\}/g, "$1/$2").replace(/\{,\}/g, ",").replace(/−/g, "-");
const cisla = (t) => (normal(t).match(/\d[\d\s]*(?:,\d+)?/g) ?? []).map((x) => x.replace(/\s+/g, "")).filter((x) => x !== "");
/** Hodnoty z odpovědi: x = 19/3 → 6,333…; −3 → −3; 5,6 → 5,6. */
const hodnoty = (t) => (normal(t).match(/-?\d+(?:,\d+)?(?:\/\d+)?/g) ?? []).map((x) => { const [a, b] = x.replace(",", ".").split("/"); return b ? Number(a) / Number(b) : Number(a); });
/** Je text uvnitř některého $…$ a má spárované závorky? */
const vMatice = (zadani, s) => {
  const bloky = zadani.match(/\$[^$]+\$/g) ?? [];
  const par = [...s].reduce((n, c) => n + (c === "{" ? 1 : c === "}" ? -1 : 0), 0) === 0 && !/\\left|\\right/.test(s);
  return par && bloky.some((b) => b.includes(s));
};

const N = {};
/**
 * Zápis nápovědy: kam, co rozsvítit (přesné části zadání), zkus, vlastní kroky, ověření odpovědi.
 * ov = funkce, která dostane čísla z odpovědi a vrátí zbytek rovnice (nebo pole zbytků); musí vyjít 0.
 */
function n(id, kam, svit = [], zkus = null, kroky = null, ov = null) {
  const e = ulohy.get(id);
  if (!e) return chyba(`${id} není v databázi`);
  if (N[id]) chyba(`${id} dvakrát`);
  for (const x of svit) {
    if (!e.zadani.includes(x)) chyba(`${id}: rozsvícení „${x}“ v zadání není`);
    else if (e.latex && e.zadani.includes("$") && !vMatice(e.zadani, x)) chyba(`${id}: rozsvícení „${x}“ není celé uvnitř $…$ nebo nemá spárované závorky`);
    // LaTeXové zadání bez $ se rozsvěcuje v matematickém režimu: česká slova by vyšla kurzívou (bug KaTeX a próza), proto jen čísla
    else if (e.latex && !e.zadani.includes("$") && !/^[0-9 ,]+$/.test(x)) chyba(`${id}: u LaTeXu bez $ rozsvěcuj jen čísla, ne „${x}“`);
  }
  for (const a of svit) for (const b of svit) if (a !== b && a.includes(b)) chyba(`${id}: rozsvícení se překrývá (${b} je v ${a})`);
  const vZadani = new Set(cisla(e.zadani));
  const kamCisla = new Set(cisla(kam));
  for (const x of cisla(e.odpoved)) if (!vZadani.has(x) && kamCisla.has(x)) chyba(`${id}: kam prozrazuje výsledek ${x}`);
  if (zkus) {
    const spravna = zkus.moznosti[zkus.spravna];
    if (spravna && spravna.replace(/\s+/g, "") === String(e.odpoved).replace(/\s+/g, "")) chyba(`${id}: Zkus sám má stejný výsledek jako úloha`);
    const v = ciselne(spravna);
    if (!Number.isNaN(v) && /^[−-]?\d+(,\d+)?( [^\d\s]+)?$/.test(spravna) && hodnoty(e.odpoved).some((h) => Math.abs(h - v) < 1e-9)) chyba(`${id}: Zkus sám vychází ${spravna} jako úloha`);
  }
  if (kroky) {
    const spolu = normal(kroky.join(" ")).replace(/\s+/g, "");
    for (const x of cisla(e.odpoved)) if (!spolu.includes(x)) chyba(`${id}: v novém postupu chybí číslo ${x} z odpovědi „${e.odpoved}“`);
    if (kroky.length < 3) chyba(`${id}: nový postup má méně než 3 kroky`);
  }
  if (ov) {
    const h = hodnoty(e.odpoved);
    const zbytek = [ov(...h)].flat();
    if (zbytek.some((z) => !Number.isFinite(z) || Math.abs(z) > 1e-9)) chyba(`${id}: uložená odpověď „${e.odpoved}“ rovnici nesplňuje (zbytek ${zbytek.map((z) => Math.round(z * 1000) / 1000).join(", ")})`);
  }
  N[id] = { kam, ...(svit.length ? { svit } : {}), ...(zkus ? { zkus } : {}), ...(kroky ? { kroky } : {}) };
}

// Opakované věty „kam se dívat“
const K = {
  plus: (b) => `K neznámé x se přičítá ${b}. Stejnou úpravou na obou stranách ji nech samotnou.`,
  minus: (b) => `Od x se odečítá ${b}. Udělej opačnou úpravu na obou stranách.`,
  krat: (a) => `${a}x znamená ${a} · x. Opačná operace k násobení ti x uvolní.`,
  del: (d) => `x je tu dělené číslem ${d}. Opačná operace k dělení ho uvolní.`,
  lin: (b, a) => `Nejdřív se zbav čísla ${b}, které se ${/^−|^-/.test(String(b)) ? "odečítá" : "přičítá"}, a teprve potom dělení číslem ${a}.`,
  obe: () => "Neznámou máš na obou stranách. Převeď členy s x na jednu stranu a čísla na druhou.",
  zav: (a) => `Číslo ${a} násobí celou závorku. Buď ji roznásob, nebo obě strany nejdřív vyděl číslem ${a}.`,
  nsn: (d) => `Zlomky zmizí, když celou rovnici vynásobíš nejmenším číslem dělitelným ${seznam(d)}. Čitatele dej do závorek.`,
};

// ═════ Lineární rovnice ROV_0xx ═════
n("ROV_001", K.plus(5), ["x + 5"], Z.plus(6, 15), ["Na levé straně je x + 5, chceme samotné x.", "Od obou stran odečteme 5: x = 12 − 5.", "x = 7. Zkouška: 7 + 5 = 12."], (x) => x + 5 - 12);
n("ROV_002", K.minus(3), ["x - 3"], Z.minus(4, 10), ["Na levé straně je x − 3, chceme samotné x.", "K oběma stranám přičteme 3: x = 9 + 3.", "x = 12. Zkouška: 12 − 3 = 9."], (x) => x - 3 - 9);
n("ROV_003", K.krat(3), ["3x"], Z.krat(4, 24), ["3x znamená 3 · x, chceme samotné x.", "Obě strany vydělíme třemi: x = 15 : 3.", "x = 5. Zkouška: 3 · 5 = 15."], (x) => 3 * x - 15);
n("ROV_004", K.del(4), ["\\frac{x}{4}"], Z.del(5, 3), ["$\\frac{x}{4}$ znamená x děleno 4, chceme samotné x.", "Obě strany vynásobíme čtyřmi: $x = 3 \\cdot 4$.", "$x = 12$. Zkouška: $12 : 4 = 3$."], (x) => x / 4 - 3);
n("ROV_005", K.lin(3, 2), ["+ 3"], Z.lin(3, 2, 17), ["Od obou stran odečteme 3: 2x = 11 − 3 = 8.", "Obě strany vydělíme dvěma: x = 8 : 2.", "x = 4. Zkouška: 2 · 4 + 3 = 11."], (x) => 2 * x + 3 - 11);
n("ROV_006", K.lin("−10", 5), ["- 10"], Z.lin(4, -12, 0), ["K oběma stranám přičteme 10: 5x = 10.", "Obě strany vydělíme pěti: x = 10 : 5.", "x = 2. Zkouška: 5 · 2 − 10 = 0."], (x) => 5 * x - 10);
n("ROV_007", "Nejdřív se zbav jedničky, která se přičítá, potom zruš dělení dvěma.", ["+ 1"], Z.zlomPlus(3, 2, 6), ["Od obou stran odečteme 1: $\\frac{x}{2} = 4$.", "Obě strany vynásobíme dvěma: $x = 4 \\cdot 2$.", "$x = 8$. Zkouška: $8 : 2 + 1 = 5$."], (x) => x / 2 + 1 - 5);
n("ROV_008", K.krat(4), ["4x"], Z.krat(6, 30), ["4x znamená 4 · x, chceme samotné x.", "Obě strany vydělíme čtyřmi: x = 28 : 4.", "x = 7. Zkouška: 4 · 7 = 28."], (x) => 4 * x - 28);
n("ROV_009", "Zbav se čísla 6 na obou stranách. Na pravé straně je nula, výsledek může vyjít záporný.", ["+ 6"], Z.lin(2, 8, 0), ["Od obou stran odečteme 6: 3x = 0 − 6 = −6.", "Obě strany vydělíme třemi: x = −6 : 3.", "x = −2. Zkouška: 3 · (−2) + 6 = 0."], (x) => 3 * x + 6);
n("ROV_010", "Neznámá se tu odečítá od 10. Převeď 2x na druhou stranu, ať je kladné.", ["- 2x"], Z.minusX(14, 2, 6), ["K oběma stranám přičteme 2x a odečteme 4: 10 − 4 = 2x.", "Tedy 6 = 2x, obě strany vydělíme dvěma.", "x = 3. Zkouška: 10 − 2 · 3 = 4."], (x) => 10 - 2 * x - 4);
n("ROV_011", K.krat(7), ["7x"], Z.krat(8, 48), ["7x znamená 7 · x, chceme samotné x.", "Obě strany vydělíme sedmi: x = 49 : 7.", "x = 7. Zkouška: 7 · 7 = 49."], (x) => 7 * x - 49);
n("ROV_012", K.del(3), ["\\frac{x}{3}"], Z.del(4, 5), ["$\\frac{x}{3}$ znamená x děleno 3, chceme samotné x.", "Obě strany vynásobíme třemi: $x = 6 \\cdot 3$.", "$x = 18$. Zkouška: $18 : 3 = 6$."], (x) => x / 3 - 6);
n("ROV_013", K.lin("−7", 2), ["- 7"], Z.lin(3, -5, 10), ["K oběma stranám přičteme 7: 2x = 1 + 7 = 8.", "Obě strany vydělíme dvěma: x = 8 : 2.", "x = 4. Zkouška: 2 · 4 − 7 = 1."], (x) => 2 * x - 7 - 1);
n("ROV_014", "x + x je dvakrát x. Nejdřív sečti, co je na levé straně.", ["x + x"], Z.vlastni("Vyřeš: x + x + x = 21", "7", ["21", "63"], "Ano: 3x = 21, x = 7.", "x + x + x jsou tři x. Sečti je a pak děl."), ["Sečteme levou stranu: x + x = 2x.", "Rovnice je 2x = 10, obě strany vydělíme dvěma.", "x = 5. Zkouška: 5 + 5 = 10."], (x) => 2 * x - 10);
n("ROV_015", K.lin(2, 6), ["+ 2"], Z.lin(5, 3, 23), ["Od obou stran odečteme 2: 6x = 18.", "Obě strany vydělíme šesti: x = 18 : 6.", "x = 3. Zkouška: 6 · 3 + 2 = 20."], (x) => 6 * x + 2 - 20);
n("ROV_016", K.obe(), ["3x - 5", "x + 7"], Z.obe(4, -3, 2, 7), ["Od obou stran odečteme x: 2x − 5 = 7.", "K oběma stranám přičteme 5: 2x = 12.", "x = 6. Zkouška: 3 · 6 − 5 = 13 a 6 + 7 = 13."], (x) => 3 * x - 5 - (x + 7));
n("ROV_017", K.obe(), ["5x", "3x"], Z.obe(4, 1, 2, 11), ["Od obou stran odečteme 3x: 2x + 2 = 10.", "Od obou stran odečteme 2: 2x = 8.", "x = 4. Zkouška: 5 · 4 + 2 = 22 a 3 · 4 + 10 = 22."], (x) => 5 * x + 2 - (3 * x + 10));
n("ROV_018", K.zav(4), ["4(x - 2)"], Z.zav(3, -2, 15), null, (x) => 4 * (x - 2) - 12);
n("ROV_019", "Závorky jsou na obou stranách. Nejdřív obě roznásob, pak převeď x na jednu stranu.", ["3(x + 1)", "2(x + 4)"], Z.roznasob(2, 1, 5), ["Roznásobíme obě závorky: 3x + 3 = 2x + 8.", "Od obou stran odečteme 2x a 3: x = 8 − 3.", "x = 5. Zkouška: 3 · 6 = 18 a 2 · 9 = 18."], (x) => 3 * (x + 1) - 2 * (x + 4));
n("ROV_020", "Nejdřív roznásob závorku: dvojka násobí oba členy uvnitř.", ["2(3x - 1)"], Z.roznasob(3, 2, -4), null, (x) => 2 * (3 * x - 1) - (4 * x + 6));
n("ROV_021", K.nsn([2, 3]), ["\\frac{x}{2}", "\\frac{x}{3}"], Z.nsn(4, 6), null, (x) => x / 2 + x / 3 - 5);
n("ROV_022", "Zbav se zlomků: vynásob celou rovnici nejmenším číslem dělitelným 4 i 6.", ["\\frac{x}{4}", "\\frac{x}{6}"], Z.nsn(2, 5), ["Nejmenší číslo dělitelné 4 i 6 je 12, celou rovnici vynásobíme 12.", "$3x - 2x = 12$, na levé straně zůstane $x$.", "$x = 12$. Zkouška: $\\frac{12}{4} - \\frac{12}{6} = 3 - 2 = 1$."], (x) => x / 4 - x / 6 - 1);
n("ROV_023", "Vynásob celou rovnici nejmenším číslem dělitelným 3 i 2, i tu dvojku vlevo.", ["\\frac{x}{3}", "\\frac{x}{2}"], Z.nsn(3, 5), ["Celou rovnici vynásobíme 6, i číslo 2: $2x + 12 = 3x$.", "Od obou stran odečteme $2x$: $12 = x$.", "$x = 12$. Zkouška: $\\frac{12}{3} + 2 = 6$ a $\\frac{12}{2} = 6$."], (x) => x / 3 + 2 - x / 2);
n("ROV_024", "Na každé straně je jeden zlomek. Vynásob obě strany oběma jmenovateli (křížem) a čitatele dej do závorek.", ["\\frac{x+1}{2}", "\\frac{x-1}{3}"], Z.vlastni("Vyřeš: (x + 2)/3 = (x + 4)/4", "4", ["−4", "2"], "Ano: 4(x + 2) = 3(x + 4), 4x + 8 = 3x + 12, x = 4.", "Vynásob křížem: levý čitatel pravým jmenovatelem a naopak, čitatele v závorkách."), null, (x) => (x + 1) / 2 - (x - 1) / 3);
n("ROV_025", K.nsn([5, 4]), ["\\frac{x}{5}", "\\frac{x}{4}"], Z.nsn(3, 8), null, (x) => x / 5 + x / 4 - 9);

// ═════ Soustavy ROV_0xx ═════
n("ROV_026", "U y jsou v rovnicích opačná znaménka. Když rovnice sečteš, y zmizí.", ["+y", "-y"], Z.soustSecti(9, 3), null, (x, y) => [x + y - 5, x - y - 1]);
n("ROV_027", "U y jsou v rovnicích opačná znaménka. Když rovnice sečteš, y zmizí.", ["+y", "-y"], Z.soustSecti(11, 5), null, (x, y) => [2 * x + y - 7, x - y - 2]);
n("ROV_028", "x je v obou rovnicích stejné. Když jednu rovnici od druhé odečteš, x zmizí.", ["x+2y", "x-y"], Z.vlastni("Vyřeš soustavu x + 3y = 11 a x + y = 5. Kolik je y?", "3", ["6", "2"], "Ano: odečtením 2y = 6, y = 3.", "x je v obou rovnicích stejné. Odečti jednu rovnici od druhé."), null, (x, y) => [x + 2 * y - 8, x - y - 2]);
n("ROV_029", "y je v obou rovnicích stejné. Odečti jednu rovnici od druhé.", ["3x+y=11", "x+y=5"], Z.soustOdecti(5, 22, 6), null, (x, y) => [3 * x + y - 11, x + y - 5]);
n("ROV_030", "y je v obou rovnicích stejné. Odečti první rovnici od druhé.", ["x+y=10", "2x+y=15"], Z.soustOdecti(3, 14, 8), ["Odečteme první rovnici od druhé: (2x + y) − (x + y) = 15 − 10.", "Zbude x = 5.", "Dosadíme do první: 5 + y = 10, tedy y = 5. Řešení: x = 5, y = 5."], (x, y) => [x + y - 10, 2 * x + y - 15]);
n("ROV_031", "Z jednodušší druhé rovnice vyjádři x a dosaď ho do první.", ["x+y=5"], Z.soustDosad(3, 16), null, (x, y) => [2 * x + 3 * y - 12, x + y - 5]);
n("ROV_032", "Z první rovnice hned vidíš, čemu se rovná x. Dosaď to do druhé.", ["x-2y=0"], Z.vlastni("Vyřeš soustavu x = 3y a 2x + y = 21. Kolik je y?", "3", ["7", "21"], "Ano: 6y + y = 21, y = 3.", "Místo x dosaď do druhé rovnice 3y."), ["Z první rovnice: x = 2y.", "Dosadíme do druhé: 3 · 2y + y = 7, tedy 7y = 7 a y = 1.", "x = 2 · 1 = 2. Řešení: x = 2, y = 1."], (x, y) => [x - 2 * y, 3 * x + y - 7]);
n("ROV_033", "Z druhé rovnice vyjádři y a dosaď do první.", ["2x-y=0"], Z.soustDosadY(3, 12), null, (x, y) => [4 * x + 3 * y - 10, 2 * x - y]);
n("ROV_034", "Mínus před závorkou otočí znaménka všech členů uvnitř.", ["−(x − 3)"], Z.minusZav(null, 2, -5), null, (x) => -(x - 3) - (2 * x + 3));
n("ROV_035", "Pozor na druhou závorku: mínus a trojka násobí oba členy, takže −3 · (−1) dá plus.", ["- 3(x-1)"], Z.roznasob(-4, 1, -2), null, (x) => 2 * (x + 3) - 3 * (x - 1) - 5);

// ═════ Slovní úlohy ROV_0xx ═════
n("ROV_036", "Synův věk označ jako jeden díl. Otec má takových dílů tři. Kolik dílů dává součet?", ["3× mladší", "48"], Z.dily("Dcera je 4× mladší než maminka, dohromady jim je 45 let. Kolik let je dceři?", 4, 45), null, (s) => s + 3 * s - 48);
n("ROV_037", "Číslo označ x. Zapiš obě části věty: „zvětšené o 15“ a „dvojnásobek čísla“.", ["zvětšené o 15", "dvojnásobku čísla"], Z.vlastni("Číslo zvětšené o 8 se rovná trojnásobku čísla. Jaké je číslo?", "4", ["8", "24"], "Ano: x + 8 = 3x, 8 = 2x, x = 4.", "Zapiš rovnici x + 8 = 3x a převeď x na jednu stranu."), ["Číslo označíme x. Zvětšené o 15 je x + 15, dvojnásobek je 2x.", "Rovnice: x + 15 = 2x. Od obou stran odečteme x.", "x = 15. Zkouška: 15 + 15 = 30 = 2 · 15."], (x) => x + 15 - 2 * x);
n("ROV_038", "Menší číslo označ x. Další číslo hned za ním je o 1 větší.", ["po sobě jdoucí", "25"], Z.vlastni("Tři po sobě jdoucí celá čísla mají součet 30. Které je nejmenší?", "9", ["10", "11"], "Ano: x + (x + 1) + (x + 2) = 30, 3x + 3 = 30, x = 9.", "Čísla jsou x, x + 1 a x + 2. Sečti je a polož rovné součtu."), null, (x) => x + (x + 1) - 25);
n("ROV_039", "Polovina obvodu je délka + šířka. Šířku označ b, délka je b + 4.", ["32 cm", "o 4 cm větší"], Z.obvod(26, 3), null, (a) => 2 * (a + (a - 4)) - 32);
n("ROV_040", "Modrých je jeden díl, červených tři díly. Kolik dílů je dohromady?", ["3× více", "48"], Z.dily("Ve třídě je dívek 2× více než chlapců, dohromady 27 dětí. Kolik je chlapců?", 2, 27), null, (m) => m + 3 * m - 48);
n("ROV_041", "Zapiš dvě rovnice, jednu pro součet a druhou pro rozdíl. Když je sečteš, menší číslo zmizí.", ["součet 20", "rozdíl 6"], Z.vlastni("Dvě čísla mají součet 18 a rozdíl 4. Jaké je větší?", "11", ["7", "14"], "Ano: 2x = 18 + 4 = 22, x = 11.", "Sečti rovnice x + y = 18 a x − y = 4, menší číslo se vyruší."), ["Větší číslo je x, menší y: x + y = 20 a x − y = 6.", "Rovnice sečteme: 2x = 26, tedy x = 13.", "y = 20 − 13 = 7. Čísla jsou 13 a 7."], (x, y) => [x + y - 20, x - y - 6]);
n("ROV_042", "Kdyby všech 10 lístků bylo dětských, kolik by stály? Každý dospělý lístek přidá rozdíl cen.", ["120 Kč", "70 Kč", "10 lístků za 900 Kč"], Z.vlastni("Pohled stojí 15 Kč a dopis 25 Kč. Za 8 kusů zaplatíš 170 Kč. Kolik je dopisů?", "5", ["3", "8"], "Ano: 8 pohledů by stálo 120 Kč, chybí 50 Kč, každý dopis přidá 10 Kč, dopisů je 5.", "Představ si, že jsou všechno levnější kusy. Kolik korun chybí a kolik přidá každý dražší kus?"), ["Kdyby bylo všech 10 lístků dětských: 10 · 70 = 700 Kč.", "Chybí 900 − 700 = 200 Kč. Každý dospělý lístek je o 120 − 70 = 50 Kč dražší.", "Dospělých lístků je 200 : 50 = 4 (dětských 6)."], (d) => 120 * d + 70 * (10 - d) - 900);
n("ROV_043", "Nejdřív se zbav čísla 1,5. Násobení číslem 0,5 je totéž jako polovina.", ["+ 1,5"], Z.vlastni("Vyřeš: 0,5x − 2 = 1", "6", ["1,5", "2"], "Ano: 0,5x = 3, x = 6.", "Nejdřív k oběma stranám přičti 2, pak vyděl 0,5 (vynásob dvěma)."), ["Od obou stran odečteme 1,5: 0,5x = 2.", "0,5x je polovina x, obě strany vynásobíme dvěma.", "x = 4. Zkouška: 0,5 · 4 + 1,5 = 3,5."], (x) => 0.5 * x + 1.5 - 3.5);
n("ROV_044", "Nejdřív se zbav čísla 2,4, pak děl číslem 1,2.", ["- 2,4"], Z.vlastni("Vyřeš: 1,5x − 3 = 6", "6", ["2", "4"], "Ano: 1,5x = 9, x = 6.", "Nejdřív k oběma stranám přičti 3, pak vyděl 1,5."), ["K oběma stranám přičteme 2,4: 1,2x = 6.", "Obě strany vydělíme 1,2: x = 6 : 1,2.", "x = 5. Zkouška: 1,2 · 5 − 2,4 = 3,6."], (x) => 1.2 * x - 2.4 - 3.6);
n("ROV_045", "Vynásob obě strany oběma jmenovateli (křížem). Čitatele dej do závorek.", ["\\frac{2x-1}{3}", "\\frac{x+2}{2}"], Z.vlastni("Vyřeš: (x + 1)/2 = (x + 3)/3", "3", ["1", "−3"], "Ano: 3(x + 1) = 2(x + 3), 3x + 3 = 2x + 6, x = 3.", "Vynásob křížem: levý čitatel pravým jmenovatelem a naopak."), null, (x) => (2 * x - 1) / 3 - (x + 2) / 2);
n("ROV_046", "Neznámá je ve jmenovateli. Vynásob obě strany výrazem x − 2 a pak pohlídej podmínku.", ["\\frac{x}{x-2}"], Z.vlastni("Vyřeš: x/(x − 1) = 2", "2", ["1", "−2"], "Ano: x = 2(x − 1) = 2x − 2, x = 2. Podmínka x ≠ 1 platí.", "Vynásob obě strany jmenovatelem x − 1, závorku roznásob."), null, (x) => x / (x - 2) - 3);
n("ROV_047", "Žádná neznámá se hned nevyruší. Vynásob rovnice tak, aby u y byla stejná čísla s opačným znaménkem.", ["+ 5y", "− 2y"], Z.nasobitel("2x + y = 7", "x − 4y = 2", 4, [2, 7]), null, (x, y) => [2 * x + 5 * y - 16, 3 * x - 2 * y - 5]);
n("ROV_048", "Nejdřív se v každé rovnici zbav zlomků: první vynásob nejmenším číslem dělitelným 2 i 3, druhou číslem dělitelným 3 i 4.", ["\\frac{x}{2}", "\\frac{y}{3}"], Z.nsn(2, 5), null, (x, y) => [x / 2 + y / 3 - 4, x / 3 + y / 4 - 3]);
n("ROV_049", "Syn má teď s let, otec 4s. Za 6 let přičti 6 oběma, nejen synovi.", ["4× starší", "Za 6 let bude 2× starší"], Z.vek("Mamince je teď 3× víc let než dceři. Za 10 let jí bude 2× víc. Kolik let je dceři teď?", 3, 10, 2), ["Syn má s let, otec 4s. Za 6 let: syn s + 6, otec 4s + 6.", "Rovnice: 4s + 6 = 2(s + 6), tedy 4s + 6 = 2s + 12.", "2s = 6, s = 3. Synovi jsou 3 roky, otci 12 let."], (s, o) => [4 * s - o, o + 6 - 2 * (s + 6)]);
n("ROV_050", "Až B dohoní A, ujeli stejnou dráhu. A jede o půl hodiny déle než B.", ["18 km/h", "O 30 minut později", "24 km/h"], Z.vlastni("Chodec jde 4 km/h. O hodinu později za ním vyjede cyklista 12 km/h. Za kolik hodin od odchodu chodce ho dohoní?", "1,5", ["1", "3"], "Ano: 4t = 12(t − 1), 8t = 12, t = 1,5 h.", "Dráhy se rovnají: rychlost chodce · t = rychlost cyklisty · (t − 1)."), null, (t) => 18 * t - 24 * (t - 0.5));
n("ROV_053", "Do první rovnice dosaď druhou: místo x + y napiš rovnou číslo.", ["x+y=4"], Z.vlastni("Platí a + b + c = 12 a a + b = 8. Kolik je c?", "4", ["8", "20"], "Ano: 8 + c = 12, c = 4.", "Místo a + b dosaď do první rovnice číslo 8."), null, (x, y, z) => [x + y + z - 6, x + y - 4, y + z - 5]);
n("ROV_054", "Lichá čísla jdou po dvou: když první je n, další jsou n + 2 a n + 4.", ["po sobě jdoucích lichých", "51"], Z.vlastni("Součet tří po sobě jdoucích sudých čísel je 36. Které je nejmenší?", "10", ["12", "14"], "Ano: n + (n + 2) + (n + 4) = 36, 3n + 6 = 36, n = 10.", "Sudá čísla jdou po dvou: n, n + 2, n + 4."), null, (a) => a + (a + 2) + (a + 4) - 51);
n("ROV_055", "Polovinu a třetinu zapiš jako zlomky s x. Zlomků se zbavíš vynásobením nejmenším číslem dělitelným 2 i 3.", ["Polovina čísla", "třetina čísla"], Z.vlastni("Čtvrtina čísla plus polovina čísla je 18. Jaké je číslo?", "24", ["12", "36"], "Ano: x/4 + x/2 = 18, vynásobíme 4: x + 2x = 72, x = 24.", "Zapiš x/4 + x/2 = 18 a vynásob čtyřmi."), null, (x) => x / 2 + x / 3 - 25);
n("ROV_056", "Vynásob rovnice tak, aby u y byla stejná čísla s opačným znaménkem.", ["-2y", "+3y"], Z.nasobitel("x + 3y = 4", "2x − 6y = 2", 2, [3, 6]), null, (x, y) => [3 * x - 2 * y - 7, 5 * x + 3 * y - 37]);
n("ROV_057", "Mínus a trojka před závorkou násobí oba členy uvnitř.", ["- 3(x + 2)"], Z.roznasob(-2, 1, 4), null, (x) => 15 - 3 * (x + 2));
n("ROV_058", "Neznámá je ve jmenovateli. Vynásob obě strany x, pak zbude obyčejná rovnice.", ["\\frac{3}{x}"], Z.vlastni("Vyřeš: 6/x = 3", "2", ["3", "18"], "Ano: 6 = 3x, x = 2.", "Vynásob obě strany x, pak vyděl."), ["Obě strany vynásobíme $x$: $3 = 6x$.", "Obě strany vydělíme šesti: $x = \\frac{3}{6}$.", "$x = \\frac{1}{2}$. Zkouška: $3 : \\frac{1}{2} = 6$."], (x) => 3 / x - 6);
n("ROV_059", "Vynásob celou rovnici nejmenším číslem dělitelným 5 i 4, i tu jedničku.", ["\\frac{x}{5}", "\\frac{x}{4}"], Z.nsn(3, 6), ["Celou rovnici vynásobíme 20: $4x = 5x - 20$.", "Od obou stran odečteme $4x$ a přičteme 20: $20 = x$.", "$x = 20$. Zkouška: $\\frac{20}{5} = 4$ a $\\frac{20}{4} - 1 = 4$."], (x) => x / 5 - (x / 4 - 1));
n("ROV_060", "První rovnice říká, čemu se rovná x. Dosaď 2y místo x do druhé.", ["x=2y"], Z.soustDosad(4, 10), null, (x, y) => [x - 2 * y, 3 * x - y - 15]);
n("ROV_061", "−5x je (−5) · x. Obě strany vyděl stejným číslem, i se znaménkem.", ["-5x"], Z.krat(-3, 18), ["−5x znamená (−5) · x, chceme samotné x.", "Obě strany vydělíme číslem −5: x = 25 : (−5).", "x = −5. Zkouška: (−5) · (−5) = 25."], (x) => -5 * x - 25);
n("ROV_062", K.obe(), ["4x", "2x"], Z.obe(5, -4, 2, 11), ["Od obou stran odečteme 2x: 2x − 3 = 9.", "K oběma stranám přičteme 3: 2x = 12.", "x = 6. Zkouška: 4 · 6 − 3 = 21 a 2 · 6 + 9 = 21."], (x) => 4 * x - 3 - (2 * x + 9));
n("ROV_064", "Celý čitatel x − 2 je dělený třemi. Nejdřív zruš dělení, pak se zbav dvojky.", ["\\frac{x-2}{3}"], Z.zlomek(1, 4, 3), ["Obě strany vynásobíme třemi: $x - 2 = 6$.", "K oběma stranám přičteme 2: $x = 6 + 2$.", "$x = 8$. Zkouška: $\\frac{8-2}{3} = 2$."], (x) => (x - 2) / 3 - 2);
n("ROV_065", "Celý čitatel je dělený čtyřmi. Nejdřív obě strany vynásob čtyřmi, pak řeš jako obyčejnou rovnici.", ["\\frac{3x+1}{4}"], Z.zlomekA(2, 4, 2, 6), null, (x) => (3 * x + 1) / 4 - 4);
n("ROV_066", "Z první rovnice vyjádři y a dosaď do druhé.", ["2x+y=11"], Z.vlastni("Vyřeš soustavu y = 10 − 3x a x + y = 6. Kolik je x?", "2", ["4", "−2"], "Ano: x + 10 − 3x = 6, −2x = −4, x = 2.", "Místo y dosaď do druhé rovnice 10 − 3x."), null, (x, y) => [2 * x + y - 11, x + 2 * y - 10]);
n("ROV_067", "Označ cenu kila jablek j a hrušek h a zapiš dvě rovnice. Z druhé snadno vyjádříš j.", ["3 kg jablek a 2 kg hrušek", "1 kg jablek a 3 kg hrušek"], Z.vlastni("2 rohlíky a 1 chléb stojí 46 Kč, 1 rohlík a 1 chléb stojí 41 Kč. Kolik stojí rohlík?", "5 Kč", ["36 Kč", "23 Kč"], "Ano: rozdíl nákupů je jeden rohlík: 46 − 41 = 5 Kč.", "Porovnej oba nákupy: čím se liší a o kolik korun?"), null, (j) => 3 * j + 2 * ((119 - j) / 3) - 126);
n("ROV_068", "Nejdřív roznásob obě závorky. Minus jedna za závorkou zůstává zvlášť.", ["7(x-3)", "2(x+4)"], Z.roznasob(5, 1, -4), null, (x) => 7 * (x - 3) - (2 * (x + 4) - 1));
n("ROV_069", "Zlomky sečti na společného jmenovatele (x − 1)(x + 1). Vznikne kvadratická rovnice.", ["\\frac{1}{x-1}", "\\frac{1}{x+1}"], Z.vlastni("Jaký je společný jmenovatel zlomků 1/(x − 2) a 1/(x + 2)?", "(x − 2)(x + 2)", ["2x", "x − 2 + x + 2"], "Ano: společný jmenovatel je součin obou jmenovatelů, (x − 2)(x + 2) = x² − 4.", "Jmenovatele nemají nic společného, proto je společný jmenovatel jejich součin."));

// ═════ Sešit SES_ROV ═════
n("SES_ROV_01", K.lin("−7", 3), ["− 7"], Z.lin(4, -5, 15), ["K oběma stranám přičteme 7: 3x = 18.", "Obě strany vydělíme třemi: x = 18 : 3.", "x = 6. Zkouška: 3 · 6 − 7 = 11."], (x) => 3 * x - 7 - 11);
n("SES_ROV_02", K.lin(8, 5), ["+ 8"], Z.lin(4, 6, 26), ["Od obou stran odečteme 8: 5x = 15.", "Obě strany vydělíme pěti: x = 15 : 5.", "x = 3. Zkouška: 5 · 3 + 8 = 23."], (x) => 5 * x + 8 - 23);
n("SES_ROV_03", "Neznámá se odečítá od 12. Převeď 2x na druhou stranu, ať je kladné.", ["− 2x"], Z.minusX(15, 3, 6), ["K oběma stranám přičteme 2x a odečteme 4: 12 − 4 = 2x.", "8 = 2x, obě strany vydělíme dvěma.", "x = 4. Zkouška: 12 − 2 · 4 = 4."], (x) => 12 - 2 * x - 4);
n("SES_ROV_04", K.krat(7), ["7x"], Z.krat(6, 42), ["7x znamená 7 · x, chceme samotné x.", "Obě strany vydělíme sedmi: x = 35 : 7.", "x = 5. Zkouška: 7 · 5 = 35."], (x) => 7 * x - 35);
n("SES_ROV_05", K.zav(4), ["4(x − 1)"], Z.zav(5, -2, 15), null, (x) => 4 * (x - 1) - 20);
n("SES_ROV_06", K.obe(), ["2x + 9", "x + 17"], Z.obe(3, 4, 2, 11), ["Od obou stran odečteme x: x + 9 = 17.", "Od obou stran odečteme 9: x = 17 − 9.", "x = 8. Zkouška: 2 · 8 + 9 = 25 a 8 + 17 = 25."], (x) => 2 * x + 9 - (x + 17));
n("SES_ROV_07", "Nejdřív roznásob závorku, pak sečti čísla na levé straně.", ["3(x + 2)"], Z.roznasob(4, 1, 3), null, (x) => 3 * (x + 2) - 5 - (2 * x + 8));
n("SES_ROV_08", "Celý čitatel je dělený dvěma. Nejdřív obě strany vynásob dvěma.", ["\\frac{5x - 3}{2}"], Z.zlomekA(3, -2, 2, 5), ["Obě strany vynásobíme dvěma: $5x - 3 = 22$.", "K oběma stranám přičteme 3: $5x = 25$.", "$x = 5$. Zkouška: $\\frac{25 - 3}{2} = 11$."], (x) => (5 * x - 3) / 2 - 11);
n("SES_ROV_09", "Mínus před závorkou otočí znaménka obou členů uvnitř.", ["− (2x − 1)"], Z.minusZav(7, 3, -2), null, (x) => 4 - (2 * x - 1) - 3 * x);
n("SES_ROV_10", "Vynásob celou rovnici čtyřmi. Čitatele dej do závorek, ať násobíš celé.", ["\\frac{x+3}{4}", "\\frac{x-1}{2}"], Z.nsn(2, 6), null, (x) => (x + 3) / 4 + (x - 1) / 2 - 5);
n("SES_ROV_11", "Nejdřív roznásob obě závorky, pak převeď x na jednu stranu.", ["6(x − 2)", "2(2x + 1)"], Z.roznasob(3, 2, 5), null, (x) => 6 * (x - 2) + 3 - 2 * (2 * x + 1));
n("SES_ROV_12", "Vynásob celou rovnici nejmenším číslem dělitelným 5 i 2. Mínus před druhým zlomkem mění znaménka celého čitatele.", ["\\frac{3x+1}{5}", "\\frac{x-2}{2}"], Z.nsn(4, 10), null, (x) => (3 * x + 1) / 5 - (x - 2) / 2 - 1);
n("SES_ROV_13", K.nsn([4, 6]), ["\\frac{2x-3}{4}", "\\frac{x+5}{6}"], Z.nsn(6, 9), null, (x) => (2 * x - 3) / 4 + (x + 5) / 6 - 1);
n("SES_ROV_14", "Nejdřív roznásob hranatou závorku trojkou, pak se zbav zlomku vynásobením dvěma.", ["\\frac{x-1}{2}"], Z.roznasob(3, -2, 4), null, (x) => 3 * (2 - (x - 1) / 2) - (x + 4));
n("SES_ROV_15", K.nsn([3, 2, 6]), ["\\frac{5x-2}{3}", "\\frac{x+4}{2}", "\\frac{x-1}{6}"], Z.nsn(4, 8), null, (x) => (5 * x - 2) / 3 - (x + 4) / 2 - (x - 1) / 6);
n("SES_ROV_16", "Vynásob celou rovnici čtyřmi. Desetinné číslo 0,5 se tím také změní na celé.", ["0{,}5(x - 6)", "\\frac{3-x}{4}"], Z.vlastni("Kolik je 4 · 0,5 · (x − 6)?", "2x − 12", ["2x − 6", "4x − 24"], "Ano: 4 · 0,5 = 2 a 2(x − 6) = 2x − 12.", "Nejdřív vynásob čísla 4 · 0,5, pak roznásob závorku."), ["Celou rovnici vynásobíme čtyřmi: $2(x - 6) + 8 = 3 - x$.", "Roznásobíme: $2x - 12 + 8 = 3 - x$, tedy $2x - 4 = 3 - x$.", "Převedeme: $3x = 7$, takže $x = \\frac{7}{3}$."], (x) => 0.5 * (x - 6) + 2 - (3 - x) / 4);
n("SES_ROV_17", "Vynásob celou rovnici šesti, i člen 2(x − 3) bez zlomku.", ["2(x-3)", "\\frac{x+1}{2}", "\\frac{x-5}{3}"], Z.nsn(3, 4), null, (x) => 2 * (x - 3) - (x + 1) / 2 - (x - 5) / 3);
n("SES_ROV_18", K.nsn([5, 3, 6]), ["\\frac{7-2x}{5}", "\\frac{x+4}{3}", "\\frac{2x+1}{6}"], Z.nsn(2, 5, 4), null, (x) => (7 - 2 * x) / 5 + (x + 4) / 3 - (2 * x + 1) / 6);

// ═════ Úroveň 3: ROV3_xx ═════
n("ROV3_01", "Nejmenší číslo dělitelné 4, 6 i 3 zbaví rovnici zlomků. Nezapomeň vynásobit i dvojku.", ["\\dfrac{x+3}{4}", "\\dfrac{2x-1}{6}", "\\dfrac{x}{3}"], Z.nsn(2, 4, 6), null, (x) => (x + 3) / 4 - (2 * x - 1) / 6 - (x / 3 - 2));
n("ROV3_02", "Nejdřív roznásob obě závorky. Pozor, před druhou je mínus.", ["0{,}5 \\cdot (x - 4)", "0{,}2 \\cdot (3x + 1)"], Z.vlastni("Roznásob: −0,2 · (3x + 1)", "−0,6x − 0,2", ["−0,6x + 0,2", "−0,6x + 1"], "Ano: −0,2 · 3x = −0,6x a −0,2 · 1 = −0,2.", "Číslo −0,2 násobí oba členy v závorce, i se znaménkem."), null, (x) => 0.5 * (x - 4) - 0.2 * (3 * x + 1) - (1 - 0.3 * x));
n("ROV3_03", "Vynásob celou rovnici šesti. Závorku s mínusem před ní roznásob opatrně.", ["\\dfrac{3x-1}{2}", "\\dfrac{x-2}{3}"], Z.minusZav(null, 1, -4), null, (x) => (3 * x - 1) / 2 - (x - (x - 2) / 3) - 3);
n("ROV3_04", "Použij vzorce (a + b)(a − b) = a² − b² a (a − b)² = a² − 2ab + b². Členy s x² se pak odečtou.", ["(x+3)(x-3)", "(x-2)^{2}"], Z.vlastni("Kolik je (x − 5)²?", "x² − 10x + 25", ["x² − 25", "x² + 25"], "Ano: (a − b)² = a² − 2ab + b², tedy x² − 10x + 25.", "Druhá mocnina rozdílu má tři členy: a² − 2ab + b²."), null, (x) => (x + 3) * (x - 3) - (x - 2) ** 2 - (3 * x + 1));
n("ROV3_05", "Vynásob rovnici šesti a všímej si, co zbude, když převedeš členy s x na jednu stranu.", ["\\dfrac{2x}{3}", "\\dfrac{x-4}{6}"], Z.pocetReseni("3x + 2 = 3x + 5", "žádné"));
n("ROV3_06", "Vynásob první rovnici tak, aby u y byla stejná čísla s opačným znaménkem jako ve druhé.", ["+ 2y", "- 4y"], Z.nasobitel("x + y = 5", "2x − 3y = 0", 3, [2, 5]), null, (x, y) => [3 * x + 2 * y - 7, 5 * x - 4 * y + 3]);
n("ROV3_07", "První rovnici zbav zlomků, z druhé vyjádři y a dosaď.", ["\\dfrac{x}{2}", "\\dfrac{y}{3}", "x - y = -2"], Z.vlastni("Vyřeš soustavu y = x + 3 a x + y = 13. Kolik je x?", "5", ["8", "10"], "Ano: x + x + 3 = 13, 2x = 10, x = 5.", "Místo y dosaď do druhé rovnice x + 3."), null, (x, y) => [x / 2 + y / 3 - 4, x - y + 2]);
n("ROV3_08", K.nsn([4, 3, 2]), ["\\dfrac{5x-2}{4}", "\\dfrac{x+1}{3}", "\\dfrac{x}{2}"], Z.nsn(2, 5, 10), null, (x) => (5 * x - 2) / 4 - (x + 1) / 3 - x / 2);
n("ROV3_09", "Nejmenší číslo dělitelné 3, 2 i 6 zbaví rovnici zlomků. Vynásob jím i zlomek s jedenáctkou.", ["\\dfrac{4-x}{3}", "\\dfrac{2x+1}{2}"], Z.nsn(3, 4, 6), null, (x) => (4 - x) / 3 - (2 * x + 1) / 2 - (x / 6 - 11 / 3));
n("ROV3_10", "Nekonečně mnoho řešení má soustava, když je druhá rovnice jen násobkem první. Kolikrát je 6x větší než 2x?", ["2x + y = 5", "6x + 3y = k"], Z.vlastni("Pro které k má soustava x + 2y = 4 a 2x + 4y = k nekonečně mnoho řešení?", "8", ["4", "16"], "Ano: druhá rovnice je dvojnásobek první, proto k = 2 · 4 = 8.", "Druhá rovnice musí být násobkem první, i pravá strana."));
n("ROV3_11", "Postupně ruš to, co je u a: nejdřív dělení dvěma, pak násobení v, nakonec přičtení c.", ["(a + c)\\,v"], Z.vlastni("Ze vzorce s = v · t vyjádři t.", "t = s : v", ["t = s · v", "t = v : s"], "Ano: obě strany vydělíme v.", "t je násobené v. Opačná operace je dělení."));
n("ROV3_12", "Nejdřív se zbav třetiny (vynásob třemi), pak vyděl tím, co u S zbude.", ["\\dfrac{1}{3}\\,S\\,v"], Z.vlastni("Ze vzorce o = 4a vyjádři a.", "a = o : 4", ["a = 4o", "a = o − 4"], "Ano: obě strany vydělíme čtyřmi.", "a je násobené čtyřmi. Opačná operace je dělení."), ["Obě strany vynásobíme třemi: $3V = S\\,v$.", "Obě strany vydělíme $v$, aby $S$ zůstalo samo.", "$S = \\dfrac{3V}{v}$. Správně je D)."]);
n("ROV3_13", "Ruš operace v opačném pořadí: nejdřív dělení dvěma, pak odečtení b, nakonec násobení třemi.", ["\\dfrac{3a - b}{2}"], Z.vlastni("Ze vzorce y = 2x + 3 vyjádři x.", "x = (y − 3) : 2", ["x = (y + 3) : 2", "x = y : 2 − 3"], "Ano: odečteme 3 a pak vydělíme dvěma.", "Nejdřív odečti číslo, které se přičítá, a teprve pak děl."));
n("ROV3_16", "Obvod je dvakrát součet dvou sousedních stran. Z rovnice zjistíš x a teprve potom obsah.", ["x + 3", "2x - 1"], Z.vlastni("Obdélník má strany x cm a (x + 2) cm, obvod je 20 cm. Jak dlouhá je kratší strana?", "4 cm", ["6 cm", "9 cm"], "Ano: 2(x + x + 2) = 20, 2x + 2 = 10, x = 4.", "Obvod je 2 · (součet dvou sousedních stran)."));
n("ROV3_18", "Zapiš větu po kouscích: „zvětším o 4“ je x + 4, „vynásobím třemi“ násobí celou závorku.", ["4", "6"], Z.mysl(5, 2, 24), null, (x) => 3 * (x + 4) - (5 * x + 6));
n("ROV3_20", "Představ si, že jsou všechna zvířata slepice. Kolik nohou by chybělo a kolik jich přidá každá ovce?", ["30", "84"], Z.nohy(20, 56, "králíci", "druhe"), null, (o) => 2 * (30 - o) + 4 * o - 84);
n("ROV3_21", "Buď rovnici vyřeš, nebo čísla postupně dosazuj a porovnej obě strany.", ["3(x - 1)", "2x - 4"], Z.dosazeni(2, "2(x + 1) = 3x + 1", 6, 7), null, (x) => 3 * (x - 1) - (2 * x - 4));
n("ROV3_22", "Roznásob závorku a podívej se, co se stane s x, když ho převedeš na jednu stranu.", ["2(x + 3)", "2x + 5"], Z.pocetReseni("3(x − 1) = 3x − 3", "nekonečně mnoho"));
n("ROV3_23", K.nsn([3, 4, 2]), ["\\dfrac{2x - 1}{3}", "\\dfrac{x + 2}{4}"], Z.nsn(6, 8), null, (x) => (2 * x - 1) / 3 - (x + 2) / 4 - 1 / 2);
n("ROV3_24", "Zapiš obě strany: „polovina čísla zvětšená o 7“ a „dvě třetiny čísla zmenšené o 1“. Pak se zbav zlomků.", ["7"], Z.vlastni("Třetina čísla zvětšená o 2 je 6. Jaké je číslo?", "12", ["8", "24"], "Ano: x/3 + 2 = 6, x/3 = 4, x = 12.", "Zapiš x/3 + 2 = 6, odečti 2 a vynásob třemi."), null, (x) => x / 2 + 7 - ((2 * x) / 3 - 1));
n("ROV3_25", K.nsn([2, 3]), ["\\dfrac{x}{2}", "\\dfrac{x}{3}"], Z.nsn(4, 5), null, (x) => x / 2 + x / 3 - 10);
n("ROV3_26", "Vynásob celou rovnici nejmenším číslem dělitelným 3 i 4 a čitatele dej do závorek. Pozor na mínus před druhým zlomkem.", ["\\dfrac{x - 1}{3}", "\\dfrac{x + 2}{4}"], Z.nsn(2, 7), null, (x) => (x - 1) / 3 - (x + 2) / 4 - 1);
n("ROV3_27", "Vynásob celou rovnici nejmenším číslem dělitelným 5 i 2, i jedničku vpravo.", ["\\dfrac{2x + 1}{5}", "\\dfrac{x - 1}{2}"], Z.nsn(3, 8), null, (x) => (2 * x + 1) / 5 - ((x - 1) / 2 + 1));
n("ROV3_28", "Vynásob celou rovnici nejmenším číslem dělitelným 4 i 3. Násobí se i samotné x.", ["\\dfrac{x - 3}{4}", "\\dfrac{2x + 5}{3}"], Z.vlastni("Rovnici x + x/3 = 8 vynásobíme třemi. Co vznikne?", "3x + x = 24", ["x + x = 24", "3x + x = 8"], "Ano: každý člen se násobí třemi, i samotné x a pravá strana.", "Násob každý člen rovnice, ne jen zlomek."), null, (x) => x - (x - 3) / 4 - (2 * x + 5) / 3);
n("ROV3_29", "Desetinných čísel se zbavíš, když celou rovnici vynásobíš deseti.", ["0{,}4x", "0{,}1x"], Z.vlastni("Vyřeš: 0,3x + 1 = 0,1x + 2", "5", ["1", "15"], "Ano: vynásobíme deseti: 3x + 10 = x + 20, 2x = 10, x = 5.", "Vynásob celou rovnici deseti, pak řeš jako obvykle."), null, (x) => 0.4 * x + 1.2 - (0.1 * x + 3));
n("ROV3_30", "Roznásob závorku a pak vynásob celou rovnici deseti.", ["0{,}5(x - 4)"], Z.vlastni("Roznásob: 0,5(x − 6)", "0,5x − 3", ["0,5x − 6", "0,5x + 3"], "Ano: 0,5 · x = 0,5x a 0,5 · 6 = 3.", "Číslo před závorkou násobí oba členy uvnitř."), null, (x) => 0.5 * (x - 4) - (0.2 * x + 1));
n("ROV3_31", "Mínus a 0,3 před závorkou násobí oba členy. Mínus krát mínus dá plus.", ["- 0{,}3(2x - 5)"], Z.vlastni("Roznásob: −0,2(x − 5)", "−0,2x + 1", ["−0,2x − 1", "−0,2x + 5"], "Ano: −0,2 · x = −0,2x a −0,2 · (−5) = +1.", "Číslo −0,2 násobí oba členy. Mínus krát mínus je plus."), null, (x) => 1.5 * x - 0.3 * (2 * x - 5) - 6);
n("ROV3_32", "Roznásob obě závorky, pak sečti členy s x na levé straně.", ["0{,}25(x + 8)", "0{,}5(x - 2)"], Z.vlastni("Roznásob: 0,25(x + 4)", "0,25x + 1", ["0,25x + 4", "x + 1"], "Ano: 0,25 · x = 0,25x a 0,25 · 4 = 1.", "Číslo před závorkou násobí oba členy uvnitř."), null, (x) => 0.25 * (x + 8) - 0.75 * x - 0.5 * (x - 2));

// ═════ Úroveň 1: ROV1_xx, ROV2_01 ═════
n("ROV1_01", K.lin("−5", 3), ["- 5"], Z.lin(4, -3, 21), null, (x) => 3 * x - 5 - 16);
n("ROV1_02", K.zav(2), ["2(x + 4)"], Z.zav(3, 2, 24), null, (x) => 2 * (x + 4) - 18);
n("ROV1_03", "Nejdřív se zbav trojky, která se přičítá, pak zruš dělení čtyřmi.", ["+ 3"], Z.zlomPlus(5, 1, 4), null, (x) => x / 4 + 3 - 8);
n("ROV1_04", K.obe(), ["5x", "3x"], Z.obe(4, 1, 1, 13), null, (x) => 5 * x + 2 - (3 * x + 12));
n("ROV1_05", "Dosazuj čísla po jednom a porovnej levou a pravou stranu. Rychlejší je rovnici vyřešit.", ["4x - 3", "2x + 5"], Z.dosazeni(3, "2x + 1 = x + 4", 7, 7), null, (x) => 4 * x - 3 - (2 * x + 5));
n("ROV1_06", "Číslo je jeden díl, trojnásobek tři díly. Kolik dílů je dohromady?", ["36"], Z.dily("Součet čísla a jeho dvojnásobku je 24. Které je to číslo?", 2, 24), null, (x) => x + 3 * x - 36);
n("ROV1_07", "Pravá strana je jen číslo. Zjisti, kolik je 10 : 4, a pak zruš dělení šesti.", ["x : 6", "10 : 4"], Z.vlastni("Najdi x: x : 3 = 8 : 2", "12", ["4", "6"], "Ano: 8 : 2 = 4, x = 4 · 3 = 12.", "Spočítej pravou stranu a pak vynásob tím, čím se x dělí."), null, (x) => x / 6 - 10 / 4);
n("ROV1_08", "Zapiš dvě rovnice, jednu pro součet a druhou pro rozdíl. Když je sečteš, menší číslo zmizí.", ["14"], Z.vlastni("Součet dvou čísel je 16 a rozdíl 6. Jaké je větší?", "11", ["5", "10"], "Ano: 2a = 16 + 6 = 22, a = 11.", "Sečti rovnice a + b = 16 a a − b = 6."), null, (a) => a + (14 - a) - 14 + (a - (14 - a) - 4));
n("ROV1_09", "Dosaď 3 místo x a porovnej levou stranu s pravou.", ["2x + 1 = 7"], Z.dosazeni(4, "3x − 2 = 9", 10, 9), ["Místo x dosadíme 3 do levé strany.", "Vlevo: $2 \\cdot 3 + 1 = 7$, vpravo je také 7.", "Obě strany se rovnají, tvrzení je pravdivé: Ano."]);
n("ROV1_10", "Nejdřív roznásob závorku: čtyřka násobí oba členy uvnitř.", ["4(x - 2)"], Z.roznasob(5, 1, -3), null, (x) => 4 * (x - 2) - (2 * x + 6));
n("ROV1_11", "Evin věk označ x. Pavel je o 5 let starší, kolik mu je?", ["5", "31"], Z.vlastni("Jana je o 3 roky starší než Petr, dohromady jim je 25 let. Kolik let je Petrovi?", "11", ["14", "22"], "Ano: x + (x + 3) = 25, 2x = 22, x = 11.", "Mladšímu dej x let, staršímu x + 3. Sečti a polož rovné 25."), null, (x) => x + (x + 5) - 31);
n("ROV2_01", "Celý čitatel je dělený třemi. Nejdřív obě strany vynásob třemi.", ["\\dfrac{x + 2}{3}"], Z.zlomek(-1, 2, 5), null, (x) => (x + 2) / 3 - 4);

// ═════ Sada G05 ═════
n("G05_47", K.plus(7), ["x + 7"], Z.plus(9, 16), ["K neznámé $x$ se přičítá 7, chceme samotné $x$.", "Od obou stran odečteme 7: $x = 15 - 7$.", "$x = 8$. Zkouška: $8 + 7 = 15$."], (x) => x + 7 - 15);
n("G05_48", K.krat(4), ["4x"], Z.krat(6, 36), ["$4x$ znamená $4 \\cdot x$, chceme samotné $x$.", "Obě strany vydělíme čtyřmi: $x = 20 : 4$.", "$x = 5$. Zkouška: $4 \\cdot 5 = 20$."], (x) => 4 * x - 20);
n("G05_49", K.lin("−3", 2), ["- 3"], Z.lin(3, -4, 14), ["K oběma stranám přičteme 3: $2x = 10$.", "Obě strany vydělíme dvěma: $x = 10 : 2$.", "$x = 5$. Zkouška: $2 \\cdot 5 - 3 = 7$."], (x) => 2 * x - 3 - 7);
n("G05_50", "Nejdřív roznásob obě závorky a sečti čísla na pravé straně.", ["3(2x - 1)", "4(x + 2)"], Z.roznasob(2, 3, -4), null, (x) => 3 * (2 * x - 1) - (4 * (x + 2) + 1));
n("G05_51", "Mínus a dvojka před závorkou násobí oba členy uvnitř, oba vyjdou záporné.", ["- 2(3x + 4)"], Z.roznasob(-3, 2, 1), null, (x) => 5 - 2 * (3 * x + 4) + 27);
n("G05_52", "Mínus před závorkou otočí znaménka obou členů uvnitř.", ["- (4x - 10)"], Z.minusZav(9, 2, -4), null, (x) => 8 - (4 * x - 10) - (2 * x + 6));
n("G05_53", "Roznásob obě závorky. Před druhou je mínus, takže −3 · (−5) dá plus.", ["- 3(2x - 5)"], Z.roznasob(-2, 3, -4), null, (x) => 7 * (x - 2) - 3 * (2 * x - 5) - 4);
n("G05_54", K.del(3), ["\\frac{x}{3}"], Z.del(4, 7), ["$\\frac{x}{3}$ znamená x děleno 3, chceme samotné $x$.", "Obě strany vynásobíme třemi: $x = 6 \\cdot 3$.", "$x = 18$. Zkouška: $18 : 3 = 6$."], (x) => x / 3 - 6);
n("G05_55", "2x je dělené pěti. Nejdřív zruš dělení, pak násobení dvěma.", ["\\frac{2x}{5}"], Z.vlastni("Vyřeš: 3x/4 = 6", "8", ["2", "18"], "Ano: 3x = 24, x = 8.", "Nejdřív obě strany vynásob čtyřmi, pak vyděl třemi."), ["Obě strany vynásobíme pěti: $2x = 20$.", "Obě strany vydělíme dvěma: $x = 20 : 2$.", "$x = 10$. Zkouška: $\\frac{2 \\cdot 10}{5} = 4$."], (x) => (2 * x) / 5 - 4);
n("G05_56", "Nejdřív se zbav jedničky, která se přičítá, potom zruš dělení dvěma.", ["+ 1"], Z.zlomPlus(4, 2, 5), ["Od obou stran odečteme 1: $\\frac{x}{2} = 4$.", "Obě strany vynásobíme dvěma: $x = 4 \\cdot 2$.", "$x = 8$. Zkouška: $8 : 2 + 1 = 5$."], (x) => x / 2 + 1 - 5);
n("G05_57", "Dosaď obě čísla do obou rovnic. Dvojice je řešením, jen když platí obě.", ["x + y = 6", "x - y = 2"], Z.vlastni("Je dvojice x = 5, y = 1 řešením soustavy x + y = 6 a x − y = 3?", "NE", ["ANO"], "Správně: první rovnice platí, ale 5 − 1 = 4, ne 3.", "Dosaď do obou rovnic. Stačí, aby jedna neplatila."), ["Dosadíme do první rovnice: $4 + 2 = 6$, platí.", "Dosadíme do druhé rovnice: $4 - 2 = 2$, platí.", "Obě rovnice platí, dvojice je řešením: ANO."]);
n("G05_58", "U y jsou v rovnicích opačná znaménka. Když rovnice sečteš, y zmizí.", ["x + y = 7", "x - y = 1"], Z.soustSecti(11, 3), ["U $y$ jsou opačná znaménka, rovnice sečteme: $2x = 8$.", "$x = 4$.", "Dosadíme do první: $4 + y = 7$, tedy $y = 3$."], (x, y) => [x + y - 7, x - y - 1]);
n("G05_59", "Hodnotu y už znáš. Dosaď ji do druhé rovnice.", ["y = 3"], Z.vlastni("Vyřeš soustavu y = 2 a 3x + y = 14. Kolik je x?", "4", ["2", "12"], "Ano: 3x + 2 = 14, 3x = 12, x = 4.", "Dosaď y = 2 do druhé rovnice."), ["Dosadíme $y = 3$ do druhé rovnice: $2x + 3 = 13$.", "Od obou stran odečteme 3: $2x = 10$.", "$x = 5$, $y = 3$."], (x, y) => [y - 3, 2 * x + y - 13]);
n("G05_60", "Nejdřív obě rovnice roznásob a uprav do tvaru bez závorek, pak dosazuj.", ["2(x + 1)", "3(y - 1)"], Z.roznasob(3, 1, -2), null, (x, y) => [2 * (x + 1) - y - 6, x + 3 * (y - 1) - 6]);
n("G05_61", "Cenu sešitu označ x. Sešit a propiska dohromady dají celkovou cenu.", ["15", "42"], Z.vlastni("Tužka a guma stojí dohromady 23 Kč, guma stojí 8 Kč. Kolik stojí tužka?", "15 Kč", ["31 Kč", "8 Kč"], "Ano: x + 8 = 23, x = 15 Kč.", "Zapiš x + 8 = 23 a odečti 8."), ["Cenu sešitu označíme $x$: $x + 15 = 42$.", "Od obou stran odečteme 15: $x = 42 - 15$.", "$x = 27$ Kč."], (x) => x + 15 - 42);
n("G05_62", "Zapiš větu: trojnásobek čísla je 3x, „zmenšený o 6“ znamená odečíst 6.", ["6", "18"], Z.vlastni("Dvojnásobek čísla zvětšený o 5 je 17. Jaké je číslo?", "6", ["11", "22"], "Ano: 2x + 5 = 17, 2x = 12, x = 6.", "Zapiš 2x + 5 = 17, odečti 5 a vyděl dvěma."), ["Rovnice: $3x - 6 = 18$.", "K oběma stranám přičteme 6: $3x = 24$.", "$x = 8$. Zkouška: $3 \\cdot 8 - 6 = 18$."], (x) => 3 * x - 6 - 18);
n("G05_63", "Obvod je dvakrát šířka plus dvakrát délka. Délku zapiš jako x + 4.", [], Z.obvod(30, 5), ["Obvod: $2x + 2(x + 4) = 24$.", "Roznásobíme: $4x + 8 = 24$, tedy $4x = 16$.", "Šířka je $x = 4$ cm."], (x) => 2 * x + 2 * (x + 4) - 24);
n("G05_64", "Kolik stály dohromady jen záložky? Pak to rozděl na tři stejné.", ["240", "330"], Z.vlastni("5 stejných sešitů a pravítko za 12 Kč stály 62 Kč. Kolik stál jeden sešit?", "10 Kč", ["12 Kč", "50 Kč"], "Ano: 5x + 12 = 62, 5x = 50, x = 10 Kč.", "Od celkové ceny odečti pravítko a zbytek rozděl na pět sešitů."), ["Rovnice: $240 + 3x = 330$.", "Od obou stran odečteme 240: $3x = 90$.", "$x = 30$ Kč. Správně je C)."], (x) => 240 + 3 * x - 330);
n("G05_65", "Za x let přibude x let oběma. Pak má být Martinův věk dvojnásobkem Terezina.", ["12", "26"], Z.zaXlet("Kubovi", 5, "tátovi", 35, 3), null, (x) => 26 + x - 2 * (12 + x));
n("G05_67", "Janě dej x Kč, Petrovi x + 18 Kč. Po předání peněz Janě 25 Kč přidej a Petrovi uber.", ["18", "25"], Z.vlastni("Ondra má o 10 Kč víc než Eva. Kdyby dal Evě 20 Kč, měla by Eva dvakrát víc než on. Kolik má Eva?", "40 Kč", ["20 Kč", "30 Kč"], "Ano: x + 20 = 2(x + 10 − 20), x + 20 = 2x − 20, x = 40 Kč.", "Evě dej x, Ondrovi x + 10. Po předání Evě 20 přidej, Ondrovi uber."), null, (x) => x + 25 - 2 * (x + 18 - 25));
n("G08_14", "Hledáš číslo, ke kterému po přičtení 9 dostaneš 20. Opačná operace k přičítání ti ho prozradí.", ["přičteš 9", "dostaneš 20"], Z.plus(7, 19), ["Rovnice: x + 9 = 20.", "Od obou stran odečteme 9: x = 20 − 9.", "x = 11. Zkouška: 11 + 9 = 20."], (x) => x + 9 - 20);
n("G08_15", "Čtyřnásobek čísla je 4 · x. Opačná operace k násobení ti x uvolní.", ["Čtyřnásobek čísla x je 28"], Z.krat(5, 40), ["Rovnice: 4x = 28.", "Obě strany vydělíme čtyřmi: x = 28 : 4.", "x = 7. Zkouška: 4 · 7 = 28."], (x) => 4 * x - 28);

// ═════ Sada t05 (cvičný test) ═════
n("t05_01", K.lin(7, 3), ["+ 7"], Z.lin(4, 5, 29), ["Od obou stran odečteme 7: 3x = 15.", "Obě strany vydělíme třemi: x = 15 : 3.", "x = 5. Zkouška: 3 · 5 + 7 = 22."], (x) => 3 * x + 7 - 22);
n("t05_02", K.obe(), ["5x", "2x"], Z.obe(4, -1, 1, 14), null, (x) => 5 * x - 3 - (2 * x + 9));
n("t05_03", K.zav(2), ["2(x + 3)"], Z.zav(3, 1, 18), null, (x) => 2 * (x + 3) - 14);
n("t05_04", K.del(3), ["x/3"], Z.del(5, 4), ["x/3 znamená x děleno 3, chceme samotné x.", "Obě strany vynásobíme třemi: x = 8 · 3.", "x = 24. Zkouška: 24 : 3 = 8."], (x) => x / 3 - 8);
n("t05_05", "Převeď členy s x na stranu, kde je jich víc (tam bude x kladné), a čísla na druhou.", ["4x", "5x"], Z.obe(2, 7, 3, 1), null, (x) => 4 * x + 5 - (5 * x - 3));
n("t05_06", "Neznámá se odečítá od 7. Převeď 2x na druhou stranu, ať je kladné.", ["− 2x"], Z.minusX(11, 2, 3), ["K oběma stranám přičteme 2x a odečteme 1: 7 − 1 = 2x.", "6 = 2x, obě strany vydělíme dvěma.", "x = 3. Zkouška: 7 − 2 · 3 = 1."], (x) => 7 - 2 * x - 1);
n("t05_07", "Celý čitatel x − 2 je dělený čtyřmi. Nejdřív zruš dělení, pak se zbav dvojky.", ["(x − 2)/4"], Z.zlomek(3, 2, 5), ["Obě strany vynásobíme čtyřmi: x − 2 = 12.", "K oběma stranám přičteme 2: x = 12 + 2.", "x = 14. Zkouška: (14 − 2) : 4 = 3."], (x) => (x - 2) / 4 - 3);
n("t05_08", "Zapiš větu po kouscích: přičtu 15 → x + 15, vynásobím 3 → celá závorka krát 3.", ["Přičtu k němu 15", "vynásobím 3", "Dostanu 60"], Z.mysl(3, 4, 40), null, (x) => 3 * (x + 15) - 60);
n("t05_09", "Nejdřív se zbav čísla 12, pak děl číslem −3. Záporné děleno záporným dá kladné.", ["+ 12"], Z.lin(-2, 10, -4), ["Od obou stran odečteme 12: −3x = −6 − 12 = −18.", "Obě strany vydělíme číslem −3: x = −18 : (−3).", "x = 6. Zkouška: −3 · 6 + 12 = −6."], (x) => -3 * x + 12 + 6);
n("t05_10", "Na levé straně jsou dva členy s x. Nejdřív je sečti.", ["2x + 3x"], Z.vlastni("Vyřeš: 4x + 2x = 42", "7", ["21", "10,5"], "Ano: 6x = 42, x = 7.", "Sečti členy s x a pak děl."), ["Sečteme levou stranu: 2x + 3x = 5x.", "Rovnice je 5x = 40, obě strany vydělíme pěti.", "x = 8. Zkouška: 16 + 24 = 40."], (x) => 2 * x + 3 * x - 40);
n("t05_11", K.nsn([2, 3]), ["x/2", "x/3"], Z.nsn(4, 5), null, (x) => x / 2 + x / 3 - 10);
n("t05_12", "U y jsou v rovnicích opačná znaménka. Když rovnice sečteš, y zmizí.", ["x + y = 10", "x − y = 4"], Z.soustSecti(12, 4), null, (x, y) => [x + y - 10, x - y - 4]);
n("t05_13", "Z první rovnice vyjádři y a dosaď do druhé.", ["2x + y = 7"], Z.vlastni("Vyřeš soustavu y = 9 − 2x a x + y = 5. Kolik je x?", "4", ["1", "7"], "Ano: x + 9 − 2x = 5, −x = −4, x = 4.", "Místo y dosaď do druhé rovnice 9 − 2x."), null, (x, y) => [2 * x + y - 7, x + 2 * y - 8]);
n("t05_14", "Syn má x let, otec 3x. Za 12 let přičti 12 oběma.", ["třikrát tolik", "Za 12 let", "dvakrát tolik"], Z.vek("Mamince je teď 4× víc let než synovi. Za 9 let jí bude 3× víc. Kolik let je synovi teď?", 4, 9, 3), null, (x) => 3 * x + 12 - 2 * (x + 12));
n("t05_15", "Označ cenu kávičky k a čaje č. Vynásob rovnice tak, aby u k byla stejná čísla, a odečti je.", ["3 kávičky a 2 čaje", "2 kávičky a 5 čajů"], Z.vlastni("2 jogurty a 1 rohlík stojí 34 Kč, 1 jogurt a 1 rohlík stojí 19 Kč. Kolik stojí jogurt?", "15 Kč", ["4 Kč", "17 Kč"], "Ano: rozdíl nákupů je jeden jogurt: 34 − 19 = 15 Kč.", "Porovnej oba nákupy: čím se liší a o kolik korun?"), null, (c) => 2 * ((180 - 2 * c) / 3) + 5 * c - 230);
n("t05_16", "Roznásob obě závorky. Před druhou je mínus, takže −2 násobí x i jedničku.", ["3(2x − 4)", "− 2(x + 1)"], Z.roznasob(-3, 1, 2), null, (x) => 3 * (2 * x - 4) - 2 * (x + 1) - 20);
n("t05_17", "Z první rovnice snadno vyjádříš y. Dosaď ho do druhé.", ["3x − y = 5"], Z.vlastni("Vyřeš soustavu y = 2x + 1 a x + y = 16. Kolik je x?", "5", ["3", "7,5"], "Ano: x + 2x + 1 = 16, 3x = 15, x = 5.", "Místo y dosaď do druhé rovnice 2x + 1."), null, (x, y) => [3 * x - y - 5, 2 * x + 3 * y - 18]);
n("t05_18", K.nsn([4, 3]), ["(3x−1)/4", "(x+2)/3"], Z.nsn(6, 8), null, (x) => (3 * x - 1) / 4 - (x + 2) / 3 - 1);
n("t05_19", "Představ si, že jsou všechna zvířata slepice. Kolik nohou by chybělo a kolik jich přidá každý králík?", ["celkem 30 kusů", "86 noh"], Z.nohy(25, 70, "králíci", "prvni"), null, (s) => 2 * s + 4 * (30 - s) - 86);
n("t05_20", "Lichá čísla jdou po dvou: když první je x, další jsou x + 2 a x + 4.", ["po sobě jdoucích lichých", "51"], Z.vlastni("Součet tří po sobě jdoucích lichých čísel je 39. Které je nejmenší?", "11", ["13", "9"], "Ano: x + (x + 2) + (x + 4) = 39, 3x + 6 = 39, x = 11.", "Lichá čísla jdou po dvou: x, x + 2, x + 4."), null, (a) => a + (a + 2) + (a + 4) - 51);

// ── kontrola a zápis ──
const chybi = [...ulohy.keys()].filter((id) => !N[id]);
if (chybi.length) chyba(`bez nápovědy: ${chybi.join(", ")}`);
for (const [id, z] of Object.entries(N)) {
  if (z.zkus && (z.zkus.spravna < 0 || z.zkus.spravna >= z.zkus.moznosti.length)) chyba(`${id}: zkus bez správné možnosti`);
  const kroky = z.kroky ?? ulohy.get(id).reseni_kroky;
  if (kroky.length < 3) chyba(`${id}: postup má jen ${kroky.length} krok(y), chybí stupně`);
}
const pocty = { ulohy: Object.keys(N).length, zkus: Object.values(N).filter((z) => z.zkus).length, svit: Object.values(N).filter((z) => z.svit).length, kroky: Object.values(N).filter((z) => z.kroky).length };
console.log(`nápovědy: ${pocty.ulohy} úloh, „Zkus sám“ ${pocty.zkus}, rozsvícení ${pocty.svit}, nový postup ${pocty.kroky} | chyb: ${chyb}`);
if (chyb) process.exit(1);
fs.mkdirSync("src/data/napovedy", { recursive: true });
fs.writeFileSync(`src/data/napovedy/${TEMA}.json`, JSON.stringify(N, null, 1) + "\n");
console.log(`zapsáno do src/data/napovedy/${TEMA}.json`);
