import { test, expect, type Page } from "@playwright/test";
import { minulyTyden, tydenVKostce, shrnutiProClauda, vyhodnot, nactiExperimenty, klicZapisu } from "../src/lib/admin2/plan";
import { KRONIKA } from "../src/lib/obsah-kronika";
import { demoData } from "../src/lib/admin2/demo";
import { mapaDnu } from "../src/lib/admin2/metriky";
import { demoUdalosti, navstevy, stranky, formular } from "../src/lib/admin2/navstevy";
import { trychtyr, trychtyrUctu, kohorty } from "../src/lib/admin2/rust";
import { jeTicho } from "../src/lib/admin-push";
import { stavHry } from "../src/lib/admin2/hra";

/** Admin 2.1, fáze B4: Plán (týden v kostce, kronika s vyhodnocením, kalendář) a Systém (limity, zálohy, souhlasy). Demo data. */

async function bezPreteceni(page: Page) {
  const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
  expect(w.s, "stránka nesmí přetékat do strany").toBeLessThanOrEqual(w.c + 1);
}

test.describe("plán (bez prohlížeče)", () => {
  test("minulý týden je pondělí až neděle; shrnutí pro Clauda bez jmen, e-mailů a ID", () => {
    expect(minulyTyden("2026-12-02")).toEqual({ od: "2026-11-23", do: "2026-11-29", predOd: "2026-11-16", predDo: "2026-11-22" });
    expect(minulyTyden("2026-11-30").od).toBe("2026-11-23");
    const d = demoData();
    const zaci = d.zaci.filter((z) => !z._testovaci && !z._admin);
    const t = tydenVKostce(zaci, mapaDnu(d.aktivita));
    const md = shrnutiProClauda(t, [{ klic: "x", pravidlo: "x", oblast: "aktivace", titulek: "Test", proc: "Proč", lide: zaci.slice(0, 3).map((z) => z.id), akce: { typ: "odkaz", text: "x", href: "/" }, priorita: 1 }], []);
    expect(md).toContain("Žák 1");
    for (const z of zaci) { expect(md).not.toContain(z.id); if (z.jmeno) expect(md).not.toContain(z.jmeno); if (z.email) expect(md).not.toContain(z.email); }
  });

  test("vyhodnocení změny: stejní žáci před a po, neúplné období se tak označí", () => {
    const d = demoData();
    const zaci = d.zaci.filter((z) => !z._testovaci && !z._admin);
    const v = vyhodnot("2026-11-20", { proc: "", sledovat: "dny_tydne", vyhodnotit: "2026-12-04" }, zaci, mapaDnu(d.aktivita), "2026-11-27");
    expect(v.hotovo).toBe(false);
    expect(v.zakladPred).toBe(v.zakladPo);
    const a = vyhodnot("2026-11-01", { proc: "", sledovat: "aktivace", vyhodnotit: "2026-11-15" }, zaci, mapaDnu(d.aktivita), "2026-11-27");
    expect(a.hotovo).toBe(true);
  });
});

test.describe("růst a chování (bez prohlížeče)", () => {
  test("trychtýř neroste a každý krok obsahuje jen lidi z předchozího; účty zvlášť", () => {
    // Demo návštěvy se generují od „teď“ a návštěva se dělí podle dne (Praha): podle denní doby běhu testu
    // pak některá přejde přes půlnoc a druhá půlka nemá kroky. Proto pevné „teď“.
    const realneTed = Date.now;
    Date.now = () => Date.parse("2026-12-02T12:00:00Z");
    let ud: ReturnType<typeof demoUdalosti>;
    try { ud = demoUdalosti("2026-11-02T12:00:00.000Z"); } finally { Date.now = realneTed; }
    for (const v of ["registrace", "uvod", "email", "vysledky"] as const) {
      const k = trychtyr(ud, v);
      for (let i = 1; i < k.length; i++) {
        expect(k[i].lide.length, `${v}: ${k[i].nazev}`).toBeLessThanOrEqual(k[i - 1].lide.length);
        for (const o of k[i].lide) expect(k[i - 1].lide).toContain(o);
        expect(k[i].lide.length + k[i].odpadli.length).toBe(k[i - 1].lide.length);
      }
    }
    const d = demoData();
    const zaci = d.zaci.filter((z) => !z._testovaci && !z._admin);
    const u = trychtyrUctu(zaci, "2026-09-01", "2026-12-31");
    for (let i = 1; i < u.length; i++) expect(u[i].lide.length).toBeLessThanOrEqual(u[i - 1].lide.length);
    for (const r of kohorty(zaci, mapaDnu(d.aktivita))) for (const t of r.tydny) expect(t.aktivni.length).toBeLessThanOrEqual(r.zaci.length);
    const st = stranky(ud);
    for (const x of st) { expect(x.vstupni).toBeLessThanOrEqual(x.lide); expect(x.lide).toBeLessThanOrEqual(x.zobrazeni); }
    const f = formular(ud, "/registrace");
    expect(f.zacali).toBeLessThanOrEqual(f.otevreli);
    expect(navstevy(ud).every((n) => n.kroky.length > 0)).toBe(true);
  });
});

test.describe("upozornění a hra (bez prohlížeče)", () => {
  test("tiché hodiny přes půlnoc i přes den; herní prvky jen z aktivních", () => {
    expect(jeTicho({ ticheOd: 22, ticheDo: 7 }, 23)).toBe(true);
    expect(jeTicho({ ticheOd: 22, ticheDo: 7 }, 3)).toBe(true);
    expect(jeTicho({ ticheOd: 22, ticheDo: 7 }, 7)).toBe(false);
    expect(jeTicho({ ticheOd: 13, ticheDo: 15 }, 14)).toBe(true);
    expect(jeTicho({ ticheOd: 13, ticheDo: 15 }, 16)).toBe(false);
    expect(jeTicho({ ticheOd: 8, ticheDo: 8 }, 8)).toBe(false);
    const zaci = demoData().zaci.filter((z) => !z._testovaci && !z._admin);
    const sb = new Map(zaci.map((z, i) => [z.id, { otevreno: i % 2, ziskano: 100, utraceno: 40 }]));
    const h = stavHry(zaci, sb, new Date().toISOString().slice(0, 10));
    for (const p of h.prvky) for (const id of p.lide) expect(h.aktivni).toContain(id);
    expect(h.ziskano - h.utraceno).toBe(zaci.length * 60);
  });
});

test("manifest aplikace MateMax Admin a souhrn bez tajemství nic nespustí", async ({ request }) => {
  const m = await request.get("/admin-manifest.webmanifest");
  expect(m.ok()).toBe(true);
  const j = await m.json();
  expect(j.name).toBe("MateMax Admin");
  expect(j.start_url).toBe("/admin/novy");
  const c = await request.post("/api/cron/admin-souhrn");
  expect(c.status()).toBe(401);
});

test.describe("nový admin, fáze B4 (demo data)", () => {
  test.beforeEach(async ({ context }) => { await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]); });

  test("Plán: týden v kostce, navržené úkoly, kopírování pro Clauda, kronika a kalendář", async ({ page }) => {
    await page.goto("/admin/novy/plan?demo=1&tab=tyden");
    await expect(page.getByTestId("a2-tyden")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("a2-tyden")).toContainText("Pravidelní");
    await expect(page.getByTestId("a2-kopirovat-claude")).toBeVisible();
    // Kronika ukazuje 8 nejnovějších zápisů; demo sleduje dopad jen u prvního zápisu o odměnách. Jak přibývá obsah,
    // ten zápis z výběru vypadne – vyhodnocení „Před: … po: …“ pak kontrolujeme jen, když je vidět (výpočet hlídá test výše).
    await page.goto("/admin/novy/plan?demo=1&tab=kalendar");
    const kronika = page.getByTestId("a2-kronika");
    const zapisy = KRONIKA.zapisy.filter((x) => x.datum).sort((a, b) => (a.datum! < b.datum! ? 1 : -1)).slice(0, 8);
    await expect(kronika).toContainText(zapisy[0].popis.split(/[:(]/)[0].slice(0, 80).trim());
    const sledovany = Object.keys(await nactiExperimenty(true))[0];
    if (zapisy.some((x) => klicZapisu(x) === sledovany)) await expect(kronika).toContainText("Před:");
    else await expect(kronika.getByRole("button", { name: "Sledovat dopad" }).first()).toBeVisible();
    await expect(page.getByTestId("a2-kalendar")).toContainText("Přijímačky");
  });

  test("Kdo je za čísly: úprava čísel, Učení: hra a krystaly, Systém: upozornění na telefon", async ({ page }) => {
    await page.goto("/admin/novy/metriky");
    await page.getByTestId("a2-upravit-dlazdice").click();
    await expect(page.getByTestId("a2-dlazdice-editor")).toContainText("Pravidelní");
    await page.goto("/admin/novy/uceni?tab=hra");
    await expect(page.getByTestId("a2-hra")).toContainText("Využití herních prvků");
    await page.goto("/admin/novy/nastaveni/telefon");
    await expect(page.getByTestId("a2-upozorneni-nastaveni")).toContainText("Denní souhrn");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", /admin-manifest/);
  });

  test("Systém: limity tarifů, záloha, souhlasy", async ({ page }) => {
    await page.goto("/admin/novy/nastaveni/zaloha");
    await expect(page.getByTestId("a2-limity")).toContainText("Resend");
    await expect(page.getByTestId("a2-limity")).toContainText("Poslední záloha");
    await page.goto("/admin/novy/nastaveni/zabezpeceni");
    await expect(page.getByTestId("a2-souhlasy")).toContainText("Návrh uchovávání");
  });

  test("Růst: přehled (cesta k platbě, registrace po týdnech, retence), trychtýř po lidech, zdroje s generátorem odkazů, retence, peníze", async ({ page }) => {
    await page.goto("/admin/novy/rust");
    await expect(page.getByTestId("a2-cesta")).toContainText("Založili účet", { timeout: 30_000 });
    await expect(page.getByTestId("a2-cesta").locator(".a2-krok")).toHaveCount(8);
    await expect(page.getByTestId("a2-reg-tydny")).toBeVisible();
    await expect(page.getByTestId("a2-retence-prehled")).toContainText("%");
    await page.getByTestId("a2-tab-trychtyr").click();
    await expect(page.getByTestId("a2-trychtyr").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("admin2")).toContainText("Odeslali registraci");
    await page.getByTestId("a2-tab-zdroje").click();
    await expect(page.getByTestId("a2-zdroje")).toContainText("Přímo / neznámo");
    await page.locator("#gen-nazev").fill("Leták ZŠ Týn prosinec");
    await expect(page.getByTestId("a2-odkaz")).toContainText("utm_source=letak&utm_campaign=letak-zs-tyn-prosinec");
    await page.getByTestId("a2-tab-retence").click();
    await expect(page.getByTestId("a2-retence")).toBeVisible();
    await page.getByTestId("a2-tab-penize").click();
    await expect(page.getByTestId("a2-penize")).toContainText("měsíčně");
  });

  test("Chování: obrazovky se scrollem, kliky, návštěvy po lidech, formuláře", async ({ page }) => {
    await page.goto("/admin/novy/chovani");
    await expect(page.getByTestId("a2-obrazovky")).toContainText("Úvodní stránka", { timeout: 30_000 });
    await page.getByTestId("a2-tab-kliky").click();
    await expect(page.getByTestId("a2-kliky")).toBeVisible();
    await page.getByTestId("a2-tab-navstevy").click();
    await expect(page.getByTestId("a2-navstevy")).toContainText("Návštěvník");
    await page.getByTestId("a2-tab-formulare").click();
    await expect(page.getByTestId("a2-formulare")).toContainText("U kterého pole odcházejí");
  });

  for (const sirka of [320, 375]) {
    test(`mobil ${sirka} px: Plán a Systém bez přetečení`, async ({ page }) => {
      await page.setViewportSize({ width: sirka, height: 800 });
      for (const url of ["/admin/novy/plan?demo=1", "/admin/novy/nastaveni", "/admin/novy/rust", "/admin/novy/rust?tab=zdroje", "/admin/novy/rust?tab=retence", "/admin/novy/chovani", "/admin/novy/chovani?tab=navstevy", "/admin/novy/chovani?tab=formulare", "/admin/novy/uceni?tab=hra"]) {
        await page.goto(url);
        await expect(page.getByTestId("admin2")).toBeVisible({ timeout: 30_000 });
        await bezPreteceni(page);
      }
    });
  }
});
