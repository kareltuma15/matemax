import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { skoreZTestu } from "../src/lib/dnesni-trenink";
import { predvybranaZTestu } from "../src/lib/kratky-test";
import { posledniTest, type RadekTestu } from "../src/lib/odhad-vypocet";

/**
 * Plán z testu nanečisto jako jediný první krok na Domově (Karel schválil náhled 14. 12. 2026,
 * docs/plan-z-testu-2026-12). Žák je vymyšlený: ze zlomků 6 ze 6, nejvíc bodů mu uteklo v geometrii.
 */
const t = (k: string, pts: number, max: number, s?: string) => ({ j: "zatim1", k, pts, max, ...(s ? { s } : {}) });
const TEST_9 = {
  g: "m9", test_n: 2, test_d: "2026-12-12", celkem: { pts: 24, max: 50 }, prijato_at: "2026-12-13T11:00:00Z",
  temata: [t("zlomky", 6, 6), t("vyrazy", 3, 5), t("rovnice", 6, 9), t("geometrie", 2, 9), t("slovni_ulohy", 2, 8, "pohyb"), t("grafy_logika", 3, 4), t("konstrukce", 2, 6), t("uhly", 0, 3)],
};
const plan = (g: "m5" | "m9", top: unknown[], zaklad: object = {}) => ({
  doporuceni: { v: 1, src: "nanecisto", g, test: { n: 2, d: "2026-12-12" }, dalsi: "2027-01-09", top, iat: 1, exp: 9999999999 },
  zaklad, ulozeno_at: "2026-12-13T11:00:00Z", splneno_at: null,
});
const TOP_9 = [t("konstrukce", 2, 6), t("geometrie", 2, 9), t("slovni_ulohy", 2, 8, "pohyb")];

async function zak(context: BrowserContext, trida: 5 | 9, data: { testy?: unknown[]; plan?: unknown; procvicovani?: unknown[] }) {
  const fs = await import("fs");
  const ref = new URL(fs.readFileSync(".env.local", "utf8").match(/NEXT_PUBLIC_SUPABASE_URL=(\S+)/)![1].replace(/["']/g, "")).hostname.split(".")[0];
  const user = { id: "00000000-0000-4000-8000-000000000000", aud: "authenticated", role: "authenticated", email: "zak@example.com", app_metadata: {}, user_metadata: { first_name: "Tomáš", trida, jmeno_potvrzeno: true }, created_at: "2026-12-12T00:00:00Z" };
  const relace = { access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 86400 * 400, user };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(relace)).toString("base64url"), domain: "localhost", path: "/" }]);
  const json = (b: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify(b) });
  await context.route("**/auth/v1/user**", (r) => r.fulfill(json(user)));
  await context.route("**/rest/v1/**", (r) => r.fulfill(json([])));
  await context.route("**/rest/v1/vysledky_testy**", (r) => r.fulfill(json(data.testy ?? [])));
  await context.route("**/rest/v1/procvicovani**", (r) => r.fulfill(json(data.procvicovani ?? [])));
  if (data.plan) await context.route("**/rest/v1/plan_po_testu**", (r) => r.fulfill(json(data.plan)));
  await context.addInitScript((tr) => { localStorage.setItem("matemax-trida", String(tr)); localStorage.setItem("cookie-consent", "denied"); }, trida);
}
async function bezPreteceni(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `přetékání při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}
test.beforeEach(async ({ page }) => {
  test.skip(!!process.env.E2E_BASE_URL && !process.env.E2E_BASE_URL.includes("localhost"), "falešné přihlášení jde jen místně");
  test.slow();
  await page.clock.setFixedTime(new Date("2026-12-14T10:00:00"));
});

test("výpočty: skóre z testu a předvýběr témat cvičného testu", () => {
  const z = { test: posledniTest([TEST_9 as unknown as RadekTestu], 9)!, odTestu: { uhly: { n: 40, ok: 40 } } };
  expect(skoreZTestu(z, "zlomky")).toBe(100);
  expect(skoreZTestu(z, "geometrie")).toBe(22);
  expect(skoreZTestu(z, "uhly")).toBe(50);
  expect(skoreZTestu(z, "souhrnne")).toBe(0);
  expect(skoreZTestu(null, "zlomky")).toBe(0);
  expect(predvybranaZTestu(9, ["geometrie"], z.test.temata)).toEqual(["geometrie", "uhly", "slovni_ulohy"]);
  expect(predvybranaZTestu(9, [], { zlomky: { pts: 6, max: 6 } })).toEqual([]);
});

test("Domov: plán z testu je jediná hlavní akce a tlačítko rovnou spustí téma s největší ztrátou", async ({ page, context }) => {
  await zak(context, 9, { testy: [TEST_9], plan: plan("m9", TOP_9) });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  const karta = page.getByTestId("domov-plan");
  await expect(karta).toContainText("Dnes: Geometrie", { timeout: 30_000 });
  await expect(karta).toContainText("V testu 2 z 9 bodů. Tady můžeš získat nejvíc.");
  await expect(page.getByTestId("domov-plan-darek")).toContainText("Prvních 10 příkladů máš po testu zdarma.");
  await expect(karta.locator("li").first()).toContainText("Geometrie");
  await expect(karta).toContainText("Další test je 9. 1.");
  await expect(page.getByTestId("domov-odhad-test")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("dnesni-trenink")).toHaveCount(0);
  await expect(page.getByTestId("domov-diagnostika")).toHaveCount(0);
  await bezPreteceni(page);
  await page.screenshot({ path: ".shots/plan-z-testu-375.png" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: ".shots/plan-z-testu-1280.png" });

  await expect(page.getByTestId("domov-plan-start")).toHaveText("Začít, 10 příkladů");
  await page.getByTestId("domov-plan-start").click();
  const sezeni = page.getByTestId("sezeni");
  await expect(sezeni).toHaveAttribute("data-darek", /geometrie/, { timeout: 30_000 });
  expect((await sezeni.getAttribute("data-ulohy"))!.split(",")).toHaveLength(10);
  await expect(page.getByTestId("darek-v-treninku")).toBeVisible();
});

test("Domov: splněné téma se přeskočí, po vyčerpání dárku se vrátí Dnešní trénink a zlomky ze 6 bodů ze 6 nenabízí", async ({ page, context }) => {
  const data = { testy: [TEST_9], plan: plan("m9", TOP_9), procvicovani: [] as unknown[] };
  await zak(context, 9, data);
  // geometrie splněná (10 správně), slovní úlohy: dárek vyčerpaný bez deseti správných → na řadě konstrukce
  data.procvicovani.push({ datum: "2026-12-14", temata: [{ k: "geometrie", n: 10, ok: 10 }, { k: "slovni_ulohy", n: 10, ok: 6 }] });
  await page.addInitScript(() => localStorage.setItem("matemax-gamification", JSON.stringify({ topicStats: { geometrie: { correct: 10, total: 10 }, slovni_ulohy: { correct: 6, total: 10 } } })));
  await page.goto("/");
  const karta = page.getByTestId("domov-plan");
  await expect(karta).toHaveAttribute("data-dnes", "konstrukce", { timeout: 30_000 });
  await expect(karta.locator('[data-tema="geometrie"]')).toContainText("Splněno");
  await expect(karta.locator('[data-tema="slovni_ulohy"]')).toContainText("6 z 10");
  await expect(page.getByTestId("dnesni-trenink")).toHaveCount(0);

  (data.procvicovani[0] as { temata: unknown[] }).temata.push({ k: "konstrukce", n: 10, ok: 4 });
  await page.reload();
  await expect(page.getByTestId("domov-plan-vycerpano")).toBeVisible({ timeout: 30_000 });
  const trenink = page.getByTestId("dnesni-trenink");
  await expect(trenink).toContainText("Výrazy");
  await expect(trenink).toContainText("V testu nanečisto 3 z 5 bodů. Tady můžeš přidat.");
  await bezPreteceni(page);
  await page.screenshot({ path: ".shots/plan-vycerpano-375.png", fullPage: true });
});

test("Testy a cvičný test: diagnostiku nahradil test, témata jsou předvybraná z plánu", async ({ page, context }) => {
  await zak(context, 9, { testy: [TEST_9], plan: plan("m9", TOP_9) });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await expect(page.getByTestId("domov-plan")).toBeVisible({ timeout: 30_000 });
  await page.goto("/testy");
  const diag = page.getByTestId("testy-diagnostika");
  await expect(diag).toContainText("Nahradil ji tvůj test nanečisto 12. 12.: 24 z 50 bodů", { timeout: 30_000 });
  await expect(diag).toContainText("Přesto udělat diagnostiku");
  await expect(page.getByTestId("testy-cermat").getByTestId("testy-doporuceno")).toBeVisible();
  await expect(page.getByTestId("testy-cermat")).toContainText("Témata z tvého plánu máš předvybraná");
  await bezPreteceni(page);
  await page.screenshot({ path: ".shots/plan-testy-375.png", fullPage: true });
  await page.goto("/cermat-test");
  await expect(page.getByTestId("kratky-napoveda")).toContainText("v testu nanečisto utekly body", { timeout: 30_000 });
  await expect(page.getByTestId("kratky-start")).toContainText("Začít test");
});

test("5. třída: plán má svá témata, plán druhé třídy se neukáže a bez testu zůstává diagnostika", async ({ page, context }) => {
  const d: { plan?: unknown } = { plan: plan("m5", [t("p5_slovni", 3, 9), t("p5_obsah", 4, 8)]) };
  await zak(context, 5, d);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await expect(page.getByTestId("domov-plan")).toContainText("Dnes: Slovní úlohy a úvaha", { timeout: 30_000 });
  await expect(page.getByTestId("domov-diagnostika")).toHaveCount(0);
  await page.screenshot({ path: ".shots/plan-z-testu-5-375.png" });
  await context.route("**/rest/v1/plan_po_testu**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...plan("m9", TOP_9), ulozeno_at: "2026-12-14T09:00:00Z" }) }));
  await page.reload();
  await expect(page.getByTestId("domov-diagnostika")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("domov-plan")).toHaveCount(0);
});

test("nové zařízení: starší postup z účtu se do plánu nepočítá, ani když dorazí až po plánu", async ({ page, context }) => {
  await zak(context, 9, { testy: [TEST_9], plan: plan("m9", TOP_9, { _novy: 1 }) });
  const stare = { totalSolved: 150, perfectSessions: 0, dailyGoalsCompleted: 0, earnedBadges: [], weekendDaysSeen: [], lastSessionDate: null, lastDailyGoalDate: null, lastLevelKey: "", consecutiveCorrect: 0,
    topicStats: { geometrie: { correct: 40, total: 50 }, konstrukce: { correct: 40, total: 50 }, slovni_ulohy: { correct: 40, total: 50 } } };
  await context.route("**/rest/v1/user_gamification**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ state: stare }) }));
  // Obnova postupu počká, až bude plán na obrazovce (pomalá síť)
  let pustit = () => {};
  const planVidet = new Promise<void>((ok) => { pustit = ok; });
  await context.route("**/rest/v1/sm2_cards**", async (r) => { await planVidet; await r.fulfill({ status: 200, contentType: "application/json", body: "[]" }); });
  const zapsano: Record<string, unknown>[] = [];
  page.on("request", (r) => { if (r.method() === "PATCH" && r.url().includes("plan_po_testu")) zapsano.push(r.postDataJSON()); });
  await page.goto("/");
  await expect(page.getByTestId("domov-plan")).toBeVisible({ timeout: 45000 });
  pustit();
  await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem("matemax-gamification") ?? "{}").topicStats?.geometrie?.correct) ?? 0), { timeout: 20000 }).toBe(40);
  await page.reload();
  await expect(page.getByTestId("domov-plan")).toBeVisible({ timeout: 45000 });
  expect(zapsano[0]).toMatchObject({ zaklad: { geometrie: 40, konstrukce: 40, slovni_ulohy: 40 } });
  expect(zapsano.some((z) => "splneno_at" in z), "plán se nesmí sám označit za splněný").toBe(false);
});
