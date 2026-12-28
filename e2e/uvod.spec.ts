import { test, expect, type Page } from "@playwright/test";
import { examples, examples5 } from "../src/data/examples";
import ukazky from "../src/data/uvod/ukazky.json";
import pas from "../src/data/uvod/pas.json";
import { OBLEKY, PRIKLAD, TEST } from "../src/components/uvod/motor/obsah";
import { dnyDoPrijimacek } from "../src/components/uvod/motor/spolecne";
import { ODMENY } from "../src/lib/sbirka";
import { EXAMPLES_ROUNDED } from "../src/lib/site-stats";
import { cenaPasu } from "../src/lib/pas";

/** Úvodní stránka „živý rozbor“ (schváleno 28. 12. 2026): data sedí s appkou, stránka se vejde na mobil a jde proklikat k registraci. */
const TRIDY = [9, 5] as const;
const ULOHY = { 9: examples, 5: examples5 };
const ocisti = (s: string) => s.replace(/<span class="zl"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g, "$1/$2").replace(/\\d?frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2").replace(/\\cdot/g, "·").replace(/\\times/g, "×").replace(/\\left|\\right|\$/g, "").replace(/−/g, "-").replace(" (viz obrázek)", "");

test.describe("data ukázek sedí s appkou", () => {
  for (const t of TRIDY) {
    test(`${t}. třída: zadání a výsledky jako v databázi, obleky a ceny jako v šatníku`, () => {
      const najdi = (id: string) => { const e = ULOHY[t].find((x) => x.id === id); expect(e, `${id} není v tréninku ${t}. třídy, spusť scripts/build-uvod-ukazky.mts s jinou úlohou`).toBeTruthy(); return e!; };
      for (const u of ukazky[t]) { const e = najdi(u.id); expect(ocisti(u.zadani), u.id).toBe(ocisti(e.zadani)); expect(ocisti(u.odpoved), u.id).toBe(ocisti(String(e.odpoved))); expect(u.kroky.some((k) => k.dopocitej) && u.kroky.some((k) => k.otazka), u.id).toBe(true); }
      for (const u of pas[t]) { const e = najdi(u.id); expect(ocisti(u.zadani), u.id).toBe(ocisti(e.zadani)); expect(u.vysledek, u.id).toBe(String(e.odpoved)); }
      for (const o of OBLEKY[t]) { const v = ODMENY[t].find((x) => x.typ === "podoba" && x.klic === o.podoba); expect(v, o.podoba).toMatchObject({ nazev: o.nazev, cena: o.cena }); }
      const { ulohy, chyby, temata } = TEST[t];
      expect(ulohy.length).toBe(t === 9 ? 16 : 14);
      expect(ulohy.reduce((a, u) => a + u[1], 0)).toBe(50);
      expect(new Set(ulohy.map((u) => u[2])).size).toBe(temata.length);
      for (const c of chyby.flat()) expect(ulohy[c]).toBeTruthy();
      expect(PRIKLAD[t].moznosti).toContain(PRIKLAD[t].spravne);
    });
  }
  test("počet úloh na webu není vyšší než ve skutečnosti a odpočet míří na správný den", () => {
    expect(examples.length).toBeGreaterThanOrEqual(EXAMPLES_ROUNDED);
    expect(dnyDoPrijimacek(9, new Date(2026, 11, 28))).toBe(105);
    expect(dnyDoPrijimacek(5, new Date(2027, 3, 13, 23))).toBe(1);
    expect(dnyDoPrijimacek(9, new Date(2027, 5, 1))).toBe(0);
  });
});

async function otevri(page: Page, trida: number, cas?: string) {
  if (cas) await page.clock.setFixedTime(new Date(cas));
  await page.addInitScript((t) => { if (!localStorage.getItem("matemax-trida")) localStorage.setItem("matemax-trida", String(t)); }, trida);
  await page.goto("/");
  await expect(page.locator("#kr button").first()).toBeAttached({ timeout: 30_000 }); // pohyb se načítá až po zobrazení stránky
}

for (const [sirka, vyska] of [[320, 640], [375, 740], [1280, 800]]) {
  test(`${sirka} px: nic nepřetéká a na první obrazovce jsou obě tlačítka`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: sirka, height: vyska });
    await otevri(page, 5);
    for (const id of ["uvod-zacit", "uvod-prihlasit"]) {
      const r = (await page.getByTestId(id).boundingBox())!;
      expect(r.y + r.height, id).toBeLessThanOrEqual(vyska);
      expect(r.x + r.width, id).toBeLessThanOrEqual(sirka);
    }
    for (const cast of ["trenink", "test", "temata", "rodice", "motiv", "karel", "cena", "dalsi"]) {
      await page.locator(`#${cast}`).evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), cast).toBeLessThanOrEqual(0);
    }
  });
}

test("vyřešený příklad v čele vede k registraci se správnou třídou, přepnutí třídy změní obsah", async ({ page }) => {
  test.slow();
  await otevri(page, 9);
  await expect(page.locator("#test")).toContainText("16 úloh");
  await page.getByRole("button", { name: "5. třída" }).click();
  await expect(page.locator("#test")).toContainText("14 úloh");
  // papír se pořád jemně hýbe, proto force: klepne se hned, bez čekání na úplný klid
  await page.locator("#kr button").last().click({ force: true });
  await page.locator('#moz [data-v="22"]').click({ force: true });
  await expect(page.locator("#pozn")).toContainText("o deset víc než 60");
  await page.locator('#moz [data-v="12"]').click({ force: true });
  await expect(page.locator("#pozn")).toContainText("Správně");
  await page.locator("#moz a").click({ force: true });
  await page.waitForURL(/\/registrace\?trida=5/);
});

test("telefon s tréninkem jde převzít a dořešit", async ({ page }) => {
  test.slow();
  await otevri(page, 9);
  await page.locator("#pasT").evaluate((e) => e.scrollIntoView({ behavior: "instant", block: "center" }));
  const vyber = page.locator("#mom > li").nth(0), telefon = page.locator("#mom > li").nth(1);
  await vyber.locator(".cil").click();
  await telefon.locator('[data-t="napoveda"]').click();
  for (let i = 0; i < ukazky[9][0].kroky.length - 1; i++) {
    const krok = ukazky[9][0].kroky[i];
    if (krok.dopocitej) break;
    if (krok.otazka) await telefon.locator(`[data-t="moz"][data-i="${krok.otazka.moznosti.findIndex((m) => m.ok)}"]`).click();
    await telefon.locator('[data-t="dal"]').click();
  }
  await telefon.locator(".vst").fill("5");
  await telefon.locator(".zk").click();
  await expect(telefon.locator(".chy")).toBeVisible();
  await telefon.locator(".vst").fill("7");
  await telefon.locator(".vst").press("Enter");
  await expect(telefon.locator(".vys")).toContainText("Správně!");
  await expect(telefon.locator("a.pok")).toHaveAttribute("href", "/registrace");
});

test("cena Pasu a online test podle data", async ({ page }) => {
  test.slow();
  await otevri(page, 9, "2026-12-29T10:00:00+01:00");
  await expect(page.locator("#cena")).toContainText("399 Kč jednou");
  await expect(page.locator("#dalsi")).toContainText("Test nanečisto online");
  await otevri(page, 9, "2027-01-10T10:00:00+01:00");
  await expect(page.locator("#cena")).toContainText(`${cenaPasu(new Date("2027-01-10T10:00:00+01:00"))} Kč jednou`);
  await expect(page.locator("#cena")).not.toContainText("Od 1. ledna");
  await expect(page.locator(".mmu")).not.toContainText("9. ledna");
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`pás úloh: ${reducedMotion === "reduce" ? "bez animací jde posunout prstem" : "jede sám, takže se ukáže každá úloha"}`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion });
    await page.setViewportSize({ width: 375, height: 1100 });
    await otevri(page, 9);
    const poloha = () => page.locator("#jizda > button").nth(1).evaluate((e) => e.getBoundingClientRect().left);
    const pred = await poloha();
    if (reducedMotion === "reduce") await page.locator("#pas").evaluate((e) => { e.scrollLeft = 200; });
    await expect.poll(async () => Math.abs((await poloha()) - pred)).toBeGreaterThan(20);
    if (reducedMotion === "reduce") expect(pred - (await poloha())).toBeCloseTo(200, -1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}
