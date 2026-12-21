import { test, expect, type Page } from "@playwright/test";
import { stupneNapovedy, krystalyPoNapovede, kartaPoNapovede, svitTex, rozdelProSvit, CISLO_DRUHU } from "../src/lib/napovedy";
import { createCard } from "../src/lib/sm2";
import { examples, examples5 } from "../src/data/examples";
import { kamAutomaticky } from "../src/lib/napovedy-auto";
import zlomky from "../src/data/napovedy/zlomky.json";
import geometrie from "../src/data/napovedy/geometrie.json";
import uhly from "../src/data/napovedy/uhly.json";
import rovnice from "../src/data/napovedy/rovnice.json";
import vyrazy from "../src/data/napovedy/vyrazy.json";
import slovni from "../src/data/napovedy/slovni_ulohy.json";
import grafy from "../src/data/napovedy/grafy_logika.json";
import pocitani5 from "../src/data/napovedy/p5_pocitani.json";
import jednotky5 from "../src/data/napovedy/p5_jednotky.json";
import databaze5 from "../src/data/databaze-5.json";
import { spatneRovnosti } from "../scripts/lib/pocty-5.mjs";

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
    // próza se podbarví značkami, ne LaTeXem (jinak žák uvidí červený kód)
    expect(svitTex("Který z výrazů má hodnotu 36?", ["hodnotu 36"])).toBe("Který z výrazů má \uE000hodnotu 36\uE001?");
    expect(svitTex("Zbylo $\\frac{1}{3}$ ze zbytku.", ["ze zbytku"])).toBe("Zbylo $\\frac{1}{3}$ \uE000ze zbytku\uE001.");
    expect(rozdelProSvit("Ve třídě je 20 dětí a 5 z nich", ["20 dětí"])).toEqual([["Ve třídě je ", false], ["20 dětí", true], [" a 5 z nich", false]]);
    expect(rozdelProSvit("Kolik je $20 dětí$?", ["20 dětí"])).toEqual([["Kolik je $20 dětí$?", false]]);
  });

  test("geometrie: nápověda u všech úloh, všechny 4 stupně, Pythagoras jen tam, kde v úloze je (podnět Karla 3. 12.)", () => {
    const z = geometrie as Record<string, { kam: string; kroky?: string[]; zkus?: { moznosti: string[]; spravna: number } }>;
    const ulohy = examples.filter((e) => e.tema === "geometrie");
    expect(ulohy.filter((e) => !z[e.id]).map((e) => e.id)).toEqual([]);
    for (const e of ulohy) {
      const n = z[e.id];
      expect(n.kam.length, e.id).toBeGreaterThan(15);
      if (n.zkus) expect(n.zkus.spravna, e.id).toBeGreaterThanOrEqual(0);
      expect(stupneNapovedy(e, n as never).map((s) => s.druh), e.id).toEqual(["kam", "krok", "postup", "reseni"]);
      // lichoběžník, obdélník… bez pravého trojúhelníku: první stupeň nesmí radit Pythagorovu větu, kterou postup nepoužije
      const postup = (n.kroky ?? e.reseni_kroky).join(" ");
      if (/Pythagor/i.test(n.kam)) expect(postup, e.id).toMatch(/Pythagor|²|√|přepon|pravoúhl/);
    }
    const lich = stupneNapovedy(ulohy.find((e) => e.id === "GEOB1_04")!, z.GEOB1_04 as never);
    expect(lich[0].bublina).toContain("základny");
    expect(lich[0].bublina).not.toMatch(/Pythagor/);
  });

  test("úhly: nápověda u všech úloh, všechny 4 stupně, Zkus sám s jiným výsledkem než úloha (plán 4. 12.)", () => {
    const z = uhly as Record<string, { kam: string; svit?: string[]; kroky?: string[]; zkus?: { moznosti: string[]; spravna: number } }>;
    const ulohy = examples.filter((e) => e.tema === "uhly");
    expect(ulohy.length).toBeGreaterThan(100);
    expect(ulohy.filter((e) => !z[e.id]).map((e) => e.id)).toEqual([]);
    for (const e of ulohy) {
      const n = z[e.id];
      expect(n.kam.length, e.id).toBeGreaterThan(15);
      for (const s of n.svit ?? []) expect(e.zadani, e.id).toContain(s);
      if (n.zkus) {
        expect(n.zkus.spravna, e.id).toBeGreaterThanOrEqual(0);
        expect(n.zkus.moznosti[n.zkus.spravna].replace(/\s+/g, ""), e.id).not.toBe(String(e.odpoved).replace(/\s+/g, ""));
      }
      expect(stupneNapovedy(e, n as never).map((s) => s.druh), e.id).toEqual(["kam", "krok", "postup", "reseni"]);
    }
  });

  test("rovnice: nápověda u všech úloh, všechny 4 stupně, Zkus sám s jiným výsledkem než úloha (plán 4. 12.)", () => {
    const z = rovnice as Record<string, { kam: string; svit?: string[]; kroky?: string[]; zkus?: { moznosti: string[]; spravna: number } }>;
    const ulohy = examples.filter((e) => e.tema === "rovnice");
    expect(ulohy.length).toBeGreaterThan(100);
    expect(ulohy.filter((e) => !z[e.id]).map((e) => e.id)).toEqual([]);
    for (const e of ulohy) {
      const n = z[e.id];
      expect(n.kam.length, e.id).toBeGreaterThan(15);
      for (const s of n.svit ?? []) expect(e.zadani, e.id).toContain(s);
      expect(n.zkus, e.id).toBeTruthy();
      expect(n.zkus!.spravna, e.id).toBeGreaterThanOrEqual(0);
      expect(n.zkus!.moznosti[n.zkus!.spravna].replace(/\s+/g, ""), e.id).not.toBe(String(e.odpoved).replace(/\s+/g, ""));
      expect(stupneNapovedy(e, n as never).map((s) => s.druh), e.id).toEqual(["kam", "krok", "postup", "reseni"]);
    }
  });

  test("výrazy: nápověda u všech úloh, všechny 4 stupně, Zkus sám s jiným výsledkem než úloha (9. 12.)", () => {
    const z = vyrazy as Record<string, { kam: string; svit?: string[]; kroky?: string[]; zkus?: { moznosti: string[]; spravna: number } }>;
    const ulohy = examples.filter((e) => e.tema === "vyrazy");
    expect(ulohy.length).toBeGreaterThan(150);
    expect(ulohy.filter((e) => !z[e.id]).map((e) => e.id)).toEqual([]);
    for (const e of ulohy) {
      const n = z[e.id];
      expect(n.kam.length, e.id).toBeGreaterThan(15);
      for (const s of n.svit ?? []) expect(e.zadani, e.id).toContain(s);
      expect(n.zkus, e.id).toBeTruthy();
      expect(n.zkus!.spravna, e.id).toBeGreaterThanOrEqual(0);
      expect(n.zkus!.moznosti[n.zkus!.spravna].replace(/s+/g, ""), e.id).not.toBe(String(e.odpoved).replace(/s+/g, ""));
      expect(stupneNapovedy(e, n as never).map((s) => s.druh), e.id).toEqual(["kam", "krok", "postup", "reseni"]);
    }
  });

  test("slovní úlohy: nápověda u všech úloh, všechny 4 stupně, rozsvícení nechytí kus jiného čísla (9. 12.)", () => {
    const z = slovni as Record<string, { kam: string; svit?: string[]; kroky?: string[]; zkus?: { moznosti: string[]; spravna: number } }>;
    const ulohy = examples.filter((e) => e.tema === "slovni_ulohy");
    expect(ulohy.length).toBeGreaterThan(250);
    expect(ulohy.filter((e) => !z[e.id]).map((e) => e.id)).toEqual([]);
    for (const e of ulohy) {
      const n = z[e.id];
      expect(n.kam.length, e.id).toBeGreaterThan(15);
      for (const s of n.svit ?? []) {
        expect(e.zadani, e.id).toContain(s);
        for (let i = e.zadani.indexOf(s); i >= 0; i = e.zadani.indexOf(s, i + 1)) {
          if (/^\d/.test(s)) expect(e.zadani[i - 1] ?? "", `${e.id}: ${s}`).not.toMatch(/[\d,]/);
          if (/\d$/.test(s)) expect(e.zadani[i + s.length] ?? "", `${e.id}: ${s}`).not.toMatch(/\d/);
        }
      }
      expect(n.zkus, e.id).toBeTruthy();
      expect(n.zkus!.spravna, e.id).toBeGreaterThanOrEqual(0);
      expect(n.zkus!.moznosti[n.zkus!.spravna].replace(/\s+/g, ""), e.id).not.toBe(String(e.odpoved).replace(/\s+/g, ""));
      expect(stupneNapovedy(e, n as never).map((s) => s.druh), e.id).toEqual(["kam", "krok", "postup", "reseni"]);
    }
  });

  test("grafy a logika: nápověda u všech úloh, všechny 4 stupně, rozsvícení nechytí kus jiného čísla (9. 12.)", () => {
    const z = grafy as Record<string, { kam: string; svit?: string[]; kroky?: string[]; zkus?: { moznosti: string[]; spravna: number } }>;
    const ulohy = examples.filter((e) => e.tema === "grafy_logika");
    expect(ulohy.length).toBeGreaterThan(120);
    expect(ulohy.filter((e) => !z[e.id]).map((e) => e.id)).toEqual([]);
    for (const e of ulohy) {
      const n = z[e.id];
      expect(n.kam.length, e.id).toBeGreaterThan(15);
      for (const s of n.svit ?? []) {
        expect(e.zadani, e.id).toContain(s);
        const i = e.zadani.indexOf(s);
        if (/^\d/.test(s)) expect(e.zadani[i - 1] ?? "", `${e.id}: ${s}`).not.toMatch(/[\d,]/);
        if (/\d$/.test(s)) expect(e.zadani[i + s.length] ?? "", `${e.id}: ${s}`).not.toMatch(/\d/);
      }
      expect(n.zkus, e.id).toBeTruthy();
      expect(n.zkus!.spravna, e.id).toBeGreaterThanOrEqual(0);
      expect(n.zkus!.moznosti[n.zkus!.spravna].replace(/\s+/g, ""), e.id).not.toBe(String(e.odpoved).replace(/\s+/g, ""));
      expect(stupneNapovedy(e, n as never).map((s) => s.druh), e.id).toEqual(["kam", "krok", "postup", "reseni"]);
    }
  });

  // Okruhy 5. třídy s ručními nápovědami (další okruh = další řádek)
  for (const [tema, data, aspon] of [["p5_pocitani", pocitani5, 140], ["p5_jednotky", jednotky5, 70]] as const) {
    test(`5. třída ${tema}: nápověda u všech úloh, všechny 4 stupně, každá rovnost platí (14. 12.)`, () => {
      const z = data as Record<string, { kam: string; svit?: string[]; kroky?: string[]; zkus?: { otazka: string; moznosti: string[]; spravna: number; ok: string; chyba: string } }>;
      const ulohy = (databaze5 as { examples: { id: string; tema: string; zadani: string; odpoved: string; reseni_kroky: string[] }[] }).examples.filter((e) => e.tema === tema);
      expect(ulohy.length).toBeGreaterThan(aspon);
      expect(ulohy.filter((e) => !z[e.id]).map((e) => e.id)).toEqual([]);
      for (const e of ulohy) {
        const n = z[e.id];
        expect(n.kam.length, e.id).toBeGreaterThan(15);
        for (const s of n.svit ?? []) {
          expect(e.zadani, e.id).toContain(s);
          const i = e.zadani.indexOf(s);
          if (/^\d/.test(s)) expect(e.zadani[i - 1] ?? "", `${e.id}: ${s}`).not.toMatch(/\d/);
          if (/\d$/.test(s)) expect(e.zadani[i + s.length] ?? "", `${e.id}: ${s}`).not.toMatch(/\d/);
        }
        expect(n.zkus, e.id).toBeTruthy();
        expect(n.zkus!.spravna, e.id).toBeGreaterThanOrEqual(0);
        expect(n.zkus!.moznosti[n.zkus!.spravna].replace(/\s+/g, ""), e.id).not.toBe(String(e.odpoved).replace(/\s+/g, ""));
        expect(stupneNapovedy(e as never, n as never).map((s) => s.druh), e.id).toEqual(["kam", "krok", "postup", "reseni"]);
        for (const t of [n.kam, n.zkus!.ok, n.zkus!.chyba, ...(n.kroky ?? e.reseni_kroky)]) expect(spatneRovnosti(t).vadne, `${e.id}: ${t}`).toEqual([]);
      }
    });
  }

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
    // vzorec se nové šířce přizpůsobí až v dalším snímku (FitMath), proto se měří opakovaně
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: `přetékání při ${w} px` }).toBeLessThanOrEqual(w + 1);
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

test("geometrie: lichoběžník radí základny a výšku, rozsvítí údaje v zadání, Zkus sám a 4 stupně; mobil bez přetékání", async ({ page }) => {
  await page.goto("/nahled?ids=GEOB1_04");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("základny");
  await expect(page.getByTestId("napoveda-stupen-1")).not.toContainText("Pythagor");
  await expect(page.locator("mark.napoveda-svit").first()).toContainText("základny 12 cm a 8 cm");
  await tl.click();
  await expect(page.getByTestId("napoveda-zkus")).toBeVisible();
  await page.getByTestId("napoveda-zkus").getByRole("button").filter({ hasText: /^32/ }).click();
  await expect(page.getByTestId("napoveda-zkus")).toContainText("Ano");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-3")).toContainText("dopočítej sám");
  await tl.click();
  await expect(page.getByTestId("napoveda-vysledek")).toBeVisible();
  await bezPreteceni(page);
});

test("úhly: vedlejší úhel radí 180°, rozsvítí oba úhly, Zkus sám a 4 stupně; mobil bez přetékání", async ({ page }) => {
  await page.goto("/nahled?ids=UHL_L1_06");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("dohromady");
  await expect(page.getByTestId("napoveda-stupen-1")).not.toContainText("125");
  await expect(page.locator("mark.napoveda-svit").first()).toContainText("úhel 55°");
  await tl.click();
  await expect(page.getByTestId("napoveda-zkus")).toBeVisible();
  await page.getByTestId("napoveda-zkus").getByRole("button").filter({ hasText: /^132/ }).click();
  await expect(page.getByTestId("napoveda-zkus")).toContainText("Ano");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-3")).toContainText("dopočítej sám");
  await tl.click();
  await expect(page.getByTestId("napoveda-vysledek")).toBeVisible();
  await bezPreteceni(page);
});

test("rovnice: x na obou stranách radí převést členy, rozsvítí obě strany, Zkus sám a 4 stupně; mobil bez přetékání", async ({ page }) => {
  await page.goto("/nahled?ids=ROV_016");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("obou stranách");
  await expect(page.locator("mark.napoveda-svit")).toHaveCount(2);
  await tl.click();
  await expect(page.getByTestId("napoveda-zkus")).toBeVisible();
  await page.getByTestId("napoveda-zkus").getByRole("button").filter({ hasText: /^5$/ }).click();
  await expect(page.getByTestId("napoveda-zkus")).toContainText("Ano");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-3")).toContainText("dopočítej sám");
  await tl.click();
  await expect(page.getByTestId("napoveda-vysledek")).toBeVisible();
  await bezPreteceni(page);
});

test("výrazy: dosazení záporného čísla radí závorku, rozsvítí výraz, Zkus sám a 4 stupně; mobil bez přetékání", async ({ page }) => {
  await page.goto("/nahled?ids=SES_VYR_11");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("do závorky");
  await expect(page.locator(".katex .colorbox").first()).toBeVisible();
  await tl.click();
  await expect(page.getByTestId("napoveda-zkus")).toBeVisible();
  await page.getByTestId("napoveda-zkus").getByRole("button").filter({ hasText: /^55$/ }).click();
  await expect(page.getByTestId("napoveda-zkus")).toContainText("Ano");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-3")).toContainText("dopočítej sám");
  await tl.click();
  await expect(page.getByTestId("napoveda-vysledek")).toBeVisible();
  await bezPreteceni(page);
});

test("slovní úlohy: cena po slevě radí hledat 100 %, rozsvítí údaje v textu, Zkus sám a 4 stupně; mobil bez přetékání", async ({ page }) => {
  await page.goto("/nahled?ids=PRO_019");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("100 %");
  await expect(page.locator("mark.napoveda-svit")).toHaveCount(2);
  await tl.click();
  await expect(page.getByTestId("napoveda-zkus")).toBeVisible();
  await page.getByTestId("napoveda-zkus").getByRole("button").filter({ hasText: /^600 Kč$/ }).click();
  await expect(page.getByTestId("napoveda-zkus")).toContainText("Ano");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-3")).toContainText("dopočítej sám");
  await tl.click();
  await expect(page.getByTestId("napoveda-vysledek")).toBeVisible();
  await bezPreteceni(page);
});

test("grafy a logika: posloupnost radí sledovat rozdíly, rozsvítí řadu, Zkus sám a 4 stupně; mobil bez přetékání", async ({ page }) => {
  await page.goto("/nahled?ids=CIS_014");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("rozdíly");
  await expect(page.locator("mark.napoveda-svit")).toHaveCount(1);
  await tl.click();
  await expect(page.getByTestId("napoveda-zkus")).toBeVisible();
  await page.getByTestId("napoveda-zkus").getByRole("button").filter({ hasText: /^16$/ }).click();
  await expect(page.getByTestId("napoveda-zkus")).toContainText("Ano");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-3")).toContainText("dopočítej sám");
  await tl.click();
  await expect(page.getByTestId("napoveda-vysledek")).toBeVisible();
  await bezPreteceni(page);
});

test("textové zadání se zvýrazní, místo aby ukázalo kód vzorce (5. i 9. třída, 14. 12.)", async ({ page }) => {
  for (const id of ["P5_POC_27", "ZLO_L1_S1", "t04_09", "SES_ZLO_18"]) {
    await page.goto(`/nahled?ids=${id}`);
    const tl = page.getByTestId("napoveda-tlacitko");
    await expect(tl).toBeVisible({ timeout: 30_000 });
    await tl.click();
    await expect(page.locator("mark.napoveda-svit").first(), id).toBeVisible();
    await expect(page.locator(".katex-error"), id).toHaveCount(0);
    expect(await page.locator("main, body").first().innerText(), id).not.toContain("colorbox");
  }
});

// pořadí operací má od 16. 12. nápovědu s plátnem (e2e/platno.spec.ts), textová zůstává u ostatních úloh tématu
test("5. třída Počítání: doplnění čísla po krocích, číselná osa; mobil bez přetékání", async ({ page }) => {
  await page.goto("/nahled?ids=P5_POC_25");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("Nejdřív spočítej pravou stranu");
  await expect(page.locator(".katex .colorbox").first()).toBeVisible();
  await tl.click();
  await expect(page.getByTestId("napoveda-zkus")).toBeVisible();
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-3")).toContainText("dopočítej sám");
  await bezPreteceni(page);
  await page.goto("/nahled?ids=P5_POC_59");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("jeden dílek");
  await bezPreteceni(page);
});

test("5. třída Jednotky: Zkus sám a postup bez posledního kroku; nejmenší telefon bez přetékání", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ["P5_JED_14", "P5_JED_01"]) {
    await page.goto(`/nahled?ids=${id}`);
    const tl = page.getByTestId("napoveda-tlacitko");
    await expect(tl).toBeVisible({ timeout: 30_000 });
    await tl.click();
    await tl.click();
    await expect(page.getByTestId("napoveda-zkus")).toBeVisible();
    await tl.click();
    await expect(page.getByTestId("napoveda-stupen-3")).toContainText("dopočítej sám");
    await bezPreteceni(page);
  }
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

test.describe("automatický 1. stupeň (úlohy bez ručního zápisu, Karel 2. 12. 2026)", () => {
  test("lichoběžník dostane vzorec lichoběžníku, ne Pythagorovu větu; údaje ze zadání se vypíšou a rozsvítí", () => {
    const k = kamAutomaticky({ zadani: "Lichoběžník má základny 10 cm a 4 cm a výšku 5 cm. Jaký je jeho obsah?", tema: "geometrie" });
    expect(k.klic).toBe("lichobeznik-obsah");
    expect(k.text).toContain("(a + c) · v : 2");
    expect(k.text).not.toContain("Pythagor");
    expect(k.text).toContain("10 cm, 4 cm, 5 cm");
    expect(k.svit).toEqual(expect.arrayContaining(["10 cm", "obsah"]));
  });

  test("páťák nedostane pojmy z 9. třídy, „kolik“ ani „kolem“ nejsou kolo, úhly dostanou správné pravidlo", () => {
    expect(kamAutomaticky({ zadani: "Narýsuj pravoúhlý trojúhelník s odvěsnami 3 cm a 4 cm.", tema: "p5_rysovani" }).text).not.toContain("Pythagor");
    expect(kamAutomaticky({ zadani: "Kolik metrů plotu je kolem zahrady 20 m × 15 m?", tema: "p5_obsah" }).klic).toBe("obvod");
    expect(kamAutomaticky({ zadani: "Přímky p a q se protínají. Jeden z úhlů je 75°. Jak velký je jeho vrcholový úhel?", tema: "uhly" }).klic).toBe("vrcholove");
    expect(kamAutomaticky({ zadani: "Pravidelný šestiúhelník má stranu 5 cm. Obvod?", tema: "geometrie" }).klic).not.toBe("mnohouhelnik");
  });

  test("bez poznaného pojmu zůstane obecná věta s údaji, nikdy rada k jinému tématu", () => {
    const k = kamAutomaticky({ zadani: "Petr má 12 kuliček a Eva 5 kuliček. Kolik jich mají dohromady?", tema: "p5_slovni" });
    expect(k.text).toMatch(/Co znáš|Přečti/);
    expect(stupneNapovedy({ tema: "geometrie", reseni_kroky: ["a", "b"], zadani: "Lichoběžník má základny 8 cm a 6 cm a výšku 4 cm. Obsah?" })[0].bublina).toContain("lichoběžník");
  });

  test("všechny úlohy bez ručního zápisu: 1. stupeň nikdy neobsahuje výsledek úlohy", () => {
    for (const e of [...examples, ...examples5]) {
      if (e.tema === "zlomky") continue;
      const k = kamAutomaticky(e);
      const o = String(e.odpoved).trim();
      // čísla, která jsou součástí pravidel (100 %, 180°, 360°, 1 000 g…), nejsou prozrazený výsledek
      if (["4", "9", "16", "25", "36", "49", "64", "81", "10", "60", "90", "100", "180", "360", "1000"].includes(o.replace(/\D+$/, "").trim())) continue;
      // celé číslo, ne jeho část (80° je uvnitř 180°)
      const cislo = o.split(" ")[0].replace(/°$/, "");
      if (/^\d{2,}([,.]\d+)?$/.test(cislo) && !e.zadani.includes(cislo)) expect(k.text, e.id).not.toMatch(new RegExp(`(^|[^\\d,])${cislo}(?![\\d,])`));
    }
  });
});
