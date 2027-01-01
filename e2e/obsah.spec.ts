import { test, expect } from "@playwright/test";
import { rozdilyProtiKronice, cerstvost, navrhUkolu, KRONIKA, OBLASTI, shrnutiProKokpit, dalsiSezona, type Kronika } from "../src/lib/obsah";

// Obsah a odměny (Karel 18. 11. 2026): kronika novinek musí sedět s kódem, semafor a návrhy úkolů pro kokpit.

test.describe("Obsah a odměny", () => {
  test("kronika zná všechny počty z kódu (při novém obsahu přidej zápis a přepiš stav)", () => {
    const r = rozdilyProtiKronice();
    expect(r, `Kronika (src/data/kronika-obsahu.json) neodpovídá kódu: ${r.map((x) => `${x.klic} kronika ${x.kronika} / kód ${x.kod}`).join(", ")}. Přidej zápis o novince a přepiš "stav".`).toEqual([]);
  });

  test("zápisy kroniky mají platnou oblast a datum", () => {
    const oblasti = new Set(OBLASTI.map((o) => o.id));
    for (const z of KRONIKA.zapisy) {
      expect(oblasti.has(z.oblast), z.popis).toBe(true);
      if (z.datum !== null) expect(z.datum, z.popis).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(z.popis.length).toBeGreaterThan(5);
    }
    for (const o of OBLASTI) expect(KRONIKA.zapisy.some((z) => z.oblast === o.id), o.nazev).toBe(true);
  });

  test("semafor: zelená, oranžová, červená, čeká", () => {
    const k: Kronika = {
      stav: {},
      zapisy: [
        { datum: "2026-11-10", oblast: "priklady9", popis: "nové úlohy" },
        { datum: "2026-10-01", oblast: "priklady5", popis: "nové úlohy" },
        { datum: "2026-11-01", oblast: "videolekce", popis: "lekce" },
        { datum: "2026-11-16", oblast: "odmeny", popis: "1. etapa" },
        { datum: null, oblast: "odmeny", popis: "herní systém" },
      ],
    };
    const c = Object.fromEntries(cerstvost("2026-11-18", k).map((x) => [x.oblast, x]));
    expect(c.priklady9).toMatchObject({ stav: "ok", dni: 8 });
    expect(c.priklady5).toMatchObject({ stav: "zle", dni: 48 });
    expect(c.videolekce).toMatchObject({ stav: "ok", dni: 17 });
    expect(cerstvost("2026-11-27", k).find((x) => x.oblast === "videolekce")?.stav).toBe("pozor");
    expect(c.odmeny.stav).toBe("ceka");
    expect(c.odmeny.posledni?.datum).toBe("2026-11-16");
    expect(c.testy).toMatchObject({ stav: "zle", dni: null });
  });

  test("návrh úkolu je ve formátu kokpitu a shrnutí nemá data o žácích", () => {
    // rok bez novinek: všechno, na co nečeká hotová nenasazená věc, je po limitu
    const zle = cerstvost("2027-12-31").filter((x) => x.stav === "zle");
    expect(zle.length).toBeGreaterThan(3);
    for (const c of zle) {
      const n = navrhUkolu(c);
      expect(n.description).toMatch(/^CO: [^\n]+\nKROKY: 1\) [^\n]+\nHOTOVO KDYŽ: [^\n]+\nČAS: asi \d+ h$/);
      expect(n.estimate_hours).toBeGreaterThan(0);
    }
    expect(shrnutiProKokpit("2027-12-31").navrhy_ukolu.length).toBe(zle.length);
    const s = shrnutiProKokpit("2026-11-18");
    expect(JSON.stringify(s)).not.toMatch(/@|email|user/i);
    expect(dalsiSezona("2026-11-18")).toMatchObject({ nazev: "Vánoce", datum: "2026-12-01", dni: 13 });
  });

  test("API pustí jen admina a kokpit se správným klíčem", async ({ request }) => {
    expect((await request.get("/api/admin/obsah")).status()).toBe(401);
    expect((await request.get("/api/ms-dashboard/obsah")).status()).toBe(401);
    expect((await request.get("/api/ms-dashboard/obsah", { headers: { Authorization: "Bearer spatny-klic" } })).status()).toBe(401);
  });
});

test("stránka Obsah v administraci ukáže semafor, témata i kroniku", async ({ page, context }) => {
  await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
  await page.goto("/admin/novy/obsah");
  await expect(page.getByTestId("obsah-semafor-vyzvy")).toHaveAttribute("data-stav", /^(ok|ceka|pozor|zle)$/, { timeout: 30_000 });
  await page.getByTestId("a2-obsah-9").locator("summary").first().click();
  await page.getByTestId("obsah-tema-konstrukce").locator("summary").click();
  await expect(page.getByTestId("obsah-tema-konstrukce")).toContainText("Trojúhelníky");
  await page.getByTestId("a2-obsah-kronika").locator("summary").click();
  await expect(page.getByTestId("a2-obsah-kronika").locator("li").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
