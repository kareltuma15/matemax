import { test, expect, type BrowserContext } from "@playwright/test";
import { filtrPremium, nazevPlatby } from "../src/lib/admin2/nakupy";
import { demoData } from "../src/lib/admin2/demo";
import { lideMetriky, mapaDnu, shrnutiZaka } from "../src/lib/admin2/metriky";

// Karel 30. 12. 2026: u nákupu musí být vidět kdo, v Žácích kdo má Premium; „Na co se podívat“ je v Plánu.
const prihlas = (c: BrowserContext) => c.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
const zaci = demoData().zaci.filter((z) => !z._testovaci && !z._admin);

test("názvy plateb a skupiny Premium", () => {
  expect(nazevPlatby("pas_zaplacen", null)).toBe("Pas do přijímaček");
  expect(nazevPlatby("invoice_paid", { duvod: "subscription_cycle" })).toContain("další měsíc");
  expect(nazevPlatby("invoice_paid", { duvod: "subscription_create" })).toBe("Měsíční Premium");
  expect(filtrPremium("nesmysl")).toBeNull();
  const pas = { ...zaci[0], premium: "pas" as const };
  expect(filtrPremium("ano")!(pas)).toBe(true);
  expect(filtrPremium("stripe")!(pas)).toBe(false);
  expect(shrnutiZaka(pas, "x", null)).toContain("má Pas do přijímaček");
  expect(lideMetriky("platici", [pas], mapaDnu([]), "2026-12-01", "2026-12-30").lide).toEqual([pas.id]);
});

test("Dnes: poslední nákup má jméno a vede na kartu žáka, fronta je v Plánu", async ({ page, context }) => {
  await prihlas(context);
  await page.goto("/admin/novy");
  const n = page.getByTestId("a2-nakupy");
  await expect(n).toBeVisible({ timeout: 30_000 });
  await expect(n).toContainText(/Kč/);
  await expect(n.locator("a.a2-akt").first()).toHaveAttribute("href", /\/zaci\/[0-9a-f-]{36}/);
  await page.getByTestId("a2-na-co-se-podivat").click();
  await expect(page.getByTestId("a2-fronta")).toBeVisible({ timeout: 30_000 });
});

test("Žáci: skupina podle Premium sedí s počtem i štítky, na telefonu řádky a první žák bez dlouhého posouvání", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/admin/novy/zaci");
  await expect(page.getByTestId("a2-zak").first()).toBeVisible({ timeout: 30_000 });
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w + 1);
    expect((await page.getByTestId("a2-zak").first().boundingBox())!.y).toBeLessThan(560);
  }
  for (const [klic, stitek] of [["pas", "Pas"], ["stripe", "Měsíční"]]) {
    const s = page.getByTestId(`a2-skupina-${klic}`);
    // Měsíční Premium je ve filtrech, hlavní řádek má jen čtyři skupiny
    if (!(await s.isVisible())) await page.getByTestId("a2-dalsi-filtry").locator("summary").click();
    const pocet = Number(await s.locator("b").innerText());
    expect(pocet).toBe(zaci.filter((z) => z.premium === klic).length);
    await s.click();
    await expect(page).toHaveURL(new RegExp(`premium=${klic}`));
    await expect(page.getByTestId("a2-zak")).toHaveCount(pocet);
    for (const t of await page.getByTestId("a2-zak-premium").allInnerTexts()) expect(t).toContain(stitek);
  }
});
