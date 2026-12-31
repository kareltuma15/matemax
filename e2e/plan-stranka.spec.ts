import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { bezPreteceni, falesnyZak } from "./pomoc-zak";
import { PAS_DO } from "../src/lib/pas";
import { BODY_TEMAT } from "../src/lib/odhad-vypocet";

// Plán do přijímaček v prohlížeči: s Pasem hlavní karta a mapa, bez Pasu jen upoutávka (schváleno 31. 12. 2026).
const UID = "00000000-0000-4000-8000-000000000000";
const PAS = { user_id: UID, is_premium: true, trial_expires_at: null, premium_do: PAS_DO, stripe_subscription_id: null };
const MESICNE = { ...PAS, premium_do: null, stripe_subscription_id: "sub_x" };
const HLAVNI = { 5: "p5_slovni", 9: "slovni_ulohy" } as const;
const VEDLE = { 5: "p5_obsah", 9: "geometrie" } as const;

async function pripravit(context: BrowserContext, page: Page, v: { trida: 5 | 9; den: string; premium?: unknown; plan?: unknown; radky?: unknown[]; bezDat?: boolean; tmavy?: boolean }) {
  const ulozeno: Record<string, unknown>[] = [];
  await falesnyZak(context, v.trida, { premium: v.premium ?? null, procvicovani: v.radky });
  const meta: Record<string, unknown> = { first_name: "Tomáš", trida: v.trida, jmeno_potvrzeno: true, ...(v.plan ? { [`plan_${v.trida}`]: v.plan } : {}) };
  await context.route("**/auth/v1/user**", (r) => {
    if (r.request().method() === "PUT") { const d = (r.request().postDataJSON() as { data: Record<string, unknown> }).data; ulozeno.push(d); Object.assign(meta, d); }
    return r.fulfill({ json: { id: UID, aud: "authenticated", role: "authenticated", email: "zak@example.com", app_metadata: {}, user_metadata: meta, created_at: "2026-12-12T00:00:00Z" } });
  });
  await page.clock.setFixedTime(new Date(`${v.den}T15:00:00+01:00`));
  if (!v.bezDat) await page.addInitScript((k) => {
    localStorage.setItem("matemax-gamification", JSON.stringify({ totalSolved: 60, perfectSessions: 0, dailyGoalsCompleted: 0, earnedBadges: [], weekendDaysSeen: [], consecutiveCorrect: 0, lastSessionDate: null, lastDailyGoalDate: null, lastLevelKey: "zacatecnik", topicStats: Object.fromEntries(k.map((t, i) => [t, { correct: 3 + (i % 4), total: 10 }])) }));
    localStorage.setItem("matemax-hexik-uvod", "1");
  }, Object.keys(BODY_TEMAT[v.trida]));
  if (v.tmavy) await page.addInitScript(() => { localStorage.setItem("matemax-theme", "dark"); localStorage.setItem("theme", "dark"); });
  const chyby: string[] = [];
  page.on("pageerror", (e) => chyby.push(e.message));
  return { ulozeno, chyby };
}
const sada = (datum: string, k: string) => ({ datum, temata: [{ k, n: 5, ok: 4 }] });
const rozjety = (t: 5 | 9) => ({
  plan: { g: t, n: 4, z: "2027-01-04", w: { "2027-01-04": VEDLE[t], "2027-01-18": `${HLAVNI[t]}+${VEDLE[t]}` }, h: [] },
  radky: [...["04", "05", "06", "07"].map((d) => sada(`2027-01-${d}`, VEDLE[t])), sada("2027-01-19", HLAVNI[t])],
});

for (const trida of [5, 9] as const) {
  test(`${trida}. třída s Pasem: plán je hlavní karta Domova a mapa ukazuje celou cestu`, async ({ page, context }) => {
    test.slow();
    const { ulozeno, chyby } = await pripravit(context, page, { trida, den: "2027-01-20", premium: PAS, ...rozjety(trida) });
    await page.goto("/");
    const karta = page.getByTestId("domov-plan-cesty");
    await expect(karta).toContainText("Tvůj plán, týden 3 z 14", { timeout: 30_000 });
    await expect(karta.locator('.pc-krok[data-stav="hotovo"]')).toHaveCount(1);
    await expect(karta.getByTestId("plan-start")).toHaveAttribute("href", `/trenink?tema=${HLAVNI[trida]}`);
    await expect(page.getByTestId("dnesni-trenink")).toHaveCount(0);
    await expect(page.getByTestId("domov-plan-upoutavka")).toHaveCount(0);
    await expect(page.getByTestId("domov-temata")).toBeVisible();
    // Hexík neposílá na jiné téma, než je v plánu
    await expect(page.getByTestId("hexik-radi")).not.toHaveAttribute("data-druh", "tema");
    if (page.viewportSize()!.width < 500) await bezPreteceni(page);

    await karta.getByTestId("plan-cela-cesta").click();
    await expect(page.getByTestId("plan-mapa")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".pc-zastavka")).toHaveCount(14);
    await expect(page.getByTestId("plan-tyden-1")).toHaveAttribute("data-hotovo", "");
    await expect(page.getByTestId("plan-tyden-2")).toHaveAttribute("aria-label", /Volný týden/);
    await expect(page.getByTestId("plan-panel")).toContainText("bodů z 50, teď umíš asi");
    if (page.viewportSize()!.width >= 1024) {
      // Panel vybraného týdne zůstává na počítači na očích i u posledních zastávek
      await page.getByTestId("plan-tyden-14").click();
      await expect(page.getByTestId("plan-panel")).toContainText("Lehké opakování");
      await expect(page.getByTestId("plan-panel")).toBeInViewport();
    }
    await page.getByTestId("plan-tyden-1").click();
    await page.getByTestId("plan-panel").getByRole("button", { name: "Zpět na tento týden" }).click();
    await expect(page.getByTestId("plan-panel").getByTestId("plan-start")).toBeVisible();
    // Uložený týden se znovu nezapisuje, změna tempa ano
    expect(ulozeno).toHaveLength(0);
    await page.getByTestId("plan-tempo").locator("visible=true").getByRole("button", { name: "5×" }).click();
    await expect(page.getByTestId("plan-panel").locator(".pc-krok")).toHaveCount(5);
    await expect.poll(() => (ulozeno.at(-1)?.[`plan_${trida}`] as { n: number } | undefined)?.n).toBe(5);
    if (page.viewportSize()!.width < 500) await bezPreteceni(page);
    expect(chyby).toEqual([]);
  });
}

test("první otevření s Pasem uloží tento týden a při dalším otevření se už nemění", async ({ page, context }) => {
  const { ulozeno } = await pripravit(context, page, { trida: 9, den: "2027-01-04", premium: PAS });
  await page.goto("/");
  await expect(page.getByTestId("domov-plan-cesty")).toContainText("týden 1 z 14", { timeout: 30_000 });
  await expect.poll(() => ulozeno.length).toBe(1);
  const p = ulozeno[0].plan_9 as { z: string; w: Record<string, string> };
  expect(p.z).toBe("2027-01-04");
  expect(Object.keys(p.w)).toEqual(["2027-01-04"]);
  await page.reload();
  await expect(page.getByTestId("domov-plan-cesty")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(800);
  expect(ulozeno).toHaveLength(1);
});

test("splněný týden: žádné další povinnosti, řekne, co začne v pondělí", async ({ page, context }) => {
  const r = rozjety(9);
  await pripravit(context, page, { trida: 9, den: "2027-01-21", premium: PAS, plan: r.plan, radky: [...r.radky, sada("2027-01-20", HLAVNI[9]), sada("2027-01-20", HLAVNI[9]), sada("2027-01-21", VEDLE[9])] });
  await page.goto("/");
  await expect(page.getByTestId("plan-tyden-hotovy")).toContainText("Tento týden je splněný. V pondělí začíná:", { timeout: 30_000 });
  await expect(page.getByTestId("plan-start")).toHaveCount(0);
});

for (const [kdo, premium] of [["zdarma", null], ["měsíčně", MESICNE]] as const) {
  test(`bez Pasu (${kdo}): Dnešní trénink zůstává a pod ním upoutávka, nic se neukládá`, async ({ page, context }) => {
    const { ulozeno } = await pripravit(context, page, { trida: 9, den: "2027-01-20", premium });
    await page.goto("/");
    await expect(page.getByTestId("dnesni-trenink")).toBeVisible({ timeout: 30_000 });
    const u = page.getByTestId("domov-plan-upoutavka");
    await expect(u).toContainText("Tvůj plán do přijímaček je připravený");
    await expect(u.getByTestId("plan-zobrazit-pas")).toHaveAttribute("href", "/premium");
    await expect(page.getByTestId("domov-plan-cesty")).toHaveCount(0);
    if (page.viewportSize()!.width < 500) await bezPreteceni(page);
    await page.goto("/plan");
    await expect(page.getByTestId("domov-plan-upoutavka")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("plan-mapa")).toHaveCount(0);
    expect(ulozeno).toHaveLength(0);
  });
}

test("nováček s Pasem: nejdřív diagnostika, plán pod ní a ještě se neukládá", async ({ page, context }) => {
  const { ulozeno } = await pripravit(context, page, { trida: 9, den: "2027-01-20", premium: PAS, bezDat: true });
  await page.addInitScript(() => localStorage.removeItem("matemax-diag-done"));
  await page.goto("/");
  await expect(page.getByTestId("domov-diagnostika")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("domov-plan-cesty")).toBeVisible();
  await page.waitForTimeout(500);
  expect(ulozeno).toHaveLength(0);
});

test("po přijímačkách plán zmizí a Domov je jako dřív", async ({ page, context }) => {
  await pripravit(context, page, { trida: 9, den: "2027-04-13", premium: PAS });
  await page.goto("/");
  await expect(page.getByTestId("dnesni-trenink")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("domov-plan-cesty")).toHaveCount(0);
  await page.goto("/plan");
  await expect(page.getByTestId("plan-zprava")).toContainText("Plán končí přijímačkami", { timeout: 30_000 });
});

test("Premium a ceník: plán má jen Pas, měsíční platba to říká", async ({ page, context }) => {
  test.slow();
  await pripravit(context, page, { trida: 9, den: "2027-01-05" });
  await page.goto("/premium");
  await expect(page.getByTestId("pas-plan")).toContainText("Plán do přijímaček jen v Pasu", { timeout: 30_000 });
  await expect(page.getByTestId("plan-pas")).toContainText("299 Kč");
  await expect(page.getByTestId("plan-mesicne")).toContainText("Bez plánu do přijímaček");
  if (page.viewportSize()!.width < 500) await bezPreteceni(page);
  await page.goto("/cenik");
  await expect(page.getByTestId("cenik-pas")).toContainText("Plán do přijímaček: každý týden jasné téma", { timeout: 30_000 });
  await expect(page.getByTestId("cenik-mesicne")).toContainText("jen bez plánu do přijímaček");
  if (page.viewportSize()!.width < 500) await bezPreteceni(page);
  await page.clock.setFixedTime(new Date("2027-04-13T10:00:00+02:00"));
  await page.reload();
  await expect(page.getByTestId("cenik-pas")).not.toContainText("Plán do přijímaček", { timeout: 30_000 });
});

test("odevzdaný krátký test se v plánu sám odškrtne", async ({ page, context }) => {
  test.slow();
  const plan = { g: 9, n: 4, z: "2027-01-04", w: { "2027-01-25": "rovnice+zlomky" }, h: [] };
  const { ulozeno } = await pripravit(context, page, { trida: 9, den: "2027-01-27", premium: PAS, plan });
  await page.goto("/cermat-test");
  const vyber = page.getByTestId("kratky-temata").getByRole("button");
  await expect(vyber.first()).toBeVisible({ timeout: 30_000 });
  for (let i = 0; i < await vyber.count(); i++) if (await vyber.nth(i).getAttribute("aria-pressed") === "true") await vyber.nth(i).click();
  for (let i = 0; i < 3; i++) await vyber.nth(i).click();
  await page.getByTestId("kratky-start").click();
  await page.getByTestId("cvicny-test-5-odevzdat").click();
  await expect.poll(() => (ulozeno.at(-1)?.plan_9 as { h: string[] } | undefined)?.h, { timeout: 15_000 }).toEqual(["2027-01-25"]);
  await page.goto("/");
  await expect(page.getByTestId("domov-plan-cesty").locator('.pc-krok[data-stav="hotovo"]')).toHaveText(["✓ Hotovo: Krátký test"], { timeout: 30_000 });
});
