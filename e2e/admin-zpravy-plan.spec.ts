import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { prehledZprav } from "../src/lib/admin2/zpravy-prehled";
import { dlazdicePlanu, tydnyZpet } from "../src/lib/admin2/plan-prehled";
import type { StavRadek, Zprava } from "../src/lib/admin2/zpravy";
import type { Zak } from "../src/lib/admin2/typy";

// Zprávy a Plán ve stylu Wixu (mockup schválen 8. 12. 2026): dlaždice proti minulému období, grafy, tabulky k řazení.

const zp = (id: string, kdy: string, x: Partial<Zprava> = {}): Zprava => ({ id, kanal: "email", sablona: "styska", predmet: null, prijemce_typ: "zak", user_id: "U1", prijemce: null, stav: "doruceno", testovaci: false, chyba: null, odeslano_at: `${kdy}T14:00:00Z`, stav_at: `${kdy}T14:00:00Z`, ...x });

test.describe("výpočet (bez prohlížeče)", () => {
  test("Zprávy: 30 dní proti předchozím 30, bez testovacích, trénovali do 48 h", () => {
    const zpravy = [
      zp("1", "2026-12-05", { stav: "kliknuto" }),
      zp("2", "2026-12-06", { kanal: "push", stav: "zobrazeno", user_id: "U2" }),
      zp("3", "2026-12-07", { prijemce_typ: "rodic", stav: "vraceno", user_id: "U3" }),
      zp("4", "2026-12-07", { testovaci: true }),
      zp("5", "2026-10-20"),
    ];
    const stavy = new Map<string, StavRadek[]>();
    const dny = new Map([["U1", new Set(["2026-12-06"])]]);
    const { dlazdice, poDnech } = prehledZprav(zpravy, stavy, dny, "2026-12-08");
    const d = Object.fromEntries(dlazdice.map((x) => [x.id, x]));
    expect([d.odeslano.hodnota, d.odeslano.predchozi]).toEqual([3, 1]);
    expect(d.doruceno.hodnota).toBe(67);
    expect(d.kliknuto.hodnota).toBe(50);
    expect(d.trenovali.hodnota).toBe(33);
    expect(d.problemy.hodnota).toBe(1);
    expect(poDnech).toHaveLength(30);
    expect(poDnech.at(-2)).toMatchObject({ d: "2026-12-07", rodicum: 1, zakum: 0 });
  });

  test("Plán: 8 celých týdnů od pondělí, poslední proti předchozímu", () => {
    const zak = { id: "U1", registrace: "2026-11-01T10:00:00Z", zdroj: null, diagnostika: null, prvni_trenink: null, vratil_2den: false, premium: "zdarma", trida: 9 } as unknown as Zak;
    const dny = new Map([["U1", new Set(["2026-12-01", "2026-12-02", "2026-12-03", "2026-11-25"])]]);
    const t = tydnyZpet([zak], dny, "2026-12-08"); // 8. 12. je úterý
    expect(t).toHaveLength(8);
    expect(t.at(-1)).toMatchObject({ od: "2026-11-30", do: "2026-12-06", trenovali: 1, dniTreninku: 3, pravidelni: 1 });
    expect(t[0].od).toBe("2026-10-12");
    const d = Object.fromEntries(dlazdicePlanu(t).map((x) => [x.id, x]));
    expect([d.dniTreninku.hodnota, d.dniTreninku.predchozi]).toEqual([3, 1]);
    expect(d.trenovali.rada).toHaveLength(8);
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

test("Zprávy: dlaždice, graf, odeslané a šablony v tabulkách k řazení; mobil", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/zpravy?demo=1&tab=odeslane");
  await expect(page.getByTestId("a2-zp-dlazdice").locator(".a2-andl-x")).toHaveCount(6, { timeout: 30_000 });
  await expect(page.getByTestId("a2-zp-graf")).toBeVisible();
  await page.getByTestId("a2-odeslane-razeni-stav").click(); // sestupně: odpovědi nahoře
  await page.getByTestId("a2-odeslane-razeni-stav").click(); // vzestupně: problémy nahoře
  await expect(page.getByTestId("a2-zprava").first()).toContainText("Vráceno");
  await page.screenshot({ path: ".shots/admin-zpravy-1440.png", fullPage: true });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/zpravy?demo=1&tab=sablony");
  const odeslano = async () => (await page.locator("[data-testid=a2-sablony-radek] td:nth-child(2)").allInnerTexts()).map(Number);
  await expect(page.getByTestId("a2-sablony-radek").first()).toBeVisible({ timeout: 30_000 });
  const a = await odeslano();
  expect(a).toEqual([...a].sort((x, y) => y - x));
  await page.screenshot({ path: ".shots/admin-sablony-1440.png", fullPage: true });
  await bezPreteceni(page);
});

test("Plán: dlaždice týdne s křivkou za 8 týdnů, trénující po týdnech, kalendář s odpočtem; mobil", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/plan?demo=1&tab=tyden");
  await expect(page.getByTestId("a2-plan-dlazdice").locator(".a2-andl-x")).toHaveCount(7, { timeout: 30_000 });
  await expect(page.getByTestId("a2-plan-tydny")).toBeVisible();
  await bezPreteceni(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/plan?demo=1&tab=kalendar");
  await expect(page.getByTestId("a2-kalendar")).toContainText(/za \d+ (dny|dní)|zítra|dnes/);
  await page.screenshot({ path: ".shots/admin-plan-1440.png", fullPage: true });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: ".shots/admin-plan-375.png", fullPage: true });
});
