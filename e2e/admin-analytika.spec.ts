import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { obdobiAnalytiky, spocitejAnalytiku, popisSpicky } from "../src/lib/admin2/analytika";
import type { Udalost } from "../src/lib/admin2/navstevy";
import type { Zak } from "../src/lib/admin2/typy";

// Analytika v novém adminu po vzoru Wixu (Karel schválil mockup 8. 12. 2026, část 2).

const ev = (event_name: string, created_at: string, p: Record<string, unknown>, user_id: string | null = null): Udalost => ({ event_name, created_at, user_id, p });
const zak = (id: string, registrace: string, zdroj: string | null = null) => ({ id, registrace, zdroj }) as unknown as Zak;

test.describe("výpočet (bez prohlížeče)", () => {
  const DNES = "2026-12-08";
  // úterý 8. 12.: anonymní A (mobil, 2 stránky), B (počítač, 1 stránka a odešel), žák U; minulý týden jen A
  const ud: Udalost[] = [
    ev("page_viewed", "2026-12-08T16:05:00Z", { v: "A", cesta: "/", zarizeni: "mobil" }),
    ev("page_viewed", "2026-12-08T16:06:00Z", { v: "A", cesta: "/registrace", zarizeni: "mobil" }),
    ev("signup_submitted", "2026-12-08T16:08:00Z", { v: "A", cesta: "/registrace", zarizeni: "mobil" }),
    ev("page_viewed", "2026-12-08T09:00:00Z", { v: "B", cesta: "/", zarizeni: "pocitac" }),
    ev("page_left", "2026-12-08T09:00:40Z", { v: "B", cesta: "/", sekund: 40 }),
    ev("page_viewed", "2026-12-07T18:00:00Z", { cesta: "/trenink", zarizeni: "mobil" }, "U"),
    ev("page_viewed", "2026-11-30T16:00:00Z", { v: "A", cesta: "/", zarizeni: "mobil" }),
  ];
  const zaci = [zak("U", "2026-10-01T10:00:00Z"), zak("N", "2026-12-08T16:08:00Z", "fb · 123")];
  const akt = [{ user_id: "U", den: "2026-12-07", druh: "trenink", pocet: 1 }, { user_id: "U", den: "2026-12-01", druh: "trenink", pocet: 1 }] as never;

  test("období a srovnání s minulým", () => {
    const o = obdobiAnalytiky(7, DNES);
    expect(o).toMatchObject({ od: "2026-12-02", do: DNES, predOd: "2026-11-25", predDo: "2026-12-01" });
    const a = spocitejAnalytiku(ud, zaci, akt, o, "2026-12-08T20:00:00Z");
    const d = Object.fromEntries(a.dlazdice.map((x) => [x.id, x]));
    expect([d.lide.hodnota, d.lide.predchozi]).toEqual([3, 1]);
    expect(d.navstevy.hodnota).toBe(3);
    expect(d.zobrazeni.hodnota).toBe(4);
    expect(d.registrace.hodnota).toBe(1);
    expect([d.trenovalo.hodnota, d.trenovalo.predchozi]).toEqual([1, 1]);
    // B odešel po jedné stránce, A klikl dál a registroval se, U jedna stránka bez akce = 2 ze 3
    expect(d.odchod.hodnota).toBe(67);
    expect(d.delka.hodnota).toBeGreaterThan(0);
    expect(a.graf).toHaveLength(7);
    expect(a.graf.at(-1)).toMatchObject({ d: DNES, ted: 2, registrace: 1 });
    expect([a.sUctem, a.bezUctu]).toEqual([1, 2]);
    expect(a.zarizeni[0]).toEqual({ nazev: "Mobil", lide: 2, registrace: 1 });
    expect(a.stranky[0]).toMatchObject({ cesta: "/", lide: 2 });
    // úterý 16–18 h (A, 16:05 UTC = 17:05 v Praze) a 10–12 h (B); A minulé úterý 30. 11. je mimo období
    expect(a.mapa[1][8]).toBe(1);
    expect(a.mapa[1][5]).toBe(1);
    expect(a.mapa[0][9]).toBe(1); // U v pondělí 19:00
    expect(popisSpicky({ den: 6, blok: 9 })).toBe("neděle 18–20 h");
  });

  test("Dnes: po hodinách a včerejšek jen do stejné hodiny", () => {
    const o = obdobiAnalytiky(1, DNES);
    const a = spocitejAnalytiku(ud, zaci, akt, o, "2026-12-08T12:00:00Z");
    expect(a.graf).toHaveLength(24);
    const lide = a.dlazdice.find((x) => x.id === "lide")!;
    expect(lide.hodnota).toBe(2);
    // U byl včera v 19:00 Prahy, teď je 13:00 → do srovnání nepatří
    expect(lide.predchozi).toBe(0);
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

test("Analytika: dlaždice, graf proti minulému období, živě, zdroje s útratou, stránky, zařízení, mapa; menu; mobil", async ({ page, context }) => {
  await prihlas(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/analytika?demo=1");
  const dl = page.getByTestId("a2-an-dlazdice");
  await expect(dl).toBeVisible({ timeout: 30_000 });
  await expect(dl.locator(".a2-andl-x")).toHaveCount(7);
  await expect(dl).toContainText("Návštěvníci");
  await expect(page.getByTestId("a2-an-graf")).toBeVisible();
  await expect(page.getByTestId("a2-an-zive")).toContainText("bez účtu");
  await expect(page.getByTestId("a2-an-ucet")).toContainText("s účtem");
  await expect(page.getByTestId("a2-an-zdroje")).toContainText("840 Kč");
  await expect(page.getByTestId("a2-an-stranky")).toContainText("Zobrazení");
  await expect(page.getByTestId("a2-an-zarizeni")).toContainText("Mobil");
  await expect(page.getByTestId("a2-an-mapa")).toContainText("Nejvíc lidí");
  await expect(page.getByTestId("a2-nav-analytika").first()).toHaveAttribute("aria-current", "page");
  await page.getByTestId("a2-utrata").locator("summary").click();
  await expect(page.getByTestId("a2-utrata")).toContainText("Uložit útratu");
  await page.screenshot({ path: ".shots/admin-analytika-1440.png", fullPage: true });
  await page.getByTestId("a2-an-obdobi-1").click();
  await expect(page).toHaveURL(/dni=1/, { timeout: 30_000 });
  await expect(page.getByText("Dnes proti včerejšku do stejné hodiny")).toBeVisible({ timeout: 30_000 });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto("/admin/novy/analytika?demo=1");
  await expect(page.getByTestId("a2-an-dlazdice")).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: ".shots/admin-analytika-375.png", fullPage: true });
});
