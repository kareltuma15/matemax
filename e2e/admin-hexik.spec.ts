import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { prehledHexika, jakSeUci, type Udalost } from "../src/lib/admin2/hexik";
import { sekundPobytu, MAX_SEKUND } from "../src/lib/mereni-hexik";
import type { Odpoved } from "../src/lib/admin2/uceni";

// Admin „Hexík a hra“ a záložka „Jak se učí“ (mockup schválený 1. 12. 2026) a měření na pozadí appky.

const A = "a", B = "b", ADMIN = "admin";
const u = (event_name: string, user_id: string, properties: Record<string, unknown>, h = 1): Udalost => ({ event_name, user_id, properties, created_at: new Date(Date.now() - h * 3_600_000).toISOString() });

test.describe("výpočty (bez prohlížeče)", () => {
  test("čas v části: pod 3 s se nezapíše, nad 30 minut se usekne", () => {
    expect(sekundPobytu(2400)).toBeNull();
    expect(sekundPobytu(45_000)).toBe(45);
    expect(sekundPobytu(5 * 3_600_000)).toBe(MAX_SEKUND);
  });

  test("Hexík a hra: krystaly, žáci neutrácí, čas v částech, nákupy a truhly jen počítaných žáků", () => {
    const sbirky = new Map([[A, { ziskano: 1219, utraceno: 0, mam: ["x", "y"], otevreno: 1, nasazeno: { 9: { cepice: "x" } } }], [B, { ziskano: 300, utraceno: 120, mam: ["z"], otevreno: 0, nasazeno: {} }], [ADMIN, { ziskano: 9999, utraceno: 0 }]]);
    const ud = [
      u("hexik_cas", A, { cast: "satnik", s: 40 }), u("hexik_cas", A, { cast: "satnik", s: 20 }), u("hexik_cas", B, { cast: "obchudek", s: 90 }),
      u("feature_used", A, { f: "mise" }), u("feature_used", B, { f: "boss" }), u("feature_used", ADMIN, { f: "mise" }),
      u("obchod_nakup", B, { id: "lampa", nazev: "Lampička", cena: 120, druh: "vybaveni" }), u("obchod_nakup", ADMIN, { id: "x", nazev: "X", cena: 1 }),
      u("truhla_otevrena", A, { truhla: "denni", vzacnost: "vzacna", odmena: "Šála", nova: true, krystaly: 0 }),
    ];
    const p = prehledHexika([A, B], sbirky as never, ud, new Map([[A, 5], [ADMIN, 30]]));
    expect([p.ziskano, p.utraceno, p.truhly, p.minut, p.mise, p.boss]).toEqual([1519, 120, 1, 5, 1, 1]);
    expect(p.zaci.map((z) => [z.id, z.stav])).toEqual([[A, "neutraci"], [B, "utraci"]]);
    expect(p.casti[0]).toMatchObject({ klic: "obchudek", sekund: 90 });
    expect(p.casti.find((c) => c.klic === "satnik")).toMatchObject({ otevreni: 2, sekund: 60 });
    expect(p.nakupy).toHaveLength(1);
    expect(p.truhlyLog[0]).toMatchObject({ odmena: "Šála", vzacnost: "vzacna" });
  });

  test("Jak se učí: správně napoprvé, stupně nápovědy, posuny a odchody", () => {
    const o = (uloha_id: string, ok: boolean, st: number, cas = 30_000) => ({ user_id: A, uloha_id, tema: "zlomky", dovednost: null, uroven: 2, trida: 9, rezim: "trenink", poradi: 1, pokus: 1, spravne: ok, spravne_napoprve: ok, odpoved: null, cas_ms: cas, napoveda: st > 0, postup: false, preskoceno: false, created_at: "2026-12-01T10:00:00Z", napoveda_uroven: st }) as Odpoved;
    const j = jakSeUci([o("Z1", true, 0, 20_000), o("Z1", false, 2), o("Z2", true, 4, 60_000), o("Z1", true, 1)], [
      u("uroven_zmena", A, { tema: "zlomky", od: 1, do: 2, zmena: "nahoru", zdroj: "algoritmus" }), u("uroven_zmena", A, { od: 2, do: 1, zmena: "dolu" }),
      u("trenink_odchod", A, { odpovedi: 3, celkem: 10, spravne: 2, tema: "zlomky" }), u("training_completed", A, {}), u("training_completed", ADMIN, {}),
    ], [A]);
    expect(j.odpovedi).toBe(4);
    expect(j.napoprve).toBe(75);
    expect(j.medianMs).toBe(30_000);
    expect(j.napoveda.stupne).toEqual([1, 1, 0, 1]);
    expect(j.napoveda.ulohy[0]).toMatchObject({ id: "Z1", pocet: 2, prumer: 1.5 });
    expect(j.souhrnPosunu).toEqual({ nahoru: 1, dolu: 1, testova: 0 });
    expect(j.dokonceno).toBe(1);
    expect(j.medianOdchodu).toBe(3);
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

test("Hexík a hra: čísla, části sekce, žáci, nákupy, truhly a herní prvky; mobil bez přetékání", async ({ page, context }) => {
  await prihlas(context);
  await page.goto("/admin/novy/hexik?demo=1");
  const kpi = page.getByTestId("a2-hexik-kpi");
  await expect(kpi).toBeVisible({ timeout: 30_000 });
  await expect(kpi.locator(".a2-kpi > div")).toHaveCount(6);
  await expect(kpi).toContainText("krystalů získáno");
  await expect(page.getByTestId("a2-hexik-cast").first()).toBeVisible();
  await expect(page.getByTestId("a2-hexik-nakupy")).toContainText("💎");
  await expect(page.getByTestId("a2-hexik-truhly")).toContainText("Šála");
  await expect(page.getByTestId("a2-hra")).toContainText("Využití herních prvků");
  await expect(page.getByTestId("a2-nav-hexik").first()).toHaveAttribute("aria-current", "page");
  await bezPreteceni(page);
});

test("Učení → Jak se učí: čísla, nápověda po krocích, posuny úrovní, kde trénink končí; staré Hra a krystaly vede do nové sekce", async ({ page, context }) => {
  await prihlas(context);
  await page.goto("/admin/novy/uceni?tab=jak&demo=1");
  await expect(page.getByTestId("a2-jak-kpi")).toContainText("správně napoprvé", { timeout: 30_000 });
  await expect(page.getByTestId("a2-jak-napoveda")).toContainText("Kam se dívat");
  await expect(page.getByTestId("a2-jak-uloha").first()).toBeVisible();
  await expect(page.getByTestId("a2-jak-posuny")).toContainText("nahoru");
  await expect(page.getByTestId("a2-jak-konec")).toContainText("odešel");
  await bezPreteceni(page);
  await page.goto("/admin/novy/uceni?tab=hra&demo=1");
  await expect(page).toHaveURL(/\/admin\/novy\/hexik/);
});
