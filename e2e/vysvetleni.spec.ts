import { test, expect } from "@playwright/test";
import { VYSVETLENI, vysvetleniPro, LICHOBEZNIK, KVADR } from "../src/lib/vysvetleni";
import { dovednostiTematu } from "../src/lib/dovednosti";
import { nastavUroven } from "./pomoc-uroven";

/**
 * Hexík vysvětluje (nový trénink, krok T3, fáze 1 = text v bublině bez hlasu): data, kreslení a zapojení do tréninku.
 */

test.describe("vysvětlení (bez prohlížeče)", () => {
  test("každé vysvětlení: kroky s jedinečným id, jeden krok „zkus sám“ se správnou odpovědí, obrázek pro každý krok", () => {
    const idKroku = new Set<string>();
    for (const v of VYSVETLENI) {
      expect(v.kroky.length, v.id).toBeGreaterThanOrEqual(4);
      expect(v.kroky.filter((k) => k.otazka), v.id).toHaveLength(1);
      for (const [i, k] of v.kroky.entries()) {
        expect(idKroku.has(k.id), k.id).toBe(false);
        idKroku.add(k.id);
        if (k.otazka) {
          expect(k.otazka.moznosti).toHaveLength(3);
          expect(k.otazka.spravna).toBeGreaterThanOrEqual(0);
          expect(k.otazka.spravna).toBeLessThan(3);
        }
        const s = v.kresli(i);
        expect(s.startsWith("<svg"), `${v.id} krok ${i}`).toBe(true);
        expect(s, `${v.id} krok ${i}`).not.toMatch(/NaN|undefined/);
      }
    }
  });

  test("čísla v obrázcích sedí: lichoběžník (výška z Pythagorovy věty, obsah) a kvádr z krychliček", () => {
    expect(LICHOBEZNIK.a - LICHOBEZNIK.c).toBe(LICHOBEZNIK.odvesna);
    expect(Math.sqrt(LICHOBEZNIK.b ** 2 - LICHOBEZNIK.odvesna ** 2)).toBe(LICHOBEZNIK.v);
    expect(((LICHOBEZNIK.a + LICHOBEZNIK.c) * LICHOBEZNIK.v) / 2).toBe(LICHOBEZNIK.obsah);
    // Šikmé rameno v obrázku: body (200,90) a (260,170), měřítko 10 px = 1 cm
    expect(Math.hypot(60, 80) / 10).toBe(LICHOBEZNIK.b);
    expect(KVADR.a * KVADR.b * KVADR.c).toBe(KVADR.objem);
    // Zkus sám u kvádru: 5 · 2 · 3 = 30
    const k = VYSVETLENI.find((v) => v.id === "objem-kvadru")!.kroky.find((x) => x.otazka)!.otazka!;
    expect(k.moznosti[k.spravna]).toBe(`${5 * 2 * 3} cm³`);
  });

  test("vysvětlení patří ke skutečným dovednostem", () => {
    for (const v of VYSVETLENI) for (const p of v.pro) {
      const [tema, dov] = p.split(":");
      expect(dovednostiTematu(tema).some((d) => d.klic === dov), p).toBe(true);
      expect(vysvetleniPro(tema, dov)?.id).toBe(v.id);
    }
    expect(vysvetleniPro("zlomky", "nasobeni_deleni")).toBeNull();
    expect(vysvetleniPro("zlomky", null)).toBeNull();
  });
});

test.describe("vysvětlení v tréninku", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  });

  test("tlačítko „Vysvětli mi to“: kroky, zkus sám, zavření a návrat k úloze", async ({ page }) => {
    await nastavUroven(page, "zlomky:scitani_odcitani", 1);
    await page.goto("/trenink?tema=zlomky&dovednost=scitani_odcitani");
    await expect(page.getByTestId("uroven-cip")).toBeVisible({ timeout: 20_000 });
    await page.getByTestId("vysvetli-mi-to").click();
    const v = page.getByTestId("vysvetleni");
    await expect(v).toHaveAttribute("data-vysvetleni", "scitani-zlomku");
    await expect(page.getByTestId("vysvetleni-text")).toContainText("1/3 + 1/4");
    await expect(page.getByTestId("vysvetleni-zpet")).toBeDisabled();
    for (let i = 0; i < 5; i++) await page.getByTestId("vysvetleni-dal").click();
    await expect(v).toHaveAttribute("data-krok", "5");
    await page.getByTestId("vysvetleni-moznost-0").click();
    await expect(page.getByTestId("vysvetleni-odezva")).toContainText("Převeď obojí na šestiny");
    await expect(page.getByTestId("vysvetleni-moznost-1")).toBeDisabled();
    const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(w.s).toBeLessThanOrEqual(w.c + 1);
    await expect(page.getByTestId("vysvetleni-dal")).toHaveText("Jdu na úlohy");
    await page.getByTestId("vysvetleni-dal").click();
    await expect(v).toHaveCount(0);
    await expect(page.getByTestId("sezeni")).toBeAttached();
  });

  test("Začínám: Hexík nejdřív vysvětlí, pak jdou úlohy", async ({ page }) => {
    // Zlomky jsou zdarma i bez přihlášení
    await page.goto("/trenink?tema=zlomky&dovednost=scitani_odcitani");
    await expect(page.getByTestId("jak-ti-to-jde")).toBeVisible({ timeout: 20_000 });
    await page.getByTestId("uroven-volba-0").click();
    await page.getByTestId("uroven-zacit").click();
    await expect(page.getByTestId("vysvetleni")).toHaveAttribute("data-vysvetleni", "scitani-zlomku");
    await page.getByTestId("vysvetleni-zavrit").click();
    await expect(page.getByTestId("vysvetleni")).toHaveCount(0);
    await expect(page.getByTestId("uroven-cip")).toHaveAttribute("data-uroven", "0");
  });

  test("u dovednosti bez vysvětlení tlačítko není", async ({ page }) => {
    await nastavUroven(page, "zlomky:nasobeni_deleni", 1);
    await page.goto("/trenink?tema=zlomky&dovednost=nasobeni_deleni");
    await expect(page.getByTestId("uroven-cip")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("vysvetli-mi-to")).toHaveCount(0);
  });
});

test("admin: Učení → Trénink ukáže používání vysvětlení (demo)", async ({ page, context }) => {
  await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
  await page.goto("/admin/novy/uceni?tab=trenink&demo=1");
  await expect(page.getByTestId("a2-vysvetleni")).toContainText("Objem kvádru");
  await expect(page.getByTestId("a2-vysvetleni")).toContainText("zkus sám správně");
});
