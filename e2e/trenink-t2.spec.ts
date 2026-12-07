import { test, expect } from "@playwright/test";
import {
  vyhodnotOdpoved, novyStav, zeptatSe, predvybranaUroven, naplanuj, ulohyUrovne, testovaUloha, chciTezsi,
  ZEPTAT_ZNOVU_PO_DNECH, type StavUrovne, type VysledekOdpovedi,
} from "../src/lib/adaptivni";
import { stejnyTyp, MAX_STEJNY_TYP } from "../src/lib/pestrost";
import { examples, examples5 } from "../src/data/examples";
import { dovednostUlohy, TESTOVE } from "../src/lib/dovednosti";
import { nastavUroven } from "./pomoc-uroven";

/**
 * Nový trénink, krok T2: úroveň se přizpůsobuje rychlosti a správnosti, „Jak ti to jde?“ při prvním vstupu,
 * úroveň Začínám, čip úrovně s „Chci těžší“ a hodnocení na konci tréninku.
 */

const OC = 60_000;
const rychle: VysledekOdpovedi = { napoprve: true, ms: 20_000, ocekavanoMs: OC };
const pomalu: VysledekOdpovedi = { napoprve: true, ms: 50_000, ocekavanoMs: OC };
const spatne: VysledekOdpovedi = { napoprve: false, ms: 20_000, ocekavanoMs: OC };
const projdi = (s: StavUrovne, odp: VysledekOdpovedi[]) => {
  const zmeny: (string | null)[] = [];
  for (const o of odp) { const r = vyhodnotOdpoved(s, o); s = r.stav; zmeny.push(r.zmena); }
  return { s, zmeny };
};

test.describe("pravidla úrovně (bez prohlížeče)", () => {
  test("2× rychle a správně = o úroveň výš, pomalá odpověď rychlé počítání vynuluje", () => {
    expect(projdi(novyStav(1, "volba"), [rychle, rychle]).s.u).toBe(2);
    expect(projdi(novyStav(1, "volba"), [rychle, pomalu]).s.u).toBe(1);
    expect(projdi(novyStav(1, "volba"), [pomalu, rychle, rychle]).zmeny).toEqual([null, null, "nahoru"]);
  });

  test("3× správně za sebou i pomalu = o úroveň výš (Karel 1. 12. 2026), chyba řadu vynuluje", () => {
    expect(projdi(novyStav(1, "volba"), [pomalu, pomalu, pomalu]).zmeny).toEqual([null, null, "nahoru"]);
    expect(projdi(novyStav(1, "volba"), [pomalu, pomalu, spatne, pomalu, pomalu]).s.u).toBe(1);
    expect(projdi(novyStav(3, "volba"), [pomalu, pomalu, pomalu]).zmeny).toEqual([null, null, "testova"]);
    // Starší uložený stav bez počítadla správných
    const stary = { u: 1, kdy: 0, rychle: 0, chyby: 0, zdroj: "volba" } as StavUrovne;
    expect(projdi(stary, [pomalu, pomalu, pomalu]).s.u).toBe(2);
  });

  test("nápověda po krocích: 1. stupeň se do řady počítá, od 2. stupně úroveň neposouvá ani nesráží", () => {
    expect(projdi(novyStav(1, "volba"), [{ ...pomalu, napovedaUroven: 1 }, pomalu, pomalu]).s.u).toBe(2);
    const r = projdi(novyStav(1, "volba"), [pomalu, pomalu, { ...pomalu, napovedaUroven: 2 }, { ...pomalu, napovedaUroven: 4 }]);
    expect(r.s.u).toBe(1);
    expect(r.s.spravne).toBe(2);
    expect(projdi(novyStav(1, "volba"), [pomalu, pomalu, { ...pomalu, napovedaUroven: 3 }, pomalu]).s.u).toBe(2);
    // S nápovědou to není rychlá odpověď
    expect(projdi(novyStav(1, "volba"), [{ ...rychle, napovedaUroven: 1 }, rychle]).s.u).toBe(1);
  });

  test("rychlá = pod polovinou očekávaného času, napoprvé, bez nápovědy, aspoň 1,5 s", () => {
    expect(projdi(novyStav(1, "volba"), [{ ...rychle, napoveda: true }, rychle]).s.u).toBe(1);
    expect(projdi(novyStav(1, "volba"), [{ ...rychle, ms: 800 }, rychle]).s.u).toBe(1);
    expect(projdi(novyStav(1, "volba"), [{ ...rychle, ms: 31_000 }, rychle]).s.u).toBe(1);
    expect(projdi(novyStav(1, "volba"), [{ ...rychle, ocekavanoMs: null }, rychle]).s.u).toBe(1);
  });

  test("2 chyby po sobě = o úroveň níž, z Lehké až na Začínám, níž už ne", () => {
    expect(projdi(novyStav(2, "volba"), [spatne, spatne]).s.u).toBe(1);
    expect(projdi(novyStav(2, "volba"), [spatne, pomalu, spatne]).s.u).toBe(2);
    expect(projdi(novyStav(2, "volba"), [spatne, { ...pomalu, napovedaUroven: 4 }, spatne]).s.u).toBe(2);
    expect(projdi(novyStav(1, "volba"), [spatne, { napoprve: null, preskoceno: true, ms: null, ocekavanoMs: OC }]).s.u).toBe(0);
    expect(projdi(novyStav(0, "volba"), [spatne, spatne, spatne, spatne]).s.u).toBe(0);
  });

  test("nejvyšší úroveň zvládnutá rychle = testová úloha, úroveň zůstává", () => {
    const r = projdi(novyStav(3, "volba"), [rychle, rychle]);
    expect(r.zmeny).toEqual([null, "testova"]);
    expect(r.s.u).toBe(3);
  });

  test("„Nevím, vyzkoušej mě“: první 3 odpovědi posouvají hned (nejníž Lehká), pak normální pravidla", () => {
    expect(projdi(novyStav(2, "zkouska"), [pomalu, spatne, spatne]).s.u).toBe(1);
    expect(projdi(novyStav(2, "zkouska"), [pomalu, pomalu, spatne]).s.u).toBe(2);
    const r = projdi(novyStav(2, "zkouska"), [pomalu, pomalu, pomalu, pomalu]);
    expect(r.s.u).toBe(3);
    expect(r.s.zkouska).toBeUndefined();
  });

  test("„Chci těžší“ o úroveň výš, nejvýš Těžká", () => {
    expect(chciTezsi(novyStav(0, "volba")).u).toBe(1);
    expect(chciTezsi(novyStav(3, "volba")).u).toBe(3);
  });

  test("ptát se jen poprvé a po 14 dnech pauzy; předvybraná volba nikdy Začínám", () => {
    const ted = Date.now();
    expect(zeptatSe(null, false, ted)).toBe(true);
    expect(zeptatSe(null, true, ted)).toBe(false);
    expect(zeptatSe(novyStav(2, "volba", ted - 3 * 86_400_000), true, ted)).toBe(false);
    expect(zeptatSe(novyStav(2, "volba", ted - (ZEPTAT_ZNOVU_PO_DNECH + 1) * 86_400_000), true, ted)).toBe(true);
    expect(predvybranaUroven(null, 0)).toBe(1);
    expect(predvybranaUroven(null, 0.8)).toBe(2);
    expect(predvybranaUroven(null, undefined)).toBeNull();
    expect(predvybranaUroven(novyStav(0, "volba"), 0.8)).toBe(0);
  });
});

test.describe("výběr úloh podle úrovně (bez prohlížeče)", () => {
  const karty = new Map();

  test("sada je z vybrané úrovně, pestrá a bez opakování; Začínám = nejkratší lehké úlohy", () => {
    for (const zdroj of [examples, examples5]) {
      for (const tema of new Set(zdroj.map((e) => e.tema))) {
        const pool = zdroj.filter((e) => e.tema === tema && dovednostUlohy(e) !== TESTOVE);
        for (const u of [0, 1, 2, 3] as const) {
          const naUrovni = ulohyUrovne(pool, u);
          const sada = naplanuj(pool, u, [], 7, karty);
          expect(sada.length, `${tema} ${u}`).toBe(Math.min(7, pool.length));
          expect(new Set(sada.map((e) => e.id)).size).toBe(sada.length);
          if (naUrovni.length >= 7) for (const e of sada) expect(naUrovni.includes(e), `${tema} ${u}: ${e.id}`).toBe(true);
          const typy: typeof pool = [];
          for (const e of naUrovni) if (!typy.some((t) => stejnyTyp(t, e))) typy.push(e);
          if (naUrovni.length >= 14 && typy.length >= 4) {
            for (const e of sada) expect(sada.filter((x) => stejnyTyp(x, e)).length, `${tema} ${u}: ${e.id}`).toBeLessThanOrEqual(MAX_STEJNY_TYP);
          }
        }
        const l1 = pool.filter((e) => e.obtiznost === 1);
        const l0 = ulohyUrovne(pool, 0);
        if (l1.length >= 4) {
          expect(l0.length).toBeLessThan(l1.length);
          const max0 = Math.max(...l0.map((e) => e.cas_sekund));
          for (const e of l1.filter((x) => !l0.includes(x))) expect(e.cas_sekund).toBeGreaterThanOrEqual(max0);
        }
      }
    }
  });

  test("přeplánování zbytku: nové úlohy navazují na odehrané, nic se neopakuje", () => {
    const pool = examples.filter((e) => e.tema === "geometrie" && dovednostUlohy(e) !== TESTOVE);
    const uz = naplanuj(pool, 1, [], 3, karty);
    const dal = naplanuj(pool, 2, uz, 4, karty);
    expect(dal).toHaveLength(4);
    for (const e of dal) expect(uz.some((x) => x.id === e.id)).toBe(false);
    for (const e of dal) expect(e.obtiznost).toBe(2);
    const vse = [...uz, ...dal];
    for (const e of vse) expect(vse.filter((x) => stejnyTyp(x, e)).length, e.id).toBeLessThanOrEqual(MAX_STEJNY_TYP);
  });

  test("testová úloha je z testových příkladů tématu a ještě v sadě nebyla", () => {
    const testove = examples.filter((e) => e.tema === "zlomky" && dovednostUlohy(e) === TESTOVE);
    const t = testovaUloha(testove, testove.slice(0, 3));
    expect(t).not.toBeNull();
    expect(testove.slice(0, 3).some((x) => x.id === t!.id)).toBe(false);
  });
});

/** Špatná odpověď a přeskočení (tlačítko Přeskočit se v kartě ukáže až po první chybě). */
async function odpovezSpatne(page: import("@playwright/test").Page) {
  const pred = await page.getByTestId("sezeni").getAttribute("data-aktualni");
  const skip = page.getByRole("button", { name: /Přeskočit úlohu/ }).first();
  // Karta s psaním ukáže Přeskočit až po první chybě, karty s výběrem ho mají hned
  if (!(await skip.isVisible())) {
    const input = page.locator("input[type=text]:visible").first();
    await input.fill("987654");
    await input.press("Enter");
    await skip.waitFor({ state: "visible", timeout: 5_000 });
  }
  await skip.click();
  await expect.poll(() => page.getByTestId("sezeni").getAttribute("data-aktualni", { timeout: 300 }).catch(() => null), { timeout: 10_000 }).not.toBe(pred);
}

const ulohy = async (page: import("@playwright/test").Page) =>
  (await page.getByTestId("sezeni").getAttribute("data-ulohy"))!.split(",").map((id) => examples.find((e) => e.id === id)!);

test.describe("trénink v prohlížeči", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  });

  test("poprvé se zeptá „Jak ti to jde?“, volba „Chci rovnou těžké“ dá těžké úlohy", async ({ page }) => {
    await page.goto("/trenink?tema=zlomky");
    await expect(page.getByTestId("jak-ti-to-jde")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("uroven-zacit")).toBeDisabled();
    await page.getByTestId("uroven-volba-3").click();
    await page.getByTestId("uroven-zacit").click();
    await expect(page.getByTestId("uroven-cip")).toHaveAttribute("data-uroven", "3");
    await expect(page.getByTestId("uroven-cip")).toContainText("Těžká");
    for (const e of await ulohy(page)) expect(e.obtiznost, e.id).toBe(3);
    // Po návratu se už neptá
    await page.reload();
    await expect(page.getByTestId("uroven-cip")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("jak-ti-to-jde")).toHaveCount(0);
    const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(w.s).toBeLessThanOrEqual(w.c + 1);
  });

  test("dvakrát přeskočeno = o úroveň níž, zpráva od Hexíka a lehčí zbytek sady", async ({ page }) => {
    await nastavUroven(page, "zlomky:*", 2);
    await page.goto("/trenink?tema=zlomky");
    await expect(page.getByTestId("uroven-cip")).toHaveAttribute("data-uroven", "2", { timeout: 20_000 });
    // Ve vývojovém režimu se úvodní sada skládá dvakrát (React Strict Mode): počkat, až se ustálí, jinak se přeskočení
    // může trefit do úlohy, kterou druhé složení vymění
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    await odpovezSpatne(page);
    await expect(page.getByTestId("uroven-zprava")).toHaveCount(0);
    await odpovezSpatne(page);
    await expect(page.getByTestId("uroven-zprava")).toHaveAttribute("data-zmena", "dolu");
    await expect(page.getByTestId("uroven-cip")).toHaveAttribute("data-uroven", "1");
    const sada = await ulohy(page);
    expect(sada).toHaveLength(7);
    for (const e of sada.slice(2)) expect(e.obtiznost, e.id).toBe(1);
  });

  test("„Chci těžší“ přidá úroveň hned a „změnit“ ji nastaví ručně", async ({ page }) => {
    await nastavUroven(page, "zlomky:*", 1);
    await page.goto("/trenink?tema=zlomky");
    await expect(page.getByTestId("uroven-cip")).toHaveAttribute("data-uroven", "1", { timeout: 20_000 });
    // Ve vývojovém režimu se úvodní sada skládá dvakrát (React Strict Mode): počkat, až se ustálí
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    const prvni = await page.getByTestId("sezeni").getAttribute("data-aktualni");
    await page.getByTestId("uroven-tezsi").click();
    await expect(page.getByTestId("uroven-cip")).toHaveAttribute("data-uroven", "2");
    await expect(page.getByTestId("uroven-zprava")).toHaveAttribute("data-zmena", "nahoru");
    // Aktuální úloha zůstane, další jsou těžší
    await expect(page.getByTestId("sezeni")).toHaveAttribute("data-aktualni", prvni!);
    for (const e of (await ulohy(page)).slice(1)) expect(e.obtiznost, e.id).toBe(2);
    await page.getByTestId("uroven-zmenit").click();
    await expect(page.getByTestId("jak-ti-to-jde")).toBeVisible();
    await page.getByTestId("uroven-volba-0").click();
    await page.getByTestId("uroven-zacit").click();
    await expect(page.getByTestId("uroven-cip")).toHaveAttribute("data-uroven", "0");
    await expect(page.getByTestId("uroven-cip")).toContainText("Začínám");
  });

  test("konec tréninku: posun úrovně a „Jaké to bylo?“, Lehké = příště o úroveň výš", async ({ page }) => {
    test.setTimeout(60_000);
    await nastavUroven(page, "zlomky:*", 1);
    await page.goto("/trenink?tema=zlomky");
    await expect(page.getByTestId("uroven-cip")).toBeVisible({ timeout: 20_000 });
    for (let i = 0; i < 7; i++) await odpovezSpatne(page);
    await expect(page.getByTestId("hodnoceni-treninku")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("hodnoceni-posun")).toContainText("Lehká → Začínám");
    // Okno „První trénink dokončen!“ se ukáže jen poprvé a hodnocení překryje
    const prvni = page.getByRole("button", { name: "Pokračovat v tréninku" });
    // načítá se se zpožděním, proto počkat až 5 s
    await prvni.click({ timeout: 5_000 }).catch(() => {});
    await page.getByTestId("hodnoceni-lehke").click();
    await expect(page.getByTestId("hodnoceni-dik")).toBeVisible();
    const u = await page.evaluate(() => JSON.parse(localStorage.getItem("matemax-urovne")!)["zlomky:*"].u);
    expect(u).toBe(1);
  });
});

test("admin: Učení → Trénink ukáže posuny úrovní a hodnocení (demo)", async ({ page, context }) => {
  await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
  await page.goto("/admin/novy/uceni?tab=trenink&demo=1");
  await expect(page.getByTestId("a2-prizpusobeni")).toContainText("Šla nahoru");
  await expect(page.getByTestId("a2-hodnoceni")).toContainText("Akorát");
  const w = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
  expect(w.s).toBeLessThanOrEqual(w.c + 1);
});

test("Začínám: úlohy označené jako základ mají přednost před nejkratšími lehkými", () => {
  const pool = examples.filter((e) => e.tema === "zlomky" && e.obtiznost === 1 && dovednostUlohy(e) !== TESTOVE);
  const nejdelsi = [...pool].sort((a, b) => b.cas_sekund - a.cas_sekund).slice(0, 2).map((e) => ({ ...e, zaklad: true }));
  const upraveny = [...pool.filter((e) => !nejdelsi.some((z) => z.id === e.id)), ...nejdelsi];
  const l0 = ulohyUrovne(upraveny, 0);
  for (const z of nejdelsi) expect(l0.some((e) => e.id === z.id), z.id).toBe(true);
  expect(l0.length).toBe(ulohyUrovne(pool, 0).length);
});
