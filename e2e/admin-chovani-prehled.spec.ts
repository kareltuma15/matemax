import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { dlazdiceChovani } from "../src/lib/admin2/chovani-prehled";
import type { Udalost } from "../src/lib/admin2/navstevy";

// Chování ve stylu Wixu (mockup schválen 8. 12. 2026): dlaždice proti minulému období do stejné chvíle, tabulky k řazení.

const ev = (event_name: string, v: string, kdy: string, p: Record<string, unknown> = {}): Udalost => ({ event_name, user_id: null, created_at: kdy, p: { v, cesta: "/", ...p } });

test.describe("výpočet (bez prohlížeče)", () => {
  test("dlaždice: návštěvy, scroll úvodu, rychlé odchody, registrace; minulé období jen do stejné chvíle", () => {
    const ted = Date.parse("2026-12-08T12:00:00Z");
    const ud = [
      // dnes
      ev("page_viewed", "A", "2026-12-08T08:00:00Z"), ev("page_left", "A", "2026-12-08T08:00:05Z", { sekund: 5, scroll: 20 }),
      ev("page_viewed", "B", "2026-12-08T09:00:00Z"), ev("page_left", "B", "2026-12-08T09:02:00Z", { sekund: 120, scroll: 80 }),
      ev("page_viewed", "B", "2026-12-08T09:02:01Z", { cesta: "/registrace" }), ev("signup_submitted", "B", "2026-12-08T09:03:00Z", { cesta: "/registrace" }),
      // včera dopoledne (počítá se) a včera večer (po stejné hodině, nepočítá se)
      ev("page_viewed", "C", "2026-12-07T09:00:00Z"),
      ev("page_viewed", "D", "2026-12-07T20:00:00Z"),
    ];
    const { dlazdice, udTed } = dlazdiceChovani(ud, 1, "2026-12-08", ted);
    const d = Object.fromEntries(dlazdice.map((x) => [x.id, x]));
    expect(udTed).toHaveLength(6);
    expect([d.navstevy.hodnota, d.navstevy.predchozi]).toEqual([2, 1]);
    expect(d.stranek.hodnota).toBe(1.5);
    expect(d.dojdou.hodnota).toBe(50);
    expect(d.rychly.hodnota).toBe(50);
    expect(d.registrace.hodnota).toBe(100);
    expect(d.navstevy.rada).toHaveLength(24);
  });
});

async function prihlas(context: BrowserContext) {
  await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
}
async function bezPreteceni(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `přetékání při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}

test("Chování: dlaždice, stránky a kliky v tabulkách, návštěvy, formuláře jako kroky; mobil", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/chovani?demo=1");
  await expect(page.getByTestId("a2-ch-dlazdice").locator(".a2-andl-x")).toHaveCount(7, { timeout: 30_000 });
  const lide = async () => (await page.locator("[data-testid=a2-ch-stranky-radek] td:nth-child(2)").allInnerTexts()).map(Number);
  const a = await lide();
  expect(a).toEqual([...a].sort((x, y) => y - x));
  await page.getByTestId("a2-ch-stranky-razeni-lide").click();
  const b = await lide();
  expect(b).toEqual([...b].sort((x, y) => x - y));
  await page.screenshot({ path: ".shots/admin-chovani-1440.png", fullPage: true });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: ".shots/admin-chovani-375.png", fullPage: true });
  for (const t of ["kliky", "navstevy", "formulare"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/admin/novy/chovani?demo=1&tab=${t}`);
    await expect(page.getByTestId(`a2-${t}`)).toBeVisible({ timeout: 30_000 });
    if (t === "formulare") await page.screenshot({ path: ".shots/admin-chovani-form-1440.png", fullPage: true });
    await bezPreteceni(page);
  }
});
