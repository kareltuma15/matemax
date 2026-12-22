import { test, expect } from "@playwright/test";
import { stejnyTyp, vyberPestre, rozhazTypy, MAX_STEJNY_TYP } from "../src/lib/pestrost";
import { statTreninku, jeRychla } from "../src/lib/admin2/trenink";
import { allExamples, examples, examples5 } from "../src/data/examples";
import type { Odpoved } from "../src/lib/admin2/uceni";

/**
 * Nový trénink, krok T1: pestrá sada (nejvýš 2 úlohy stejného typu, nikdy dvě za sebou),
 * „Nezačato“ místo 0 % a karta Učení → Trénink v adminu.
 */

test.describe("pestrost sady (bez prohlížeče)", () => {
  test("objem kvádru: různé formulace jsou stejný typ, objem a povrch kvádru ne", () => {
    const id = (x: string) => allExamples.find((e) => e.id === x)!;
    expect(stejnyTyp(id("GEO_019"), id("GEOB1_06"))).toBe(true);
    expect(stejnyTyp(id("GEO_019"), id("GEO_056"))).toBe(true);
    expect(stejnyTyp(id("GEO_019"), id("GEO_020"))).toBe(false);
    expect(stejnyTyp(id("GEO_019"), id("GEO_021"))).toBe(false);
  });

  test("v každém tématu obou tříd: nejvýš 2 stejného typu, žádné dva za sebou, sada nekratší", () => {
    for (const zdroj of [examples, examples5]) {
      for (const tema of new Set(zdroj.map((e) => e.tema))) {
        for (let pokus = 0; pokus < 5; pokus++) {
          const pool = zdroj.filter((e) => e.tema === tema).sort(() => Math.random() - 0.5);
          const sada = rozhazTypy(vyberPestre(pool, 7).sort((a, b) => a.obtiznost - b.obtiznost));
          expect(sada.length, tema).toBe(Math.min(7, pool.length));
          expect(new Set(sada.map((e) => e.id)).size).toBe(sada.length);
          // Pravidlo platí, když je z čeho vybírat (aspoň 4 různé typy v tématu)
          const typy: typeof pool = [];
          for (const e of pool) if (!typy.some((t) => stejnyTyp(t, e))) typy.push(e);
          if (typy.length < 4) continue;
          for (const e of sada) expect(sada.filter((x) => stejnyTyp(x, e)).length, `${tema}: ${e.id}`).toBeLessThanOrEqual(MAX_STEJNY_TYP);
          for (let i = 1; i < sada.length; i++) {
            if (sada[i].obtiznost !== sada[i - 1].obtiznost) continue;
            const dalsi = sada.slice(i).some((x) => x.obtiznost === sada[i].obtiznost && !stejnyTyp(x, sada[i - 1]));
            if (dalsi) expect(stejnyTyp(sada[i], sada[i - 1]), `${tema}: ${sada[i - 1].id} → ${sada[i].id}`).toBe(false);
          }
        }
      }
    }
  });

  test("zahřátí zůstává: sada jde od lehčích k těžším", () => {
    const pool = examples.filter((e) => e.tema === "geometrie");
    const sada = rozhazTypy(vyberPestre(pool, 7).sort((a, b) => a.obtiznost - b.obtiznost));
    for (let i = 1; i < sada.length; i++) expect(sada[i].obtiznost).toBeGreaterThanOrEqual(sada[i - 1].obtiznost);
  });
});

test.describe("statistika tréninku (bez prohlížeče)", () => {
  const radek = (o: Partial<Odpoved>): Odpoved => ({
    user_id: "u1", uloha_id: "GEO_019", tema: "geometrie", dovednost: null, uroven: 2, trida: 9, rezim: "trenink", sada_id: "s1", poradi: 1, pokus: 1,
    spravne: true, spravne_napoprve: true, odpoved: "60", cas_ms: 20000, napoveda: false, postup: false, preskoceno: false, created_at: "2026-11-29T10:00:00Z", ...o,
  });

  test("rychlá = správně napoprvé za méně než polovinu očekávaného času; čas pod 1,5 s se nepočítá", () => {
    const oc = examples.find((e) => e.id === "GEO_019")!.cas_sekund * 1000;
    expect(jeRychla(radek({ cas_ms: Math.floor(oc * 0.4) }))).toBe(true);
    expect(jeRychla(radek({ cas_ms: Math.floor(oc * 0.6) }))).toBe(false);
    expect(jeRychla(radek({ cas_ms: 0 }))).toBe(false);
    expect(jeRychla(radek({ cas_ms: Math.floor(oc * 0.4), spravne_napoprve: false }))).toBe(false);
  });

  test("sady: dokončené, délky a odchod po chybě", () => {
    const odp = [
      ...Array.from({ length: 7 }, (_, i) => radek({ sada_id: "a", poradi: i + 1 })),
      radek({ sada_id: "b", poradi: 1 }), radek({ sada_id: "b", poradi: 2, spravne: false, spravne_napoprve: false }),
      radek({ sada_id: "c", poradi: 1 }),
      radek({ sada_id: "d", rezim: "test" }),
    ];
    const t = statTreninku(odp);
    expect(t.sad).toBe(3);
    expect(t.dokoncenych).toBe(1);
    expect(t.delky.map((d) => d.pocet)).toEqual([2, 0, 0, 1]);
    expect(t.nedokoncenych).toBe(2);
    expect(t.odchodPoChybe).toBe(1);
  });
});

test("seznam témat: „Nezačato“ u nedotčených témat, procenta u rozpracovaných", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("matemax-trida", "9");
    localStorage.setItem("matemax-cards", JSON.stringify([{ exampleId: "ZLO_001", repetitions: 1, easeFactor: 2.5, interval: 1, nextReview: Date.now() + 86400000, lastQuality: 4 }]));
  });
  await page.goto("/nahled?mapa=9");
  await expect(page.locator('[data-tema="zlomky"]')).not.toContainText("Nezačato");
  await expect(page.locator('[data-tema="zlomky"]')).toContainText("%");
  await expect(page.locator('[data-tema="rovnice"] [data-testid="nezacato"]')).toHaveText("Nezačato");
});

test.describe("admin: Učení → Trénink", () => {
  test.beforeEach(async ({ context }) => {
    await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
  });

  test("karta Trénink ukáže sady, délky a úrovně (demo)", async ({ page }) => {
    await page.goto("/admin/novy/uceni?tab=trenink&demo=1");
    await expect(page.getByTestId("a2-trenink")).toBeVisible();
    await expect(page.getByTestId("a2-trenink-sad")).toHaveText(/^\d+$/);
    await expect(page.getByTestId("a2-trenink-uroven").first()).toContainText("odpovědí");
    const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(w.s).toBeLessThanOrEqual(w.c + 1);
  });
});
