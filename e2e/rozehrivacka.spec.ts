import { test, expect } from "@playwright/test";
import bankaData from "../src/data/rozehrivacka.json";
import { cilTreninku, odkazRozehrivacky, odmenRozehrivacku, poOdpovedi, temaRozehrivacky, vyberOtazky, type Banka } from "../src/lib/rozehrivacka";
import { DENNI_STROP, slucSbirku, vychoziStav } from "../src/lib/sbirka";
import { TEMATA_ORDER, TEMATA_ORDER_5 } from "../src/types";
import { bezPreteceni, falesnyZak } from "./pomoc-zak";

/** Rozehřívačka (Karel schválil návrh 29. 12. 2026). Správnost odpovědí počítá scripts/rozehrivacka/sestav.mjs. */
const banka = bankaData as Banka;

test.describe("logika (bez prohlížeče)", () => {
  test("každé téma obou tříd dá 5 různých otázek se čtyřmi různými odpověďmi", () => {
    for (const t of [...TEMATA_ORDER, ...TEMATA_ORDER_5]) {
      const v = vyberOtazky(banka, t, { videl: [], chyby: [] });
      expect(v, t).toHaveLength(5);
      expect(new Set(v.map((o) => o.i)).size).toBe(5);
      for (const o of v) { expect(new Set(o.m).size, o.q).toBe(4); expect(o.s).toBeGreaterThanOrEqual(0); expect(o.s).toBeLessThan(4); }
    }
  });

  test("správná odpověď se střídá na všech místech", () => {
    for (const [t, o] of Object.entries(banka)) for (const s of [0, 1, 2, 3]) expect(o.filter((x) => x.s === s).length, `${t} ${s}`).toBe(5);
  });

  test("nejdřív pokažené (nejvýš dvě), pak neviděné", () => {
    let p = { videl: [] as string[], chyby: [] as string[] };
    for (const o of banka.uhly.slice(0, 15)) p = poOdpovedi(p, o.i, !["uhly-1", "uhly-2", "uhly-3"].includes(o.i));
    const v = vyberOtazky(banka, "uhly", p).map((o) => o.i);
    expect(v.filter((i) => p.chyby.includes(i))).toHaveLength(2);
    expect(v.filter((i) => !p.videl.includes(i))).toHaveLength(3);
    expect(poOdpovedi(p, "uhly-1", true).chyby).toEqual(["uhly-2", "uhly-3"]);
  });

  test("krystaly jednou denně, do denního stropu, a sloučení dvou zařízení si datum nechá", () => {
    const a = odmenRozehrivacku(vychoziStav(), 4, "2026-12-30");
    expect(a.vysledek).toBe(4);
    expect(odmenRozehrivacku(a.s, 5, "2026-12-30").vysledek).toBe(0);
    expect(odmenRozehrivacku(a.s, 5, "2026-12-31").vysledek).toBe(5);
    expect(a.vysledek).toBeLessThanOrEqual(DENNI_STROP);
    expect(slucSbirku(vychoziStav(), a.s).rozehrato).toBe("2026-12-30");
    expect(slucSbirku(a.s, vychoziStav()).rozehrato).toBe("2026-12-30");
  });

  test("adresy: třídy oddělené, trénink stejný jako bez rozehřívačky", () => {
    expect(temaRozehrivacky(9, "p5_obsah")).toBeNull();
    expect(temaRozehrivacky(5, "zlomky")).toBeNull();
    expect(temaRozehrivacky(5, "p5_obsah")).toBe("p5_obsah");
    expect(odkazRozehrivacky("zlomky", "scitani")).toBe("/rozehrivacka?tema=zlomky&dovednost=scitani");
    expect(cilTreninku("zlomky", "scitani", false)).toBe("/trenink?tema=zlomky&dovednost=scitani");
    expect(cilTreninku("uhly", null, true)).toBe("/trenink?plan=1&start=uhly");
  });
});

test.describe("v appce", () => {
  test.beforeEach(() => { test.skip(!!process.env.E2E_BASE_URL && !process.env.E2E_BASE_URL.includes("localhost"), "falešné přihlášení jde jen místně"); test.slow(); });

  for (const trida of [9, 5] as const) test(`${trida}. třída: z Domova přes pět otázek do tréninku`, async ({ page, context }, info) => {
    const s = `${trida}-${info.project.name}`, udalosti: unknown[] = [];
    await falesnyZak(context, trida, { udalosti });
    await page.goto("/");
    const odkaz = page.getByTestId("rozehrat");
    await expect(odkaz).toBeVisible({ timeout: 30_000 });
    // hlavní tlačítko zůstává trénink, rozehřívačka je pod ním
    const hlavni = page.getByTestId("dnesni-trenink").getByRole("link", { name: /Pokračovat/ });
    const cil = (await hlavni.getAttribute("href"))!;
    await page.getByTestId("dnesni-trenink").screenshot({ path: `.shots/rz-domov-${s}.png` });
    await odkaz.click();
    await expect(page.getByTestId("rozehrivacka")).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `.shots/rz-otazka-${s}.png` });
    for (let i = 0; i < 5; i++) {
      const id = (await page.getByTestId("rozehrivacka").getAttribute("data-otazka"))!;
      const o = Object.values(banka).flat().find((x) => x.i === id)!;
      if (i === 1) {
        await page.getByTestId(`rozehrivacka-moznost-${(o.s + 1) % 4}`).click();
        await expect(page.getByTestId("rozehrivacka-proc")).toBeVisible();
        await expect(page.locator("[data-spravne]")).toHaveCount(1);
        await page.waitForTimeout(700);
        await page.screenshot({ path: `.shots/rz-chyba-${s}.png` });
        await page.getByTestId("rozehrivacka-dalsi").click();
      } else {
        await page.getByTestId(`rozehrivacka-moznost-${o.s}`).click();
        if (i < 4) await expect(page.getByTestId("rozehrivacka")).not.toHaveAttribute("data-otazka", id);
      }
    }
    await expect(page.getByTestId("rozehrivacka-vysledek")).toHaveText("4 z 5");
    await expect(page.getByTestId("rozehrivacka-krystaly")).toHaveText("4 krystaly navíc");
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `.shots/rz-konec-${s}.png` });
    expect(JSON.stringify(udalosti)).toContain("warmup_completed");
    await expect(page.getByTestId("rozehrivacka-trenink")).toHaveAttribute("href", cil);
    await page.getByTestId("rozehrivacka-trenink").click();
    await expect(page).toHaveURL(new RegExp("/trenink\\?tema="), { timeout: 30_000 });
  });

  test("téma druhé třídy vrátí na Domov; všechny otázky se vejdou na 320 px, i v tmavém režimu", async ({ page, context }) => {
    test.setTimeout(150_000);
    await falesnyZak(context, 9);
    await context.addInitScript(() => localStorage.setItem("matemax-theme", "dark"));
    await page.goto("/rozehrivacka?tema=p5_obsah");
    await expect(page).toHaveURL(/localhost:\d+\/$/, { timeout: 30_000 });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/rozehrivacka?tema=slovni_ulohy");
    await expect(page.getByTestId("rozehrivacka")).toBeVisible({ timeout: 30_000 });
    // barva textu je i v tmavém režimu tmavá
    expect(await page.locator(".rz-otazka").evaluate((e) => getComputedStyle(e).color)).toBe("rgb(13, 27, 62)");
    await bezPreteceni(page);
  });
});
