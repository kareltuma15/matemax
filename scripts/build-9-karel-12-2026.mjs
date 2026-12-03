// 9. třída: 13 úloh, které Karel poslal 3. 12. 2026 jako obrázky (úpravy výrazů se zlomkem a druhou mocninou,
// rovnice se zlomky a s desetinnými čísly). Výsledky ověřuje program: výrazy dosazením náhodných čísel do zadání
// i do všech možností A–E (správná musí sedět, chybné nesmí), rovnice dosazením kořene do obou stran.
// Úpravy výrazů = testové (formát přijímaček, výběr A–E), rovnice = Těžká, dvě nejjednodušší rovnice Střední.
// Spuštění: node scripts/build-9-karel-12-2026.mjs
import fs from "node:fs";

let chyb = 0;
const ok = (co, p) => { if (!p) { chyb++; console.log("CHYBA:", co); } };
const blizko = (a, b) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a));

// ── výrazy: f = zadání, moznosti = [text, funkce]; správná je první, pak se zamíchají ──
const VYRAZY = [
  {
    n: 1, zadani: "\\dfrac{x}{2} \\cdot (6 - 8x) + 4(x - 1)^{2}", promenne: ["x"],
    f: ({ x }) => (x / 2) * (6 - 8 * x) + 4 * (x - 1) ** 2,
    moznosti: [["−5x + 4", ({ x }) => -5 * x + 4], ["−5x − 4", ({ x }) => -5 * x - 4], ["8x² − 5x + 4", ({ x }) => 8 * x * x - 5 * x + 4], ["−5x + 1", ({ x }) => -5 * x + 1], ["−x + 4", ({ x }) => -x + 4]],
    kroky: ["Roznásobíme zlomek se závorkou: $\\dfrac{x}{2} \\cdot (6 - 8x) = 3x - 4x^{2}$.", "Umocníme podle vzorce $(a - b)^{2} = a^{2} - 2ab + b^{2}$ a vynásobíme čtyřmi: $4(x^{2} - 2x + 1) = 4x^{2} - 8x + 4$.", "Sečteme: $3x - 4x^{2} + 4x^{2} - 8x + 4 = -5x + 4$."],
  },
  {
    n: 2, zadani: "\\dfrac{x}{5} \\cdot (10x - 15) - 2(x - 3)^{2}", promenne: ["x"],
    f: ({ x }) => (x / 5) * (10 * x - 15) - 2 * (x - 3) ** 2,
    moznosti: [["9x − 18", ({ x }) => 9 * x - 18], ["−15x + 18", ({ x }) => -15 * x + 18], ["4x² + 9x − 18", ({ x }) => 4 * x * x + 9 * x - 18], ["−3x − 18", ({ x }) => -3 * x - 18], ["9x + 18", ({ x }) => 9 * x + 18]],
    kroky: ["Roznásobíme: $\\dfrac{x}{5} \\cdot (10x - 15) = 2x^{2} - 3x$.", "Umocníme a vynásobíme $-2$, pozor na znaménka: $-2(x^{2} - 6x + 9) = -2x^{2} + 12x - 18$.", "Sečteme: $2x^{2} - 3x - 2x^{2} + 12x - 18 = 9x - 18$."],
  },
  {
    n: 3, zadani: "\\dfrac{3x}{4} \\cdot (8x - 4) - (3x + 2)^{2}", promenne: ["x"],
    f: ({ x }) => ((3 * x) / 4) * (8 * x - 4) - (3 * x + 2) ** 2,
    moznosti: [["−3x² − 15x − 4", ({ x }) => -3 * x * x - 15 * x - 4], ["−3x² − 3x − 4", ({ x }) => -3 * x * x - 3 * x - 4], ["−3x² − 15x + 4", ({ x }) => -3 * x * x - 15 * x + 4], ["15x² + 9x + 4", ({ x }) => 15 * x * x + 9 * x + 4], ["−3x² + 9x − 4", ({ x }) => -3 * x * x + 9 * x - 4]],
    kroky: ["Roznásobíme: $\\dfrac{3x}{4} \\cdot (8x - 4) = 6x^{2} - 3x$.", "Umocníme $(3x + 2)^{2} = 9x^{2} + 12x + 4$. Minus před závorkou změní všechna znaménka.", "Sečteme: $6x^{2} - 3x - 9x^{2} - 12x - 4 = -3x^{2} - 15x - 4$."],
  },
  {
    n: 4, zadani: "\\dfrac{a}{2} \\cdot (4a - 2b) + 2(a - b)^{2}", promenne: ["a", "b"],
    f: ({ a, b }) => (a / 2) * (4 * a - 2 * b) + 2 * (a - b) ** 2,
    moznosti: [["4a² − 5ab + 2b²", ({ a, b }) => 4 * a * a - 5 * a * b + 2 * b * b], ["4a² − 3ab + 2b²", ({ a, b }) => 4 * a * a - 3 * a * b + 2 * b * b], ["4a² − 5ab − 2b²", ({ a, b }) => 4 * a * a - 5 * a * b - 2 * b * b], ["2a² − 5ab + 2b²", ({ a, b }) => 2 * a * a - 5 * a * b + 2 * b * b], ["4a² + 3ab + 2b²", ({ a, b }) => 4 * a * a + 3 * a * b + 2 * b * b]],
    kroky: ["Roznásobíme: $\\dfrac{a}{2} \\cdot (4a - 2b) = 2a^{2} - ab$.", "Umocníme a vynásobíme dvěma: $2(a^{2} - 2ab + b^{2}) = 2a^{2} - 4ab + 2b^{2}$.", "Sečteme stejné členy: $2a^{2} + 2a^{2} - ab - 4ab + 2b^{2} = 4a^{2} - 5ab + 2b^{2}$."],
  },
  {
    n: 5, zadani: "(x - 2)(x + 3) - 2(x - 1)^{2}", promenne: ["x"],
    f: ({ x }) => (x - 2) * (x + 3) - 2 * (x - 1) ** 2,
    moznosti: [["−x² + 5x − 8", ({ x }) => -x * x + 5 * x - 8], ["−x² − 3x − 8", ({ x }) => -x * x - 3 * x - 8], ["−x² + 5x − 4", ({ x }) => -x * x + 5 * x - 4], ["−x² + x − 8", ({ x }) => -x * x + x - 8], ["3x² − 3x − 4", ({ x }) => 3 * x * x - 3 * x - 4]],
    kroky: ["Roznásobíme závorky „každý s každým“: $(x - 2)(x + 3) = x^{2} + 3x - 2x - 6 = x^{2} + x - 6$.", "Umocníme a vynásobíme $-2$: $-2(x^{2} - 2x + 1) = -2x^{2} + 4x - 2$.", "Sečteme: $x^{2} + x - 6 - 2x^{2} + 4x - 2 = -x^{2} + 5x - 8$."],
  },
];
const PISMENA = "ABCDE";
const U = [];
for (const v of VYRAZY) {
  for (let i = 0; i < 6; i++) {
    const hod = Object.fromEntries(v.promenne.map((p) => [p, Math.round((Math.random() * 20 - 10) * 7) / 7 + 0.3]));
    ok(`výraz ${v.n} správná možnost`, blizko(v.f(hod), v.moznosti[0][1](hod)));
  }
  v.moznosti.slice(1).forEach(([t, g]) => { const hod = Object.fromEntries(v.promenne.map((p) => [p, 2.7])); ok(`výraz ${v.n}: chybná „${t}“ nesmí vyjít`, !blizko(v.f(hod), g(hod))); });
  // pořadí možností pevné, ale správná ne vždy jako první (posun podle čísla úlohy)
  const posun = [2, 0, 3, 1, 4][v.n - 1];
  const texty = v.moznosti.map((m) => m[0]);
  const serazene = [...texty.slice(1, posun + 1), texty[0], ...texty.slice(posun + 1)];
  const spravna = serazene.indexOf(texty[0]);
  U.push({
    id: `VYR3_${10 + v.n}`, tema: "vyrazy", podtema: "uprava_vyrazu", dovednost: "testove", obtiznost: 3, latex: true,
    zadani: `Upravte výraz na co nejjednodušší tvar: $${v.zadani}$`, moznosti: serazene, spravna, odpoved: texty[0],
    reseni_kroky: [...v.kroky.slice(0, -1), `${v.kroky[v.kroky.length - 1]} Správně je ${PISMENA[spravna]}).`], cas_sekund: 240,
  });
}

// ── rovnice: kořen se dosadí do levé a pravé strany ──
const ROVNICE = [
  { n: 25, uroven: 2, pod: "linearni_se_zlomky", z: "\\dfrac{x}{2} + \\dfrac{x}{3} = 10", L: (x) => x / 2 + x / 3, P: () => 10, x: 12,
    kroky: ["Vynásobíme celou rovnici šesti (společný jmenovatel 2 a 3): $3x + 2x = 60$.", "Sečteme: $5x = 60$.", "Vydělíme pěti: $x = 12$. Zkouška: $6 + 4 = 10$."] },
  { n: 26, uroven: 3, pod: "linearni_se_zlomky", z: "\\dfrac{x - 1}{3} - \\dfrac{x + 2}{4} = 1", L: (x) => (x - 1) / 3 - (x + 2) / 4, P: () => 1, x: 22,
    kroky: ["Vynásobíme dvanácti, čitatele dáme do závorek: $4(x - 1) - 3(x + 2) = 12$.", "Roznásobíme, pozor na minus před druhou závorkou: $4x - 4 - 3x - 6 = 12$, tedy $x - 10 = 12$.", "$x = 22$. Zkouška: $7 - 6 = 1$."] },
  { n: 27, uroven: 3, pod: "linearni_se_zlomky", z: "\\dfrac{2x + 1}{5} = \\dfrac{x - 1}{2} + 1", L: (x) => (2 * x + 1) / 5, P: (x) => (x - 1) / 2 + 1, x: -3,
    kroky: ["Vynásobíme deseti (i jedničku vpravo): $2(2x + 1) = 5(x - 1) + 10$.", "Roznásobíme: $4x + 2 = 5x - 5 + 10$, tedy $4x + 2 = 5x + 5$.", "Převedeme: $2 - 5 = 5x - 4x$, takže $x = -3$. Zkouška: vlevo $-1$, vpravo $-2 + 1 = -1$."] },
  { n: 28, uroven: 3, pod: "linearni_se_zlomky", z: "x - \\dfrac{x - 3}{4} = \\dfrac{2x + 5}{3}", L: (x) => x - (x - 3) / 4, P: (x) => (2 * x + 5) / 3, x: 11,
    kroky: ["Vynásobíme dvanácti, i samotné $x$: $12x - 3(x - 3) = 4(2x + 5)$.", "Roznásobíme: $12x - 3x + 9 = 8x + 20$, tedy $9x + 9 = 8x + 20$.", "Převedeme: $x = 11$. Zkouška: vlevo $11 - 2 = 9$, vpravo $27 : 3 = 9$."] },
  { n: 29, uroven: 2, pod: "linearni", z: "0{,}4x + 1{,}2 = 0{,}1x + 3", L: (x) => 0.4 * x + 1.2, P: (x) => 0.1 * x + 3, x: 6,
    kroky: ["Vynásobíme deseti, zmizí desetinná čísla: $4x + 12 = x + 30$.", "Převedeme: $3x = 18$.", "$x = 6$. Zkouška: $2{,}4 + 1{,}2 = 3{,}6$ a $0{,}6 + 3 = 3{,}6$."] },
  { n: 30, uroven: 3, pod: "linearni_se_zavorkou", z: "0{,}5(x - 4) = 0{,}2x + 1", L: (x) => 0.5 * (x - 4), P: (x) => 0.2 * x + 1, x: 10,
    kroky: ["Roznásobíme závorku: $0{,}5x - 2 = 0{,}2x + 1$.", "Vynásobíme deseti: $5x - 20 = 2x + 10$, tedy $3x = 30$.", "$x = 10$. Zkouška: $0{,}5 \\cdot 6 = 3$ a $2 + 1 = 3$."] },
  { n: 31, uroven: 3, pod: "linearni_se_zavorkou", z: "1{,}5x - 0{,}3(2x - 5) = 6", L: (x) => 1.5 * x - 0.3 * (2 * x - 5), P: () => 6, x: 5,
    kroky: ["Roznásobíme, minus před závorkou změní znaménka: $1{,}5x - 0{,}6x + 1{,}5 = 6$.", "Sečteme: $0{,}9x = 4{,}5$.", "$x = 4{,}5 : 0{,}9 = 5$. Zkouška: $7{,}5 - 0{,}3 \\cdot 5 = 6$."] },
  { n: 32, uroven: 3, pod: "linearni_se_zavorkou", z: "0{,}25(x + 8) - 0{,}75x = 0{,}5(x - 2)", L: (x) => 0.25 * (x + 8) - 0.75 * x, P: (x) => 0.5 * (x - 2), x: 3,
    kroky: ["Roznásobíme obě závorky: $0{,}25x + 2 - 0{,}75x = 0{,}5x - 1$.", "Vlevo sečteme: $-0{,}5x + 2 = 0{,}5x - 1$. Vynásobíme dvěma: $-x + 4 = x - 2$.", "Převedeme: $6 = 2x$, tedy $x = 3$. Zkouška: vlevo $2{,}75 - 2{,}25 = 0{,}5$, vpravo $0{,}5$."] },
];
for (const r of ROVNICE) {
  ok(`rovnice ${r.n}: kořen ${r.x} sedí`, blizko(r.L(r.x), r.P(r.x)));
  ok(`rovnice ${r.n}: jediný kořen`, !blizko(r.L(r.x + 1) - r.P(r.x + 1), 0));
  U.push({
    id: `ROV3_${r.n}`, tema: "rovnice", podtema: r.pod, obtiznost: r.uroven, latex: true,
    zadani: `Řešte rovnici: $${r.z}$`, odpoved: String(r.x).replace("-", "−"), reseni_kroky: r.kroky, cas_sekund: r.uroven === 3 ? 240 : 150,
  });
}

console.log(`úloh ${U.length}: testové výrazy ${U.filter((u) => u.dovednost).length}, rovnice Těžká ${U.filter((u) => u.tema === "rovnice" && u.obtiznost === 3).length}, Střední ${U.filter((u) => u.obtiznost === 2).length} | chyb: ${chyb}`);
if (chyb) process.exit(1);
const DB = "src/data/databaze.json";
const surovy = fs.readFileSync(DB, "utf8");
const db = JSON.parse(surovy);
const ids = new Set(U.map((u) => u.id));
const kolize = db.examples.filter((e) => ids.has(e.id) && !e._karel1203);
if (kolize.length && !process.argv.includes("--prepsat")) { console.log("CHYBA: id už existují:", kolize.map((e) => e.id).join(", ")); process.exit(1); }
const ex = U.map((u) => ({ ...u, sm2_interval: 1 }));
db.examples = [...db.examples.filter((e) => !ids.has(e.id)), ...ex];
let out = JSON.stringify(db, null, 2);
if (surovy.includes("\r\n")) out = out.replace(/\n/g, "\r\n");
if (!surovy.endsWith("\n")) out = out.trimEnd();
fs.writeFileSync(DB, out);
console.log("zapsáno do", DB);
