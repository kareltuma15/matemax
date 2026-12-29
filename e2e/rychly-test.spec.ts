import { test, expect, type Page } from "@playwright/test";
import { jeRychla, RYCHLY_ULOH, sestavRychlyTest, temataRychlehoTestu, vyberTemata } from "../src/lib/rychly-test";
import { darekZRychlehoTestu, DAREK_NA_TEMA } from "../src/lib/ochutnavka";
import { navratPoRegistraci } from "../src/lib/bezpecny-next";
import { typCasti } from "../src/lib/cvicny-test-5";
import { allExamples, examples, examples5 } from "../src/data/examples";
import { bezPreteceni, falesnyZak } from "./pomoc-zak";

/** Test na 10 minut (Karel schválil návrh 29. 12. 2026): 5 úloh z 5 témat, zdarma i s Premium tématy. */
const POOL = { 5: examples5, 9: examples } as const;

test.describe("sestavení (bez prohlížeče)", () => {
  test("každé téma má dost úloh, které se vejdou do dvou minut", () => {
    for (const trida of [5, 9] as const) for (const t of temataRychlehoTestu(trida)) {
      expect(POOL[trida].filter((e) => e.tema === t && jeRychla(e)).length, t).toBeGreaterThanOrEqual(8);
    }
  });

  test("5 úloh z 5 různých témat, bez rýsování, výsledky i výběr A–E, čas v mezích", () => {
    for (const trida of [5, 9] as const) for (let i = 0; i < 150; i++) {
      const temata = vyberTemata(trida, [], []);
      const u = sestavRychlyTest(POOL[trida], temata).map((x) => x.casti[0].ex);
      expect(u).toHaveLength(RYCHLY_ULOH);
      expect(new Set(u.map((e) => e.tema)).size).toBe(RYCHLY_ULOH);
      expect(u.reduce((s, e) => s + (e.cas_sekund ?? 0), 0)).toBeLessThanOrEqual(900);
      const vyberu = u.filter((e) => typCasti(e) === "AE").length;
      expect(vyberu).toBeGreaterThanOrEqual(1); expect(vyberu).toBeLessThanOrEqual(3);
      for (const e of u) { expect(["text", "AE"]).toContain(typCasti(e)); expect(e.obtiznost).toBeGreaterThanOrEqual(2); expect(["konstrukce", "p5_rysovani"]).not.toContain(e.tema); }
    }
  });

  test("dvě nejslabší témata jsou v testu vždy, zbytek se střídá a použité úlohy se neopakují", () => {
    const t = vyberTemata(9, ["konstrukce", "uhly", "geometrie", "zlomky"], ["vyrazy", "rovnice", "uhly", "geometrie"]);
    expect(t).toEqual(expect.arrayContaining(["uhly", "geometrie"]));
    expect(t).not.toContain("vyrazy");
    const prvni = sestavRychlyTest(examples, t).map((u) => u.casti[0].ex.id);
    const druhy = sestavRychlyTest(examples, t, prvni).map((u) => u.casti[0].ex.id);
    expect(druhy.filter((id) => prvni.includes(id))).toEqual([]);
  });

  test("návrat po registraci pustí jen trénink s dárkem", () => {
    expect(navratPoRegistraci("/trenink?tema=uhly&darek=test10")).toBe("/trenink?tema=uhly&darek=test10");
    expect(navratPoRegistraci("/trenink?tema=uhly")).toBeNull();
    expect(navratPoRegistraci("//jinde.cz/trenink?tema=uhly&darek=test10")).toBeNull();
    expect(darekZRychlehoTestu(9, "uhly").klic).toBe("test10-9");
  });
});

const vTestu = (page: Page, trida: 5 | 9) => page.evaluate((t) => (JSON.parse(localStorage.getItem(`rychly-test-${t}-rozpracovany`)!) as { ulohy: { casti: { id: string }[] }[] }).ulohy.map((u) => u.casti[0].id), trida);

/** Vyplní úlohy správně, kromě témat v `spatne`. */
async function vypln(page: Page, ids: string[], spatne: (tema: string) => boolean) {
  for (const [i, id] of ids.entries()) {
    const ex = allExamples.find((e) => e.id === id)!, zle = spatne(ex.tema);
    await page.getByTestId(`cislo-${i + 1}`).click();
    if (typCasti(ex) === "text") await page.getByTestId(`vstup-${i + 1}`).fill(zle ? "98765" : ex.odpoved);
    else await page.getByTestId(`moznost-${i + 1}-${"ABCDE"[zle ? (ex.spravna! + 1) % ex.moznosti!.length : ex.spravna!]}`).click();
  }
}

test.describe("v appce", () => {
  test.beforeEach(() => { test.skip(!!process.env.E2E_BASE_URL && !process.env.E2E_BASE_URL.includes("localhost"), "falešné přihlášení jde jen místně"); test.slow(); });

  test("9. třída bez Premium: výběr délky, test, výsledek a 10 příkladů zdarma ze slabého tématu", async ({ page, context }, info) => {
    const udalosti: unknown[] = [], s = info.project.name;
    // Úhly jsou podle diagnostiky nejslabší, takže v testu určitě budou
    await falesnyZak(context, 9, { udalosti });
    await context.addInitScript(() => localStorage.setItem("matemax-diag-results", JSON.stringify({ uhly: { correct: 0, total: 2 }, zlomky: { correct: 1, total: 2 } })));
    await page.goto("/testy");
    const karta = page.getByTestId("testy-cas");
    await expect(karta).toContainText("Kolik máš času?", { timeout: 30_000 });
    for (const m of ["10 minut", "25 minut", "70 minut"]) await expect(karta).toContainText(m);
    await page.screenshot({ path: `.shots/t10-testy-${s}.png`, fullPage: true });
    await page.getByTestId("testy-rychly").click();

    await expect(page.getByTestId("cvicny-test-5-bezi")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("cisla-uloh").getByRole("button")).toHaveCount(5);
    await expect(page.getByTestId("cvicny-test-5-cas")).toHaveText(/^(10:00|09:5\d)$/);
    const ids = await vTestu(page, 9);
    expect(ids.map((id) => allExamples.find((e) => e.id === id)!.tema)).toEqual(expect.arrayContaining(["uhly", "zlomky"]));
    await page.screenshot({ path: `.shots/t10-uloha-${s}.png` });

    // prázdné úlohy: poslední tlačítko řekne, kolik jich chybí, a zeptá se
    await page.getByTestId("cislo-5").click();
    await expect(page.getByTestId("cvicny-test-5-odevzdat")).toHaveText("Odevzdat, 5 chybí");
    await page.getByTestId("cvicny-test-5-odevzdat").click();
    await expect(page.getByTestId("odevzdat-dotaz")).toBeVisible();
    await vypln(page, ids, (t) => t === "uhly");
    // obnovení stránky test nezahodí
    await page.reload();
    await expect(page.getByTestId("cvicny-test-5-vyplneno")).toHaveText("Vyplněno 5 z 5", { timeout: 30_000 });
    expect(await vTestu(page, 9)).toEqual(ids);
    if (s === "mobile") for (let i = 1; i <= 5; i++) { await page.getByTestId(`cislo-${i}`).click(); await bezPreteceni(page); }
    await page.getByTestId("cislo-5").click();
    await page.getByTestId("cvicny-test-5-odevzdat").click();

    await expect(page.getByTestId("rychly-vysledek")).toBeVisible();
    await expect(page.getByTestId("rychly-dal")).toContainText("Nejvíc teď pomůže: Úhly");
    await expect(page.getByTestId("rychly-dal")).toContainText("Téma je v Premium, 10 příkladů si vyzkoušíš zdarma.");
    for (const [i, id] of ids.entries()) await expect(page.getByTestId(`rychly-uloha-${i + 1}`), id).toHaveAttribute("data-ok", allExamples.find((e) => e.id === id)!.tema === "uhly" ? "0" : "1");
    const n = ids.findIndex((id) => allExamples.find((e) => e.id === id)!.tema === "uhly") + 1;
    await page.getByTestId(`rychly-uloha-${n}`).locator("summary").click();
    await expect(page.getByTestId(`rychly-uloha-${n}`)).toContainText("Správně:");
    await page.waitForTimeout(900);
    await page.screenshot({ path: `.shots/t10-vysledek-${s}.png`, fullPage: true });
    // do odhadu, profilu ani medailí se nepočítá
    expect(await page.evaluate(() => localStorage.getItem("cermat-test-history"))).toBeNull();
    expect(JSON.stringify(udalosti)).toContain('"druh":"rychly"');

    await page.getByTestId("rychly-potrenovat").click();
    await expect(page.getByTestId("darek-v-treninku")).toContainText(`zbývá ${DAREK_NA_TEMA} z ${DAREK_NA_TEMA}`, { timeout: 30_000 });
    await expect(page.getByTestId("sezeni")).toHaveAttribute("data-darek", "uhly");
    // zpátky = stejný výsledek, ne nový test
    await page.goBack();
    await expect(page.getByTestId("rychly-vysledek")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("rychly-dal")).toHaveAttribute("data-tema", "uhly");
    await page.getByTestId("rychly-znovu").click();
    await expect(page.getByTestId("cvicny-test-5-bezi")).toBeVisible();
    expect((await vTestu(page, 9)).filter((id) => ids.includes(id))).toEqual([]);
  });

  test("vyčerpaný dárek a žák s Premium", async ({ page, context }) => {
    await falesnyZak(context, 5, { procvicovani: [{ temata: [{ k: "p5_telesa", n: 10, ok: 5 }] }] });
    const ulozeny = (n: number) => ({ ubehlo: 200_000, ulozeno: Date.now(), temata: [], odpovedi: {}, ulohy: ["p5_telesa"].map((k) => { const ex = examples5.find((e) => e.tema === k && jeRychla(e))!; return { cislo: 1, nazev: k, casti: [{ id: ex.id, body: n, typ: typCasti(ex) }] }; }) });
    await context.addInitScript((r) => localStorage.setItem("rychly-test-historie-5-rozbor", JSON.stringify(r)), ulozeny(3));
    await page.goto("/cermat-test?rychly=1&hotovo=1");
    await expect(page.getByTestId("rychly-dal")).toContainText("už máš hotových", { timeout: 30_000 });
    await expect(page.getByTestId("rychly-potrenovat")).toHaveAttribute("href", "/premium");
    await expect(page.getByTestId("rychly-vysledek")).toContainText("Hotovo za 3:20");
    await context.route("**/rest/v1/user_premium**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ is_premium: true }) }));
    await page.reload();
    await expect(page.getByTestId("rychly-potrenovat")).toHaveAttribute("href", "/trenink?tema=p5_telesa", { timeout: 30_000 });
  });

  test("bez účtu: test jde napsat, k tréninku vede registrace", async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem("matemax-trida", "5"); localStorage.setItem("cookie-consent", "denied"); });
    await page.goto("/cermat-test?rychly=1");
    await expect(page.getByTestId("cvicny-test-5-bezi")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("cislo-5").click();
    await page.getByTestId("cvicny-test-5-odevzdat").click();
    await page.getByTestId("odevzdat-i-tak").click();
    await expect(page.getByTestId("rychly-potrenovat")).toHaveText("Vytvořit účet zdarma");
    await expect(page.getByTestId("rychly-potrenovat")).toHaveAttribute("href", /^\/registrace\?next=%2Ftrenink%3Ftema%3Dp5_\w+%26darek%3Dtest10$/);
    await bezPreteceni(page);
  });
});
