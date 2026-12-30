import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { hexikZaka, vhledHexika } from "../src/lib/admin2/hexik-zak";
import type { Udalost } from "../src/lib/admin2/hexik";
import { demoData } from "../src/lib/admin2/demo";

// Záložka Hexík v kartě žáka (Karel schválil mockup 8. 12. 2026, část 1).

const ID = "00000000-0000-4000-8000-000000000001";
const DNES = "2026-12-08";
const u = (event_name: string, created_at: string, properties: Record<string, unknown>): Udalost => ({ event_name, user_id: ID, created_at, properties });

test.describe("výpočet (bez prohlížeče)", () => {
  const stav = {
    ziskano: 934, utraceno: 180, mam: ["k9-cepice-zimni", "k9-satek", "k9-satek"], otevreno: 11,
    maxOdhad: { 9: 27 }, nasazeno: { 9: { hlava: "k9-cepice-zimni" } },
    mise: { d: DNES, hotove: ["a", "b"], serie: 3, maxSerie: 5, tezke: 0 },
    boss: { pokusy: ["2026-11-23", "2026-11-30"], porazeno: ["2026-11-30"] },
    dny: { "2026-12-07": { n: 20, ok: 15, tr: 1, m: 3 }, "2026-12-05": { n: 10, ok: 6 }, "2026-12-06": { n: 0, ok: 0, tr: 1 } },
    denniOdemcena: DNES, denniOtevrena: "2026-12-07", comboRekord: 12,
  };
  const ud = [
    u("obchod_nakup", "2026-12-07T16:42:00Z", { id: "lampa", nazev: "Lampička", cena: 120, druh: "vybaveni" }),
    u("obchod_nakup", "2026-12-02T10:00:00Z", { id: "x", nazev: "Šála", cena: 60, druh: "odmena" }),
    u("truhla_otevrena", "2026-12-07T16:30:00Z", { truhla: "denni", vzacnost: "bezna", odmena: "Šála", nova: false, krystaly: 0 }),
    u("truhla_otevrena", "2026-12-05T16:30:00Z", { truhla: "zlata", vzacnost: "vzacna", odmena: "Polární záře", nova: true, krystaly: 0 }),
    u("hexik_cas", "2026-12-07T16:00:00Z", { cast: "obchudek", s: 90 }), u("hexik_cas", "2026-12-06T16:00:00Z", { cast: "satnik", s: 30 }), u("hexik_cas", "2026-12-07T16:10:00Z", { cast: "obchudek", s: 30 }),
    u("feature_used", "2026-12-06T18:05:00Z", { f: "boss" }),
  ];

  test("krystaly, etapa, truhly, mise, čas v částech a graf po dnech", () => {
    const h = hexikZaka(stav as never, 9, ud, new Map([["2026-12-07", 6], ["2026-12-06", 4]]), new Set(["2026-12-07", "2026-12-05"]), DNES);
    expect(h.ma).toBe(true);
    expect([h.zustatek, h.ziskano, h.utraceno, h.nakupu, h.veci]).toEqual([754, 934, 180, 2, 2]);
    expect(h.etapa).toBe(3);
    expect(h.etapaNazev).toBe("Zkušený");
    expect(h.dalsiEtapa).toEqual({ nazev: "Expert", od: 35 });
    expect(h.truhly).toMatchObject({ celkem: 11, denni: 1, zlata: 1, ostatni: 0, vzacne: 1, legendy: 0, cekaDenni: true });
    expect(h.mise).toEqual({ serie: 3, maxSerie: 5, za30: 3, dnes: 2 });
    expect(h.boss).toEqual({ pokusy: 2, porazeno: 1 });
    expect(h.casti[0]).toMatchObject({ klic: "obchudek", sekund: 120, otevreni: 2 });
    expect(h.minut30).toBe(10);
    expect(h.dny).toHaveLength(30);
    expect(h.dny.at(-1)!.d).toBe(DNES);
    expect(h.dny.find((d) => d.d === "2026-12-07")).toMatchObject({ n: 20, ok: 15, utraceno: 120, truhly: 1, mise: 3, minut: 6, trenoval: true });
    expect(h.dny.find((d) => d.d === "2026-12-06")).toMatchObject({ trenoval: false, minut: 4 });
    expect(h.udalosti[0]).toMatchObject({ ikona: "🛒", krystaly: -120 });
    expect(h.udalosti.some((x) => x.text.includes("Zlatá truhla: Polární záře"))).toBe(true);
  });

  test("věty o hře jen z faktů", () => {
    const h = hexikZaka(stav as never, 9, ud, new Map([["2026-12-07", 6], ["2026-12-06", 4]]), new Set(["2026-12-07", "2026-12-05"]), DNES);
    expect(h.vhled[0]).toBe("Za 30 dní trénoval 2 dny, v 1 z nich si otevřel truhlu, splnil misi nebo zašel do sekce Hexík.");
    expect(h.vhled).toContain("1 den přišel jen za Hexíkem bez tréninku.");
    expect(h.vhled).toContain("Utratil 180 krystalů, zůstatek 754.");
    expect(h.vhled).toContain("Čeká na něj neotevřená denní truhla.");
    expect(vhledHexika({ dny: [], zustatek: 0, utraceno: 0, sady: [], cekaDenni: false, minut30: 0, ma: false })[0]).toContain("zatím nerozehrál");
    expect(vhledHexika({ dny: [], zustatek: 340, utraceno: 0, sady: [], cekaDenni: false, minut30: 0, ma: true })).toContain("Má 340 krystalů a ještě nic nekoupil.");
  });

  test("bez Sbírky: prázdný stav, nic nespadne", () => {
    const h = hexikZaka(null, 5, [], new Map(), new Set(), DNES);
    expect(h.ma).toBe(false);
    expect(h.etapa).toBe(1);
    expect(h.zustatek).toBe(0);
    expect(h.udalosti).toEqual([]);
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

test("karta žáka → řádek Hexík: karta Hexíka, věty, graf, truhly, události; mobil bez přetékání", async ({ page, context }) => {
  await prihlas(context);
  await page.setViewportSize({ width: 1280, height: 900 });
  // ukázkový žák s nejvíc dny tréninku, který má Sbírku (v demu ji nemá každý třetí)
  const aktivni = demoData().zaci.filter((z) => !z._testovaci && !z._admin && Number(z.id.slice(-2)) % 3 !== 0).sort((a, b) => b.dny_celkem - a.dny_celkem)[0];
  await page.goto(`/admin/novy/zaci/${aktivni.id}?tab=hexik&demo=1`);
  await expect(page.getByTestId("a2-hexik-karta")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("a2-rada-hexik").locator("a").first()).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByTestId("a2-hexik-cisla").locator("> div")).toHaveCount(6);
  await expect(page.getByTestId("a2-hexik-karta")).toContainText("etapa");
  await expect(page.getByTestId("a2-hexik-vhled")).toContainText("Pomáhá mu hra trénovat?");
  await expect(page.getByTestId("a2-hexik-graf")).toBeVisible();
  await expect(page.getByTestId("a2-hexik-karta")).toContainText("Nasazeno:");
  await expect(page.getByTestId("a2-hexik-karta")).not.toContainText(/[59]-(hlava|oci|krk|ruce|nohy)-/);
  await expect(page.getByTestId("a2-hexik-udalosti").locator(".a2-hudalost").first()).toBeVisible();
  await page.screenshot({ path: ".shots/admin-hexik-zak-1280.png", fullPage: true });
  await bezPreteceni(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: ".shots/admin-hexik-zak-375.png", fullPage: true });
  await page.getByTestId("a2-hexik-graf").screenshot({ path: ".shots/admin-hexik-zak-graf-375.png" });
});
