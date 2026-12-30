import { test, expect } from "@playwright/test";
import { nastavUroven } from "./pomoc-uroven";
import { examples, examples5 } from "../src/data/examples";
import { DOVEDNOSTI, TESTOVE, dovednostUlohy, dovednostiTematu, klicProVyhodnoceni } from "../src/lib/dovednosti";
import { TEMATA_ORDER, TEMATA_ORDER_5 } from "../src/types";

// Témata obou tříd rozdělená na dovednosti + testové příklady (src/lib/dovednosti.ts, scripts/rozdel-dovednosti.mjs).

for (const [trida, ulohy, poradi] of [[9, examples, TEMATA_ORDER], [5, examples5, TEMATA_ORDER_5]] as const)
test.describe(`rozdělení úloh ${trida}. třídy`, () => {
  test("každá úloha patří do dovednosti svého tématu nebo mezi testové", () => {
    const bez: string[] = [];
    for (const e of ulohy) {
      const d = dovednostUlohy(e);
      const platne = [...dovednostiTematu(e.tema).map((x) => x.klic), TESTOVE];
      if (!d || !platne.includes(d)) bez.push(`${e.id} (${e.tema}/${e.podtema} → ${d ?? "nic"})`);
    }
    expect(bez, "úlohy bez dovednosti").toEqual([]);
  });

  test("každé téma má dovednosti, každá dovednost aspoň 4 úlohy a téma testové příklady", () => {
    for (const tema of poradi) {
      const dov = DOVEDNOSTI[tema];
      expect(dov?.length ?? 0, tema).toBeGreaterThanOrEqual(3);
      for (const d of dov) {
        const n = ulohy.filter((e) => e.tema === tema && dovednostUlohy(e) === d.klic).length;
        expect(n, `${tema}/${d.klic}`).toBeGreaterThanOrEqual(4);
      }
      const testove = ulohy.filter((e) => e.tema === tema && dovednostUlohy(e) === TESTOVE).length;
      expect(testove, `${tema}: testové`).toBeGreaterThanOrEqual(10);
    }
  });

  test("testové příklady jsou těžké (žádná úloha z úrovně 1)", () => {
    const lehke = ulohy.filter((e) => dovednostUlohy(e) === TESTOVE && e.obtiznost === 1).map((e) => e.id);
    expect(lehke).toEqual([]);
  });
});

test("5. třída: úlohy na dílky mají vlastní podtéma od lehkých po těžké a do Vyhodnocení testů jde jen okruh", () => {
  const dilky = examples5.filter((e) => dovednostUlohy(e) === "dilky");
  expect(dilky.length).toBeGreaterThanOrEqual(30);
  for (const o of [1, 2, 3]) expect(dilky.filter((e) => e.obtiznost === o).length, `úroveň ${o}`).toBeGreaterThanOrEqual(5);
  expect(klicProVyhodnoceni("p5_slovni", "dilky")).toEqual({ k: "p5_slovni" });
});

test("výběr dovedností: zlomky mají pět dovedností, testové příklady a celé téma", async ({ page }) => {
  await page.goto("/nahled?vyber=zlomky");
  const v = page.getByTestId("tema-dovednosti");
  await expect(v.getByRole("heading", { name: "Zlomky" })).toBeVisible();
  await expect(v.locator("[data-dovednost]")).toHaveCount(DOVEDNOSTI.zlomky.length + 2);
  await expect(v.getByRole("button", { name: /Sčítání a odčítání/ })).toBeVisible();
  await expect(v.getByRole("button", { name: /Násobení a dělení/ })).toBeVisible();
  const testove = examples.filter((e) => e.tema === "zlomky" && dovednostUlohy(e) === TESTOVE).length;
  await expect(v.locator(`[data-dovednost="${TESTOVE}"]`)).toContainText(`Zvládnuto 0 z ${testove}`);
});

test("trénink dovednosti dává jen úlohy z ní", async ({ page }) => {
  // Zlomky jsou zdarma i bez přihlášení, takže jde trénink otevřít rovnou odkazem.
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  await nastavUroven(page, "zlomky:nasobeni_deleni");
  await page.goto("/trenink?tema=zlomky&dovednost=nasobeni_deleni");
  await expect(page.getByTestId("nazev-dovednosti")).toHaveText("· Násobení a dělení");
  const ids = (await page.getByTestId("sezeni").getAttribute("data-ulohy"))!.split(",");
  expect(ids.length).toBeGreaterThanOrEqual(5);
  for (const id of ids) expect(dovednostUlohy(examples.find((e) => e.id === id)!), id).toBe("nasobeni_deleni");
  // Začátečník dostane hlavně lehčí úlohy: nejvýš střední, těžké jen když by jinak nebylo z čeho vybírat.
  expect(ids.filter((id) => examples.find((e) => e.id === id)!.obtiznost === 3)).toEqual([]);
});

test("testové příklady se otevřou bez ohledu na odemčenou úroveň", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  await page.goto(`/trenink?tema=zlomky&dovednost=${TESTOVE}`);
  await expect(page.getByTestId("nazev-dovednosti")).toHaveText("· Testové příklady");
  const ids = (await page.getByTestId("sezeni").getAttribute("data-ulohy"))!.split(",");
  for (const id of ids) expect(dovednostUlohy(examples.find((e) => e.id === id)!), id).toBe(TESTOVE);
});

test("výběr dovedností 5. třídy: barevná hlavička, jen věci pro 5. třídu", async ({ page }) => {
  await page.goto("/nahled?vyber=p5_zlomky");
  const v = page.getByTestId("tema-dovednosti");
  await expect(v.locator("[data-dovednost]")).toHaveCount(DOVEDNOSTI.p5_zlomky.length + 2);
  await expect(v.getByRole("button", { name: /Zlomek z obrázku/ })).toBeVisible();
  const text = await v.innerText();
  for (const slovo of ["Násobení a dělení", "Složené zlomky", "Rovnice"]) expect(text, slovo).not.toContain(slovo);
});
