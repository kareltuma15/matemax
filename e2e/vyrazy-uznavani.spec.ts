import { test, expect } from "@playwright/test";
import { allExamples } from "../src/data/examples";
import { checkAnswer, toValue } from "../src/lib/normalize";
import { jeVyraz } from "../src/lib/vyraz";

// Karel 30. 12. 2026: appka uznala u 10x − 5 i 10x + 5, protože z výrazu četla jen první číslo.
const ANO: [string, string][] = [
  ["10x-5", "10x − 5"], ["10x – 5", "10x − 5"], ["-5 + 10x", "10x − 5"], ["10*x - 5", "10x − 5"], ["= 10x - 5", "10x − 5"], ["10X-5", "10x − 5"],
  ["2-8a+3a^2", "3a² − 8a + 2"], ["3a2 - 8a + 2", "3a² − 8a + 2"], ["2-x", "-x + 2"],
  ["6(2+m)", "6(m + 2)"], ["(m+2)*6", "6(m + 2)"], ["3k(3k-2)", "3k(3k − 2)"], ["-3k(2-3k)", "3k(3k − 2)"], ["(1+4n)(1-4n)", "(1 − 4n)(1 + 4n)"], ["-(4n-1)(4n+1)", "(1 − 4n)(1 + 4n)"],
  ["1/5x + 1", "x/5 + 1"], ["0,2x+1", "x/5 + 1"], ["(x+5)/5", "x/5 + 1"], ["-11/3a² - 21a + 10", "(−11a² − 63a + 30)/3"], ["(-11a²-63a+30):3", "(−11a² − 63a + 30)/3"],
];
const NE: [string, string][] = [
  ["10x+5", "10x − 5"], ["10x", "10x − 5"], ["10", "10x − 5"], ["10y-5", "10x − 5"], ["5x", "10x − 5"], ["10x-", "10x − 5"], ["10x--", "10x − 5"], ["abc", "10x − 5"],
  ["7x + 3x − 5", "10x − 5"], ["4(x+2)", "4x + 8"], ["3a(a-2)+2(1-a)", "3a² − 8a + 2"], // opsané neupravené zadání
  ["6m+12", "6(m + 2)"], ["2(3m+6)", "6(m + 2)"], ["6(m+12)", "6(m + 2)"], ["k(9k-6)", "3k(3k − 2)"], ["9k²-6k", "3k(3k − 2)"], ["1-16n²", "(1 − 4n)(1 + 4n)"],
  ["x/5 - 1", "x/5 + 1"], ["5/x + 1", "x/5 + 1"],
];
test("výrazy: jiné pořadí a zápis ano, špatné znaménko a neupravený tvar ne", () => {
  for (const [z, s] of ANO) expect(checkAnswer(z, s), `${z} má platit za ${s}`).toBe(true);
  for (const [z, s] of NE) expect(checkAnswer(z, s), `${z} nemá platit za ${s}`).toBe(false);
});

test("číslo s jednotkou, slova a přiřazení se jako výraz nečtou", () => {
  for (const o of ["44 m²", "15 km/h", "x = -2", "Ano", "1–D ; 2–B ; 3–E", "3:5", "22°30′", "x = 15 nebo x = −15", "−11/10", "Bod D = A + C − B."]) expect(toValue(o) === null && jeVyraz(o), o).toBe(false);
  expect(checkAnswer("44", "44 m²")).toBe(true);
});

test("každá psaná úloha s výrazem: správně projde, každé otočené znaménko ne", () => {
  const odpovedi = allExamples.flatMap((e) => (e.podulohy ? e.podulohy.map((p) => p.odpoved) : e.moznosti ? [] : [String(e.odpoved)])).filter((o) => toValue(o) === null && jeVyraz(o));
  expect(odpovedi.length).toBeGreaterThanOrEqual(19);
  for (const o of odpovedi) {
    expect(checkAnswer(o, o), o).toBe(true);
    [...o].forEach((z, i) => {
      if (!/[+\-−–]/.test(z)) return;
      const spatne = o.slice(0, i) + (z === "+" ? "-" : "+") + o.slice(i + 1);
      expect(checkAnswer(spatne, o), `${spatne} místo ${o}`).toBe(false);
    });
  }
});
