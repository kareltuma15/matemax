import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { rozsah, obdobiZ } from "../src/lib/admin2/domu";
import { NAZVY_UPOZORNENI, VYCHOZI_UPOZORNENI } from "../src/lib/admin-push";

// Domů adminu ve stylu Wixu a upozornění na telefon (mockup schválený 30. 11. 2026):
// jména v upozorněních, „trénuje“ při každém začátku tréninku, 6 čísel analytiky, tmavý vzhled podle telefonu.

async function prihlas(context: BrowserContext) {
  await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
}
async function bezPreteceni(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `přetékání při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}

test("období analytiky: 30 dní, 7 dní, tento týden od pondělí, dnes po hodinách", () => {
  const ted = Date.parse("2026-12-02T15:00:00Z"); // středa 16:00 Praha
  expect(rozsah("30", ted).koše).toBe(30);
  expect(rozsah("7", ted).koše).toBe(7);
  const t = rozsah("tyden", ted);
  expect(t.koše).toBe(3);
  expect(new Date(t.od).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })).toBe("30. 11. 2026 0:00:00");
  const d = rozsah("dnes", ted);
  expect(d.poHodinach).toBe(true);
  expect(d.predDo).toBe(ted - 86_400_000);
  expect(obdobiZ("xyz")).toBe("30");
});

test("upozornění: nový žák, trénink, návrat a online test jsou zapnuté a mají název", () => {
  for (const t of ["novy_zak", "trenink", "navrat", "online_test"] as const) {
    expect(VYCHOZI_UPOZORNENI.typy[t]).toBe(true);
    expect(NAZVY_UPOZORNENI[t].length).toBeGreaterThan(5);
  }
});

test("Domů: teď v MateMaxu, analytika se 6 čísly a výběrem období, Aktivita; mobil bez přetékání", async ({ page, context }) => {
  await prihlas(context);
  await page.goto("/admin/novy?demo=1");
  await expect(page.getByTestId("a2-zive")).toBeVisible({ timeout: 30_000 });
  const a = page.getByTestId("a2-analytika");
  await expect(a.locator(".a2-metrika")).toHaveCount(6);
  await expect(a).toContainText("Nové registrace");
  await expect(a).toContainText("Tržby v MateMaxu");
  await expect(page.getByTestId("a2-obdobi-30")).toHaveAttribute("aria-current", "true");
  await page.getByTestId("a2-obdobi-7").click();
  await expect(page).toHaveURL(/an=7/);
  await expect(page.getByTestId("a2-obdobi-7")).toHaveAttribute("aria-current", "true");
  await expect(page.getByTestId("a2-aktivita")).toBeVisible();
  await bezPreteceni(page);
});

test("tmavý vzhled podle telefonu", async ({ page, context }) => {
  await prihlas(context);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/admin/novy?demo=1");
  await expect(page.getByTestId("a2-analytika")).toBeVisible({ timeout: 30_000 });
  const pozadi = await page.getByTestId("a2-analytika").evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(pozadi).toBe("rgb(24, 32, 50)");
});
