import { test, expect, type Page } from "@playwright/test";
import { AUTOMATICKE_ZPRAVY } from "../src/lib/admin2/automaticke-zpravy";
import { dalsiDny, pocetPrehledu, rozdelPrijemce, stavUlohy, type Beh, type VstupZaka } from "../src/lib/admin2/co-kdy";
import { PRIPOMINKY } from "../src/lib/emaily/katalog";
import { nahledZpravy } from "../src/lib/emaily/nahledy";
import { coPoslat, rozhodni, type VstupRozhodnuti } from "../src/lib/emaily/rozhodnuti";
import { casBehu, hodinaPrahy, nejblizsiBeh, vyhled } from "../src/lib/emaily/vyhled";
import type { Zak } from "../src/lib/admin2/typy";

// Přehled „co kdy chodí“ v adminu (návrh schválený 1. 1. 2027): stejná pravidla jako ostrý běh v 16:00.

const v = (x: Partial<VstupRozhodnuti> = {}): VstupRozhodnuti => ({
  trida: 9, registrace: "2026-11-01", emailPotvrzen: true, testovaci: false, diagnostika: "2026-11-02", treninky: ["2027-01-10"],
  planTest: null, stav: { odhlaseno: false, odeslano: {}, historie: [] }, dnes: "2027-01-11", ted: casBehu("2027-01-11"), ...x,
});

test.describe("co kdy chodí: výpočet (bez prohlížeče)", () => {
  test("důvod vždy odpovídá rozhodnutí a česky se skloňuje", () => {
    expect(rozhodni(v())).toMatchObject({ posle: null, klic: "pauza" });
    expect(rozhodni(v({ dnes: "2027-01-10", ted: casBehu("2027-01-10") }))).toMatchObject({ posle: null, klic: "trenoval" });
    expect(rozhodni(v({ dnes: "2027-01-13", ted: casBehu("2027-01-13") }))).toEqual({ posle: "styska", klic: "posle", duvod: "3 dny bez tréninku" });
    expect(rozhodni(v({ dnes: "2027-01-17", ted: casBehu("2027-01-17") })).duvod).toBe("7 dní bez tréninku");
    expect(rozhodni(v({ stav: { odhlaseno: true, odeslano: {}, historie: [] } })).klic).toBe("odhlaseno");
    expect(rozhodni(v({ testovaci: true })).klic).toBe("testovaci");
  });

  test("výhled: 3. den Stýská se mi, 7. den Hexík usnul, potom ticho", () => {
    expect(vyhled(v(), "2027-01-11", 21).map((p) => [p.den, p.posle])).toEqual([["2027-01-13", "styska"], ["2027-01-17", "spi"]]);
    // včerejší připomínka v 16:00 dnešní běh v 16:00 neblokuje (mezi běhy je 24 hodin)
    const vcera = v({ treninky: ["2027-01-05"], dnes: "2027-01-12", stav: { odhlaseno: false, odeslano: { styska: casBehu("2027-01-11") }, historie: [casBehu("2027-01-11")] } });
    expect(vyhled(vcera, "2027-01-12", 1)[0]?.posle).toBe("spi");
  });

  test("výhled projde den po dni stejně, jako by běžel ostrý běh", () => {
    for (let i = 0; i < 40; i++) {
      const start = v({ treninky: i % 3 ? [`2026-12-${String(10 + (i % 20)).padStart(2, "0")}`] : [], diagnostika: i % 2 ? "2026-12-28" : null, registrace: "2026-12-27", trida: i % 4 ? 9 : 5 });
      const ostre: string[] = [];
      let stav = start.stav;
      for (let d = 1; d <= 14; d++) {
        const den = `2027-01-${String(d).padStart(2, "0")}`, ted = casBehu(den);
        const p = coPoslat({ ...start, stav, dnes: den, ted });
        if (p) { ostre.push(`${den} ${p}`); stav = { ...stav, odeslano: { ...stav.odeslano, [p]: ted }, historie: [...(stav.historie ?? []), ted] }; }
      }
      expect(vyhled(start, "2027-01-01", 14).map((p) => `${p.den} ${p.posle}`)).toEqual(ostre);
    }
  });

  test("nejbližší běh: dopoledne dnes, po odeslání zítra; v létě o hodinu později", () => {
    expect(nejblizsiBeh(new Date("2027-01-11T09:00:00Z"), "2027-01-11")).toBe("2027-01-11");
    expect(nejblizsiBeh(new Date("2027-01-11T15:00:30Z"), "2027-01-11")).toBe("2027-01-12");
    expect(hodinaPrahy("2027-01-11")).toBe("16:00");
    expect(hodinaPrahy("2027-04-05")).toBe("17:00");
    expect(hodinaPrahy("2027-01-11", 6)).toBe("7:00");
  });

  test("rozdělení: kdo dostane, ostatní ve skupinách, testovací účet nikde", () => {
    const vse: VstupZaka[] = [
      { id: "a", vstup: v({ treninky: ["2027-01-08"] }) }, { id: "b", vstup: v() }, { id: "c", vstup: v({ testovaci: true }) },
      { id: "d", vstup: v({ stav: { odhlaseno: true, odeslano: {}, historie: [] } }) },
    ];
    const r = rozdelPrijemce(vse, "2027-01-11");
    expect(r.dostanou).toEqual([{ id: "a", posle: "styska", duvod: "3 dny bez tréninku" }]);
    expect(r.bez.map((s) => [s.klic, s.ids])).toEqual([["pauza", ["b"]], ["odhlaseno", ["d"]]]);
  });

  test("další dny: 100 dní, pondělní přehled jen pro Premium a potvrzené, den online testu", () => {
    const zak = (id: string, premium: Zak["premium"], premium_do: string | null = null) => ({ id, premium, premium_do }) as Zak;
    const zaci = [zak("a", "stripe"), zak("b", "zdarma"), zak("c", "zkusebni", "2027-01-02T10:00:00Z"), zak("d", "pas", "2027-04-30T21:59:59Z")];
    const rodic = (deti: string[], report: "tydne" | "mesicne" | "vypnuto", overeno = true) => ({ email: deti[0], deti, overeno, od: "", report });
    const rodice = [rodic(["a", "b"], "tydne"), rodic(["c"], "tydne"), rodic(["d"], "mesicne"), rodic(["a"], "vypnuto"), rodic(["d"], "tydne", false)];
    expect(pocetPrehledu(rodice, zaci, "2027-01-04")).toBe(2); // první pondělí: týdenní i měsíční
    expect(pocetPrehledu(rodice, zaci, "2027-01-11")).toBe(1);
    const dny = dalsiDny([{ id: "a", vstup: v({ treninky: ["2027-01-01"], dnes: "2027-01-01" }) }], { od: "2027-01-02", dnu: 13, rodice, zaci, testy: ["2027-01-09"] });
    const den = (d: string) => dny.find((x) => x.den === d)?.polozky.map((p) => p.id || p.nazev);
    expect(den("2027-01-02")).toEqual(["sto_dni"]);
    expect(den("2027-01-04")).toEqual(["report", "sto_dni", "Připomínky"]);
    expect(den("2027-01-09")).toEqual(["test_den", "Připomínky"]); // 8 dní bez tréninku a týdenní strop se právě uvolnil
  });

  test("Dnes samo: čeká, odešlo, nepovedlo se, neproběhlo", () => {
    const T = Date.parse("2027-01-11T15:00:00Z"), M = 60_000;
    const beh = (x: Partial<Beh> = {}): Beh => ({ uloha: "x", zacatek: "2027-01-11T15:00:10Z", konec: "2027-01-11T15:00:20Z", ok: true, vysledek: { n: 3, ch: 0 }, chyba: null, ...x });
    const p = (o: Record<string, unknown>) => ({ odeslo: Number(o.n), neodeslo: Number(o.ch) });
    expect(stavUlohy(undefined, T, T - M, p, "půjde 3")).toEqual({ stav: "ceka", text: "půjde 3" });
    expect(stavUlohy(undefined, T, T + 30 * M, p)).toMatchObject({ stav: "chyba", text: "neproběhlo" });
    expect(stavUlohy(beh(), T, T + 30 * M, p)).toEqual({ stav: "ok", text: "odešlo 3" });
    expect(stavUlohy(beh({ vysledek: { n: 0, ch: 0 } }), T, T + 30 * M, p)).toEqual({ stav: "nic", text: "nikomu" });
    expect(stavUlohy(beh({ vysledek: { n: 2, ch: 1 } }), T, T + 30 * M, p)).toMatchObject({ stav: "chyba", text: "1 neodešlo" });
    expect(stavUlohy(beh({ ok: false, chyba: "HTTP 500" }), T, T + 30 * M, p)).toMatchObject({ stav: "chyba", proc: "HTTP 500" });
  });

  test("seznam obsahuje každou připomínku a každá zpráva s náhledem ho opravdu má", () => {
    const ids = AUTOMATICKE_ZPRAVY.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["uvitani", ...PRIPOMINKY]) expect(ids).toContain(id);
    for (const x of AUTOMATICKE_ZPRAVY) for (const t of [5, 9] as const) {
      const n = nahledZpravy(x.id, t);
      expect(!!n, x.id).toBe(x.nahled);
      if (n) { expect(n.predmet.length).toBeGreaterThan(5); expect(n.html, x.id).not.toMatch(/undefined|NaN/); }
    }
    expect(nahledZpravy("premium_mesic", 9)?.html).not.toBe(nahledZpravy("premium", 9)?.html);
  });
});

async function bezPreteceni(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
  }
}

test.describe("co kdy chodí: admin s demo daty", () => {
  test.skip(!process.env.ADMIN2_E2E, "potřebuje dev server s ADMIN2_E2E=1");
  test.beforeEach(async ({ context }) => { await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]); });

  test("první záložka Zpráv: nejbližší odeslání, proč ostatní ne, dny, cesta a seznam", async ({ page }) => {
    await page.goto("/admin/novy/zpravy");
    await expect(page.getByTestId("a2-ck-nejblizsi")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("a2-tab-kdy")).toHaveAttribute("aria-current", "page");
    await page.getByTestId("a2-ck-proc").locator("> summary").click();
    await expect(page.getByTestId("a2-ck-proc").locator(".a2-ck-skupina").first()).toBeVisible();
    await expect(page.locator(".a2-ck-tab > a")).toHaveCount(AUTOMATICKE_ZPRAVY.length);
    await bezPreteceni(page);
    await page.getByTestId("a2-ck-z-styska").click();
    await expect(page.getByTestId("a2-ck-detail")).toContainText("3. až 6. den bez tréninku", { timeout: 30_000 });
  });

  test("detail: podoba pro obě třídy, pravidlo, výsledek, komu přišla; zkouška jen mně", async ({ page }) => {
    await page.goto("/admin/novy/zpravy/sablona/styska");
    const ram = page.getByTestId("a2-ck-nahled");
    await expect(ram).toBeVisible({ timeout: 30_000 });
    await expect.poll(async () => (await ram.boundingBox())?.height ?? 0).toBeGreaterThan(600);
    // celý e-mail bez useknutí: patička je v rámu vidět
    await expect.poll(() => ram.evaluate((f: HTMLIFrameElement) => f.contentDocument!.documentElement.scrollHeight - f.clientHeight)).toBeLessThanOrEqual(2);
    await page.getByRole("link", { name: "5. třída" }).click();
    await expect(page.getByRole("link", { name: "5. třída" })).toHaveAttribute("aria-current", "true", { timeout: 30_000 });
    await expect(page.getByTestId("a2-ck-vysledek")).toContainText("Odesláno");
    await bezPreteceni(page);
    await page.getByTestId("a2-ck-zkusebni").click();
    await expect(page.getByText("nic se neposlalo")).toBeVisible();
    await page.getByRole("link", { name: "Komu přišla" }).click();
    await expect(page.getByTestId("a2-jen-sablona")).toContainText("Stýská se mi", { timeout: 30_000 });
    for (const t of await page.getByTestId("a2-odeslane-radek").allInnerTexts()) expect(t).toContain("Stýská se mi");
  });

  test("každý detail se otevře, neznámý ne", async ({ page }) => {
    test.slow();
    for (const x of AUTOMATICKE_ZPRAVY) {
      const r = await page.goto(`/admin/novy/zpravy/sablona/${x.id}`);
      expect(r?.status(), x.id).toBe(200);
      await expect(page.getByTestId("a2-ck-detail")).toBeVisible();
      await bezPreteceni(page);
    }
    await page.goto("/admin/novy/zpravy/sablona/neexistuje");
    await expect(page.getByTestId("a2-ck-detail")).toHaveCount(0);
  });

  test("karta žáka ukáže příští e-mail, Dnes ukáže, co proběhne samo", async ({ page }) => {
    await page.goto("/admin/novy/zaci/00000000-0000-4000-8000-000000000004?tab=zpravy");
    await expect(page.getByTestId("a2-pristi-email")).toBeVisible({ timeout: 30_000 });
    await bezPreteceni(page);
    await page.goto("/admin/novy");
    await expect(page.getByTestId("a2-dnes-samo")).toContainText("E-maily žákům", { timeout: 30_000 });
    await expect(page.getByTestId("a2-dnes-samo")).toContainText("Upozornění do telefonu");
    await bezPreteceni(page);
  });

  test("stará adresa E-maily vede do Zpráv; upozornění se zprávou rovnou do Schránky", async ({ page }) => {
    await page.goto("/admin/emaily");
    await expect(page).toHaveURL(/\/admin\/novy\/zpravy$/);
    await page.goto("/admin/novy/zpravy?druh=chyba_ulohy");
    await expect(page.getByTestId("a2-tab-schranka")).toHaveAttribute("aria-current", "page", { timeout: 30_000 });
  });
});
