// 9. třída: 30 úprav výrazů ve formátech přijímaček (22. 12. 2026, obsah podle skutečných testů, docs/obsah-2026-12).
// Každou rovnost v zadání, možnostech i postupu ověřuje program dosazením pěti čísel (scripts/lib/vyraz-latex.mjs).
// Spuštění: node scripts/build-9-obsah-vyrazy.mjs [zapis]
import fs from "node:fs";
import { hodnota, spatneRovnosti, stejne } from "./lib/vyraz-latex.mjs";

const Z = "uprava_vyrazu", R = "roznasobeni_vyrazu", V = "vytykani_vyrazu";
const NA = "Upravte na co nejjednodušší tvar bez závorek:";
const ae = (podtema, obtiznost, uvod, vyraz, spravne, spatne, kroky, x = {}) => ({ typ: "ae", podtema, obtiznost, uvod, vyraz, spravne, spatne, kroky, ...x });
const an = (podtema, obtiznost, uvod, tvrzeni, kroky, x = {}) => ({ typ: "an", podtema, obtiznost, uvod, tvrzeni, kroky, ...x });
const af = (podtema, obtiznost, uvod, nabidka, polozky, kroky, x = {}) => ({ typ: "af", podtema, obtiznost, uvod, nabidka, polozky, kroky, ...x });
const dopln = (podtema, obtiznost, uvod, casti, kroky, x = {}) => ({ typ: "dopln", podtema, obtiznost, uvod, casti, kroky, ...x });
const T = { testove: true };

const U = [
  // ── zjednodušení a závorky ──
  ae(Z, 2, NA, "6x - 2x \\cdot 4 - 5 \\cdot (-x)", "3x", ["-7x", "21x", "11x", "19x"],
    ["Nejdřív násobení: $2x \\cdot 4 = 8x$ a $5 \\cdot (-x) = -5x$.", "Přepíšeme výraz: $6x - 8x - (-5x)$.", "Odečíst záporný člen je totéž jako přičíst kladný: $6x - 8x + 5x = 3x$."]),
  ae(Z, 2, NA, "7a - (3a - 4) + 2 \\cdot (1 - a)", "2a + 6", ["2a - 2", "4a + 6", "2a + 5", "8a - 2"],
    ["Minus před závorkou změní v závorce obě znaménka: $-(3a - 4) = -3a + 4$.", "Roznásobíme druhou závorku: $2 \\cdot (1 - a) = 2 - 2a$.", "Sečteme písmena a zvlášť čísla: $7a - 3a + 4 + 2 - 2a = 2a + 6$."]),
  an(Z, 2, "Rozhodni, zda jednotlivé rovnosti platí pro každé číslo x.", [["5 - (x - 2) = 7 - x", true], ["3 \\cdot (x + 4) = 3x + 4", false], ["2x \\cdot 3 - x = 5x", true]],
    ["Minus před závorkou změní znaménka: $5 - (x - 2) = 5 - x + 2 = 7 - x$. První rovnost platí.", "Trojkou se násobí oba členy: $3 \\cdot (x + 4) = 3x + 12$. Druhá rovnost neplatí.", "Nejdřív násobení: $2x \\cdot 3 - x = 6x - x = 5x$. Třetí rovnost platí."]),
  ae(Z, 3, NA, "4 \\cdot (2a - b) - 3 \\cdot (a - 2b) - (a + b)", "4a + b", ["4a - 11b", "4a + 3b", "6a + b", "4a - b"],
    ["Roznásobíme závorky, u odčítaných měníme znaménka: $8a - 4b - 3a + 6b - a - b$.", "Sečteme členy s a: $8a - 3a - a = 4a$.", "Sečteme členy s b: $-4b + 6b - b = b$. Výsledek je $4a + b$."]),
  ae(Z, 3, NA, "\\dfrac{1}{2} \\cdot (4x - 6) - \\dfrac{1}{3} \\cdot (9 - 3x)", "3x - 6", ["x - 6", "3x", "x", "3x + 6"],
    ["První závorka: $\\dfrac{1}{2} \\cdot (4x - 6) = 2x - 3$.", "Druhá závorka i s minusem: $-\\dfrac{1}{3} \\cdot (9 - 3x) = -3 + x$.", "Sečteme: $2x - 3 - 3 + x = 3x - 6$."]),
  af(Z, 3, "Ke každému výrazu přiřaď jeho nejjednodušší tvar (A–F).", ["x + 1", "x - 1", "3x + 1", "3x - 1", "5x - 1", "5x + 1"], [["2 \\cdot (x + 1) + x - 1", 2], ["4x - (3x - 1)", 0], ["6x - 3 \\cdot (x + 1) + 2x + 2", 4]],
    ["Roznásobíme a sečteme: $2x + 2 + x - 1 = 3x + 1$ (C).", "Minus před závorkou: $4x - 3x + 1 = x + 1$ (A).", "Trojka násobí oba členy: $6x - 3x - 3 + 2x + 2 = 5x - 1$ (E)."]),

  // ── roznásobení a umocnění ──
  dopln(R, 1, "Roznásob a doplň číslo, které patří do rámečku.", [["5 \\cdot (x + 3) = 5x + \\square", 15], ["2 \\cdot (4 - 3x) = 8 - \\square x", 6], ["-3 \\cdot (x - 2) = -3x + \\square", 6]],
    ["Pětkou násobíme oba členy: $5 \\cdot (x + 3) = 5x + 15$.", "Dvojkou násobíme oba členy: $2 \\cdot (4 - 3x) = 8 - 6x$.", "Minus krát minus je plus: $-3 \\cdot (x - 2) = -3x + 6$."]),
  ae(R, 1, "Roznásob a uprav:", "(x + 4) \\cdot (x + 2)", "x^{2} + 6x + 8", ["x^{2} + 8", "x^{2} + 8x + 6", "x^{2} + 6x + 6", "x^{2} + 2x + 8"],
    ["Každý člen první závorky násobíme každým členem druhé, vzniknou čtyři součiny.", "Zapíšeme je: $(x + 4) \\cdot (x + 2) = x^{2} + 2x + 4x + 8$.", "Sečteme členy s x: $x^{2} + 2x + 4x + 8 = x^{2} + 6x + 8$."]),
  dopln(R, 2, "Do rámečků patří čísla, se kterými platí rovnost $(x + \\square)^{2} = x^{2} + 14x + \\square$.", [["Číslo v závorce", 7], ["Číslo na konci pravé strany", 49]],
    ["Podle vzorce $(a + b)^{2} = a^{2} + 2ab + b^{2}$ je prostřední člen dvakrát x krát hledané číslo. Hledané číslo je polovina ze 14, tedy 7.", "Poslední člen je jeho druhá mocnina: $7^{2} = 49$.", "Zkouška: $(x + 7)^{2} = x^{2} + 14x + 49$."], { slova: true }),
  dopln(R, 2, "Do rámečků patří kladná čísla, se kterými platí rovnost $(3x - \\square)^{2} = 9x^{2} - 24x + \\square$.", [["Číslo v závorce", 4], ["Číslo na konci pravé strany", 16]],
    ["Prostřední člen vzorce $(a - b)^{2} = a^{2} - 2ab + b^{2}$ je dvakrát 3x krát hledané číslo. Z 6x krát hledané číslo má být 24x, hledané číslo je 4.", "Poslední člen je jeho druhá mocnina: $4^{2} = 16$.", "Zkouška: $(3x - 4)^{2} = 9x^{2} - 24x + 16$."], { slova: true }),
  ae(R, 2, "Roznásob a uprav (výsledek nesmí obsahovat závorky):", "9 \\cdot \\left(n - \\dfrac{1}{3}\\right)^{2}", "9n^{2} - 6n + 1", ["9n^{2} - 1", "9n^{2} - 3n + 1", "9n^{2} + 1", "9n^{2} - 6n + 9"],
    ["Nejdřív umocníme: $\\left(n - \\dfrac{1}{3}\\right)^{2} = n^{2} - \\dfrac{2}{3}n + \\dfrac{1}{9}$.", "Devítkou vynásobíme každý ze tří členů.", "Vyjde: $9 \\cdot \\left(n^{2} - \\dfrac{2}{3}n + \\dfrac{1}{9}\\right) = 9n^{2} - 6n + 1$."]),
  ae(R, 2, "Roznásob a uprav:", "(5 - 2a) \\cdot (5 + 2a)", "25 - 4a^{2}", ["25 - 20a + 4a^{2}", "25 + 4a^{2}", "10 - 4a", "25 - 2a^{2}"],
    ["Závorky se liší jen znaménkem, použijeme vzorec $(a - b) \\cdot (a + b) = a^{2} - b^{2}$.", "V našem příkladu je první člen 5 a druhý člen 2a.", "Dosadíme, umocní se i dvojka: $5^{2} - (2a)^{2} = 25 - 4a^{2}$."]),
  an(R, 2, "Rozhodni, zda jednotlivé rovnosti platí pro každé číslo x.", [["(x - 3)^{2} = x^{2} - 9", false], ["(x + 1) \\cdot (x - 1) = x^{2} - 1", true], ["(2x + 1)^{2} = 4x^{2} + 4x + 1", true]],
    ["Chybí prostřední člen: $(x - 3)^{2} = x^{2} - 6x + 9$. První rovnost neplatí.", "Prostřední členy se odečtou: $(x + 1) \\cdot (x - 1) = x^{2} - x + x - 1 = x^{2} - 1$. Druhá rovnost platí.", "Podle vzorce: $(2x + 1)^{2} = 4x^{2} + 4x + 1$. Třetí rovnost platí."]),
  ae(R, 3, NA, "3 - (n + 4) \\cdot (-n) + (2 - n) \\cdot (n + 3)", "3n + 9", ["-2n^{2} - 5n + 9", "3n + 6", "5n + 9", "-5n + 9"],
    ["Dvě minus dají plus: $-(n + 4) \\cdot (-n) = n^{2} + 4n$.", "Závorka krát závorka: $(2 - n) \\cdot (n + 3) = 2n + 6 - n^{2} - 3n = -n^{2} - n + 6$.", "Sečteme, druhé mocniny se odečtou: $3 + n^{2} + 4n - n^{2} - n + 6 = 3n + 9$."]),
  af(R, 3, "Ke každému výrazu přiřaď výraz, který se mu rovná (A–F).", ["x^{2} - 4", "x^{2} + 4", "x^{2} - 4x + 4", "x^{2} + 4x + 4", "4 - x^{2}", "x^{2} - 4x - 4"], [["(x - 2)^{2}", 2], ["(2 - x) \\cdot (2 + x)", 4], ["(x + 3)^{2} - 2x - 5", 3]],
    ["Podle vzorce: $(x - 2)^{2} = x^{2} - 4x + 4$ (C).", "Rozdíl druhých mocnin: $(2 - x) \\cdot (2 + x) = 4 - x^{2}$ (E).", "Umocníme a sečteme: $x^{2} + 6x + 9 - 2x - 5 = x^{2} + 4x + 4$ (D)."]),

  // ── vytýkání ──
  dopln(V, 1, "Výraz jsme rozložili na součin vytknutím. Doplň číslo, které patří do rámečku.", [["12x + 8 = 4 \\cdot (3x + \\square)", 2], ["15a - 10 = 5 \\cdot (\\square a - 2)", 3], ["7y + 7 = 7 \\cdot (y + \\square)", 1]],
    ["Osm děleno čtyřmi je 2: $4 \\cdot (3x + 2) = 12x + 8$.", "Patnáct děleno pěti je 3: $5 \\cdot (3a - 2) = 15a - 10$.", "Sedm děleno sedmi je 1, jednička v závorce musí zůstat: $7 \\cdot (y + 1) = 7y + 7$."]),
  ae(V, 1, "Rozlož na součin vytknutím:", "6x^{2} + 9x", "3x \\cdot (2x + 3)", ["3x \\cdot (2x + 9)", "6x \\cdot (x + 3)", "3x \\cdot (3x + 2)", "3 \\cdot (2x^{2} + 3)"],
    ["Oba členy jdou dělit trojkou i písmenem x, vytkneme tedy 3x.", "Vydělíme každý člen: 6x² děleno 3x je 2x a 9x děleno 3x je 3.", "Zkouška roznásobením: $3x \\cdot (2x + 3) = 6x^{2} + 9x$."]),
  ae(V, 2, "Vytkněte $(-x)$:", "-3x^{2} - x + 5xy", "-x \\cdot (3x + 1 - 5y)", ["-x \\cdot (3x - 5y)", "-x \\cdot (3x - 1 + 5y)", "-x \\cdot (-3x - 1 + 5y)", "-x \\cdot (3x + 1 + 5y)"],
    ["Každý člen vydělíme $(-x)$, znaménka se tím změní na opačná.", "Dostaneme 3x, 1 a −5y. Na jedničku se nesmí zapomenout.", "Zkouška roznásobením: $-x \\cdot (3x + 1 - 5y) = -3x^{2} - x + 5xy$."]),
  ae(V, 2, "Upravte a výsledný výraz rozložte na součin vytknutím:", "(3k)^{2} - k \\cdot (2 + 3k)", "2k \\cdot (3k - 1)", ["2k \\cdot (3k + 1)", "2k \\cdot (6k - 1)", "3k \\cdot (2k - 1)", "6k \\cdot (k - 2)"],
    ["Umocní se trojka i k: $(3k)^{2} = 9k^{2}$.", "Roznásobíme a sečteme: $9k^{2} - 2k - 3k^{2} = 6k^{2} - 2k$.", "Vytkneme 2k: $6k^{2} - 2k = 2k \\cdot (3k - 1)$."]),
  dopln(V, 2, "Doplň číslo, které patří do rámečku, aby rovnost platila.", [["5x^{2} - 20x = 5x \\cdot (x - \\square)", 4], ["8ab + 12a = 4a \\cdot (2b + \\square)", 3], ["9m^{2} - 6m = \\square m \\cdot (3m - 2)", 3]],
    ["20x děleno 5x jsou 4: $5x \\cdot (x - 4) = 5x^{2} - 20x$.", "12a děleno 4a jsou 3: $4a \\cdot (2b + 3) = 8ab + 12a$.", "9m² děleno 3m je 3m, před závorkou je tedy 3m: $3m \\cdot (3m - 2) = 9m^{2} - 6m$."]),
  ae(V, 2, "Upravte a rozložte na součin vytknutím:", "(a + 3b) \\cdot b - 2b - 3b^{2}", "b \\cdot (a - 2)", ["b \\cdot (a + 2)", "a \\cdot (b - 2)", "b \\cdot (a - 2 + 6b)", "b \\cdot (a - 2b)"],
    ["Roznásobíme závorku: $(a + 3b) \\cdot b = ab + 3b^{2}$.", "Druhé mocniny se odečtou: $ab + 3b^{2} - 2b - 3b^{2} = ab - 2b$.", "Vytkneme b: $ab - 2b = b \\cdot (a - 2)$."]),
  ae(V, 3, "Upravte a výsledný výraz rozložte na součin vytknutím:", "x \\cdot (5 - x) + 3 \\cdot (x^{2} + 1) - 3", "x \\cdot (2x + 5)", ["x \\cdot (2x + 2)", "x \\cdot (4x + 5)", "2x \\cdot (x + 5)", "x \\cdot (5 - 2x)"],
    ["Roznásobíme obě závorky: $5x - x^{2} + 3x^{2} + 3 - 3$.", "Sečteme: $5x - x^{2} + 3x^{2} + 3 - 3 = 2x^{2} + 5x$.", "Vytkneme x: $2x^{2} + 5x = x \\cdot (2x + 5)$."]),
  ae(V, 3, "Upravte a výsledný výraz rozložte na součin vytknutím:", "(2n + 1) \\cdot (n - 4) + 4", "n \\cdot (2n - 7)", ["n \\cdot (2n + 7)", "n \\cdot (2n - 9)", "2n \\cdot (n - 7)", "n \\cdot (2n - 8)"],
    ["Závorka krát závorka: $(2n + 1) \\cdot (n - 4) = 2n^{2} - 8n + n - 4$.", "Sečteme, čtyřky se odečtou: $2n^{2} - 8n + n - 4 + 4 = 2n^{2} - 7n$.", "Vytkneme n: $2n^{2} - 7n = n \\cdot (2n - 7)$."]),

  // ── testové ──
  ae(R, 3, NA, "(4y - y) \\cdot (y + 2) + (1 - 3y) \\cdot (y + 1)", "4y + 1", ["10y + 1", "6y^{2} + 4y + 1", "4y - 1", "8y + 1"],
    ["V první závorce nejdřív odečteme: $(4y - y) \\cdot (y + 2) = 3y \\cdot (y + 2) = 3y^{2} + 6y$.", "Druhý součin: $(1 - 3y) \\cdot (y + 1) = y + 1 - 3y^{2} - 3y$.", "Sečteme, druhé mocniny se odečtou: $3y^{2} + 6y + y + 1 - 3y^{2} - 3y = 4y + 1$."], T),
  ae(R, 3, NA, "(1 + 3a) \\cdot (1 - 3a) - 4 \\cdot (a - 2) + (5a - 2a) \\cdot 3a", "9 - 4a", ["-4a - 7", "-18a^{2} - 4a + 9", "9 + 4a", "1 - 4a"],
    ["Rozdíl druhých mocnin: $(1 + 3a) \\cdot (1 - 3a) = 1 - 9a^{2}$.", "Druhá a třetí část: $-4 \\cdot (a - 2) = -4a + 8$ a $(5a - 2a) \\cdot 3a = 9a^{2}$.", "Sečteme: $1 - 9a^{2} - 4a + 8 + 9a^{2} = 9 - 4a$."], T),
  ae(R, 3, NA, "\\dfrac{1}{4} \\cdot (2x + 8)^{2} - x \\cdot (x + 5)", "3x + 16", ["3x + 64", "-5x + 16", "13x + 16", "3x + 8"],
    ["Nejdřív umocníme: $(2x + 8)^{2} = 4x^{2} + 32x + 64$.", "Čtvrtina z každého členu: $\\dfrac{1}{4} \\cdot (4x^{2} + 32x + 64) = x^{2} + 8x + 16$.", "Odečteme druhý součin: $x^{2} + 8x + 16 - x^{2} - 5x = 3x + 16$."], T),
  ae(R, 3, NA, "x \\cdot 5x - 3x \\cdot 4 - (2x - 3)^{2}", "x^{2} - 9", ["x^{2} - 24x - 9", "x^{2} + 9", "x^{2} - 24x + 9", "9x^{2} - 9"],
    ["Součiny: $x \\cdot 5x = 5x^{2}$ a $3x \\cdot 4 = 12x$.", "Umocníme: $(2x - 3)^{2} = 4x^{2} - 12x + 9$. Minus před závorkou změní všechna tři znaménka.", "Sečteme: $5x^{2} - 12x - 4x^{2} + 12x - 9 = x^{2} - 9$."], T),
  an(R, 3, "Je dán výraz $V = (x + 5) \\cdot (x - 5) - x \\cdot (x - 3)$. Rozhodni, zda jednotlivá tvrzení platí.", [["Výraz V lze upravit na 3x − 25.", true], ["Pro x = 10 má výraz V hodnotu 5.", true], ["Výraz V má hodnotu 0 pro x = 25.", false]],
    ["Upravíme: $(x + 5) \\cdot (x - 5) - x \\cdot (x - 3) = x^{2} - 25 - x^{2} + 3x = 3x - 25$. První tvrzení platí.", "Dosadíme 10: $3 \\cdot 10 - 25 = 5$. Druhé tvrzení platí.", "Dosadíme 25: $3 \\cdot 25 - 25 = 50$, to není 0. Třetí tvrzení neplatí."], { ...T, slova: true }),
  af(V, 3, "Ke každému výrazu přiřaď jeho rozklad na součin (A–F).", ["3x \\cdot (x - 2)", "3x \\cdot (x + 2)", "x \\cdot (3x - 2)", "2x \\cdot (x - 3)", "2x \\cdot (x + 3)", "x \\cdot (2x - 3)"], [["5x^{2} - 2x \\cdot (x + 3)", 0], ["(x + 2) \\cdot (2x - 1) - 6x + 2", 5], ["4x^{2} - 2x \\cdot (x - 3)", 4]],
    ["Upravíme a vytkneme 3x: $5x^{2} - 2x^{2} - 6x = 3x^{2} - 6x = 3x \\cdot (x - 2)$ (A).", "Upravíme a vytkneme x: $2x^{2} - x + 4x - 2 - 6x + 2 = 2x^{2} - 3x = x \\cdot (2x - 3)$ (F).", "Upravíme a vytkneme 2x: $4x^{2} - 2x^{2} + 6x = 2x^{2} + 6x = 2x \\cdot (x + 3)$ (E)."], T),
  ae(R, 3, "Čtverec má stranu dlouhou x + 3 centimetry. Obdélník má strany dlouhé x centimetrů a x + 4 centimetry. O kolik centimetrů čtverečních má čtverec větší obsah než obdélník?", null, "2x + 9", ["9", "2x + 3", "10x + 9", "x + 9"],
    ["Obsah čtverce: $(x + 3)^{2} = x^{2} + 6x + 9$.", "Obsah obdélníku: $x \\cdot (x + 4) = x^{2} + 4x$.", "Rozdíl obsahů: $x^{2} + 6x + 9 - x^{2} - 4x = 2x + 9$."], { ...T, kontrola: "(x + 3)^{2} - x \\cdot (x + 4)" }),
];

let chyb = 0;
const zle = (i, co) => { chyb++; console.log(`CHYBA ${i + 1}:`, co); };
const PISM = "ABCDEF";
const nove = U.map((u, i) => {
  const id = `UPR_${String(i + 1).padStart(2, "0")}`;
  for (const k of u.kroky) for (const s of spatneRovnosti(k)) zle(i, "postup " + s);
  const e = { id, tema: "vyrazy", podtema: u.podtema, obtiznost: u.obtiznost, ...(u.testove ? { dovednost: "testove" } : {}), latex: true, zadani: u.uvod };
  let kroky = u.kroky;
  if (u.typ === "ae") {
    const v = u.vyraz ?? u.kontrola;
    if (!stejne(v, u.spravne)) zle(i, "správná možnost nesedí");
    for (const s of u.spatne) if (stejne(v, s)) zle(i, "chybná možnost sedí: " + s);
    if (new Set([u.spravne, ...u.spatne]).size !== 5) zle(i, "možnosti se opakují");
    const poz = (i * 3 + 1) % 5, m = [...u.spatne]; m.splice(poz, 0, u.spravne);
    if (u.vyraz) e.zadani += ` $${u.vyraz}$`;
    Object.assign(e, { moznosti: m.map((x) => `$${x}$`), spravna: poz, odpoved: `$${u.spravne}$` });
    kroky = [...u.kroky.slice(0, -1), `${u.kroky.at(-1)} Správně je ${PISM[poz]}).`];
  } else if (u.typ === "an") {
    if (!u.slova) for (const [t, p] of u.tvrzeni) { const [a, b] = t.split("="); if (stejne(a, b) !== p) zle(i, "tvrzení " + t); }
    Object.assign(e, { tvrzeni: u.tvrzeni.map(([t, p]) => ({ text: u.slova ? t : `$${t}$`, pravda: p })), odpoved: u.tvrzeni.map(([, p]) => (p ? "A" : "N")).join(" ; ") });
  } else if (u.typ === "af") {
    u.polozky.forEach(([t, k]) => u.nabidka.forEach((n, j) => { if (stejne(t, n) !== (j === k)) zle(i, `přiřazení ${t} × ${n}`); }));
    Object.assign(e, { prirazeni: { nabidka: u.nabidka.map((n) => `$${n}$`), polozky: u.polozky.map(([t, k]) => ({ text: `$${t}$`, spravna: k })) }, odpoved: u.polozky.map(([, k], j) => `${j + 1}–${PISM[k]}`).join(" ; ") });
  } else {
    if (u.slova) { const m = u.uvod.match(/\$([^$]+)\$/)[1]; let k = 0; const [a, b] = m.replace(/\\square/g, () => u.casti[k++][1]).split("="); if (!stejne(a, b)) zle(i, "doplnění " + m); }
    else for (const [t, n] of u.casti) { const [a, b] = t.replace("\\square", String(n)).split("="); if (!stejne(a, b)) zle(i, "doplnění " + t); }
    Object.assign(e, { podulohy: u.casti.map(([t, n]) => ({ otazka: u.slova ? t : `$${t}$`, odpoved: String(n) })), odpoved: u.casti.map(([, n]) => n).join(" ; ") });
  }
  return { ...e, reseni_kroky: kroky, cas_sekund: { 1: 90, 2: 150, 3: 210 }[u.obtiznost], sm2_interval: 1 };
});
void hodnota;
if (chyb) { console.log(chyb, "chyb, nic nezapisuji"); process.exit(1); }
console.log(nove.length, "úloh v pořádku");
if (process.argv[2] === "zapis") { const { pridej } = await import("./lib/pridej-ulohy.mjs"); pridej("src/data/databaze.json", nove); }
