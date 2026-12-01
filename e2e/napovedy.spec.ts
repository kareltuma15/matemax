import { test, expect, type Page } from "@playwright/test";
import { stupneNapovedy, krystalyPoNapovede, kartaPoNapovede, svitTex, rozdelProSvit, CISLO_DRUHU } from "../src/lib/napovedy";
import { createCard } from "../src/lib/sm2";
import { examples } from "../src/data/examples";
import zlomky from "../src/data/napovedy/zlomky.json";

/**
 * Nápověda po krocích (Karel schválil mockup i pravidla 1. 12. 2026): 4 stupně od „kam se dívat“ po řešení,
 * krystaly plné / polovina / nic, opakování dřív / za 2 dny / zítra, po 2. chybě jen další stupeň.
 */

const DEN = 86_400_000;
const ex = (kroky: number) => ({ tema: "zlomky", reseni_kroky: Array.from({ length: kroky }, (_, i) => `krok ${i + 1}`) });

test.describe("pravidla nápovědy (bez prohlížeče)", () => {
  test("počet stupňů podle délky postupu, poslední je vždy řešení", () => {
    expect(stupneNapovedy(ex(3)).map((s) => s.druh)).toEqual(["kam", "krok", "postup", "reseni"]);
    expect(stupneNapovedy(ex(2)).map((s) => s.druh)).toEqual(["kam", "krok", "reseni"]);
    expect(stupneNapovedy(ex(1)).map((s) => s.druh)).toEqual(["kam", "reseni"]);
    const s = stupneNapovedy(ex(4));
    // další stupeň neopakuje kroky, které žák už viděl
    expect(s[1].kroky).toEqual(["krok 1"]);
    expect(s[2].kroky).toEqual(["krok 2", "krok 3"]);
    expect(s[2].cisloOd).toBe(2);
    expect(s[2].dopocitej).toBe(true);
    expect(s[3].kroky).toEqual(["krok 4"]);
    expect(s[3].cisloOd).toBe(4);
    expect(s[3].vysledek).toBe(true);
    expect(stupneNapovedy(ex(1))[1].kroky).toEqual(["krok 1"]);
    expect(CISLO_DRUHU[s[3].druh]).toBe(4);
  });

  test("zápis úlohy: vlastní věta, rozsvícení, Zkus sám a vlastní kroky", () => {
    const s = stupneNapovedy(ex(1), { kam: "Podívej se na jmenovatele.", svit: ["\\frac{1}{3}"], zkus: { otazka: "?", moznosti: ["a", "b"], spravna: 0, ok: "ok", chyba: "ne" }, kroky: ["a", "b", "c"] });
    expect(s.map((x) => x.druh)).toEqual(["kam", "krok", "postup", "reseni"]);
    expect(s[0].bublina).toBe("Podívej se na jmenovatele.");
    expect(s[0].svit).toEqual(["\\frac{1}{3}"]);
    expect(s[1].zkus?.moznosti).toEqual(["a", "b"]);
  });

  test("krystaly: plné do 2. stupně, za 3. polovina, po řešení nic", () => {
    expect([0, 1, 2, 3, 4].map((st) => krystalyPoNapovede(5, st))).toEqual([5, 5, 5, 2, 0]);
  });

  test("opakování: 2. stupeň dřív, 3. za 2 dny, řešení zítra, chyba zítra", () => {
    const ted = Date.now();
    const zkusena = { ...createCard("X"), repetitions: 3, interval: 15, easeFactor: 2.5 };
    expect(kartaPoNapovede(zkusena, true, 0, ted).interval).toBeGreaterThan(kartaPoNapovede(zkusena, true, 2, ted).interval - 1);
    expect(kartaPoNapovede(zkusena, true, 2, ted).easeFactor).toBeLessThan(kartaPoNapovede(zkusena, true, 0, ted).easeFactor);
    const k3 = kartaPoNapovede(zkusena, true, 3, ted);
    expect(k3.interval).toBe(2);
    expect(Math.round((k3.nextReview - ted) / DEN)).toBe(2);
    expect(kartaPoNapovede(zkusena, true, 4, ted).interval).toBe(1);
    expect(kartaPoNapovede(zkusena, false, 0, ted).interval).toBe(1);
  });

  test("rozsvícení: ve vzorci podbarvení, v textu jen mimo $…$", () => {
    expect(svitTex("Vypočítej: $\\frac{1}{3} + \\frac{1}{4}$", ["\\frac{1}{3}"])).toBe("Vypočítej: $\\colorbox{#FFE7B8}{\\(\\displaystyle \\frac{1}{3}\\)} + \\frac{1}{4}$");
    expect(svitTex("\\frac{1}{2}", [])).toBe("\\frac{1}{2}");
    expect(rozdelProSvit("Ve třídě je 20 dětí a 5 z nich", ["20 dětí"])).toEqual([["Ve třídě je ", false], ["20 dětí", true], [" a 5 z nich", false]]);
    expect(rozdelProSvit("Kolik je $20 dětí$?", ["20 dětí"])).toEqual([["Kolik je $20 dětí$?", false]]);
  });

  test("zlomky: nápověda u všech úloh tématu, Zkus sám má správnou možnost", () => {
    const z = zlomky as Record<string, { kam: string; zkus?: { moznosti: string[]; spravna: number } }>;
    const ids = examples.filter((e) => e.tema === "zlomky").map((e) => e.id);
    expect(ids.filter((id) => !z[id])).toEqual([]);
    for (const [id, n] of Object.entries(z)) {
      expect(n.kam.length, id).toBeGreaterThan(15);
      if (n.zkus) expect(n.zkus.spravna, id).toBeGreaterThanOrEqual(0);
    }
  });
});

async function bezPreteceni(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `přetékání při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}

test("karta s psanou odpovědí: 4 stupně po klepnutí, rozsvícený vzorec, Zkus sám, řešení; mobil bez přetékání", async ({ page }) => {
  await page.goto("/nahled?ids=ZLO_004");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await expect(tl).toContainText("Nápověda");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("společný jmenovatel");
  await expect(page.locator(".katex .colorbox").first()).toBeVisible();
  await tl.click();
  await expect(page.getByTestId("napoveda-zkus")).toBeVisible();
  await page.getByTestId("napoveda-zkus").getByRole("button").filter({ hasText: "10" }).click();
  await expect(page.getByTestId("napoveda-zkus")).toContainText("Ano");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-3")).toContainText("dopočítej sám");
  await expect(tl).toContainText("Ukaž řešení");
  await tl.click();
  await expect(page.getByTestId("napoveda-vysledek")).toBeVisible();
  await expect(page.getByTestId("napoveda-tlacitko")).toHaveCount(0);
  await bezPreteceni(page);
});

test("po 1. chybě tlačítko zabliká, po 2. chybě se otevře jen další stupeň a jde to zkusit znovu", async ({ page }) => {
  await page.goto("/nahled?ids=ZLO_004");
  const vstup = page.getByLabel("Tvoje odpověď");
  await expect(vstup).toBeVisible({ timeout: 30_000 });
  await vstup.fill("1/7");
  await page.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(page.getByTestId("napoveda-tlacitko")).toHaveClass(/napoveda-vyzva/);
  await page.getByRole("button", { name: "Zkusit znovu" }).click();
  await vstup.fill("2/7");
  await page.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(page.getByTestId("napoveda-stupen-1")).toBeVisible();
  await expect(page.getByTestId("napoveda-stupen-2")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Zkusit znovu" })).toBeVisible();
  await page.getByRole("button", { name: "Zkusit znovu" }).click();
  await vstup.fill("7/12");
  await page.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(page.getByText("Správně!")).toBeVisible();
});

test("výběr z možností A–E: nápověda až po řešení s písmenem", async ({ page }) => {
  await page.goto("/nahled?ids=G05_04");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  for (let i = 0; i < 4; i++) await tl.click();
  await expect(page.getByTestId("napoveda-vysledek")).toContainText("B)");
  await bezPreteceni(page);
});
