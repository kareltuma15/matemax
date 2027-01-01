import { test, expect, type BrowserContext } from "@playwright/test";
import { chybaTerminu, posledniZacatek, prahaNaIso, type NovyTermin } from "../src/lib/admin2/testy-termin";
import { hodnoceniDo } from "../src/lib/online-test-papir";

// Druhé kolo adminu (Karel 30. 12. 2026): online test 9. 1. jde založit s oknem od–do pro obě třídy najednou.
const prihlas = (c: BrowserContext) => c.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
const T: NovyTermin = { tridy: [5, 9], den: "2027-01-09", od: "10:00", do: "20:00", cena: 199 };

test("nový termín: pražský čas, poslední začátek a kontroly", () => {
  expect(prahaNaIso("2027-01-09", "10:00")).toBe("2027-01-09T09:00:00.000Z");
  expect(prahaNaIso("2027-04-03", "10:00")).toBe("2027-04-03T08:00:00.000Z"); // letní čas
  expect(posledniZacatek("20:00")).toBe("18:35");
  expect(chybaTerminu(T, "2026-12-30")).toBeNull();
  expect(chybaTerminu({ ...T, od: "18:36" }, "2026-12-30")).toContain("85 minut");
  expect(chybaTerminu({ ...T, od: "18:35" }, "2026-12-30")).toBeNull();
  expect(chybaTerminu({ ...T, den: "2026-12-12" }, "2026-12-30")).toContain("proběhl");
  expect(chybaTerminu({ ...T, tridy: [] }, "2026-12-30")).toContain("třídu");
  expect(chybaTerminu({ ...T, cena: NaN }, "2026-12-30")).toContain("cenu");
});

test("hodnocení slibujeme do pondělí po testu", () => {
  expect(hodnoceniDo("2027-01-09T19:00:00Z")).toBe("pondělí 11. 1.");
  expect(hodnoceniDo("2026-12-12T19:00:00Z")).toBe("pondělí 14. 12.");
  expect(hodnoceniDo("2027-01-11T19:00:00Z")).toBe("pondělí 18. 1.");
});

test("Testy: formulář hlídá krátké okno, ukázání na webu se ptá, starý odkaz přesměruje", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.goto("/admin/testy");
  await expect(page).toHaveURL(/\/admin\/novy\/testy/, { timeout: 30_000 });
  const o = page.getByTestId("a2-test-okno");
  // Při souběhu testů může klik přijít dřív, než se tlačítko oživí: zkusit znovu, dokud se okno neotevře
  await expect(async () => { if (!(await o.isVisible())) await page.getByTestId("a2-test-novy").click(); await expect(o).toBeVisible({ timeout: 3_000 }); }).toPass({ timeout: 30_000 });
  await expect(o.getByTestId("a2-test-cena")).toHaveValue("199");
  await expect(o.getByTestId("a2-test-souhrn")).toContainText("18:35");
  await o.getByTestId("a2-test-do").fill("11:00");
  await o.getByTestId("a2-test-zalozit").click();
  await expect(o.getByRole("alert")).toContainText("85 minut");
  await o.getByTestId("a2-test-do").fill("20:00");
  await o.getByTestId("a2-test-zalozit").click();
  await expect(page.getByTestId("a2-toast")).toContainText("Ukázka");
  await expect(o).toHaveCount(0);
  await page.getByTestId("a2-test-web").first().click();
  await expect(page.getByTestId("a2-test-potvrzeni")).toContainText("zaplatit");
  await page.getByRole("button", { name: "Zpět", exact: true }).click();
  await expect(page.getByTestId("a2-test-potvrzeni")).toHaveCount(0);
});

test("Generálka: otevřená ukáže odkaz a obě třídy, konec jde změnit, minulý den odmítne", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.goto("/admin/novy/testy");
  const g = page.getByTestId("a2-zkouska");
  await expect(g).toContainText("otevřená", { timeout: 30_000 });
  await expect(g.getByTestId("a2-zkouska-odkaz")).toContainText("/testy-nanecisto?zkouska=1");
  await expect(g.getByTestId("a2-zkouska-trida")).toHaveCount(2);
  // Zkouška se nemíchá mezi ostré termíny a nejde pustit na web
  await expect(page.getByTestId("a2-test")).toHaveCount(2);
  await expect(async () => {
    if (!(await g.getByTestId("a2-zkouska-den").isVisible())) await g.getByTestId("a2-zkouska-zmenit").click();
    await g.getByTestId("a2-zkouska-den").fill("2026-01-01");
    await g.getByTestId("a2-zkouska-otevrit").click();
    await expect(g.getByRole("alert")).toContainText("nestihne", { timeout: 3_000 });
  }).toPass({ timeout: 30_000 });
  await g.getByTestId("a2-zkouska-den").fill(new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10));
  await g.getByTestId("a2-zkouska-otevrit").click();
  await expect(page.getByTestId("a2-toast")).toContainText("Ukázka");
});

test("Detail termínu: stavy archů a režim sdílení bez jmen a e-mailů", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  const url = "/admin/novy/testy/00000000-0000-4000-8000-00000000d009";
  await page.goto(url);
  await expect(page.getByTestId("a2-test-prihlaska")).toHaveCount(4, { timeout: 30_000 });
  const obsah = page.getByRole("main");
  await expect(obsah).toContainText("Strany archu 3 z 4");
  await expect(obsah).toContainText("Čeká na odeslání do Vyhodnocení, další pokus");
  await expect(obsah.getByRole("button", { name: "Poslat hned" })).toHaveCount(1);
  await expect(obsah).toContainText("rodic.tomas@example.cz");
  await context.addCookies([{ name: "admin_sdileni", value: "1", domain: "localhost", path: "/" }]);
  await page.reload();
  await expect(obsah).toContainText("Dítě 1");
  await expect(obsah).not.toContainText("@example.cz");
  await expect(obsah).not.toContainText("Tomáš");
});

test("Testy se vejdou na 320 i 375 px", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 780 });
    for (const cesta of ["/admin/novy/testy", "/admin/novy/testy/00000000-0000-4000-8000-00000000d009"]) {
      await page.goto(cesta);
      await expect(page.getByTestId("admin2")).toBeVisible({ timeout: 30_000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${cesta} ${w}`).toBeLessThanOrEqual(w + 1);
    }
  }
});
