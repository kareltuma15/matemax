import { test, expect } from "@playwright/test";
import { sestavKratkyTest, predvybranaTemata, temataKratkehoTestu, poradiUrovne, KRATKY_TEMAT } from "../src/lib/kratky-test";
import { typCasti } from "../src/lib/cvicny-test-5";
import { examples, examples5 } from "../src/data/examples";
import { dovednostUlohy, TESTOVE } from "../src/lib/dovednosti";

/**
 * Krátký cvičný test (Karel schválil mockup 29. 11. 2026): 3 témata, 6 úloh na úrovni přijímaček, 25 minut.
 * Hlavně: žádné lehké úlohy, nejdřív testové, pak těžké.
 */

const zdroje = [[9, examples], [5, examples5]] as const;

test.describe("sestavení testu (bez prohlížeče)", () => {
  test("každé téma obou tříd: 2 úlohy, jen úroveň přijímaček, nejdřív testové nebo těžké", () => {
    for (const [trida, pool] of zdroje) {
      for (const tema of temataKratkehoTestu(trida)) {
        for (let pokus = 0; pokus < 10; pokus++) {
          const t = sestavKratkyTest(pool, [tema]);
          expect(t, `${tema}`).toHaveLength(2);
          for (const u of t) {
            const ex = u.casti[0].ex;
            expect(ex.tema).toBe(tema);
            expect(ex.obtiznost, `${tema}: ${ex.id} je lehká`).toBeGreaterThanOrEqual(2);
            expect(poradiUrovne(ex)).not.toBeNull();
            expect(u.casti[0].typ).toBe(typCasti(ex));
          }
          // 1. úloha: testová, když v tématu testová úloha s výsledkem (u konstrukcí rýsování) je, jinak těžká
          const prvni = t[0].casti[0];
          const typPrvni = prvni.typ;
          const maTestovou = pool.some((e) => e.tema === tema && dovednostUlohy(e) === TESTOVE && typCasti(e) === typPrvni);
          if (maTestovou) expect(dovednostUlohy(prvni.ex), `${tema}: ${prvni.ex.id}`).toBe(TESTOVE);
          else expect(prvni.ex.obtiznost, `${tema}: ${prvni.ex.id}`).toBe(3);
          // 2. úloha: s výběrem odpovědi, když v tématu na úrovni přijímaček je
          const maVyber = pool.some((e) => e.tema === tema && poradiUrovne(e) !== null && ["AE", "AN", "AF"].includes(String(typCasti(e))));
          if (maVyber && typPrvni !== "rys") expect(["AE", "AN", "AF"], `${tema}`).toContain(t[1].casti[0].typ);
        }
      }
    }
  });

  test("3 témata = 6 úloh, žádná dvakrát, body kolem 15", () => {
    for (const [trida, pool] of zdroje) {
      const vse = temataKratkehoTestu(trida);
      for (let pokus = 0; pokus < 30; pokus++) {
        const vyber = [...vse].sort(() => Math.random() - 0.5).slice(0, KRATKY_TEMAT);
        const t = sestavKratkyTest(pool, vyber);
        expect(t).toHaveLength(6);
        expect(new Set(t.map((u) => u.casti[0].ex.id)).size).toBe(6);
        expect(t.map((u) => u.cislo)).toEqual([1, 2, 3, 4, 5, 6]);
        const body = t.reduce((s, u) => s + u.casti[0].body, 0);
        expect(body).toBeGreaterThanOrEqual(12);
        // nejvýš 3 témata × (3 za úlohu s výsledkem + 4 za ANO/NE nebo přiřazování)
        expect(body).toBeLessThanOrEqual(21);
      }
    }
  });

  test("předvybraná témata = 3 nejslabší z diagnostiky, bez diagnostiky nic", () => {
    expect(predvybranaTemata(9, {})).toEqual([]);
    expect(predvybranaTemata(9, { zlomky: 0.5, rovnice: 0, geometrie: 1, uhly: 0.25, vyrazy: 0.75 })).toEqual(["rovnice", "uhly", "zlomky"]);
    expect(predvybranaTemata(5, { zlomky: 0, p5_zlomky: 0.5, p5_obsah: 0 })).toEqual(["p5_obsah", "p5_zlomky"]);
  });
});

test.describe("obrazovka", () => {
  test("9. třída: výběr 3 témat, 6 úloh na 25 minut, obnovení, výsledek po tématech", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
    await page.goto("/cermat-test");
    await expect(page.getByTestId("kratky-test")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("kratky-start")).toBeDisabled();
    for (const t of ["zlomky", "rovnice", "geometrie"]) await page.getByTestId(`kratky-tema-${t}`).click();
    // čtvrté téma už vybrat nejde
    await expect(page.getByTestId("kratky-tema-uhly")).toBeDisabled();
    await page.getByTestId("kratky-start").click();

    await expect(page.getByTestId("cvicny-test-5-bezi")).toBeVisible();
    await expect(page.getByTestId("cvicny-test-5-cas")).toHaveText(/^(25:00|24:5\d)$/);
    for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`uloha-${i}`)).toBeVisible();
    await expect(page.getByTestId("uloha-7")).toHaveCount(0);
    await expect(page.getByTestId("uloha-1")).toContainText("Zlomky");

    const vstup = page.locator("[data-testid^=vstup-]").first();
    await vstup.fill("12345");
    await page.reload();
    await expect(page.locator("[data-testid^=vstup-]").first()).toHaveValue("12345");

    await page.getByTestId("cvicny-test-5-odevzdat").click();
    await expect(page.getByTestId("cvicny-test-5-vysledky")).toBeVisible();
    await expect(page.getByTestId("vysledky-okruhy")).toContainText("Body po tématech");
    await expect(page.getByTestId("vysledky-okruhy")).toContainText("Geometrie");
    await expect(page.getByTestId("vysledky-reseni")).toBeVisible();
    await page.getByTestId("kratky-jina-temata").click();
    await expect(page.getByTestId("kratky-test")).toBeVisible();
    await expect(page.getByTestId("kratky-posledni")).toContainText("bodů");

    await page.goto("/testy");
    await expect(page.getByTestId("testy-cermat")).toContainText(/Naposledy \d+ z \d+ bodů/);
    await expect(page.getByTestId("testy-cely")).toContainText("celá simulace přijímaček");
  });

  test("5. třída: z diagnostiky předvybraná 3 nejslabší témata, v Testech cvičný i celý test", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("matemax-trida", "5");
      localStorage.setItem("matemax-diag-results", JSON.stringify({
        p5_pocitani: { correct: 2, total: 2 }, p5_jednotky: { correct: 0, total: 2 }, p5_slovni: { correct: 1, total: 2 },
        p5_zlomky: { correct: 0, total: 2 }, p5_obsah: { correct: 2, total: 2 }, p5_telesa: { correct: 0, total: 2 },
      }));
    });
    await page.goto("/cermat-test");
    await expect(page.getByTestId("kratky-test")).toBeVisible({ timeout: 20_000 });
    for (const t of ["p5_jednotky", "p5_zlomky", "p5_telesa"]) {
      await expect(page.getByTestId(`kratky-tema-${t}`)).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByTestId(`kratky-tema-${t}`)).toContainText("slabší");
    }
    await expect(page.getByTestId("kratky-start")).toBeEnabled();
    const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(w.s).toBeLessThanOrEqual(w.c + 1);

    await page.goto("/testy");
    await expect(page.getByTestId("testy-cermat")).toContainText("6 úloh ze 3 témat");
    await expect(page.getByTestId("testy-cely")).toContainText("70 minut");
  });
});
