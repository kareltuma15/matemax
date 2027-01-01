import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import fs from "node:fs";
import { navrhJmena, vokativ } from "../src/lib/vokativ";
import { nastavUroven } from "./pomoc-uroven";
import { diag5Question } from "../src/data/diagnostika-5";

// 13. 12. 2026, ze statistik nových žáků: děti se zapisovaly v 5. pádu („Emo“), rozdělaná diagnostika se ztrácela
// a jeden trénink se v logu odpovědí rozpadal na několik sad.

async function relace(context: BrowserContext, meta: Record<string, unknown>) {
  const env = fs.readFileSync(".env.local", "utf8");
  const ref = new URL(env.match(/NEXT_PUBLIC_SUPABASE_URL=(\S+)/)![1].replace(/["']/g, "")).hostname.split(".")[0];
  const user = { id: "00000000-0000-4000-8000-000000000000", aud: "authenticated", role: "authenticated", email: "zak@example.com", app_metadata: {}, user_metadata: meta, created_at: "2026-10-01T00:00:00Z" };
  const s = { access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 86400, user };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(s)).toString("base64url"), domain: "localhost", path: "/" }]);
  const ulozeno: Record<string, unknown>[] = [];
  await context.route("**/auth/v1/user**", (r) => {
    if (r.request().method() === "PUT") { const d = (r.request().postDataJSON() as { data: Record<string, unknown> }).data; ulozeno.push(d); user.user_metadata = { ...user.user_metadata, ...d }; }
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(user) });
  });
  const odpovedi: { sada_id: string; poradi: number; rezim: string }[] = [];
  await context.route("**/rest/v1/**", (r) => {
    if (r.request().url().includes("/odpovedi") && r.request().method() === "POST") odpovedi.push(...[r.request().postDataJSON()].flat());
    return r.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });
  return { ulozeno, odpovedi };
}
async function bezPreteceni(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${w} px`).toBeLessThanOrEqual(w + 1);
  }
}

test("návrh jména: pozná 5. pád, skutečná jména nechá být", () => {
  const tabulka: [string, string | null][] = [["Emo", "Ema"], ["Adélko", "Adélka"], ["Tomáši", "Tomáš"], ["Karle", "Karel"], ["Hugo", null], ["Leo", null], ["Bruno", null], ["Ema", null], ["Viktorie", null], ["Sofi", null], ["Jiří", null], ["", null]];
  for (const [a, b] of tabulka) expect(navrhJmena(a), a).toBe(b);
  expect(vokativ("Ema")).toBe("Ema");
  expect(vokativ("Adélka")).toBe("Adélko");
});

test("uvítání po registraci: ptá se na křestní jméno a u oslovení nabídne opravu", async ({ page, context }) => {
  const { ulozeno } = await relace(context, { trida: 9 });
  await context.addCookies([{ name: "vitej_e2e", value: "1", domain: "localhost", path: "/" }]);
  await page.goto("/vitej");
  const pole = page.getByLabel(/Stačí křestní jméno/);
  await pole.fill("Emo");
  await page.getByTestId("vitej-jmeno-navrh").click();
  await expect(pole).toHaveValue("Ema");
  await expect(page.getByTestId("vitej-jmeno-navrh")).toHaveCount(0);
  await expect.poll(() => ulozeno.at(-1)?.first_name).toBe("Ema");
  await bezPreteceni(page);
});

test("Domov: kdo se zapsal jako oslovení, dostane jednou otázku; tužkou jde jméno změnit kdykoli", async ({ page, context }) => {
  test.slow();
  const { ulozeno } = await relace(context, { first_name: "Emo", full_name: "Emo", trida: 5 });
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "5"));
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  const otazka = page.getByTestId("otazka-na-jmeno");
  await expect(otazka).toBeVisible({ timeout: 20_000 });
  await bezPreteceni(page);
  await page.screenshot({ path: ".shots/jmeno-otazka.png" });
  await otazka.getByRole("button", { name: "Ema", exact: true }).click();
  await expect(otazka).toHaveCount(0);
  await expect(page.getByTestId("domov-pozdrav")).toHaveText("Ahoj, Ema!");
  expect(ulozeno[0]).toMatchObject({ first_name: "Ema", full_name: "Ema", jmeno_potvrzeno: true });

  await page.getByTestId("domov-zmenit-jmeno").click();
  await page.getByLabel("Tvoje křestní jméno").fill("Adélka");
  await bezPreteceni(page);
  await page.screenshot({ path: ".shots/jmeno-uprava.png" });
  await page.getByTestId("uprava-jmena").getByRole("button", { name: "Uložit" }).click();
  await expect(page.getByTestId("domov-pozdrav")).toHaveText("Ahoj, Adélko!");
  expect(ulozeno[1]).toMatchObject({ first_name: "Adélka" });
});

test("Domov: skutečné jméno na -o se neptá", async ({ page, context }) => {
  test.slow();
  await relace(context, { first_name: "Hugo", full_name: "Hugo", trida: 5 });
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "5"));
  await page.goto("/");
  await expect(page.getByTestId("domov-pozdrav")).toHaveText("Ahoj, Hugo!", { timeout: 20_000 });
  await expect(page.getByTestId("otazka-na-jmeno")).toHaveCount(0);
});

for (const trida of [5, 9] as const) {
  test(`diagnostika ${trida}. třída: po odchodu pokračuje tam, kde žák skončil, a jde začít znovu`, async ({ page }) => {
    await page.addInitScript((t) => { if (!localStorage.getItem("matemax-trida")) localStorage.setItem("matemax-trida", String(t)); }, trida);
    await page.goto("/diagnostika");
    await expect(page.getByTestId("diag-pokracovani")).toHaveCount(0);
    await expect(page.getByTestId("diag-uvod")).toContainText("asi 12 minut", { timeout: 20_000 });
    await page.screenshot({ path: `.shots/diag-uvod-${trida}.png`, fullPage: true });
    await page.getByTestId("diag-start").click();
    // dvě odpovědi v prvním tématu
    for (const u of [2, 3] as const) {
      const q = trida === 5 ? diag5Question("p5_pocitani", u) : null;
      if (q && !q.moznosti?.length) {
        await page.getByPlaceholder("Tvoje odpověď").fill(q.odpoved);
        await page.getByRole("button", { name: "Zkontrolovat", exact: true }).click();
        await page.getByRole("button", { name: /Další příklad/ }).click();
      } else {
        await page.locator("button").filter({ has: page.locator("span.rounded-full") }).nth(q?.spravna ?? 0).click();
        await page.getByRole("button", { name: /Pokračovat/ }).last().click();
      }
    }
    await expect(page.getByText("Téma 2 z 4")).toBeVisible();
    await expect(page.getByTestId("diag-po-tematu")).toBeVisible();
    await page.waitForTimeout(900);
    await page.screenshot({ path: `.shots/diag-uloha-${trida}.png`, fullPage: true });
    await page.reload();
    await expect(page.getByTestId("diag-pokracovani")).toContainText("Hotovo 2 z 8", { timeout: 20_000 });
    await expect(page.getByText("Téma 2 z 4")).toBeVisible();
    await bezPreteceni(page);
    await page.screenshot({ path: `.shots/diag-pokracovani-${trida}.png` });
    await page.getByTestId("diag-znovu").click();
    await expect(page.getByText("Téma 1 z 4")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("diag-pokracovani")).toHaveCount(0);
  });
}

test("Domov: rozdělaná diagnostika nabídne Pokračovat", async ({ page, context }) => {
  test.slow();
  await relace(context, { first_name: "Tomáš", full_name: "Tomáš", trida: 9 });
  await page.addInitScript(() => {
    localStorage.setItem("matemax-trida", "9");
    localStorage.setItem("matemax-diag-rozdelana", JSON.stringify({ trida: 9, stepIdx: 2, phase: 1, firstCorrect: true, results: { zlomky: { correct: 2, total: 3 }, vyrazy: { correct: 1, total: 3 } }, kdy: Date.now() }));
  });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  const karta = page.getByTestId("domov-diagnostika");
  await expect(karta).toContainText("Hotovo máš 5 z 8", { timeout: 20_000 });
  await expect(page.getByTestId("diagnostika-odkaz")).toHaveText("Pokračovat");
  await karta.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".shots/diag-domov.png" });
});

test("log odpovědí: změna úrovně uprostřed tréninku nezaloží novou sadu", async ({ page, context }) => {
  test.slow();
  const { odpovedi } = await relace(context, { first_name: "Tomáš", full_name: "Tomáš", trida: 9 });
  await page.addInitScript(() => {
    localStorage.setItem("matemax-trida", "9");
  });
  await nastavUroven(page, "zlomky:*", 2);
  await page.goto("/trenink?tema=zlomky");
  await expect(page.getByTestId("uroven-cip")).toBeVisible({ timeout: 20_000 });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  for (let i = 0; i < 4; i++) {
    const pred = await page.getByTestId("sezeni").getAttribute("data-aktualni");
    const skip = page.getByRole("button", { name: /Přeskočit úlohu/ }).first();
    if (!(await skip.isVisible())) { const p = page.locator("input[type=text]:visible").first(); await p.fill("987654"); await p.press("Enter"); await skip.waitFor(); }
    await skip.click();
    await expect.poll(() => page.getByTestId("sezeni").getAttribute("data-aktualni")).not.toBe(pred);
  }
  await expect(page.getByTestId("uroven-cip")).not.toHaveAttribute("data-uroven", "2");
  await expect.poll(() => odpovedi.length).toBe(4);
  expect(new Set(odpovedi.map((o) => o.sada_id)).size).toBe(1);
  expect(odpovedi.map((o) => o.poradi)).toEqual([1, 2, 3, 4]);
});
