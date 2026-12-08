import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { prehledUceni } from "../src/lib/admin2/uceni-prehled";
import type { Odpoved } from "../src/lib/admin2/uceni";

// Přehled Učení ve stylu Wixu (mockup schválen 8. 12. 2026): dlaždice se srovnáním, grafy po dnech, témata a úlohy v tabulkách k řazení.

const o = (user_id: string, uloha_id: string, den: string, x: Partial<Odpoved> = {}): Odpoved => ({
  user_id, uloha_id, tema: "zlomky", dovednost: null, uroven: 2, trida: 9, rezim: "trenink", poradi: 1, pokus: 1, spravne: true, spravne_napoprve: true,
  odpoved: "1", cas_ms: 30_000, napoveda: false, postup: false, preskoceno: false, created_at: `${den}T10:00:00Z`, ...x,
});

test.describe("výpočet (bez prohlížeče)", () => {
  test("dlaždice proti minulému období, dny a první pokusy", () => {
    const odp = [
      o("A", "X1", "2026-11-28"), // minulé období
      o("A", "X1", "2026-12-05"),
      o("A", "X1", "2026-12-07", { spravne: false, spravne_napoprve: false, pokus: 2 }), // druhý pokus se do úspěšnosti nepočítá
      o("B", "X1", "2026-12-06", { spravne: false, spravne_napoprve: false }),
      o("B", "X2", "2026-12-06", { spravne: null, spravne_napoprve: null, preskoceno: true, cas_ms: null }),
      o("C", "X9", "2026-10-01"), // mimo obě období
    ];
    const p = prehledUceni(odp, "2026-12-02", "2026-12-08", "2026-11-25");
    const d = Object.fromEntries(p.dlazdice.map((x) => [x.id, x]));
    expect([d.odpovedi.hodnota, d.odpovedi.predchozi]).toEqual([4, 1]);
    expect([d.zaku.hodnota, d.zaku.predchozi]).toEqual([2, 1]);
    expect([d.napoprve.hodnota, d.napoprve.predchozi]).toEqual([33, 100]);
    expect(d.preskoceno.hodnota).toBe(25);
    expect(p.dny).toHaveLength(7);
    expect(p.dny[3]).toMatchObject({ d: "2026-12-05", odpovedi: 1, spravne: 1, odpovediPred: 1 });
    expect(p.dny[4]).toMatchObject({ d: "2026-12-06", odpovedi: 2, zaku: 1, spatne: 1, preskoceno: 1 });
    expect(p.temata).toHaveLength(1);
    expect(p.temata[0].zmena).toBeNull(); // málo pokusů na srovnání
    expect(p.maSrovnani).toBe(true);
  });

  test("Od začátku: bez srovnání", () => {
    const p = prehledUceni([o("A", "X1", "2026-12-01")], "2026-11-26", "2026-12-08", null);
    expect(p.maSrovnani).toBe(false);
    expect(p.dlazdice.every((x) => x.predchozi === null)).toBe(true);
    expect(p.dny).toHaveLength(13);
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

test("Učení: přehled s dlaždicemi, grafy a tabulkou témat k řazení; úlohy v tabulce; mobil", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/uceni?demo=1");
  await expect(page.getByTestId("a2-uc-dlazdice").locator(".a2-andl-x")).toHaveCount(7, { timeout: 30_000 });
  await expect(page.getByTestId("a2-uc-graf-odpovedi")).toBeVisible();
  await expect(page.getByTestId("a2-uc-graf-uspesnost")).toBeVisible();
  await expect(page.getByTestId("a2-uc-urovne")).toContainText("Úroveň");
  const sloupec = async () => (await page.locator("[data-testid=a2-uc-temata-radek] td:nth-child(4)").allInnerTexts()).map((t) => parseInt(t, 10));
  const vychozi = await sloupec();
  expect(vychozi.length).toBeGreaterThanOrEqual(3);
  expect(vychozi).toEqual([...vychozi].sort((a, b) => a - b)); // od nejslabšího
  await page.getByTestId("a2-uc-temata-razeni-uspesnost").click();
  const sest = await sloupec();
  expect(sest).toEqual([...sest].sort((a, b) => b - a));
  await page.screenshot({ path: ".shots/admin-uceni-1440.png", fullPage: true });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: ".shots/admin-uceni-375.png", fullPage: true });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/uceni?demo=1&tab=ulohy");
  await expect(page.getByTestId("a2-ulohy-tab-radek").first()).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("a2-ulohy-tab-razeni-pokusy").click();
  const pokusy = (await page.locator("[data-testid=a2-ulohy-tab-radek] td:nth-child(4)").allInnerTexts()).map(Number);
  expect(pokusy).toEqual([...pokusy].sort((a, b) => b - a));
  await bezPreteceni(page);
});
