import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { cestaKPlatbe, registracePoTydnech } from "../src/lib/admin2/rust";
import type { Udalost } from "../src/lib/admin2/navstevy";
import type { Zak } from "../src/lib/admin2/typy";

// Sekce ve stylu Wixu (Karel schválil mockup 8. 12. 2026, část 3): přehled Růstu a tabulka žáků s řazením.

const ev = (event_name: string, v: string, cesta: string): Udalost => ({ event_name, user_id: null, created_at: "2026-12-05T10:00:00Z", p: { v, cesta } });
const zak = (id: string, registrace: string, x: Partial<Zak> = {}) => ({ id, registrace, zdroj: null, diagnostika: null, prvni_trenink: null, vratil_2den: false, premium: "zdarma", ...x }) as unknown as Zak;

test.describe("výpočet (bez prohlížeče)", () => {
  test("cesta k platbě: anonymní kroky z otisků, od účtu žáci, každý krok z předchozího", () => {
    const ud = [ev("page_viewed", "A", "/"), ev("page_viewed", "B", "/registrace"), ev("signup_submitted", "B", "/registrace"), ev("page_viewed", "C", "/registrace")];
    const reg = "2026-12-05T10:00:00Z", za10min = "2026-12-05T10:10:00Z";
    const zaci = [
      zak("1", reg, { diagnostika: za10min, prvni_trenink: za10min, vratil_2den: true, premium: "stripe" }),
      zak("2", reg, { diagnostika: za10min }),
      zak("3", reg),
      zak("4", "2026-10-01T10:00:00Z", { premium: "stripe" }), // mimo období
    ];
    const k = cestaKPlatbe(ud, zaci, "2026-11-09", "2026-12-08");
    expect(k.map((x) => [x.nazev, x.pocet])).toEqual([
      ["Návštěvníci bez účtu", 3], ["Otevřeli registraci", 2], ["Odeslali registraci", 1],
      ["Založili účet", 3], ["Diagnostika", 2], ["1. trénink do 24 h", 1], ["Vrátili se 2. den", 1], ["Zaplatili Premium", 1],
    ]);
    expect(k[3].ucty && !k[2].ucty).toBe(true);
    expect(k[4].ids.sort()).toEqual(["1", "2"]);
  });

  test("registrace po týdnech: 4 hlavní zdroje + ostatní, týdny od pondělí", () => {
    const zaci = [
      ...["fb · 1", "fb · 1", "letak · a", "vysledky · test-14-11", "email · x", "web · y", null].map((zdroj, i) => zak(String(i), "2026-12-01T10:00:00Z", { zdroj } as Partial<Zak>)),
      zak("x", "2026-11-24T10:00:00Z", { zdroj: "fb · 1" } as Partial<Zak>),
    ];
    const r = registracePoTydnech(zaci, {}, 4, "2026-12-08");
    expect(r.tydny).toEqual(["2026-11-16", "2026-11-23", "2026-11-30", "2026-12-07"]); // 8. 12. je úterý
    expect(r.zdroje[0]).toMatchObject({ hodnoty: [0, 1, 2, 0] });
    expect(r.zdroje).toHaveLength(5);
    expect(r.zdroje.at(-1)!.nazev).toBe("Ostatní");
    expect(r.zdroje.reduce((s, x) => s + x.hodnoty.reduce((a, b) => a + b, 0), 0)).toBe(8);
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

test("Žáci: tabulka, řazení klepnutím na sloupec, karta po klepnutí na jméno; mobil", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/zaci?demo=1");
  const radky = page.getByTestId("a2-zak");
  await expect(radky.first()).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("a2-razeni-dny").click();
  const dny = async () => (await page.locator("[data-testid=a2-zak] td:nth-child(6)").allInnerTexts()).map(Number);
  const sest = await dny();
  expect(sest).toEqual([...sest].sort((a, b) => b - a));
  await expect(page.locator("th[aria-sort=descending]")).toContainText("Dní");
  await page.getByTestId("a2-razeni-dny").click();
  const vzest = await dny();
  expect(vzest).toEqual([...vzest].sort((a, b) => a - b));
  await expect(radky.first().locator(".a2-akt4 i")).toHaveCount(28);
  await page.screenshot({ path: ".shots/admin-zaci-1440.png", fullPage: false });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: ".shots/admin-zaci-375.png" });
  await radky.first().locator("a").first().click();
  await expect(page).toHaveURL(/\/admin\/novy\/zaci\/[0-9a-f-]{36}/, { timeout: 30_000 });
});

test("Růst: přehled s cestou k platbě, registracemi po týdnech a retencí; mobil", async ({ page, context }) => {
  await prihlas(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/rust?demo=1");
  await expect(page.getByTestId("a2-cesta").locator(".a2-krok")).toHaveCount(8, { timeout: 30_000 });
  await expect(page.getByTestId("a2-reg-tydny")).toBeVisible();
  await expect(page.getByTestId("a2-retence-prehled")).toContainText("%");
  await page.screenshot({ path: ".shots/admin-rust-1440.png", fullPage: true });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: ".shots/admin-rust-375.png", fullPage: true });
});
