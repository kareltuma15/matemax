import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { cislaPenez, dlazdicePenez, dlazdiceZapojeni, krokyPremium, platbyZUdalosti, pouzitiFunkci } from "../src/lib/admin2/analytika-zbytek";

// Zbytek staré Analytiky v novém adminu (8. 12. 2026): zapojení a herní funkce, poznámky do grafu, pondělní report,
// na čem čísla stojí (Analytika) a peníze ve stylu Wixu (Růst → Peníze). Staré stránky přesměrují do nové Analytiky.

const ev = (event_name: string, created_at: string, properties: Record<string, unknown>, user_id: string | null = "U1") => ({ event_name, created_at, properties, user_id });

test.describe("výpočet (bez prohlížeče)", () => {
  test("Platby z webhooků: jen Kč, haléře na koruny, nový zákazník = první faktura nebo Pas", () => {
    const p = platbyZUdalosti([
      ev("invoice_paid", "2026-12-01T10:00:00Z", { castka: 9900, mena: "czk", duvod: "subscription_create" }),
      ev("invoice_paid", "2026-12-02T10:00:00Z", { castka: 9900, mena: "czk", duvod: "subscription_cycle" }),
      ev("pas_zaplacen", "2026-12-03T10:00:00Z", { castka: 39900, mena: "czk" }),
      ev("invoice_paid", "2026-12-03T10:00:00Z", { castka: 500, mena: "eur" }),
      ev("charge_refunded", "2026-12-04T10:00:00Z", { castka: 9900, mena: "czk" }),
      ev("page_viewed", "2026-12-04T10:00:00Z", {}),
    ]);
    expect(p.map((x) => [x.druh, x.castka, x.nove])).toEqual([["predplatne", 99, true], ["predplatne", 99, false], ["pas", 399, true], ["vraceno", 99, false]]);

    const webhooky = [{ typ: "customer.subscription.deleted", den: "2026-12-05" }, { typ: "invoice.payment_failed", den: "2026-12-05" }, { typ: "invoice.payment_failed", den: "2026-11-20" }];
    const a = cislaPenez(p, webhooky, "2026-12-01", "2026-12-08");
    expect(a).toEqual({ prijem: 99 + 99 + 399 - 99, plateb: 3, novych: 2, zrusenych: 1, vraceno: 99, selhalo: 1 });
    const b = cislaPenez(p, webhooky, "2026-11-01", "2026-11-30");
    expect(b).toMatchObject({ prijem: 0, selhalo: 1 });
    const d = Object.fromEntries(dlazdicePenez(a, b).map((x) => [x.id, x]));
    expect(d.prijem).toMatchObject({ hodnota: 498, predchozi: 0, kc: true });
    expect(d.selhalo.mensiJeLepsi).toBe(true);
    expect(dlazdicePenez(a, null).every((x) => x.predchozi === null)).toBe(true);
  });

  test("Kroky k platbě: různí lidé otevřeli Premium a začali platit, zaplatili jen noví", () => {
    const ud = [
      ev("premium_viewed", "2026-12-05T10:00:00Z", {}, "U1"),
      ev("premium_viewed", "2026-12-05T11:00:00Z", {}, "U1"),
      ev("premium_viewed", "2026-12-06T10:00:00Z", {}, "U2"),
      ev("checkout_started", "2026-12-06T10:05:00Z", {}, "U2"),
    ];
    const platby = platbyZUdalosti([ev("invoice_paid", "2026-12-06T10:10:00Z", { castka: 9900, mena: "czk", duvod: "subscription_create" }, "U2")]);
    const k = krokyPremium(ud.map((u) => ({ ...u, p: u.properties })), platby, "2026-12-01", "2026-12-08");
    expect(k.map((x) => x.pocet)).toEqual([2, 1, 1]);
  });

  test("Zapojení: na aktivního žáka za týden, úspěšnost v %, bez minut se ukáže pomlčka", () => {
    const a = { aktivnich: 4, minut: 560, odpovedi: 280, spravne: 210, dniTreninku: 24 };
    const b = { aktivnich: 2, minut: null, odpovedi: 70, spravne: 35, dniTreninku: 6 };
    const d = Object.fromEntries(dlazdiceZapojeni(a, b, 14).map((x) => [x.id, x]));
    expect(d.minut).toMatchObject({ hodnota: 70, predchozi: null });
    expect(d.odpovedi).toMatchObject({ hodnota: 35, predchozi: 17.5 });
    expect(d.dni).toMatchObject({ hodnota: 3, predchozi: 1.5 });
    expect(d.uspesnost).toMatchObject({ hodnota: 75, predchozi: 50, format: "procenta" });
    expect(dlazdiceZapojeni({ ...a, aktivnich: 0 }, null, 7)[0].hodnota).toBeNull();
  });

  test("Herní funkce: jen aktivní žáci v období, každý žák jednou, seřazeno", () => {
    const ud = [
      ev("feature_used", "2026-12-05T10:00:00Z", { f: "truhla" }, "U1"),
      ev("feature_used", "2026-12-06T10:00:00Z", { f: "truhla" }, "U1"),
      ev("feature_used", "2026-12-06T10:00:00Z", { f: "truhla" }, "U2"),
      ev("feature_used", "2026-12-06T10:00:00Z", { f: "mise" }, "U3"),
      ev("feature_used", "2026-11-01T10:00:00Z", { f: "mise" }, "U2"),
      ev("feature_used", "2026-12-06T10:00:00Z", { f: "boss" }, "CIZI"),
    ];
    const f = pouzitiFunkci(ud, ["U1", "U2", "U3", "U4"], "2026-12-01", "2026-12-08");
    expect(f[0]).toMatchObject({ k: "truhla", zaku: 2, podil: 50 });
    expect(f.find((x) => x.k === "mise")).toMatchObject({ zaku: 1, podil: 25 });
    expect(f.find((x) => x.k === "boss")!.zaku).toBe(0);
  });
});

async function prihlas(context: BrowserContext) {
  await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
}
async function bezPreteceni(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `přetékání při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}

test("Analytika: zapojení, herní funkce, poznámka v grafu, pondělní report, na čem čísla stojí; mobil", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/analytika?demo=1");
  await expect(page.getByTestId("a2-an-zapojeni")).toContainText("Odpovědí na žáka", { timeout: 30_000 });
  await expect(page.getByTestId("a2-an-funkce")).toContainText("Truhly");
  await expect(page.getByTestId("a2-znacka").first()).toBeAttached();
  await expect(page.getByTestId("a2-an-poznamky")).toContainText("Ukázková poznámka");
  await expect(page.getByTestId("a2-an-report")).toContainText("Ukázkový pondělní report");
  await expect(page.getByTestId("a2-an-kvalita")).toBeVisible();
  await page.getByTestId("a2-poznamka").locator("summary").click();
  await expect(page.getByTestId("a2-poznamka").locator("input[type=date]")).toBeVisible();
  await page.screenshot({ path: ".shots/admin-analytika-zbytek-1440.png", fullPage: true });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: ".shots/admin-analytika-zbytek-375.png", fullPage: true });
});

test("Růst → Peníze: dlaždice proti minulému období, příjem po dnech, od Premium k platbě, teď; mobil", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/novy/rust?demo=1&tab=penize");
  await expect(page.getByTestId("a2-pn-dlazdice").locator(".a2-andl-x")).toHaveCount(6, { timeout: 30_000 });
  await expect(page.getByTestId("a2-pn-dlazdice")).toContainText("Kč");
  await expect(page.getByTestId("a2-pn-graf")).toContainText("Pas do přijímaček");
  await expect(page.getByTestId("a2-pn-cesta")).toContainText("Otevřeli Premium");
  await expect(page.getByTestId("a2-pn-ted")).toContainText("měsíčně");
  await expect(page.getByTestId("a2-pn-testy")).toContainText("Propojených účtů");
  await page.screenshot({ path: ".shots/admin-penize-1440.png", fullPage: true });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: ".shots/admin-penize-375.png", fullPage: true });
});

test("Staré stránky Analytika a Statistiky přesměrují do nové Analytiky", async ({ page, context }) => {
  await prihlas(context);
  for (const stara of ["/admin/analytika", "/admin/navstevnost"]) {
    await page.goto(stara);
    await expect(page).toHaveURL(/\/admin\/novy\/analytika/, { timeout: 30_000 });
  }
});
