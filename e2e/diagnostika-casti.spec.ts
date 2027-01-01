import { test, expect } from "@playwright/test";
import { nazevDiagUdalosti, PORADI_DIAG, prectiRozdelanou, stavDiag, temataCasti } from "../src/lib/diag-rozdelana";
import { TEMATA_ORDER_5 } from "../src/types";
import { bezPreteceni, falesnyZak } from "./pomoc-zak";

/** Diagnostika ve dvou částech (Karel schválil návrh 1. 1. 2027): po 4 tématech trénink, zbytek jindy. */
const ted = Date.parse("2027-01-08T12:00:00Z"), v = (n: number) => ({ correct: n, total: 3 });
const zapis = (o: object) => JSON.stringify({ trida: 9, phase: 0, firstCorrect: false, results: {}, kdy: ted - 1000, ...o });

test.describe("logika (bez prohlížeče)", () => {
  test("dvě části po 4 tématech, dohromady všech 8", () => {
    for (const t of [5, 9] as const) expect(new Set([...temataCasti(t, 1), ...temataCasti(t, 2)]).size).toBe(8);
    expect([...PORADI_DIAG[5]]).toEqual([...TEMATA_ORDER_5]);
  });

  test("nový žák začíná první částí, po ní čeká druhá a po ní je hotovo", () => {
    const nic = stavDiag(9, {}, null);
    expect([nic.cast, nic.hotovo, nic.zbyva[0], nic.vse]).toEqual([1, 0, "zlomky", false]);
    const prvni = Object.fromEntries(temataCasti(9, 1).map((t) => [t, v(2)]));
    const po = stavDiag(9, { ...prvni, p5_pocitani: v(1) }, null);
    expect([po.cast, po.hotovo, po.zbyva.length, po.vse]).toEqual([2, 0, 4, false]);
    expect(po.vysledky.p5_pocitani).toBeUndefined(); // třídy se nemíchají
    expect(stavDiag(9, Object.fromEntries(PORADI_DIAG[9].map((t) => [t, v(1)])), null).vse).toBe(true);
  });

  test("starý rozdělaný zápis (číslo kroku, jiné pořadí) pokračuje a nic se neztratí", () => {
    const a = stavDiag(9, {}, prectiRozdelanou(zapis({ stepIdx: 2, phase: 1, firstCorrect: true, results: { zlomky: v(2), vyrazy: v(1) } }), 9, ted));
    expect([a.cast, a.hotovo, a.zbyva[0], a.phase, a.firstCorrect]).toEqual([1, 5, "rovnice", 1, true]);
    // skončil v geometrii, která je teď až ve druhé části: pokračuje slovními úlohami
    const b = stavDiag(9, {}, prectiRozdelanou(zapis({ stepIdx: 3, phase: 1, firstCorrect: true, results: { zlomky: v(2), vyrazy: v(1), rovnice: v(0) } }), 9, ted));
    expect([b.cast, b.hotovo, b.zbyva, b.phase]).toEqual([1, 6, ["slovni_ulohy"], 0]);
    // měl geometrii hotovou: počítá se ve druhé části
    const c = stavDiag(9, {}, prectiRozdelanou(zapis({ stepIdx: 5, results: { zlomky: v(2), vyrazy: v(1), rovnice: v(0), geometrie: v(3), slovni_ulohy: v(1) } }), 9, ted));
    expect([c.cast, c.hotovo, c.zbyva]).toEqual([2, 2, ["uhly", "grafy_logika", "konstrukce"]]);
  });

  test("zápis jiné třídy, prošlý, poškozený nebo prázdný se nepoužije", () => {
    for (const s of [null, "{", zapis({ trida: 5, tema: "p5_slovni", phase: 1 }), zapis({ tema: "zlomky", phase: 1, kdy: ted - 31 * 86_400_000 }), zapis({ tema: "zlomky" }), zapis({ stepIdx: 9, phase: 1 }), zapis({ tema: "zlomky", phase: 3 })])
      expect(prectiRozdelanou(s, 9, ted), String(s)).toBeNull();
  });

  test("opakování nebere staré výsledky jako hotové", () => {
    const vse = Object.fromEntries(PORADI_DIAG[9].map((t) => [t, v(3)]));
    const s = stavDiag(9, vse, prectiRozdelanou(zapis({ tema: "zlomky", opakuje: true }), 9, ted));
    expect([s.cast, s.hotovo, s.opakuje, s.vse]).toEqual([1, 0, true, false]);
  });

  test("admin pozná části", () => {
    expect([nazevDiagUdalosti({ cast: 1 }), nazevDiagUdalosti({ cast: 2 }), nazevDiagUdalosti({})]).toEqual(["První část diagnostiky hotová", "Druhá část diagnostiky hotová", "Diagnostika hotová"]);
  });
});

test.describe("v appce", () => {
  test.beforeEach(() => { test.skip(!!process.env.E2E_BASE_URL && !process.env.E2E_BASE_URL.includes("localhost"), "falešné přihlášení jde jen místně"); test.slow(); });

  for (const trida of [9, 5] as const) test(`${trida}. třída: konec první části vede k tréninku, Domov nabídne druhou`, async ({ page, context }) => {
    const udalosti: { event_name?: string; properties?: { cast?: number } }[] = [], poslano: { tema: string }[][] = [];
    await falesnyZak(context, trida, { udalosti });
    await context.route("**/rest/v1/diagnostic_results**", (r) => { if (r.request().method() === "POST") poslano.push(r.request().postDataJSON()); return r.fulfill({ status: 200, contentType: "application/json", body: "[]" }); });
    // zbývá druhá úloha posledního tématu první části
    const tema = temataCasti(trida, 1)[3], hotova = temataCasti(trida, 1).slice(0, 3);
    await context.addInitScript(({ trida, tema, hotova }) => {
      if (localStorage.getItem("matemax-diag-results")) return;
      localStorage.removeItem("matemax-diag-done");
      localStorage.setItem("matemax-diag-rozdelana", JSON.stringify({ trida, tema, phase: 1, firstCorrect: false, results: Object.fromEntries(hotova.map((t, i) => [t, { correct: i, total: 3 }])), kdy: Date.now() }));
    }, { trida, tema, hotova });
    await page.goto("/");
    await expect(page.getByTestId("domov-diagnostika")).toContainText("Hotovo máš 7 z 8", { timeout: 30_000 });
    await expect(page.getByTestId("domov-druha-cast")).toHaveCount(0);
    await page.goto("/diagnostika");
    await expect(page.getByTestId("diagnostika")).toHaveAttribute("data-tema", tema, { timeout: 30_000 });
    const moznosti = page.locator("button").filter({ has: page.locator("span.rounded-full") });
    if (await page.getByPlaceholder("Tvoje odpověď").count()) {
      await page.getByPlaceholder("Tvoje odpověď").fill("123456");
      await page.getByRole("button", { name: "Zkontrolovat", exact: true }).click();
      await page.getByRole("button", { name: /Další příklad/ }).click();
    } else {
      await moznosti.first().click();
      await page.getByRole("button", { name: /Pokračovat/ }).last().click();
    }
    const vysledky = page.getByTestId("diagnostika-vysledky");
    await expect(vysledky).toHaveAttribute("data-cast", "1", { timeout: 20_000 });
    await expect(page.getByTestId("diag-druha-cast")).toBeVisible();
    await bezPreteceni(page);
    await page.waitForTimeout(2500); // konfety
    await page.screenshot({ path: `.shots/diag-prvni-hotova-${trida}.png`, fullPage: true });
    await expect.poll(() => udalosti.filter((u) => u.event_name === "diagnostic_completed").map((u) => u.properties?.cast)).toEqual([1]);
    expect(poslano.flat().map((x) => x.tema).sort()).toEqual([...temataCasti(trida, 1)].sort());
    await page.goto("/");
    await expect(page.getByTestId("domov-druha-cast")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("domov-diagnostika")).toHaveCount(0);
    await bezPreteceni(page);
    await page.goto("/testy");
    await expect(page.getByTestId("testy-diagnostika")).toContainText("První část hotová", { timeout: 30_000 });
    await page.goto("/diagnostika");
    await page.getByTestId("diag-zacit-druhou").click({ timeout: 30_000 });
    await expect(page.getByTestId("diagnostika")).toHaveAttribute("data-tema", temataCasti(trida, 2)[0]);
  });
});
