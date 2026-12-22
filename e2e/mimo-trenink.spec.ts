import { test, expect } from "@playwright/test";
import { nastavUroven } from "./pomoc-uroven";
import { allExamples, examples, examples5, getExampleById } from "../src/data/examples";
import { MIMO_TRENINK, jeMimoTrenink } from "../src/data/mimo-trenink";
import { dovednostUlohy, dovednostiTematu, kdeCvicit, klicProVyhodnoceni, znamaDovednost } from "../src/lib/dovednosti";

/**
 * Úlohy mimo trénink (Karel schválil 22. 12. 2026): nelosují se, ale zůstávají v databázi kvůli historii žáků.
 * Appka Vyhodnocení testů dál posílá dřívější klíče dovedností (formát se nemění), ty se musí umět převést oběma směry.
 */
test.describe("úlohy mimo trénink", () => {
  test("každá existuje, je ve své třídě a není v tréninku; historie ji pořád najde", () => {
    const vsechny = MIMO_TRENINK.flatMap((s) => s.ids.map((id) => ({ id, trida: s.trida })));
    expect(new Set(vsechny.map((v) => v.id)).size).toBe(vsechny.length);
    for (const { id, trida } of vsechny) {
      const e = getExampleById(id);
      expect(e, id).toBeTruthy();
      expect(e!.tema.startsWith("p5_"), id).toBe(trida === 5);
      expect(jeMimoTrenink(id)).toBe(true);
    }
    for (const e of [...examples, ...examples5]) expect(jeMimoTrenink(e.id), e.id).toBe(false);
    expect(examples.length + examples5.length + vsechny.length).toBe(allExamples.length);
  });

  test("páťáci: v tréninku není nic, co CERMAT 2027 ruší", () => {
    const duvody = MIMO_TRENINK.filter((s) => s.trida === 5).map((s) => s.duvod).join(" ");
    expect(duvody).toMatch(/dvojcifern/);
    expect(duvody).toMatch(/jednot/);
    expect(duvody).toMatch(/souměrn/);
  });

  for (const dovednost of ["mocniny", "upravy", "testove"]) test(`trénink skryté úlohy nelosuje: ${dovednost}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
    await nastavUroven(page, `zlomky:${dovednost}`);
    for (let i = 0; i < 2; i++) {
      await page.goto(`/trenink?tema=zlomky&dovednost=${dovednost}`);
      const ids = (await page.getByTestId("sezeni").getAttribute("data-ulohy"))!.split(",");
      for (const id of ids) expect(jeMimoTrenink(id), id).toBe(false);
    }
  });
});

test.describe("dřívější dovednosti z Vyhodnocení testů", () => {
  for (const [tema, klic, noveTema] of [["vyrazy", "mocniny", "zlomky"], ["vyrazy", "odmocniny", "zlomky"], ["vyrazy", "upravy", "vyrazy"]] as const) {
    test(`${tema}: ${klic} se pozná a vede na dnešní dovednost s úlohami`, () => {
      expect(znamaDovednost(tema, klic)).toBe(true);
      const kde = kdeCvicit(tema, klic);
      expect(kde.tema).toBe(noveTema);
      for (const d of kde.dovednosti) {
        expect(dovednostiTematu(kde.tema).some((x) => x.klic === d), d).toBe(true);
        expect(examples.filter((e) => e.tema === kde.tema && dovednostUlohy(e) === d).length, d).toBeGreaterThan(3);
        // zpátky do Vyhodnocení se posílá klíč, který zná
        expect(klicProVyhodnoceni(kde.tema, d)).toEqual({ k: tema, s: klic === "odmocniny" ? "mocniny" : klic });
      }
    });
  }
  test("neznámý klíč se nepozná", () => expect(znamaDovednost("vyrazy", "nesmysl")).toBe(false));
});
