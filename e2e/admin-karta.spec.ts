import { test, expect, type BrowserContext } from "@playwright/test";
import { dalsiKrok, vetaZaka } from "../src/lib/admin2/dalsi-krok";
import { demoData } from "../src/lib/admin2/demo";

// Druhé kolo adminu (Karel 30. 12. 2026): karta žáka je jedna stránka, tlačítko se řídí situací, zbytek se rozbalí na místě.
const prihlas = (c: BrowserContext) => c.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
const zaci = demoData().zaci.filter((z) => !z._testovaci && !z._admin);
const pas = zaci.find((z) => z.premium === "pas" && z.dny_celkem > 0)!;
const bezStartu = zaci.find((z) => !z.diagnostika && !z.dny_celkem && z.premium === "zdarma")!;

test("další krok podle situace, cena Pasu podle data", () => {
  const z = { premium: "zdarma" as const, diagnostika: "2026-12-01", dny_celkem: 5 };
  expect(dalsiKrok({ ...z, diagnostika: null, dny_celkem: 0 }, "novy", false)?.sablona).toBe("nezacal");
  expect(dalsiKrok(z, "usina", true)?.sablona).toBe("styska");
  expect(dalsiKrok({ ...z, premium: "pas" }, "aktivni", true)?.popisek).toBe("Poděkovat za Pas");
  expect(dalsiKrok(z, "aktivni", false)).toBeNull();
  expect(dalsiKrok(z, "aktivni", true, new Date("2026-12-31T12:00:00Z"))?.text).toContain("399 Kč");
  expect(dalsiKrok(z, "aktivni", true, new Date("2027-01-09T12:00:00Z"))?.text).toContain("299 Kč");
  expect(dalsiKrok(z, "aktivni", true, new Date("2027-04-20T12:00:00Z"))).toBeNull();
});

test("věta o žákovi", () => {
  const z = { registrace: "2026-12-24T10:00:00Z", diagnostika: null, dny_celkem: 0, dny_7: 0, posledni_aktivita: null, premium: "zdarma" as const };
  expect(vetaZaka(z, null, "2026-12-30")).toBe("Účet 6 dní starý, zatím bez diagnostiky i tréninku.");
  expect(vetaZaka({ ...z, dny_celkem: 3, posledni_aktivita: "2026-12-20", premium: "stripe" }, "Úhly", "2026-12-30")).toBe("Platí, ale 10 dní bez tréninku. Nejslabší téma: úhly.");
  expect(vetaZaka({ ...z, dny_celkem: 9, dny_7: 5, posledni_aktivita: "2026-12-29" }, null, "2026-12-30")).toBe("Trénuje skoro denně, 5 dní za poslední týden.");
});

test("karta s Pasem: pruh Premium, kalendář, odhad, témata; řádek se rozbalí na místě bez skoku", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`/admin/novy/zaci/${pas.id}`);
  await expect(page.getByTestId("a2-pruh-premium")).toContainText("Pas do přijímaček", { timeout: 30_000 });
  await expect(page.getByTestId("a2-kalendar").locator(".a2-kal i")).toHaveCount(28);
  await expect(page.getByTestId("a2-odhad")).toContainText("orientačně");
  await expect(page.getByTestId("a2-temata-zaka").locator(".a2-tema").first()).toBeVisible();
  const rada = page.getByTestId("a2-rada-zpravy");
  await rada.locator("a").first().click();
  await expect(page.getByTestId("a2-zpravy-zaka")).toBeVisible({ timeout: 30_000 });
  await expect(rada).toBeInViewport();
  await rada.locator("a").first().click();
  await expect(page.getByTestId("a2-zpravy-zaka")).toHaveCount(0);
});

test("kdo nezačal: místo grafů cesta v appce, tlačítko otevře připravenou připomínku a v demu nic neposílá", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.goto(`/admin/novy/zaci/${bezStartu.id}`);
  await expect(page.getByTestId("a2-kam-dosel")).toContainText("Čeká:", { timeout: 30_000 });
  await expect(page.getByTestId("a2-kalendar")).toHaveCount(0);
  await page.getByTestId("a2-dalsi-krok").click();
  await expect(page.locator("#karta-sablona")).toHaveValue("nezacal");
  await page.getByRole("dialog").locator("button[type=submit]").click();
  await expect(page.getByTestId("a2-toast")).toContainText("nic nezapisuje");
});
