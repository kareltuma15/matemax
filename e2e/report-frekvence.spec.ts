import { test, expect, type BrowserContext } from "@playwright/test";
import fs from "fs";
import {
  MOZNOSTI_FREKVENCE, jePrvniPondeliMesice, normalizujFrekvenci, obdobiReportu, pondeliTydneDne, posilatReport, posunDen, zmenaZaMesic,
} from "../src/lib/report-frekvence";
import { buildReportHtml, type ReportData } from "../src/lib/report-rodice";

// Frekvence reportu rodičům (24. 11. 2026): volba na /rodice/nastaveni musí odpovídat tomu, co pondělní cron
// (vercel.json „0 6 * * 1“) opravdu dělá. Týdně = každé pondělí, Měsíčně = první pondělí v měsíci, Neposílat = nic.
// „Dvakrát týdně“ s týdenním cronem nikdy nefungovalo, proto ze stránky zmizelo a stará hodnota = týdně.

/** Všechna pondělí roku jako YYYY-MM-DD. */
function pondeliRoku(rok: number): string[] {
  const out: string[] = [];
  for (let d = `${rok}-01-01`; d < `${rok + 1}-01-01`; d = posunDen(d, 1)) {
    if (pondeliTydneDne(d) === d) out.push(d);
  }
  return out;
}

test.describe("kdy cron report pošle", () => {
  test("týdně = každé pondělí, neposílat = nikdy", () => {
    const pondeli = pondeliRoku(2027);
    expect(pondeli).toHaveLength(52);
    expect(pondeli.every((d) => posilatReport("weekly", d))).toBe(true);
    expect(pondeli.some((d) => posilatReport("vypnuto", d))).toBe(false);
  });

  test("měsíčně = přesně první pondělí v každém měsíci", () => {
    const poslane = pondeliRoku(2027).filter((d) => posilatReport("monthly", d));
    expect(poslane).toHaveLength(12);
    expect(new Set(poslane.map((d) => d.slice(5, 7))).size).toBe(12);
    expect(poslane.every((d) => Number(d.slice(8, 10)) <= 7)).toBe(true);
    // Prosinec 2026: 30. 11. je ještě listopad, první pondělí prosince je 7. 12.
    expect(posilatReport("monthly", "2026-11-30")).toBe(false);
    expect(posilatReport("monthly", "2026-12-07")).toBe(true);
    expect(posilatReport("monthly", "2026-12-14")).toBe(false);
    expect(posilatReport("monthly", "2027-02-01")).toBe(true);
  });

  test("ruční opakování cronu později v týdnu rozhodne stejně jako pondělní běh", () => {
    expect(jePrvniPondeliMesice("2026-12-08")).toBe(true); // úterý po 7. 12.
    expect(jePrvniPondeliMesice("2026-12-01")).toBe(false); // úterý v týdnu od 30. 11.
    expect(pondeliTydneDne("2026-11-29")).toBe("2026-11-23"); // neděle patří k pondělí před ní
  });

  test("stará hodnota „twice“, chybějící řádek i nesmysl = týdně", () => {
    for (const v of ["twice", null, undefined, "", "daily"]) {
      expect(normalizujFrekvenci(v)).toBe("weekly");
      expect(posilatReport(v, "2026-11-30")).toBe(true);
    }
    expect(obdobiReportu("monthly")).toBe("mesic");
    expect(obdobiReportu("twice")).toBe("tyden");
  });

  test("změna odhadu za měsíc jen proti záznamu starému aspoň 4 týdny", () => {
    const tydny = [{ d: "2026-11-02", b: 18 }, { d: "2026-11-09", b: 19 }, { d: "2026-11-23", b: 22 }];
    expect(zmenaZaMesic(tydny, 24, "2026-12-07")).toBe(5); // proti 9. 11.
    expect(zmenaZaMesic(tydny.slice(2), 24, "2026-12-07")).toBeNull(); // historie kratší než měsíc
  });
});

test.describe("stránka nastavení nabízí jen to, co cron umí", () => {
  test("volby: Týdně, Měsíčně, Neposílat; žádné Dvakrát týdně ani výběr dne", () => {
    expect(MOZNOSTI_FREKVENCE.map((m) => m.value)).toEqual(["weekly", "monthly", "vypnuto"]);
    const zdroj = fs.readFileSync("src/app/(app)/rodice/nastaveni/page.tsx", "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, ""); // komentáře nehledat
    expect(zdroj).toContain("MOZNOSTI_FREKVENCE");
    expect(zdroj).not.toMatch(/Dvakrát týdně|"twice"|Den odeslání|send_day|Neděle 18:00/);
    // Vykání rodičům: žádné „ty“ tvary v popiscích.
    for (const m of MOZNOSTI_FREKVENCE) expect(`${m.label} ${m.popis}`).not.toMatch(/\b(tvůj|tvoje|můžeš|chceš)\b/i);
  });
});

test.describe("e-mail podle období", () => {
  const data: ReportData = {
    childName: "Tomáš", weekDate: "7. prosince 2026", weekTotal: 180, lastWeekTotal: 150, streak: 4, accuracy: 71,
    odhad: { trida: 9, celkem: 24, max: 50, bezDat: false, cil: null, temata: [], nejvicBodu: null, tydny: [], zmena: 5 },
  };

  test("týdenní report zůstává týdenní", () => {
    const html = buildReportHtml(data);
    expect(html).toContain("Týdenní přehled · 7. prosince 2026");
    expect(html).toContain("příkladů za týden");
    expect(html).toContain("od minulého týdne");
    expect(html).not.toContain("Měsíční");
  });

  test("měsíční report mluví o 4 týdnech, ne o týdnu", () => {
    const html = buildReportHtml({ ...data, obdobi: "mesic" });
    expect(html).toContain("Měsíční přehled · 7. prosince 2026");
    expect(html).toContain("za poslední 4 týdny");
    expect(html).toContain("příkladů za 4 týdny");
    expect(html).toContain("O 30 příkladů víc než předchozí 4 týdny.");
    expect(html).not.toMatch(/Týdenní přehled|za týden|minulý týden|minulého týdne/);
  });
});

test("API: neznámou frekvenci (i starou „twice“) nastavení neuloží", async ({ request }) => {
  expect((await request.post("/api/parent-settings", { data: { report_frequency: "monthly" } })).status()).toBe(401);
  // Kontrola hodnoty proběhne dřív než ověření účtu, takže falešný token stačí a nic se nezapíše.
  const spatne = await request.post("/api/parent-settings", {
    headers: { Authorization: "Bearer falesny" }, data: { report_frequency: "twice" },
  });
  expect(spatne.status()).toBe(400);
});

test("náhled e-mailu: přepínač Měsíční ukáže měsíční report", async ({ page }) => {
  await page.goto("/report-preview");
  const nahled = page.frameLocator("[data-testid=report-nahled]");
  await expect(nahled.locator("body")).toContainText("Týdenní přehled", { timeout: 20_000 });
  await page.getByTestId("report-nahled-mesicni").click();
  await expect(nahled.locator("body")).toContainText("Měsíční přehled");
  await expect(nahled.locator("body")).toContainText("příkladů za 4 týdny");
});

// /rodice/nastaveni hlídá přihlášení rodiče na serveru (src/proxy.ts), falešná relace v prohlížeči tam
// projde jen při lokálním běhu s vypnutou ochranou stránky. Jinak se test přeskočí (ověřeno ručně 24. 11.).
async function falesnaRelaceRodice(context: BrowserContext) {
  const env = fs.readFileSync(".env.local", "utf8");
  const ref = new URL(env.match(/NEXT_PUBLIC_SUPABASE_URL=(\S+)/)![1].replace(/["']/g, "")).hostname.split(".")[0];
  const user = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "rodic@example.com", app_metadata: {}, user_metadata: {}, created_at: "2026-10-01T00:00:00Z" };
  const relace = { access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 86400, user };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(relace)).toString("base64url"), domain: "localhost", path: "/" }]);
  await context.route("**/auth/v1/user**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(user) }));
  // Nic z testu nesmí dojít do skutečné databáze ani do hlášení chyb (falešný token by tam zapsal error_client).
  await context.route("**/rest/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await context.route("**/api/error-report", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }));
}

for (const sirka of [320, 375]) {
  test(`nastavení ${sirka} px: stará volba „twice“ se ukáže jako Týdně, uloží se Měsíčně`, async ({ page, context }) => {
    await page.setViewportSize({ width: sirka, height: 760 });
    await falesnaRelaceRodice(context);
    const ulozeno: unknown[] = [];
    await page.route("**/api/parent-settings", async (r) => {
      if (r.request().method() === "POST") {
        ulozeno.push(r.request().postDataJSON());
        return r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
      }
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ report_frequency: "twice", inactive_alert: true }) });
    });
    await page.goto("/rodice/nastaveni");
    test.skip(page.url().includes("/rodice/prihlaseni"), "stránku chrání přihlášení na serveru");

    const moznosti = page.getByTestId("frekvence-moznosti");
    await expect(moznosti).toBeVisible({ timeout: 20_000 });
    await expect(moznosti).not.toContainText("Dvakrát");
    await expect(page.getByText("Den odeslání")).toHaveCount(0);
    await expect(page.getByTestId("frekvence-weekly").locator("input")).toBeChecked();
    await expect(page.getByTestId("frekvence-monthly")).toContainText("první pondělí v měsíci");

    await page.getByTestId("frekvence-monthly").click();
    await page.getByRole("button", { name: "Uložit nastavení" }).click();
    await expect(page.getByRole("button", { name: /Uloženo/ })).toBeVisible();
    expect(ulozeno).toEqual([{ report_frequency: "monthly", inactive_alert: true }]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(sirka);
  });
}
