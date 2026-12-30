import { test, expect, type Page } from "@playwright/test";

// Druhé kolo adminu (návrh schválen 30. 12. 2026): osm sekcí, Čísla místo pěti přehledů, kratší Dnes, Plán v záložkách, Systém jako rozcestník.
test.beforeEach(async ({ context }) => { await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]); });
const bezPreteceni = async (page: Page, w: number) => expect(await page.evaluate(() => document.documentElement.scrollWidth), `přetékání při ${w} px`).toBeLessThanOrEqual(w + 1);

test("menu na mobilu: Více má čtyři sekce a přepínač jmen, který jména opravdu skryje", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/admin/novy");
  const vice = page.getByTestId("a2-nav-vice");
  await expect(vice).toBeVisible({ timeout: 30_000 });
  await expect(async () => { if (!(await page.getByTestId("a2-vice-cisla").isVisible())) await vice.click(); await expect(page.getByTestId("a2-vice-cisla")).toBeVisible({ timeout: 2_000 }); }).toPass({ timeout: 30_000 });
  for (const k of ["cisla", "testy", "obsah", "system"]) await expect(page.getByTestId(`a2-vice-${k}`)).toBeVisible();
  await expect(page.getByText("Starý admin")).toHaveCount(0);
  await page.getByTestId("a2-vice-jmena").click();
  await expect(page.getByTestId("a2-jmena-skryta")).toBeVisible({ timeout: 20_000 });
  await page.goto("/admin/novy/zaci");
  await expect(page.getByTestId("a2-zak").first()).toContainText(/Žák [A-Z]+/, { timeout: 30_000 });
  await page.getByRole("button", { name: "Ukázat jména" }).click();
  await expect(page.getByTestId("a2-jmena-skryta")).toHaveCount(0, { timeout: 20_000 });
});

test("Čísla: pět oblastí, číslo na řádku sedí s podrobností a podrobné přehledy vedou zpátky do Čísel", async ({ page }) => {
  test.slow();
  await page.goto("/admin/novy/cisla?dni=7");
  await expect(page.locator(".a2-cisla .a2-rada")).toHaveCount(5, { timeout: 60_000 });
  const cislo = (t: string) => t.replace(/\s+/g, " ").trim();
  for (const k of ["web", "cesta", "penize", "uceni", "hexik"]) {
    await page.goto("/admin/novy/cisla?dni=7");
    const radek = page.getByTestId(`a2-cislo-${k}`);
    const v = cislo(await radek.locator(".vel").innerText());
    await radek.click();
    await expect(page).toHaveURL(new RegExp(`/cisla/${k}\\?.*dni=7`), { timeout: 30_000 });
    expect(cislo(await page.getByTestId("a2-cislo-hlavni").locator(".a2-velke").innerText())).toBe(v);
    await expect(page.getByTestId("a2-cisla-dal").locator("a").first()).toBeVisible();
  }
  await page.goto("/admin/novy/chovani?tab=kliky");
  await expect(page.getByTestId("a2-nav-cisla").first()).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
  await page.getByRole("navigation", { name: "Drobečková navigace" }).getByRole("link", { name: /Čísla/ }).click();
  await expect(page).toHaveURL(/\/cisla\/web/, { timeout: 30_000 });
  // Stránka se posílá postupně, stav je proto 200; důležité je, co člověk vidí
  await page.goto("/admin/novy/cisla/nesmysl");
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible({ timeout: 30_000 });
});

test("Dnes: čára s novinkami od minulé návštěvy, jediný cíl a na mobilu nejvýš tři obrazovky", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/admin/novy");
  await expect(page.getByTestId("a2-nove-od")).toContainText(/od (dneška|včerejška|\d)/, { timeout: 30_000 });
  await expect(page.getByTestId("a2-cil")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(812 * 3);
});

test("Plán: řádek se rozbalí, pod ••• je odložení i hodnocení; staré odkazy na úkoly fungují", async ({ page }) => {
  test.slow();
  await page.goto("/admin/novy/plan");
  const r = page.getByTestId("a2-fronta").locator("details");
  await expect(r.first()).toHaveAttribute("open", "", { timeout: 30_000 });
  await r.nth(1).locator("summary").click();
  await expect(r.nth(1).getByTestId("a2-akce-hotovo")).toBeVisible();
  await expect(async () => { await r.nth(1).getByTestId("a2-akce-menu").click(); await expect(r.nth(1).getByRole("button", { name: "Odložit na zítra" })).toBeVisible({ timeout: 2_000 }); }).toPass({ timeout: 20_000 });
  await expect(r.nth(1).getByRole("button", { name: /Bylo užitečné/ })).toBeVisible();
  await expect(page.getByTestId("a2-fronta")).not.toContainText(/[A-Z]{3}\d_\d/); // žádné kódy úloh
  await page.goto("/admin/novy/plan?pohled=hotovo");
  await expect(page.getByTestId("a2-ukoly")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("a2-plan-tyden").click();
  await expect(page.getByTestId("a2-cile")).toContainText("do", { timeout: 30_000 });
});

test("Systém: řádky ukazují stav a každý otevře svou stránku", async ({ page }) => {
  test.slow();
  for (const [k, obsah] of [["telefon", "a2-upozorneni-nastaveni"], ["emaily", "a2-nastaveni"], ["cile", "a2-nastaveni"], ["kampane", "a2-nastaveni"], ["zdravi", "a2-system-zdravi"], ["zaloha", "a2-limity"], ["zabezpeceni", "a2-audit"]]) {
    await page.goto("/admin/novy/nastaveni");
    await page.getByTestId(`a2-sys-${k}`).click();
    await expect(page.getByTestId(obsah)).toBeVisible({ timeout: 30_000 });
  }
});

for (const w of [320, 375]) {
  test(`mobil ${w} px: nové stránky bez přetečení`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: w, height: 812 });
    for (const u of ["cisla", "cisla/web", "cisla/cesta", "cisla/penize", "cisla/uceni", "cisla/hexik", "metriky", "obsah", "plan", "plan?tab=ukoly", "plan?tab=tyden", "plan?tab=kalendar", "nastaveni", "nastaveni/telefon", "nastaveni/emaily", "nastaveni/cile", "nastaveni/kampane", "nastaveni/zdravi", "nastaveni/zaloha", "nastaveni/zabezpeceni"]) {
      await page.goto(`/admin/novy/${u}`);
      await expect(page.getByTestId("admin2")).toBeVisible({ timeout: 30_000 });
      await bezPreteceni(page, w);
    }
  });
}
