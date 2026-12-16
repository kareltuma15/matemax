import { test, expect, type Page } from "@playwright/test";
import { examples, examples5 } from "../src/data/examples";
import type { DBExample } from "../src/types";

// Úlohy z 2. testu nanečisto (Karel 13. 12. 2026, scripts/build-test2-nanecisto.mjs): výsledky přepočítává generátor,
// tady se hlídá, že je karty v appce uznají a že rýsování jde opravdu sestrojit nástroji (bez odhadu od oka).

const ULOHY = [...examples, ...examples5].filter((e) => /^(P5_)?TN2_/.test(e.id));
const uloha = (text: string): DBExample => ULOHY.find((e) => e.zadani.includes(text))!;

test("24 úloh pro 9. třídu a 21 pro 5. třídu, všechny mezi testovými", () => {
  expect(ULOHY.filter((e) => e.trida !== 5)).toHaveLength(24);
  expect(ULOHY.filter((e) => e.trida === 5)).toHaveLength(21);
  for (const e of ULOHY) expect(e.dovednost, e.id).toBe("testove");
});

for (const trida of [9, 5]) {
  test(`${trida}. třída: karty uznají správnou odpověď a nepřetékají`, async ({ page }) => {
    test.setTimeout(180_000);
    for (const e of ULOHY.filter((x) => (x.trida === 5) === (trida === 5) && !x.konstrukce_scena)) {
      await page.goto(`/nahled?ids=${e.id}`);
      if (e.moznosti) {
        await page.locator("button").filter({ has: page.locator("span.rounded-full") }).nth(e.spravna!).click();
      } else if (e.podulohy) {
        for (const [i, p] of e.podulohy.entries()) await page.getByLabel(`Výsledek podúlohy ${i + 1}`).fill(p.odpoved);
        await page.getByRole("button", { name: "Zkontrolovat" }).click();
      } else if (e.tvrzeni) {
        for (const [i, t] of e.tvrzeni.entries()) await page.getByRole("button", { name: `Tvrzení ${i + 1}: ${t.pravda ? "ANO" : "NE"}` }).click();
        await page.getByRole("button", { name: "Zkontrolovat" }).click();
      } else if (e.prirazeni) {
        for (const [i, p] of e.prirazeni.polozky.entries()) await page.getByRole("button", { name: `Položka ${i + 1}: ${"ABCDEF"[p.spravna]}` }).click();
        await page.getByRole("button", { name: "Zkontrolovat" }).click();
      } else {
        const pole = page.getByPlaceholder("Tvoje odpověď"), zkontrolovat = page.getByRole("button", { name: "Zkontrolovat" });
        // co se napíše dřív, než se stránka oživí, karta nezná a tlačítko zůstane vypnuté → vyplnit znovu
        await expect(async () => {
          await pole.fill("");
          await pole.fill(e.odpoved.split(" ")[0].replace("°", ""));
          await expect(zkontrolovat).toBeEnabled({ timeout: 1_000 });
        }).toPass({ timeout: 20_000 });
        await zkontrolovat.click();
      }
      await expect(page.getByText(/Správně!|Správně ✓|✅ Správně|Výborně|Přesně|Skvěle|Super|Paráda/).first(), e.id).toBeVisible();
      await expect(page.locator(".katex-error"), e.id).toHaveCount(0);
      if (e.image) await expect.poll(() => page.locator(`img[src*="${(e.image as { url: string }).url}"]`).first().evaluate((x: HTMLImageElement) => x.naturalWidth), { message: e.id }).toBeGreaterThan(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), e.id).toBeLessThanOrEqual(0);
    }
  });
}

type Bod = [number, number];
/** Ovládání rýsovací karty: klepnutí v souřadnicích scény a volba nástroje. */
async function rysovani(page: Page, e: DBExample) {
  await page.goto(`/nahled?ids=${e.id}`);
  const svg = page.locator("svg[viewBox]").filter({ has: page.locator("circle, line") }).last();

  const tap = async ([x, y]: Bod) => {
    await svg.scrollIntoViewIfNeeded(); // po první kružnici přibude tlačítko a nákresna se posune
    const b = (await svg.boundingBox())!, s = b.width / e.konstrukce_scena!.width;
    await page.mouse.click(b.x + x * s, b.y + y * s);
  };
  const nastroj = (jmeno: RegExp) => page.getByRole("button", { name: jmeno }).first().click();
  const hotovo = async () => {
    await nastroj(/^📍 Označit bod/);
    for (const t of e.konstrukce_scena!.targets) await tap([t.x, t.y]);
    await page.getByRole("button", { name: /Zkontrolovat/ }).click();
    await expect(page.getByText("✅ Správně")).toBeVisible();
  };
  const bod = (jmeno: string): Bod => { const p = e.konstrukce_scena!.given.find((g) => g.t === "point" && g.label === jmeno) as { x: number; y: number }; return [p.x, p.y]; };
  return { tap, nastroj, hotovo, bod, cile: e.konstrukce_scena!.targets.map((t) => [t.x, t.y] as Bod) };
}

test("rýsování 9. třída: trojúhelník z výšky a těžnice", async ({ page }) => {
  const r = await rysovani(page, uloha("těžnice na stranu c měří 5 cm"));
  const A = r.bod("A"), B = r.bod("B"), S: Bod = [(A[0] + B[0]) / 2, A[1]], dy = Math.sqrt(120 ** 2 - ((B[0] - A[0]) / 2) ** 2);
  await r.nastroj(/⭕ 4 cm/); await r.tap(A); await r.tap(B);
  await r.nastroj(/Pravítko/); await r.tap([S[0], S[1] - dy]); await r.tap([S[0], S[1] + dy]);
  await r.nastroj(/⭕ 4 cm/); await r.tap(S);
  await r.nastroj(/Rovnoběžka/); await r.tap([20, A[1]]); await r.tap([S[0], S[1] - 120]);
  await r.nastroj(/⭕ 5 cm/); await r.tap(S);
  await r.hotovo();
});

test("rýsování 9. třída: kosočtverec z úhlopříčky a strany", async ({ page }) => {
  const r = await rysovani(page, uloha("úhlopříčkou kosočtverce"));
  await r.nastroj(/⭕ 5 cm/); await r.tap(r.bod("A")); await r.tap(r.bod("C"));
  await r.hotovo();
});

test("rýsování 5. třída: pravoúhlý trojúhelník, obě řešení", async ({ page }) => {
  const r = await rysovani(page, uloha("pravoúhlého trojúhelníku STU"));
  const S = r.bod("S"), T = r.bod("T");
  await r.nastroj(/Pravý úhel/); await r.tap([20, T[1] - 3]); await r.tap(S);
  await r.nastroj(/Pravítko/); await r.tap(S); await r.tap(T);
  await r.nastroj(/Pravý úhel/); await r.tap([(S[0] + T[0]) / 2, (S[1] + T[1]) / 2]); await r.tap(S);
  await r.hotovo();
});

test("rýsování 5. třída: stejně vzdálený bod a obdélník podle středu", async ({ page }) => {
  for (const text of ["stejnou vzdálenost jako bod T", "střed obdélníku TVWX"]) {
    const r = await rysovani(page, uloha(text));
    const S = r.bod("S"), T = r.bod("T");
    await r.nastroj(/Nabrat délku/); await r.tap(S); await r.tap(T); await r.tap(S);
    if (text.includes("obdélníku")) { await r.nastroj(/Pravítko/); await r.tap(T); await r.tap(S); await r.tap(r.cile[0]); await r.tap(S); }
    await r.hotovo();
  }
});
