import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { spocitejOdhad, posledniTest, prikladyZTreninku, popisTestu, VAHA_TESTU, type RadekTestu } from "../src/lib/odhad-vypocet";
import { buildReportHtml } from "../src/lib/report-rodice";

/**
 * Odhad bodů z testu nanečisto (Karel schválil mockup 7. 12. 2026, varianta B: test = 40 příkladů; výsledek testu
 * se ukazuje vedle odhadu). Výchozí bod = poslední test z Vyhodnocení testů, trénink od dne testu ho v tématu posouvá,
 * témata mimo test se počítají jako dřív. Appka: lib/odhad-test.ts, server: lib/odhad-server.ts.
 */

// Tvar jako skutečný řádek vysledky_testy (9. třída, test 14. 11., 17 z 50): části s dovedností jsou samostatné úlohy
const TEST_9: RadekTestu = {
  g: "m9", test_n: 1, test_d: "2026-11-14", celkem: { pts: 17, max: 50 }, prijato_at: "2026-12-06T11:34:11Z",
  temata: [
    { j: "zatim1", k: "vyrazy", s: "mocniny", max: 1, pts: 1 }, { j: "zatim1", k: "zlomky", max: 6, pts: 4 },
    { j: "zatim1", k: "vyrazy", max: 4, pts: 0 }, { j: "zatim1", k: "rovnice", max: 4, pts: 4 },
    { j: "zatim1", k: "geometrie", max: 9, pts: 0 }, { j: "zatim1", k: "rovnice", s: "slovni", max: 5, pts: 2 },
    { j: "zatim1", k: "slovni_ulohy", s: "pomer", max: 4, pts: 0 }, { j: "zatim1", k: "slovni_ulohy", s: "prace", max: 4, pts: 3 },
    { j: "zatim1", k: "grafy_logika", max: 4, pts: 0 }, { j: "zatim1", k: "konstrukce", max: 6, pts: 0 },
    { j: "zatim1", k: "uhly", max: 3, pts: 3 },
  ],
};
// Trénink od testu: geometrie 30 příkladů (70 %), výrazy 25 (80 %), konstrukce 10 (60 %); první záznam je před testem
const TRENINKY = [
  { datum: "2026-11-14", temata: [{ k: "zlomky", n: 50, ok: 50 }] },
  { datum: "2026-11-20", temata: [{ k: "geometrie", n: 20, ok: 14 }, { k: "vyrazy", s: "mocniny", n: 10, ok: 8 }] },
  { datum: "2026-12-01", temata: [{ k: "geometrie", n: 10, ok: 7 }, { k: "vyrazy", n: 15, ok: 12 }, { k: "konstrukce", n: 10, ok: 6 }] },
];
const odTestu = () => prikladyZTreninku(TRENINKY.filter((t) => t.datum > TEST_9.test_d));

test.describe("výpočet (bez prohlížeče)", () => {
  test("hned po propojení: odhad = test (17 z 50), části s dovedností se sečtou do tématu", () => {
    const t = posledniTest([TEST_9], 9)!;
    expect(t.temata.vyrazy).toEqual({ pts: 1, max: 5 });
    expect(t.temata.rovnice).toEqual({ pts: 6, max: 9 });
    expect(t.temata.slovni_ulohy).toEqual({ pts: 3, max: 8 });
    const o = spocitejOdhad(9, {}, {}, { test: t, odTestu: {} });
    expect(o.bezDat).toBe(false);
    expect(o.celkem).toBe(17);
    expect(o.test).toEqual({ n: 1, d: "2026-11-14", celkem: { pts: 17, max: 50 } });
    expect(popisTestu(o.test!)).toBe("Test 14. 11.: 17 b.");
  });

  test("trénink od testu posouvá (test = 40 příkladů), trénink před testem a témata mimo test se počítají jako dřív", () => {
    expect(VAHA_TESTU).toBe(40);
    const od = odTestu();
    expect(od).toEqual({ geometrie: { n: 30, ok: 21 }, vyrazy: { n: 25, ok: 20 }, konstrukce: { n: 10, ok: 6 } });
    const o = spocitejOdhad(9, { geometrie: { correct: 30, total: 30 } }, {}, { test: posledniTest([TEST_9], 9)!, odTestu: od });
    const geo = o.temata.find((x) => x.tema === "geometrie")!;
    // 0 z 9 v testu (40 příkladů s 0 %) + 21 z 30 od testu = 21 / 70 = 30 % z 9 bodů; trénink v appce před testem se nepočítá
    expect(geo.body).toBe(2.7);
    expect(geo.test).toEqual({ pts: 0, max: 9, n: 30, ok: 21 });
    expect(o.celkem).toBe(22);
    // po 40 příkladech se test a trénink počítají napůl
    const pul = spocitejOdhad(9, {}, {}, { test: posledniTest([TEST_9], 9)!, odTestu: { geometrie: { n: 40, ok: 40 } } });
    expect(pul.temata.find((x) => x.tema === "geometrie")!.body).toBe(4.5);
  });

  test("novější test nahradí starší; test druhé třídy se nepoužije; bez testu se počítá jako dřív", () => {
    const novy: RadekTestu = { ...TEST_9, test_n: 2, test_d: "2026-12-12", celkem: { pts: 30, max: 50 }, temata: [{ k: "geometrie", max: 9, pts: 9, j: "jiste" }] };
    expect(posledniTest([TEST_9, novy], 9)!.n).toBe(2);
    expect(posledniTest([TEST_9], 5)).toBeNull();
    const bez = spocitejOdhad(9, { zlomky: { correct: 30, total: 30 } }, {}, null);
    expect(bez.test).toBeNull();
    expect(bez.celkem).toBe(6);
  });

  test("e-mail rodičům: věta s výsledkem testu", () => {
    const html = buildReportHtml({
      childName: "Tomáš", weekDate: "7. 12. 2026", weekTotal: 40, lastWeekTotal: 20, streak: 3, accuracy: 70, odmeny: [],
      odhad: { trida: 9, celkem: 22, max: 50, bezDat: false, cil: null, temata: [], nejvicBodu: null, tydny: [], zmena: null, test: { n: 1, d: "2026-11-14", celkem: { pts: 17, max: 50 } } },
    } as unknown as Parameters<typeof buildReportHtml>[0]);
    expect(html).toContain("V testu nanečisto 14. 11. získal/a Tomáš");
    expect(html).toContain("17 z 50 bodů");
  });
});

function ulozeno(trida: 9) {
  const t = posledniTest([TEST_9], trida)!;
  return JSON.stringify({ uid: "00000000-0000-4000-8000-000000000000", trida, z: { test: t, odTestu: odTestu() }, testy: [{ d: "2026-11-14", pts: 17, max: 50 }] });
}

async function bezPreteceni(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `přetékání při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}

test("profil: odhad z testu, štítek testu, kosočtverec v grafu a u témat „v testu a z b · od testu…“", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-07T10:00:00"));
  const data = ulozeno(9);
  await page.addInitScript((d) => localStorage.setItem("matemax-odhad-test", d), data);
  await page.goto("/nahled?postup=9");
  await expect(page.getByTestId("odhad-celkem")).toHaveText("22");
  await expect(page.getByTestId("odhad-test")).toHaveText("Test 14. 11.: 17 b.");
  await expect(page.getByTestId("graf-test")).toHaveCount(1);
  await expect(page.getByTestId("graf-test")).toContainText("test 17");
  await expect(page.getByTestId("graf-odhadu").locator("..")).toContainText("test nanečisto");
  await expect(page.locator('[data-tema="geometrie"]')).toContainText("v testu 0 z 9 · od testu 30 příkladů, 70 %");
  await expect(page.locator('[data-tema="zlomky"]')).toContainText("v testu 4 z 6");
  await expect(page.locator('[data-tema="zlomky"]')).not.toContainText("od testu");
  await expect(page.getByTestId("postup-prehled")).toContainText("vychází z tvého posledního testu nanečisto");
  await bezPreteceni(page);
  await page.screenshot({ path: ".shots/odhad-z-testu-profil-375.png", fullPage: true });
});

async function falesnaRelace(context: BrowserContext) {
  const fs = await import("fs");
  const env = fs.readFileSync(".env.local", "utf8");
  const ref = new URL(env.match(/NEXT_PUBLIC_SUPABASE_URL=(\S+)/)![1].replace(/["']/g, "")).hostname.split(".")[0];
  const user = { id: "00000000-0000-4000-8000-000000000000", aud: "authenticated", role: "authenticated", email: "zak@example.com", app_metadata: {}, user_metadata: { first_name: "Tomáš", trida: 9 }, created_at: "2026-10-01T00:00:00Z" };
  const relace = { access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 86400, user };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(relace)).toString("base64url"), domain: "localhost", path: "/" }]);
  await context.route("**/auth/v1/user**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(user) }));
  await context.route("**/rest/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
}

test("Domov: test ze serveru se načte, odhad z něj vychází a vedle čísla je štítek testu", async ({ page, context }) => {
  test.slow(); // Domov s 3D Hexíkem se při souběhu celé sady načítá pomalu
  await page.clock.setFixedTime(new Date("2026-12-07T10:00:00"));
  await falesnaRelace(context);
  // řádky ze serveru (RLS: jen vlastní); procvicovani filtruje server podle data, tady vrátíme jen ty po testu
  await context.route("**/rest/v1/vysledky_testy**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([TEST_9]) }));
  await context.route("**/rest/v1/procvicovani**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(TRENINKY.filter((t) => t.datum > "2026-11-14")) }));
  await page.addInitScript(() => { localStorage.setItem("matemax-trida", "9"); localStorage.setItem("matemax-diag-done", "1"); });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  const karta = page.getByTestId("domov-odhad");
  await expect(page.getByTestId("domov-odhad-test")).toHaveText("Test 14. 11.: 17 b.", { timeout: 20_000 });
  await expect(karta).toContainText("22");
  await bezPreteceni(page);
  await page.setViewportSize({ width: 320, height: 800 });
  await karta.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".shots/odhad-z-testu-domov-320.png" });
});
