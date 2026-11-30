import { test, expect } from "@playwright/test";
import { urovenZDiagnostiky, predvybranaUroven, novyStav } from "../src/lib/adaptivni";

/** Nový trénink, krok T4: diagnostika rozřadí (výsledek = úroveň tématu, od které začne trénink). */

test("skóre diagnostiky je úroveň: 0 Začínám, 1 Lehká, 2 Střední, 3 Těžká; staré výsledky úroveň neurčují", () => {
  expect([0, 1, 2, 3].map((c) => urovenZDiagnostiky({ correct: c, total: 3 }))).toEqual([0, 1, 2, 3]);
  expect(urovenZDiagnostiky({ correct: 1, total: 2 })).toBeNull();
  expect(urovenZDiagnostiky(undefined)).toBeNull();
});

test("dovednost bez vlastní úrovně předvybere úroveň tématu z diagnostiky", () => {
  expect(predvybranaUroven(null, 0, novyStav(3, "diagnostika"))).toBe(3);
  expect(predvybranaUroven(null, 0.9, novyStav(0, "diagnostika"))).toBe(0);
  expect(predvybranaUroven(novyStav(1, "volba"), 0.9, novyStav(3, "diagnostika"))).toBe(1);
  expect(predvybranaUroven(null, 0.9, novyStav(1, "algoritmus"))).toBe(2);
});

test("5. třída: obrazovka Tady začneš ukáže úroveň každého okruhu, nejslabší nahoře", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("matemax-trida", "5");
    localStorage.setItem("matemax-diag-results", JSON.stringify({
      p5_pocitani: { correct: 3, total: 3 }, p5_jednotky: { correct: 0, total: 3 }, p5_slovni: { correct: 2, total: 3 }, p5_zlomky: { correct: 1, total: 3 },
      p5_obsah: { correct: 2, total: 3 }, p5_telesa: { correct: 3, total: 3 }, p5_rysovani: { correct: 1, total: 3 }, p5_grafy: { correct: 2, total: 3 },
    }));
  });
  await page.goto("/diagnostika");
  const v = page.getByTestId("tady-zacnes");
  await expect(v).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("tady-zacnes-p5_jednotky")).toContainText("Začínám");
  await expect(page.getByTestId("tady-zacnes-p5_zlomky")).toContainText("Lehká");
  await expect(page.getByTestId("tady-zacnes-p5_slovni")).toContainText("Střední");
  await expect(page.getByTestId("tady-zacnes-p5_pocitani")).toContainText("Těžká");
  const poradi = await page.locator("[data-testid^=tady-zacnes-p5_]").evaluateAll((els) => els.map((e) => e.getAttribute("data-uroven")));
  expect(poradi).toEqual([...poradi].sort());
  await expect(page.getByTestId("tady-zacnes-veta")).toContainText("Jednotky");
  const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
  expect(w.s).toBeLessThanOrEqual(w.c + 1);
});
