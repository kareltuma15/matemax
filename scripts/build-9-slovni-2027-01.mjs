// 9. třída: 30 testových úloh – výraz s proměnnou, slovní úlohy na rovnice, část celku (leden 2027, druhá várka).
// Výsledky se nezávisle přepočítají: rovnice zkoušením všech celých čísel podle podmínek zadání, výrazy dosazením čísel, obrázky ze souřadnic.
// Spuštění: node scripts/build-9-slovni-2027-01.mjs          … jen kontrola a obrázky
//           node scripts/build-9-slovni-2027-01.mjs nahled   … přidá dávku ke schválení na /nahled (ostatní dávky nechá)
//           node scripts/build-9-slovni-2027-01.mjs zapis    … do databáze i s nápovědami (až po schválení)
import fs from "node:fs";
import { sada } from "./lib/ulohy.mjs";
import { stejne, spatneRovnosti } from "./lib/vyraz-latex.mjs";
import { zapisSvg, TMAVA, SVETLA } from "./lib/obrazky-siti.mjs";
import { NAVY, BLUE, f, text, line } from "./lib/svg.mjs";

const V = sada("slovni_ulohy", { latex: true }), R = sada("rovnice"), Z = sada("zlomky");
const VP = "vyraz_promenna", SL = "slovni", ZS = "slovni_uloha", ROZ = "Rozhodni o každém tvrzení, zda je pravdivé.", PRI = "Ke každému údaji přiřaď výraz, který ho udává (A–F).";
const SEDA = "#C9DDF0", T = { testove: true }, napovedy = {};
let kontrol = 0;
/** Nápověda: kam se dívat, co rozsvítit, Zkus sám (otázka, správně, dvě chybně, ok, chyba). */
const na = (id, kam, svit, otazka, spravne, spatne, ok, chyba) => { napovedy[id] = { kam, svit, otazka, spravne, spatne, ok, chyba }; };
const je = (S, id, co, a, b) => { kontrol++; if (Math.abs(a - b) > 1e-9) S.zle(id, `${co}: ${a}, má být ${b}`); };
/** Podmínky zadání musí ze všech celých čísel 1 až max splnit jen uvedené řešení. */
const jen = (S, id, max, podminka, reseni) => {
  kontrol++; const r = [], n = reseni.length;
  const zkus = (v) => { if (v.length === n) { if (podminka(...v)) r.push(v); return; } for (let k = 1; k <= max; k++) zkus([...v, k]); };
  zkus([]); if (r.length !== 1 || r[0].join() !== reseni.join()) S.zle(id, "řešení podmínek: " + JSON.stringify(r.slice(0, 5)));
};
const M = (s) => `$${s}$`;
/** Výběr výrazu: správný se musí rovnat kontrolnímu, žádný chybný ne. */
const vyraz = (id, zadani, kontrola, spravne, spatne, kroky, x) => {
  kontrol++; if (!stejne(kontrola, spravne)) V.zle(id, "správný výraz"); for (const s of spatne) if (stejne(kontrola, s)) V.zle(id, "chybný sedí: " + s);
  V.ae(id, 3, VP, zadani, M(spravne), spatne.map(M), kroky, x);
};
const obr = (id, w, h, telo, alt) => { if (w > 262) V.zle(id, "široký obrázek"); return { image: zapisSvg("slovni9", id.toLowerCase().replace(/_/g, "-"), w, h, telo.join("\n"), alt), testove: true }; };
const rect = (x, y, w, h, fill = SVETLA, sw = 2) => `  <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" stroke="${NAVY}" stroke-width="${sw}"/>`;
const plocha = (b, fill = SEDA) => `  <path d="${b.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join(" ")} Z" fill="${fill}" stroke="${NAVY}" stroke-width="2" stroke-linejoin="round"/>`;
const obsah = (b) => Math.abs(b.reduce((s, p, i) => { const q = b[(i + 1) % b.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const pis = (x, y, s, o = {}) => text(x, y, s, { size: 15, ...o });

// ═════════ Výraz s proměnnou ═════════
vyraz("VPR_16", "Obdélníkový záhon má šířku x metrů a jeho délka je o 3 metry větší. Kolem celého záhonu vede chodník široký 1 metr (viz obrázek). Který výraz udává obsah chodníku v metrech čtverečních?",
  "(x + 2) \\cdot (x + 5) - x \\cdot (x + 3)", "4x + 10", ["4x + 6", "2x + 4", "4x + 14", "2x + 10"],
  ["Záhon má strany x a x + 3 metrů, jeho obsah je $x \\cdot (x + 3) = x^{2} + 3x$.", "Chodník přidá na každé straně 1 metr. Záhon i s chodníkem má tedy strany x + 2 a x + 5 a obsah $(x + 2) \\cdot (x + 5) = x^{2} + 7x + 10$.", "Chodník je rozdíl obou obsahů: $x^{2} + 7x + 10 - (x^{2} + 3x) = 4x + 10$."],
  obr("VPR_16", 240, 178, [rect(20, 14, 200, 128, SEDA), rect(48, 42, 144, 72, "#ffffff"), pis(120, 134, "x + 3"), pis(64, 83, "x"), pis(120, 83, "záhon", { fill: NAVY, size: 14 }), pis(206, 172, "1 m"), line(192, 150, 220, 150, { stroke: BLUE, w: 2 }), line(192, 145, 192, 155, { stroke: BLUE, w: 2 }), line(220, 145, 220, 155, { stroke: BLUE, w: 2 })], "Obdélníkový záhon se stranami x a x + 3 metrů, kolem něj chodník široký 1 metr"));
na("VPR_16", "Chodník je po celém obvodu. Porovnej velký obdélník i s chodníkem a samotný záhon.", ["o 3 metry větší", "široký 1 metr"], "Záhon je dlouhý 6 metrů a z obou stran je chodník široký 1 metr. Jak dlouhý je záhon i s chodníkem?", "8 metrů", ["7 metrů", "12 metrů"], "Chodník přidá metr na začátku i na konci: 6 + 2 = 8.", "Chodník je na obou koncích záhonu, přidá tedy dva metry.");

{ const id = "VPR_17", x = 10; jen(V, id, 60, (z, r) => z + 2 * r === 36 && r === 2 * z - 7, [10, 13]); je(V, id, "výška", Math.sqrt(13 ** 2 - 5 ** 2), 12); je(V, id, "obsah", (x * 12) / 2, 60);
  V.pu(id, 3, VP, "Rovnoramenný trojúhelník má základnu dlouhou x cm. Jeho rameno je o 7 cm kratší než dvojnásobek základny. Obvod trojúhelníku je 36 cm.", [["Jak dlouhá je základna?", 10, "cm"], ["Jak dlouhé je rameno?", 13, "cm"], ["Jaký je obsah trojúhelníku?", 60, "cm²"]],
    ["Rameno měří 2x − 7. Obvod je $x + 2 \\cdot (2x - 7) = 5x - 14$. Má to být 36, tedy 5x = 50 a základna měří 10 cm.", "Rameno měří 2 · 10 − 7 = 13 cm. Zkouška: 10 + 13 + 13 = 36.", "Výška půlí základnu na 5 cm. Z Pythagorovy věty je 169 − 25 = 144, výška měří 12 cm. Obsah je 10 · 12 : 2 = 60 cm²."], T);
  na(id, "Vyjádři rameno pomocí x. Do obvodu ho pak započítej dvakrát.", ["o 7 cm kratší", "36 cm"], "Základna měří 6 cm, rameno je o 2 cm kratší než její dvojnásobek. Jak dlouhé je rameno?", "10 cm", ["4 cm", "14 cm"], "Dvojnásobek je 12 a 12 − 2 = 10.", "Nejdřív vypočítej dvojnásobek základny, potom odečti."); }

{ const id = "VPR_18"; jen(V, id, 400, (p, b) => b * 3 === 2 * p && p + b + b / 6 === 320, [180, 120]);
  V.pu(id, 3, VP, "V divadle je x míst v přízemí. Na balkoně je o třetinu méně míst než v přízemí a v lóžích je šestina počtu míst na balkoně. Celkem je v divadle 320 míst.", [["Kolik míst je v přízemí?", 180], ["Kolik míst je na balkoně?", 120], ["Kolik míst je v lóžích?", 20]],
    ["Na balkoně je $x - \\dfrac{1}{3}x = \\dfrac{2}{3}x$ míst, v lóžích $\\dfrac{1}{6} \\cdot \\dfrac{2}{3}x = \\dfrac{1}{9}x$ míst.", "Dohromady: $x + \\dfrac{2}{3}x + \\dfrac{1}{9}x = \\dfrac{16}{9}x$. Má to být 320, takže devítina je 320 : 16 = 20 a v přízemí je 9 · 20 = 180 míst.", "Na balkoně je 180 − 60 = 120 míst a v lóžích 120 : 6 = 20 míst. Zkouška: 180 + 120 + 20 = 320."], T);
  na(id, "Lóže se porovnávají s balkonem, ne s přízemím. Vyjádři postupně balkon a pak lóže pomocí x.", ["o třetinu méně", "šestina počtu míst na balkoně"], "V přízemí je 60 míst a na balkoně o třetinu méně. Kolik míst je na balkoně?", "40", ["20", "57"], "Třetina ze 60 je 20 a 60 − 20 = 40.", "O třetinu méně znamená odečíst třetinu počtu, zůstanou dvě třetiny."); }

vyraz("VPR_19", "Zahradník koupil x sazenic, každou za 35 korun. Deset sazenic uschlo. Všechny ostatní prodal po 60 korunách. Který výraz udává, o kolik korun více utržil, než za sazenice zaplatil?",
  "60 \\cdot (x - 10) - 35x", "25x - 600", ["25x - 10", "25x - 250", "25x - 350", "25x + 600"],
  ["Za nákup zaplatil 35x korun, platil i sazenice, které uschly.", "Prodal x − 10 sazenic a utržil $60 \\cdot (x - 10) = 60x - 600$ korun.", "Rozdíl: $60x - 600 - 35x = 25x - 600$."], T);
na("VPR_19", "Zapiš zvlášť, kolik zaplatil, a zvlášť, kolik utržil. Koupených a prodaných sazenic nebylo stejně.", ["za 35 korun", "Deset sazenic uschlo", "po 60 korunách"], "Obchodník koupil 20 sešitů po 10 korunách. Dva se poškodily, ostatní prodal po 15 korunách. Kolik korun utržil?", "270", ["300", "70"], "Prodal 18 sešitů a 18 · 15 = 270.", "Poškozené sešity neprodal, utržil jen za 18 kusů.");

{ const id = "VPR_20", nab = ["4x + 2", "4x + 5", "x^{2} + x - 6", "x^{2} - 6", "x - 6", "x + 1"], pol = [["Obvod obdélníku v cm", "2 \\cdot (x + 3 + x - 2)", 0], ["Obsah obdélníku v cm²", "(x + 3) \\cdot (x - 2)", 2], ["O kolik cm² je obsah obdélníku větší než obsah čtverce", "(x + 3) \\cdot (x - 2) - x^{2}", 4]];
  for (const [t, v, k] of pol) nab.forEach((m, j) => { kontrol++; if (stejne(v, m) !== (j === k)) V.zle(id, t + " × " + m); });
  V.af(id, 3, VP, `Čtverec má stranu dlouhou x cm, kde x je větší než 6. Dvě jeho protější strany prodloužíme o 3 cm a zbylé dvě zkrátíme o 2 cm, vznikne obdélník. ${PRI}`, nab.map(M), pol.map(([t, , k]) => [t, M(nab[k])]),
    ["Obdélník má strany x + 3 a x − 2. Obvod: $2 \\cdot (x + 3 + x - 2) = 2 \\cdot (2x + 1) = 4x + 2$", "Obsah: $(x + 3) \\cdot (x - 2) = x^{2} - 2x + 3x - 6 = x^{2} + x - 6$", "Čtverec má obsah x². Rozdíl: $x^{2} + x - 6 - x^{2} = x - 6$"], T);
  na(id, "Nejdřív zapiš obě strany obdélníku pomocí x. Z nich pak skládej obvod i obsah.", ["prodloužíme o 3 cm", "zkrátíme o 2 cm"], "Obdélník má strany x + 1 a x − 1. Jaký má obvod?", "4x", ["2x", "4x + 2"], "Součet stran je 2x a dvakrát 2x je 4x.", "Sečti obě strany a součet vynásob dvěma, plus 1 a minus 1 se zruší."); }

{ const id = "VPR_21", ok = [1, 4, 7.3].every((x) => Math.abs((x + x + 6) / 2 - (x + 3)) < 1e-9 && Math.abs(x + x + 6 + x + 3 - (3 * x + 9)) < 1e-9), pades = Array.from({ length: 50 }, (_, x) => 3 * x + 9).includes(50);
  V.tv(id, 3, VP, `Adam má x kartiček. Bořek jich má o 6 více než Adam. Cyril má polovinu toho, co mají Adam s Bořkem dohromady. ${ROZ}`, [["Cyril má o 3 kartičky více než Adam.", ok], ["Všichni tři mají dohromady 3x + 9 kartiček.", ok], ["Všichni tři mohou mít dohromady 50 kartiček.", pades]],
    ["Adam s Bořkem mají $x + x + 6 = 2x + 6$ kartiček. Cyril má polovinu, tedy x + 3. První tvrzení platí.", "Dohromady: $x + x + 6 + x + 3 = 3x + 9$. Druhé tvrzení platí.", "Kdyby 3x + 9 bylo 50, muselo by 3x být 41. Číslo 41 ale není násobek tří a počet kartiček je celé číslo. Třetí tvrzení neplatí."], T);
  na(id, "Zapiš počty všech tří pomocí x. U posledního tvrzení nezapomeň, že kartiček je vždy celý počet.", ["o 6 více", "polovinu toho, co mají Adam s Bořkem dohromady"], "Kolik je polovina z výrazu 2x + 8?", "x + 4", ["x + 8", "2x + 4"], "Půlíme oba členy: polovina z 2x je x, polovina z 8 je 4.", "Dvěma se dělí oba členy, ne jen jeden."); }

vyraz("VPR_22", "Půjčení jedné loďky stojí 200 korun a k tomu 150 korun za každou hodinu. Šest kamarádů si půjčilo 3 loďky na x hodin a o celou částku se rozdělili rovným dílem. Který výraz udává, kolik korun zaplatil každý z nich?",
  "\\dfrac{3 \\cdot (200 + 150x)}{6}", "75x + 100", ["75x + 200", "150x + 100", "25x + 100", "450x + 600"],
  ["Jedna loďka na x hodin stojí 200 + 150x korun.", "Tři loďky stojí $3 \\cdot (200 + 150x) = 600 + 450x$ korun.", "Šestina z toho: $\\dfrac{600 + 450x}{6} = 100 + 75x$."], T);
V.out.at(-1).obtiznost = 2; V.out.at(-1).cas_sekund = 150;
na("VPR_22", "Postupuj po krocích: cena jedné loďky, cena všech loděk, podíl jednoho kamaráda.", ["200 korun", "150 korun", "3 loďky"], "Dvě kola stojí na x hodin dohromady 100 + 60x korun. Platí je dva lidé rovným dílem. Kolik zaplatí každý?", "50 + 30x", ["50 + 60x", "100 + 30x"], "Dělíme oba členy: 100 : 2 = 50 a 60x : 2 = 30x.", "Dělit se musí pevná částka i částka za hodiny.");

{ const id = "VPR_23"; jen(V, id, 200, (x) => 4 * x === 3 * (x + 3), [9]);
  const m = 7, a = 9 * m, b = 12 * m, v = (b * Math.sqrt(3)) / 2, y = 124;
  V.pu(id, 2, VP, "Čtverec má stranu dlouhou x cm. Rovnostranný trojúhelník má stranu o 3 cm delší než čtverec (viz obrázek). Oba útvary mají stejný obvod.", [["Jak dlouhá je strana čtverce?", 9, "cm"], ["Jak dlouhá je strana trojúhelníku?", 12, "cm"], ["Jaký obvod mají oba útvary?", 36, "cm"]],
    ["Obvod čtverce je 4x, obvod trojúhelníku $3 \\cdot (x + 3) = 3x + 9$. Obvody se rovnají: 4x je stejně jako 3x + 9, proto x = 9 a strana čtverce měří 9 cm.", "Strana trojúhelníku měří 9 + 3 = 12 cm.", "Obvod čtverce je 4 · 9 = 36 cm. Zkouška pro trojúhelník: 3 · 12 = 36 cm."],
    obr(id, 226, 152, [rect(22, y - a, a, a), plocha([[120, y], [120 + b, y], [120 + b / 2, y - v]], SVETLA), pis(22 + a / 2, y + 20, "x"), pis(120 + b / 2, y + 20, "x + 3")], "Čtverec se stranou x a rovnostranný trojúhelník se stranou x + 3"));
  na(id, "Zapiš oba obvody pomocí x a polož je do rovnosti.", ["o 3 cm delší", "stejný obvod"], "Rovnostranný trojúhelník má stranu x + 2. Jaký má obvod?", "3x + 6", ["3x + 2", "x + 6"], "Tři stejné strany: 3 · (x + 2) = 3x + 6.", "Třemi se násobí celá strana, tedy x i dvojka."); }

{ const id = "VPR_24"; jen(V, id, 600, (x) => 2 * x + 2 * (x + 60) - 50 === 510, [110]);
  V.pu(id, 3, VP, "Dětská vstupenka do zoo stojí x korun, vstupenka pro dospělého je o 60 korun dražší. Rodinná vstupenka pro 2 dospělé a 2 děti stojí 510 korun a je o 50 korun levnější než čtyři samostatné vstupenky pro stejné osoby.", [["Kolik korun stojí dětská vstupenka?", 110, "Kč"], ["Kolik korun stojí vstupenka pro dospělého?", 170, "Kč"], ["Kolik korun zaplatí jeden dospělý se třemi dětmi za samostatné vstupenky?", 500, "Kč"]],
    ["Čtyři samostatné vstupenky stojí $2x + 2 \\cdot (x + 60) = 4x + 120$ korun. Rodinná je o 50 korun levnější, samostatné tedy stojí 510 + 50 = 560 korun.", "Ze 4x + 120 je 560 plyne 4x = 440 a dětská vstupenka stojí 110 korun. Pro dospělého stojí 110 + 60 = 170 korun.", "Dospělý se třemi dětmi zaplatí 170 + 3 · 110 = 500 korun."], T);
  na(id, "Rodinná vstupenka je levnější. Samostatné vstupenky tedy stojí víc než 510 korun.", ["o 60 korun dražší", "o 50 korun levnější"], "Balíček stojí 90 korun a je o 20 korun levnější než dvě samostatné svačiny. Kolik korun stojí samostatné svačiny dohromady?", "110", ["70", "90"], "Balíček je levnější, samostatně je to 90 + 20 = 110.", "Levnější je balíček, samostatné svačiny proto stojí víc než 90 korun."); }

{ const x = 32, a = 48, L = 34, H = 16;
  je(V, "VPR_25", "obrázek", 2 * a, 3 * x);
  vyraz("VPR_25", "Velký obdélník je složený z pěti shodných malých obdélníků (viz obrázek). Kratší strana malého obdélníku měří x cm. Který výraz udává obvod velkého obdélníku v centimetrech?",
    "2 \\cdot (3x + x + \\dfrac{3}{2}x)", "11x", ["10x", "12x", "\\dfrac{11}{2}x", "14x"],
    ["Dvě delší strany malého obdélníku jsou stejně dlouhé jako tři kratší, dohromady 3x. Delší strana tedy měří $\\dfrac{3}{2}x$.", "Velký obdélník má šířku 3x a výšku $x + \\dfrac{3}{2}x = \\dfrac{5}{2}x$.", "Obvod: $2 \\cdot (3x + \\dfrac{5}{2}x) = 6x + 5x = 11x$."],
    obr("VPR_25", 2 * L + 2 * a * 1.8, H + (x + a) * 1.8 + 32, (() => { const k = 1.8, r = (u, v, w, h) => rect(L + u * k, H + v * k, w * k, h * k); return [r(0, 0, a, x), r(a, 0, a, x), r(0, x, x, a), r(x, x, x, a), r(2 * x, x, x, a), pis(L + (x * k) / 2, H + (x + a) * k + 21, "x")]; })(), "Velký obdélník ze dvou ležících malých obdélníků nahoře a tří stojících dole, kratší strana malého je x")); }
na("VPR_25", "Porovnej horní a dolní řadu. Obě jsou stejně široké, jednou jsou v nich delší strany, podruhé kratší.", ["pěti shodných malých obdélníků"], "Dvě stejné tyče mají dohromady stejnou délku jako tři tyče dlouhé 4 cm. Jak dlouhá je jedna z obou stejných tyčí?", "6 cm", ["8 cm", "12 cm"], "Tři tyče mají 12 cm a polovina je 6 cm.", "Nejdřív spočítej délku tří tyčí, potom ji rozděl na dvě.");

// ═════════ Slovní úlohy na rovnice ═════════
{ const id = "ROV4_01"; jen(R, id, 90, (d, m) => m === d + 24 && m - 3 === 5 * (d - 3), [9, 33]); jen(R, id, 60, (t) => 33 + t === 3 * (9 + t), [3]);
  R.pu(id, 3, SL, "Maminka je o 24 let starší než dcera. Před třemi lety byla pětkrát starší než dcera.", [["Kolik let je dceři teď?", 9], ["Kolik let je mamince teď?", 33], ["Za kolik let bude maminka třikrát starší než dcera?", 3]],
    ["Rozdíl věků se nemění, i před třemi lety to bylo 24 let. Maminka tehdy měla pět dílů a dcera jeden, rozdíl jsou čtyři díly: 24 : 4 = 6. Dceři bylo 6 let, teď je jí 6 + 3 = 9 let.", "Mamince je 9 + 24 = 33 let. Zkouška: před třemi lety jí bylo 30 a 5 · 6 = 30.", "Až bude třikrát starší, bude rozdíl 24 let tvořit dva díly. Jeden díl je 24 : 2 = 12, dceři tedy bude 12 let. To bude za 12 − 9 = 3 roky."], T);
  na(id, "Rozdíl věků zůstává pořád stejný. Vyjdi z doby před třemi lety.", ["o 24 let starší", "pětkrát starší"], "Otec je třikrát starší než syn a je o 20 let starší. Kolik let je synovi?", "10", ["20", "5"], "Rozdíl jsou dva díly, 20 : 2 = 10.", "Rozdíl mezi třemi díly a jedním dílem jsou dva díly."); }

{ const id = "ROV4_02"; jen(R, id, 200, (s, v) => s + v === 64 && s + v / 2 === 34, [4, 60]);
  R.jedna(id, 2, SL, "Sud plný vody má hmotnost 64 kg. Když z něj odlijeme polovinu vody, má hmotnost 34 kg. Kolik kilogramů má prázdný sud?", "4 kg",
    ["Hmotnost se zmenšila o 64 − 34 = 30 kg. To je polovina vody, sud zůstal stejný.", "Všechna voda má 2 · 30 = 60 kg.", "Prázdný sud má 64 − 60 = 4 kg. Zkouška: 4 + 30 = 34."], T);
  na(id, "Odlila se jen voda, sud zůstal. Co říká rozdíl obou hmotností?", ["64 kg", "polovinu vody", "34 kg"], "Plná láhev má 900 g, s polovinou vody 500 g. Kolik gramů má polovina vody?", "400 g", ["500 g", "450 g"], "Rozdíl 900 − 500 = 400 je právě odlitá polovina vody.", "V obou hmotnostech je započítaná i láhev, pomůže až jejich rozdíl."); }

{ const id = "ROV4_03"; jen(R, id, 500, (k, c) => 2 * k + c === 700 && k + 2 * c === 800, [200, 300]);
  const vaha = (y, ko, kr, g) => { const t = [line(18, y, 242, y, { w: 2.4 }), `  <path d="M130 ${y} L118 ${y + 20} L142 ${y + 20} Z" fill="${NAVY}"/>`], n = ko + kr; let x = 72 - (n * 32) / 2 + 16; for (let i = 0; i < n; i++, x += 32) t.push(i < ko ? `  <circle cx="${x}" cy="${y - 15}" r="13" fill="${TMAVA}" stroke="${NAVY}" stroke-width="1.6"/>` : rect(x - 13, y - 28, 26, 26, SEDA, 1.6)); t.push(rect(160, y - 32, 66, 30, "#ffffff", 1.6), pis(193, y - 12, g, { fill: NAVY })); return t; };
  R.pu(id, 3, SL, "Obě váhy na obrázku jsou v rovnováze. Všechny koule jsou stejně těžké a všechny krychle také.", [["Kolik gramů má dohromady jedna koule a jedna krychle?", 500, "g"], ["Kolik gramů má jedna koule?", 200, "g"], ["Kolik gramů má jedna krychle?", 300, "g"]],
    ["Na obou vahách dohromady jsou tři koule a tři krychle: 700 + 800 = 1 500 g. Jedna koule s jednou krychlí mají 1 500 : 3 = 500 g.", "Na první váze je navíc ještě jedna koule: 700 − 500 = 200 g.", "Krychle má 500 − 200 = 300 g. Zkouška na druhé váze: 200 + 2 · 300 = 800 g."],
    obr(id, 260, 150, [...vaha(46, 2, 1, "700 g"), ...vaha(118, 1, 2, "800 g")], "Dvoje váhy v rovnováze: dvě koule a krychle váží 700 g, koule a dvě krychle váží 800 g"));
  na(id, "Sečti obě váhy dohromady a všimni si, kolik je na nich koulí a kolik krychlí.", ["v rovnováze"], "Dvě tužky a dvě gumy stojí dohromady 60 korun. Kolik korun stojí jedna tužka s jednou gumou?", "30", ["15", "20"], "Je to přesně polovina nákupu.", "Od obojího je dvojice, stačí částku rozdělit na dvě poloviny."); }

{ const id = "ROV4_04", r = []; for (let n = 10; n < 100; n++) { const a = Math.floor(n / 10), b = n % 10; if (a + b === 12 && n - (10 * b + a) === 36) r.push(n); } je(R, id, "řešení", r.length === 1 ? r[0] : -1, 84);
  R.ae(id, 3, SL, "Dvojciferné číslo má ciferný součet 12. Když jeho číslice prohodíme, dostaneme číslo o 36 menší. Které číslo to je?", "84", ["93", "75", "66", "48"],
    ["Označíme desítky a, jednotky b. Číslo je 10a + b, po prohození 10b + a. Rozdíl je 9a − 9b, tedy devítinásobek rozdílu číslic.", "Rozdíl číslic je 36 : 9 = 4 a jejich součet 12. Větší číslice je (12 + 4) : 2 = 8 a menší 12 − 8 = 4.", "Číslo se prohozením zmenší, větší číslice je tedy na místě desítek. Zkouška: 84 − 48 = 36."], T);
  na(id, "Hledej číslice se součtem 12. Pak ověř, o kolik se číslo změní, když je prohodíš.", ["ciferný součet 12", "o 36 menší"], "O kolik se zmenší číslo 52, když prohodíme jeho číslice?", "27", ["3", "25"], "52 − 25 = 27.", "Po prohození vznikne 25. Od původního čísla ho odečti."); }

{ const id = "ROV4_05"; jen(R, id, 11, (t) => 24 - 2 * t === 18 - t, [6]); jen(R, id, 11, (t) => 18 - t === 2 * (24 - 2 * t), [10]);
  const k = 5.4, sv = (x, v) => [rect(x, 160 - v * k, 26, v * k), `  <path d="M${x + 13} ${f(160 - v * k - 22)} q8 12 0 20 q-8 -8 0 -20 Z" fill="${TMAVA}"/>`];
  R.pu(id, 3, SL, "Dvě svíčky zapálíme ve stejnou chvíli. První je vysoká 24 cm a každou hodinu se zkrátí o 2 cm. Druhá je vysoká 18 cm a každou hodinu se zkrátí o 1 cm (viz obrázek).", [["Za kolik hodin budou svíčky stejně vysoké?", 6, "h"], ["Jak vysoké v tu chvíli budou?", 12, "cm"], ["Za kolik hodin od zapálení bude druhá svíčka dvakrát vyšší než první?", 10, "h"]],
    ["První svíčka je o 24 − 18 = 6 cm vyšší. Každou hodinu se rozdíl zmenší o 1 cm, stejně vysoké tedy budou za 6 hodin.", "První bude mít 24 − 6 · 2 = 12 cm a druhá 18 − 6 = 12 cm.", "Za t hodin měří první 24 − 2t a druhá 18 − t. Má platit 18 − t = 2 · (24 − 2t), tedy 18 − t = 48 − 4t, 3t = 30 a t = 10. Zkouška: první má 24 − 20 = 4 cm, druhá 18 − 10 = 8 cm."],
    obr(id, 190, 186, [...sv(52, 24), ...sv(112, 18), line(24, 160, 166, 160, { w: 2 }), pis(65, 179, "24 cm"), pis(125, 179, "18 cm")], "Dvě hořící svíčky, první vysoká 24 cm, druhá 18 cm"));
  na(id, "Zapiš výšku každé svíčky po t hodinách. První hoří rychleji, a tak druhou dožene.", ["o 2 cm", "o 1 cm"], "Svíčka je vysoká 20 cm a každou hodinu se zkrátí o 3 cm. Jak vysoká bude za 4 hodiny?", "8 cm", ["12 cm", "17 cm"], "Za 4 hodiny ubude 12 cm a 20 − 12 = 8.", "Nejdřív vypočítej, kolik za 4 hodiny ubude, a to odečti od výšky."); }

{ const id = "ROV4_06"; jen(R, id, 60, (c, d) => d === c + 4 && d + 3 === 1.5 * c, [14, 18]);
  R.tv(id, 3, SL, `Ve třídě je dívek o 4 více než chlapců. Kdyby přibyly ještě 3 dívky, bylo by dívek o polovinu více než chlapců. ${ROZ}`, [["Ve třídě je 14 chlapců.", 14 + 7 === 1.5 * 14], ["Ve třídě je dohromady 32 žáků.", 14 + 18 === 32], ["Kdyby odešli 4 chlapci a 4 dívky, bylo by dívek dvakrát více než chlapců.", 18 - 4 === 2 * (14 - 4)]],
    ["S dalšími třemi by bylo dívek o 4 + 3 = 7 více než chlapců. To je polovina počtu chlapců, chlapců je tedy 2 · 7 = 14. První tvrzení platí.", "Dívek je 14 + 4 = 18, dohromady 14 + 18 = 32 žáků. Druhé tvrzení platí.", "Zůstalo by 14 − 4 = 10 chlapců a 18 − 4 = 14 dívek. Dvakrát více by bylo 20 dívek. Třetí tvrzení neplatí."], T);
  na(id, "Zjisti, o kolik by bylo dívek více po příchodu dalších tří. To je právě polovina počtu chlapců.", ["o 4 více", "o polovinu více"], "Modrých kuliček je o polovinu více než červených a je jich o 5 více. Kolik je červených?", "10", ["5", "15"], "Pět kuliček je polovina červených, červených je 10.", "Rozdíl 5 je polovina počtu červených, ne celý počet."); }

{ const id = "ROV4_07"; jen(R, id, 60, (s, d, v) => d - 4 === s && v + 2 === s && d * v === s * s, [4, 8, 2]);
  R.pu(id, 3, SL, "Když délku obdélníku zkrátíme o 4 cm a jeho šířku prodloužíme o 2 cm, vznikne čtverec se stejným obsahem, jako měl obdélník.", [["Jak dlouhá je strana čtverce?", 4, "cm"], ["Jaký byl obvod původního obdélníku?", 20, "cm"]],
    ["Stranu čtverce označíme s. Obdélník měl strany s + 4 a s − 2 a obsahy se rovnají: (s + 4) · (s − 2) = s².", "Po roznásobení je s² + 2s − 8 = s², tedy 2s = 8 a strana čtverce měří 4 cm.", "Obdélník měl strany 4 + 4 = 8 cm a 4 − 2 = 2 cm, obvod 2 · (8 + 2) = 20 cm. Zkouška obsahů: 8 · 2 = 16 a 4 · 4 = 16."], T);
  na(id, "Označ stranu čtverce s. Obdélník dostaneš, když úpravy vrátíš zpátky.", ["zkrátíme o 4 cm", "prodloužíme o 2 cm", "se stejným obsahem"], "Délku obdélníku jsme zkrátili o 3 cm a máme 7 cm. Jak dlouhý byl před zkrácením?", "10 cm", ["4 cm", "7 cm"], "Vracíme se zpátky: 7 + 3 = 10.", "Hledáme délku před zkrácením, ta byla větší."); }

{ const id = "ROV4_08"; jen(R, id, 1100, (c) => c + c + 1000 === 1100, [50]);
  R.ae(id, 2, SL, "Bunda a čepice stojí dohromady 1 100 korun. Bunda je o 1 000 korun dražší než čepice. Kolik korun stojí čepice?", "50 Kč", ["100 Kč", "75 Kč", "150 Kč", "200 Kč"],
    ["Když od celé ceny odečteme rozdíl 1 000 korun, zbudou dvě ceny čepice: 1 100 − 1 000 = 100 korun.", "Čepice stojí 100 : 2 = 50 korun.", "Zkouška: bunda stojí 50 + 1 000 = 1 050 korun a dohromady je to 1 050 + 50 = 1 100 korun."], T);
  na(id, "Pozor na rychlou odpověď. Zkontroluj, jestli je bunda opravdu o tolik dražší.", ["dohromady 1 100 korun", "o 1 000 korun dražší"], "Dvě čísla mají součet 12 a jedno je o 10 větší než druhé. Které je menší?", "1", ["2", "10"], "1 + 11 = 12 a 11 je o 10 větší než 1.", "S dvojkou by druhé číslo bylo 12 a součet 14."); }

{ const id = "ROV4_09"; jen(R, id, 500, (x) => x + 12 === 4 * x, [4]); jen(R, id, 500, (x) => Math.abs(x / 2 - x / 3 - 6) < 1e-9, [36]); jen(R, id, 500, (x) => 5 * x - 14 === 3 * x + 2, [8]);
  R.af(id, 3, SL, "Každá věta popisuje jedno neznámé číslo. Přiřaď k ní správné číslo (A–F).", ["4", "6", "8", "12", "24", "36"], [["Když číslo zvětšíme o 12, dostaneme jeho čtyřnásobek.", "4"], ["Třetina čísla je o 6 menší než jeho polovina.", "36"], ["Když od pětinásobku čísla odečteme 14, dostaneme o 2 více než jeho trojnásobek.", "8"]],
    ["Přičtením 12 přibyly tři díly stejně velké jako hledané číslo: 12 : 3 = 4. Zkouška: 4 + 12 = 16 a 4 · 4 = 16", "Polovina bez třetiny je šestina čísla a to je 6. Číslo je 6 · 6 = 36. Zkouška: 36 : 2 = 18 a 36 : 3 = 12", "Rovnice je 5x − 14 = 3x + 2, tedy 2x = 16 a x = 8. Zkouška: 5 · 8 − 14 = 26 a 3 · 8 + 2 = 26"], T);
  na(id, "Každou větu zapiš jako rovnici s neznámou x. Vybrané číslo pak do věty dosaď.", [], "Jak zapíšeš „o 5 více než dvojnásobek čísla x“?", "2x + 5", ["2 · (x + 5)", "5x + 2"], "Nejdřív dvojnásobek, potom k němu přičteme 5.", "Pětka se přičítá až k hotovému dvojnásobku."); }

{ const id = "ROV4_10"; jen(R, id, 1200, (z, d) => 40 * z + 60 === d && 50 * z - 150 === d, [21, 900]); je(R, id, "18 žáků", 900 / 18, 50);
  R.pu(id, 3, SL, "Žáci vybírají peníze na dárek. Když každý dá 40 korun, bude 60 korun chybět. Když každý dá 50 korun, bude 150 korun přebývat.", [["Kolik žáků se skládá?", 21], ["Kolik korun stojí dárek?", 900, "Kč"], ["Kolik korun by musel dát každý, kdyby se jich skládalo jen 18?", 50, "Kč"]],
    ["Každý žák přidá o 10 korun více a vybere se o 60 + 150 = 210 korun více. Žáků je 210 : 10 = 21.", "Dárek stojí 21 · 40 + 60 = 900 korun. Zkouška: 21 · 50 − 150 = 900.", "Při 18 žácích by každý dal 900 : 18 = 50 korun."], T);
  na(id, "Porovnej obě možnosti: o kolik víc dá každý žák a o kolik víc se vybere celkem.", ["60 korun chybět", "150 korun přebývat"], "Jednou 20 korun chybělo, podruhé 30 korun přebývalo. O kolik korun se podruhé vybralo více?", "50", ["10", "30"], "Nejdřív se doplnilo chybějících 20 a pak ještě 30 zbylo.", "Od chybějících 20 k přebývajícím 30 je to celkem 20 + 30."); }

// ═════════ Část celku ═════════
{ const id = "ZLS_01"; jen(Z, id, 500, (n) => { const a = n - n / 2 - 2; return a - a / 2 - 2 === 3; }, [24]);
  Z.pu(id, 3, ZS, "V košíku byla jablka. Anna si vzala polovinu všech jablek a ještě 2. Ben si vzal polovinu zbytku a ještě 2. V košíku zůstala 3 jablka.", [["Kolik jablek si vzal Ben?", 7], ["Kolik jablek si vzala Anna?", 14], ["Kolik jablek bylo v košíku na začátku?", 24]],
    ["Počítáme odzadu. Kdyby si Ben nevzal poslední 2 jablka, zůstalo by 3 + 2 = 5 jablek a to je polovina toho, co našel. Našel tedy 2 · 5 = 10 jablek a vzal si 10 − 3 = 7.", "Kdyby si Anna nevzala poslední 2 jablka, zůstalo by po ní 10 + 2 = 12 jablek a to je polovina všech. Anna si vzala 12 + 2 = 14 jablek.", "Na začátku bylo 2 · 12 = 24 jablek. Zkouška: 24 − 14 − 7 = 3."], T);
  na(id, "Začni od konce, od zbylých jablek, a vracej jednotlivé kroky zpátky.", ["polovinu všech jablek a ještě 2", "polovinu zbytku a ještě 2"], "Eva snědla polovinu bonbonů a ještě 1, zbyly jí 4. Kolik bonbonů měla?", "10", ["9", "8"], "4 + 1 = 5 je polovina, celkem jich bylo 10.", "Vrať nejdřív ten jeden bonbon, teprve potom počítej dvojnásobek."); }

{ const id = "ZLS_02", W = 210, H = 120, s = W / 3, X = 20, Y = 14, casti = [[[0, 0], [s, 0], [s, H / 2], [0, H / 2]], [[s, H], [2 * s, H], [2 * s, 0]], [[2 * s, H * 0.75], [W, H * 0.75], [W, H], [2 * s, H]]];
  je(Z, id, "část", casti.reduce((q, b) => q + obsah(b), 0) / (W * H), 5 / 12);
  Z.ae(id, 2, "cast_obrazce", "Obdélník je rozdělený na tři shodné sloupce. V prvním je vybarvená polovina, ve druhém trojúhelník oddělený úhlopříčkou a ve třetím čtvrtina sloupce (viz obrázek). Jaká část celého obdélníku je vybarvená?", "5/12", ["5/4", "1/3", "1/2", "7/12"],
    ["Každý sloupec je třetina obdélníku. Polovina sloupce je tedy šestina obdélníku.", "Úhlopříčka půlí sloupec, trojúhelník je také šestina. Čtvrtina sloupce je dvanáctina obdélníku.", "Dohromady je to 2/12 + 2/12 + 1/12, tedy 5/12."],
    obr(id, W + 40, H + 28, [rect(X, Y, W, H, "#ffffff"), ...casti.map((b) => plocha(b.map(([x, y]) => [X + x, Y + y]))), line(X + s, Y, X + s, Y + H, { w: 2 }), line(X + 2 * s, Y, X + 2 * s, Y + H, { w: 2 }), ...[0.25, 0.5].map((k) => line(X + 2 * s, Y + H * k, X + W, Y + H * k, { w: 1.2 }))], "Obdélník ze tří sloupců: v prvním je vybarvená horní polovina, ve druhém trojúhelník pod úhlopříčkou, ve třetím spodní čtvrtina"));
  na(id, "Zlomky v zadání patří k jednomu sloupci. Převeď je na části celého obdélníku.", ["tři shodné sloupce", "čtvrtina sloupce"], "Obdélník má tři shodné sloupce a v jednom je vybarvená třetina. Jaká část celého obdélníku to je?", "1/9", ["1/3", "1/6"], "Třetina ze třetiny je devítina.", "Vybarvená je třetina jednoho sloupce, ne celého obdélníku."); }

{ const id = "ZLS_03"; jen(Z, id, 28, (c, d) => c + d === 28 && Math.abs(c / 3 + d / 2 - 11) < 1e-9, [18, 10]);
  Z.pu(id, 3, ZS, "Ve třídě je 28 žáků. Na hory jede třetina chlapců a polovina dívek, dohromady 11 žáků.", [["Kolik je ve třídě chlapců?", 18], ["Kolik je ve třídě dívek?", 10], ["Jaká část všech žáků třídy jede na hory? (Zapiš zlomkem.)", "11/28"]],
    ["Kdyby jela polovina chlapců i polovina dívek, jelo by 28 : 2 = 14 žáků. Jede jich 11, tedy o 3 méně. Ten rozdíl je polovina bez třetiny, to je šestina chlapců. Chlapců je 6 · 3 = 18.", "Dívek je 28 − 18 = 10. Zkouška: 18 : 3 = 6 a 10 : 2 = 5, dohromady 6 + 5 = 11.", "Na hory jede 11 z 28 žáků, tedy 11/28."], T);
  na(id, "Zkus si představit, že jede polovina chlapců i polovina dívek. O kolik by to bylo víc?", ["třetina chlapců", "polovina dívek"], "O jakou část se liší polovina a třetina stejného celku?", "o šestinu", ["o pětinu", "o polovinu"], "3/6 − 2/6 = 1/6.", "Převeď obě části na šestiny a odečti je."); }

{ const id = "ZLS_04"; jen(Z, id, 350, (p, j) => p + j === 350 && p * 4 === j * 3, [150, 200]);
  Z.pu(id, 3, ZS, "Petr a Jana mají dohromady 350 korun. Třetina Petrových peněz je stejná částka jako čtvrtina Janiných peněz.", [["Kolik korun má Petr?", 150, "Kč"], ["Kolik korun má Jana?", 200, "Kč"], ["Jakou část Janiných peněz tvoří Petrovy peníze? (Zapiš zlomkem v základním tvaru.)", "3/4"]],
    ["Stejnou částku nazveme jeden díl. Petr má 3 díly a Jana 4 díly, dohromady 7 dílů. Jeden díl je 350 : 7 = 50 korun, Petr má 3 · 50 = 150 korun.", "Jana má 4 · 50 = 200 korun. Zkouška: 150 : 3 = 50 a 200 : 4 = 50.", "Petr má 3 díly, Jana 4 stejné díly. Petrovy peníze jsou tedy 3/4 Janiných."], T);
  na(id, "Třetina jednoho a čtvrtina druhého jsou stejně velké. Vezmi tuhle částku jako jeden díl.", ["Třetina Petrových peněz", "čtvrtina Janiných peněz"], "Polovina první tyče je stejně dlouhá jako třetina druhé. Kolik takových dílů mají obě tyče dohromady?", "5", ["2", "6"], "První má 2 díly, druhá 3 díly.", "Spočítej díly každé tyče zvlášť a sečti je."); }

{ const id = "ZLS_05", c = 180, zel = c / 4, kv = (c - zel) / 3, tr = c - zel - kv; je(Z, id, "trávník", tr, 90);
  Z.tv(id, 2, ZS, `Čtvrtinu zahrady zabírá zelenina a třetinu zbytku květiny. Na zbylých 90 m² je trávník. ${ROZ}`, [["Zelenina a květiny zabírají stejně velkou plochu.", zel === kv], ["Trávník tvoří polovinu zahrady.", tr === c / 2], ["Celá zahrada má 270 m².", c === 270]],
    ["Po zelenině zbývají tři čtvrtiny zahrady. Třetina z nich je jedna čtvrtina zahrady, stejně jako zelenina. První tvrzení platí.", "Na trávník zbývají dvě čtvrtiny, a to je polovina zahrady. Druhé tvrzení platí.", "Polovina zahrady je 90 m², celá má 2 · 90 = 180 m². Třetí tvrzení neplatí."], T);
  na(id, "Květiny nezabírají třetinu zahrady, ale třetinu toho, co zbylo po zelenině.", ["Čtvrtinu zahrady", "třetinu zbytku"], "Z dortu zbyly dvě třetiny a snědla se polovina zbytku. Jaká část celého dortu se snědla?", "třetina", ["polovina", "šestina"], "Polovina ze dvou třetin je jedna třetina.", "Půlí se jen zbylé dvě třetiny, ne celý dort."); }

{ const id = "ZLS_06"; jen(Z, id, 500, (x) => (2 * x) / 3 === 48, [72]); jen(Z, id, 500, (x) => x - x / 4 === 45, [60]); jen(Z, id, 500, (x) => 5 * x + x === 240, [40]);
  Z.af(id, 2, ZS, "Ke každé otázce přiřaď správný výsledek (A–F).", ["24", "36", "40", "54", "60", "72"], [["Dvě třetiny čísla jsou 48. Kolik je polovina tohoto čísla?", "36"], ["Číslo zmenšené o svou čtvrtinu je 45. Které je to číslo?", "60"], ["Číslo zvětšené o svou pětinu je 48. Které je to číslo?", "40"]],
    ["Jedna třetina je 48 : 2 = 24, celé číslo je 3 · 24 = 72 a jeho polovina 72 : 2 = 36", "Zbyly tři čtvrtiny. Jedna čtvrtina je 45 : 3 = 15 a celé číslo 4 · 15 = 60", "Vzniklo šest pětin. Jedna pětina je 48 : 6 = 8 a celé číslo 5 · 8 = 40"], T);
  na(id, "U každé věty si řekni, kolik stejných dílů už máš. Pak vypočítej jeden díl.", [], "Číslo zvětšené o svou třetinu je 20. Kolik třetin původního čísla to je?", "čtyři", ["tři", "dvě"], "Celek jsou tři třetiny a jedna přibyla.", "K celku, tedy ke třem třetinám, jedna přibyla."); }

{ const id = "ZLS_07"; jen(Z, id, 1000, (n) => n - n / 4 - ((n - n / 4) / 3 + 10) === 80, [180]);
  Z.pu(id, 3, ZS, "Prodavač balonků prodal dopoledne čtvrtinu všech balonků. Odpoledne prodal třetinu zbylých a ještě 10 balonků. Večer mu zbylo 80 balonků.", [["Kolik balonků měl ráno?", 180], ["Kolik balonků prodal dopoledne?", 45], ["Kolik balonků prodal odpoledne?", 55]],
    ["Bez posledních 10 prodaných balonků by zbylo 80 + 10 = 90. To jsou dvě třetiny toho, co měl v poledne: jedna třetina je 90 : 2 = 45 a v poledne měl 3 · 45 = 135 balonků. To jsou tři čtvrtiny všech, čtvrtina je 135 : 3 = 45 a ráno měl 4 · 45 = 180 balonků.", "Dopoledne prodal čtvrtinu: 180 : 4 = 45 balonků.", "Odpoledne prodal 45 + 10 = 55 balonků. Zkouška: 180 − 45 − 55 = 80."], T);
  na(id, "Jdi odzadu. Nejdřív vrať 10 balonků, potom si uvědom, kolik třetin poledního počtu zůstalo.", ["čtvrtinu všech balonků", "třetinu zbylých a ještě 10 balonků"], "Po prodeji třetiny balonků jich zbylo 40. Kolik jich bylo na začátku?", "60", ["120", "80"], "40 jsou dvě třetiny, jedna třetina je 20 a celek 60.", "Zbylých 40 balonků jsou dvě třetiny, ne jedna."); }

{ const id = "ZLS_08"; je(Z, id, "pokles", (1.25 - 1) / 1.25, 1 / 5);
  Z.ae(id, 3, ZS, "Cena vstupenky se zvýšila o čtvrtinu. O jakou část nové ceny by se teď musela snížit, aby byla stejná jako na začátku?", "o pětinu", ["o čtvrtinu", "o třetinu", "o šestinu", "o tři čtvrtiny"],
    ["Původní cenu rozdělíme na 4 díly. Po zvýšení o čtvrtinu má nová cena 5 dílů.", "Aby zase zbyly 4 díly, musí ubýt jeden díl.", "Jeden díl z pěti je pětina nové ceny. Zkouška: ze 100 korun je 125 korun a 125 : 5 = 25 korun ubude."], T);
  na(id, "Zvýšení se počítá z původní ceny, snížení z nové. Zkus si dosadit cenu 100 korun.", ["o čtvrtinu", "nové ceny"], "Cena vzrostla ze 60 na 80 korun. Jaká část nové ceny je zdražení?", "čtvrtina", ["třetina", "pětina"], "20 z 80 je čtvrtina.", "Zdražení 20 korun porovnej s novou cenou 80 korun."); }

{ const id = "ZLS_09"; jen(Z, id, 60, (p, k, d) => k === 3 * p && d === 4 * p && k + d - p === 60, [10, 30, 40]);
  const m = 3.7, X = 18;
  Z.pu(id, 3, ZS, "Dva pásky papíru se zčásti překrývají (viz obrázek). Překrytá část tvoří třetinu délky kratšího pásku a čtvrtinu délky delšího pásku. Oba pásky takto dohromady sahají do délky 60 cm.", [["Jak dlouhá je překrytá část?", 10, "cm"], ["Jak dlouhý je kratší pásek?", 30, "cm"], ["Jak dlouhý je delší pásek?", 40, "cm"]],
    ["Překrytou část vezmeme jako jeden díl. Kratší pásek má 3 díly, delší 4 díly a jeden díl je společný. Celá délka má 3 + 4 − 1 = 6 dílů, jeden díl měří 60 : 6 = 10 cm.", "Kratší pásek měří 3 · 10 = 30 cm.", "Delší pásek měří 4 · 10 = 40 cm. Zkouška: 30 + 40 − 10 = 60 cm."],
    obr(id, 2 * X + 60 * m, 104, [rect(X, 18, 30 * m, 34), rect(X + 20 * m, 18, 40 * m, 34, SVETLA), rect(X + 20 * m, 18, 10 * m, 34, TMAVA), line(X, 74, X + 60 * m, 74, { stroke: BLUE, w: 2 }), line(X, 68, X, 80, { stroke: BLUE, w: 2 }), line(X + 60 * m, 68, X + 60 * m, 80, { stroke: BLUE, w: 2 }), pis(X + 30 * m, 95, "60 cm")], "Dva pásky papíru za sebou, které se kousek překrývají, celková délka je 60 cm"));
  na(id, "Vezmi překrytou část jako jeden díl. V celkové délce se počítá jen jednou.", ["třetinu délky kratšího", "čtvrtinu délky delšího", "60 cm"], "Dvě prkna dlouhá 5 dm se překrývají o 1 dm. Jak daleko sahají dohromady?", "9 dm", ["10 dm", "11 dm"], "5 + 5 − 1 = 9, překrytí se počítá jen jednou.", "Překrytý kus patří oběma prknům, v součtu by byl dvakrát."); }

{ const id = "ZLS_10"; je(Z, id, "sirup", (1 / 3 + 1 / 4) / 2, 7 / 24);
  Z.ae(id, 3, ZS, "Dvě stejně velké sklenice jsou plné sirupu s vodou. V první tvoří sirup třetinu objemu, ve druhé čtvrtinu. Obě sklenice přelijeme do prázdného džbánu. Jakou část nápoje ve džbánu tvoří sirup?", "7/24", ["7/12", "2/7", "1/12", "1/2"],
    ["Každou sklenici rozdělíme na 12 stejných dílů. V první je 12 : 3 = 4 díly sirupu, ve druhé 12 : 4 = 3 díly.", "Ve džbánu je 4 + 3 = 7 dílů sirupu.", "Celý nápoj má ale 12 + 12 = 24 dílů, sirup tedy tvoří 7/24."], T);
  na(id, "Rozděl si obě sklenice na stejné malé díly. Ve džbánu pak bude nápoj z obou.", ["třetinu objemu", "ve druhé čtvrtinu"], "Jedna sklenice je celá ze sirupu, druhá stejná je plná vody. Jaká část směsi je sirup?", "polovina", ["celá směs", "čtvrtina"], "Sirup je jedna sklenice ze dvou.", "Celek tvoří obě sklenice dohromady, sirup je jen jedna."); }

// ── Nápovědy a společné kontroly ──
const sady = [[V, "slovni_ulohy"], [R, "rovnice"], [Z, "zlomky"]], zapisNapoved = {};
const vsechny = sady.flatMap(([S]) => S.out);
const db = JSON.parse(fs.readFileSync("src/data/databaze.json", "utf8")).examples, zname = new Set(db.map((e) => e.id));
for (const [S, tema] of sady) for (const e of S.out) {
  if (process.argv[2] !== "zapis" && zname.has(e.id)) S.zle(e.id, "id už v databázi je");
  for (const k of [e.zadani, ...e.reseni_kroky]) for (const s of spatneRovnosti(k)) S.zle(e.id, "rovnost " + s);
  const h = napovedy[e.id]; if (!h) { S.zle(e.id, "chybí nápověda"); continue; }
  for (const s of h.svit) { const i = e.zadani.indexOf(s); if (i < 0) S.zle(e.id, `v zadání není „${s}“`); else if ((/^\d/.test(s) && /[\d,]/.test(e.zadani[i - 1] ?? "")) || (/\d$/.test(s) && /\d/.test(e.zadani[i + s.length] ?? ""))) S.zle(e.id, "rozsvícení chytí kus čísla " + s); if (e.zadani.indexOf(s, i + 1) >= 0) S.zle(e.id, `„${s}“ je v zadání víckrát`); }
  const m = [...h.spatne], posun = [...e.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 3; m.splice(posun, 0, h.spravne);
  if (new Set(m).size !== 3) S.zle(e.id, "Zkus sám: možnosti");
  if (h.spravne.replace(/\s/g, "") === e.odpoved.replace(/\s/g, "")) S.zle(e.id, "Zkus sám má stejný výsledek jako úloha");
  if (/^(Ano|Ne|Pozor)\b/.test(h.ok) || /^(Ano|Ne|Pozor)\b/.test(h.chyba)) S.zle(e.id, "začátek ok/chyba");
  if (e.reseni_kroky.length < 3) S.zle(e.id, "postup má méně než tři kroky");
  (zapisNapoved[tema] ??= {})[e.id] = { kam: h.kam, ...(h.svit.length ? { svit: h.svit } : {}), zkus: { otazka: h.otazka, moznosti: m, spravna: posun, ok: h.ok, chyba: h.chyba } };
}
for (const [S] of sady) if (S.out.length !== 10) S.zle("", "čekám 10 úloh, je " + S.out.length);
console.log(`nezávislých kontrol: ${kontrol}`);
const rezim = process.argv[2];
process.argv[2] = ""; for (const [S] of sady) await S.hotovo(); // nejdřív jen kontrola všech tří sad, aby se nezapsala půlka
process.argv[2] = rezim; if (rezim === "zapis") for (const [S] of sady) await S.hotovo("src/data/databaze.json");
if (rezim === "nahled") {
  const s = "src/data/nahled-batch.json", b = JSON.parse(fs.readFileSync(s, "utf8")), ids = new Set(vsechny.map((e) => e.id));
  fs.writeFileSync(s, JSON.stringify({ nazev: "9. třída: 30 úloh z rovinné geometrie a 30 slovních úloh", examples: [...b.examples.filter((e) => !ids.has(e.id)), ...vsechny] }, null, 2));
}
if (rezim === "zapis") for (const [tema, n] of Object.entries(zapisNapoved)) { const s = `src/data/napovedy/${tema}.json`, z = JSON.parse(fs.readFileSync(s, "utf8")); fs.writeFileSync(s, JSON.stringify({ ...z, ...n }, null, 1) + "\n"); }
export { zapisNapoved };
export const ulohy = vsechny;
