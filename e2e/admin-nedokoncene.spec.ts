import { test, expect, type BrowserContext } from "@playwright/test";
import { dotazNaPlatbu, nedokoncene, pripadyPlateb, statistikaPlateb, type Prihlaska, type UdalostPlatby } from "../src/lib/admin2/nedokoncene";
import { dalsiKrok } from "../src/lib/admin2/dalsi-krok";

// Karel 30. 12. 2026: kdo otevřel platbu a nezaplatil, má být v adminu vidět a jít mu napsat.
const prihlas = (c: BrowserContext) => c.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
const TED = Date.parse("2027-01-05T15:06:00Z");
const pred = (h: number) => new Date(TED - h * 3_600_000).toISOString();
const ev = (event_name: string, h: number, properties: Record<string, unknown> = {}, user_id = "u1"): UdalostPlatby => ({ user_id, event_name, created_at: pred(h), properties });
const otevrel = (h: number, co = "pas", platba = "cs_1", dal: Record<string, unknown> = {}, u = "u1") => ev("platba_otevrena", h, { co, castka: co === "pas" ? 29900 : co === "mesicne" ? 9900 : 19900, platba, ...dal }, u);
const zive = (ud: UdalostPlatby[], prihl = new Map<string, Prihlaska>(), premium = new Map()) => nedokoncene(pripadyPlateb(ud, prihl, premium), prihl, TED);

test("nedokončená platba: až po hodině, nejdéle 7 dní, víc otevření je jeden případ", () => {
  expect(zive([otevrel(0.5)])).toHaveLength(0);
  expect(zive([otevrel(2)])).toMatchObject([{ userId: "u1", nazev: "Pas do přijímaček", castka: 299, rodic: false }]);
  expect(zive([otevrel(24 * 7 + 1)])).toHaveLength(0);
  const tri = zive([otevrel(30, "mesicne", "a"), otevrel(20, "pas", "b"), otevrel(3, "pas", "c")]);
  expect(tri).toHaveLength(1);
  expect(tri[0]).toMatchObject({ platba: "c", co: "pas" });
  expect(zive([otevrel(30), otevrel(0.2, "pas", "cs_2")])).toHaveLength(0); // právě to zkouší znovu
});

test("zaplacení případ uzavře, obnovení předplatného ne", () => {
  expect(zive([otevrel(5), ev("pas_zaplacen", 4)])).toHaveLength(0);
  expect(zive([otevrel(5), ev("invoice_paid", 4, { duvod: "subscription_create" })])).toHaveLength(0);
  expect(zive([otevrel(5), ev("invoice_paid", 4, { duvod: "subscription_cycle" })])).toHaveLength(1);
  expect(zive([ev("pas_zaplacen", 6), otevrel(5)])).toHaveLength(1);
  expect(zive([otevrel(5), ev("pas_zaplacen", 4, {}, "u2")])).toHaveLength(1);
  // Zpráva o platbě nedorazila, ale účet už Premium má; měsíční předplatitel, který nedokončil Pas, zůstává
  expect(zive([otevrel(5, "mesicne")], new Map(), new Map([["u1", "stripe"]]))).toHaveLength(0);
  expect(zive([otevrel(5, "pas")], new Map(), new Map([["u1", "stripe"]]))).toHaveLength(1);
});

test("online test: podle přihlášky, po konci termínu zmizí, píše se rodiči", () => {
  const p = (x: Partial<Prihlaska> = {}) => new Map<string, Prihlaska>([["e1", { zaplaceno: false, termin: "2027-01-09T09:00:00Z", konec: "2027-01-09T19:00:00Z", rodic: true, ...x }]]);
  const o = otevrel(20, "online_test", "t", { prihlaska: "e1" });
  const [n] = zive([o], p());
  expect(n).toMatchObject({ rodic: true, castka: 199 });
  expect(n.nazev).toMatch(/^Online test 9\.\s?1\.$/);
  expect(zive([o], p({ zaplaceno: true }))).toHaveLength(0);
  expect(zive([o], p({ konec: pred(1) }))).toHaveLength(0);
  expect(zive([o, ev("pas_zaplacen", 2)], p())).toHaveLength(1);
  expect(zive([o, ev("online_test_zaplacen", 2, { prihlaska: "e1" })], p())).toHaveLength(0);
  expect(dotazNaPlatbu(n).text).toContain("Dobrý den");
});

test("napsáno, neřešit a nové otevření; tlačítko a statistika", () => {
  const [n] = zive([otevrel(5)]);
  const z = { premium: "zdarma" as const, diagnostika: "2026-12-01", dny_celkem: 5 };
  expect(dalsiKrok(z, "aktivni", true, new Date(TED), n)).toMatchObject({ popisek: "Zeptat se na platbu", platba: "cs_1", rodic: false });
  const [psane] = zive([otevrel(5), ev("platba_napsano", 3, { platba: "cs_1" })]);
  expect(psane.napsano).toBe(pred(3));
  expect(dalsiKrok(z, "aktivni", true, new Date(TED), psane)?.popisek).toBe("Napsat o Pasu");
  expect(zive([otevrel(5), ev("platba_neresena", 3, { platba: "cs_1" })])).toHaveLength(0);
  expect(zive([otevrel(5), ev("platba_neresena", 3, { platba: "cs_1" }), otevrel(2, "pas", "cs_2")])).toHaveLength(1);
  const s = statistikaPlateb(pripadyPlateb([
    otevrel(50), ev("platba_napsano", 40, { platba: "cs_1" }), ev("pas_zaplacen", 30),
    otevrel(20, "pas", "b", {}, "u2"), otevrel(0.2, "mesicne", "c", {}, "u3"), otevrel(9, "pas", "d", {}, "u4"), ev("pas_zaplacen", 8.9, {}, "u4"),
  ]), TED);
  expect(s).toEqual({ otevreli: 4, zaplatili: 2, nedokoncili: 1, castka: 299, napsano: 1, poEmailu: 1 });
  for (const t of [dotazNaPlatbu(n).text, dotazNaPlatbu(n).predmet]) expect(t).not.toMatch(/slev|jen dnes|poslední šanc/i);
});

test("admin: karta na Dnes vede na žáka, předepsaný e-mail, rodiči vykání, Čísla", async ({ page, context }) => {
  test.slow();
  await prihlas(context);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/admin/novy");
  const k = page.getByTestId("a2-nedokoncene");
  await expect(k.locator("a.a2-akt")).toHaveCount(2, { timeout: 30_000 });
  await expect(k).toContainText("Pas do přijímaček");
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w + 1);
  }
  await k.locator("a.a2-akt").first().click();
  await expect(page.getByTestId("a2-pruh-platba")).toContainText("Nedokončená platba", { timeout: 30_000 });
  await expect(page.getByTestId("a2-neresit")).toBeVisible();
  await page.getByTestId("a2-dalsi-krok").click();
  await expect(page.locator("#karta-predmet")).toHaveValue("Platba v MateMaxu se nedokončila");
  await expect(page.getByTestId("a2-komu")).toContainText("e-mail účtu");
  await page.goto("/admin/novy");
  await k.locator("a.a2-akt").nth(1).click();
  await page.getByTestId("a2-dalsi-krok").click({ timeout: 30_000 });
  await expect(page.getByTestId("a2-komu")).toContainText("rodiče");
  await expect(page.locator("#karta-text")).toHaveValue(/^Dobrý den/);
  await page.goto("/admin/novy/cisla/cesta");
  await expect(page.getByText("Od Premium k zaplacení")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Zaplatili po e-mailu")).toBeVisible();
});

test("úloha na upozornění bez hesla nic nedělá", async ({ request }) => {
  expect(await (await request.get("/api/cron/nedokoncene-platby")).json()).toEqual({ endpoint: "nedokoncene-platby cron", requiresSecret: true });
});
