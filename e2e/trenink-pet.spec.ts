import { test, expect } from "@playwright/test";
import { falesnyZak } from "./pomoc-zak";
import { allExamples, examples, examples5 } from "../src/data/examples";
import { naplanujSadu, ulohyUrovne } from "../src/lib/adaptivni";
import { dovednostUlohy, TESTOVE } from "../src/lib/dovednosti";

/** Trénink po pěti příkladech, první lehčí, na konci jde přidat dalších pět (Karel 30. 12. 2026). */
test("sada: pět různých úloh, u Lehké a Střední první o úroveň lehčí", () => {
  for (const zdroj of [examples, examples5]) for (const tema of new Set(zdroj.map((e) => e.tema))) {
    const pool = zdroj.filter((e) => e.tema === tema && dovednostUlohy(e) !== TESTOVE);
    for (const u of [0, 1, 2, 3] as const) for (let i = 0; i < 5; i++) {
      const sada = naplanujSadu(pool, u, 5, new Map());
      expect(sada.length, `${tema} ${u}`).toBe(Math.min(5, pool.length));
      expect(new Set(sada.map((e) => e.id)).size).toBe(sada.length);
      const lehci = u === 1 || u === 2 ? ulohyUrovne(pool, (u - 1) as 0 | 1) : [];
      if (lehci.length) expect(lehci.includes(sada[0]), `${tema} ${u}: ${sada[0].id}`).toBe(true);
    }
  }
});

test("pět příkladů, konec s tlačítkem na dalších pět", async ({ page, context }) => {
  await falesnyZak(context, 9, {});
  await page.goto("/trenink?tema=zlomky&dovednost=scitani_odcitani");
  await page.getByText("Základy umím").click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Začít trénink" }).click();
  const sezeni = page.getByTestId("sezeni"), ids = async () => (await sezeni.getAttribute("data-ulohy", { timeout: 20_000 }))!.split(",");
  await page.waitForTimeout(500);
  const prvni = await ids();
  expect(prvni).toHaveLength(5);
  const pole = page.getByPlaceholder("Tvoje odpověď"), dal = page.getByRole("button", { name: /^Další příklad/ });
  for (let i = 0; i < 5; i++) {
    await expect(pole.or(page.getByRole("button", { name: /Přeskočit úlohu/ })).first()).toBeVisible({ timeout: 15_000 });
    const id = await sezeni.getAttribute("data-aktualni");
    if (await pole.count()) {
      await pole.fill(String(allExamples.find((e) => e.id === id)!.odpoved));
      await pole.press("Enter");
      await dal.click({ timeout: 10_000 });
    } else await page.getByRole("button", { name: /Přeskočit úlohu/ }).first().click();
    if (i < 4) await expect(sezeni).not.toHaveAttribute("data-aktualni", id!, { timeout: 10_000 });
  }
  await page.getByRole("button", { name: "Pokračovat v tréninku" }).click({ timeout: 15_000 }); // uvítání po úplně prvním tréninku
  const jeste = page.getByTestId("jeste-pet");
  await expect(jeste).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("link", { name: "Pro dnešek stačí" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: test.info().outputPath("konec.png") });
  await jeste.click();
  await expect(sezeni).toBeAttached({ timeout: 15_000 });
  expect(await ids()).toHaveLength(5);
});
