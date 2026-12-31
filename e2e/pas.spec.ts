import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { PAS_DO, cenaPasu, mesicuDoKonce, pasPlati, pasVPopredi, prodejPasu, usporaPasu, dniDoKonce } from "../src/lib/pas";
import { premiumAktivni } from "../src/lib/emaily/rodice";

// Pas do přijímaček (schváleno 18. 11. 2026, rozhodnutí Karla 30. 11.): 399 Kč do 8. 1., 299 Kč od 9. 1., 199 Kč od 1. 3.,
// platí do 30. 4. 2027, prodej do 15. 4. 2027, měsíční předplatné se při koupi pasu samo zruší.

const d = (s: string) => new Date(s);

test("cena podle dne koupě v pražském čase", () => {
  expect(cenaPasu(d("2026-12-01T10:00:00Z"))).toBe(399);
  expect(cenaPasu(d("2027-01-08T22:59:00Z"))).toBe(399); // 8. 1. 23:59 Praha
  expect(cenaPasu(d("2027-01-08T23:00:00Z"))).toBe(299); // 9. 1. 0:00 Praha
  expect(cenaPasu(d("2027-02-28T22:59:00Z"))).toBe(299);
  expect(cenaPasu(d("2027-02-28T23:00:00Z"))).toBe(199); // 1. 3. 0:00 Praha
  expect(cenaPasu(d("2027-04-10T10:00:00Z"))).toBe(199);
});

test("prodej do 15. 4., platnost do konce 30. 4. 2027", () => {
  expect(prodejPasu(d("2027-04-15T21:59:00Z"))).toBe(true); // 15. 4. 23:59 Praha
  expect(prodejPasu(d("2027-04-15T22:00:00Z"))).toBe(false);
  expect(new Date(PAS_DO).toLocaleString("cs-CZ", { timeZone: "Europe/Prague" })).toBe("1. 5. 2027 0:00:00");
  expect(pasPlati(PAS_DO, d("2027-04-30T21:59:00Z"))).toBe(true);
  expect(pasPlati(PAS_DO, d("2027-04-30T22:00:01Z"))).toBe(false);
  expect(pasPlati(null)).toBe(false);
  expect(dniDoKonce(PAS_DO, d("2027-04-29T22:00:00Z"))).toBe(1);
});

test("Pas jako první nabídka: od 9. 1. do 15. 4. 2027", () => {
  expect(pasVPopredi(d("2027-01-08T22:59:00Z"))).toBe(false);
  expect(pasVPopredi(d("2027-01-08T23:00:00Z"))).toBe(true);
  expect(pasVPopredi(d("2027-04-15T21:59:00Z"))).toBe(true);
  expect(pasVPopredi(d("2027-04-15T22:00:00Z"))).toBe(false);
});

const DNY = [
  { den: "2026-12-30T10:00:00+01:00", pas: null, poradi: ["mesicne", "pas", "zdarma"], cena: 399 },
  { den: "2027-01-01T00:05:00+01:00", pas: null, poradi: ["mesicne", "pas", "zdarma"], cena: 399 },
  { den: "2027-01-09T00:05:00+01:00", pas: 299, poradi: ["pas", "mesicne", "zdarma"], cena: 299 },
  { den: "2027-03-01T10:00:00+01:00", pas: 199, poradi: ["pas", "mesicne", "zdarma"], cena: 199 },
  { den: "2027-04-16T10:00:00+02:00", pas: null, poradi: ["mesicne", "zdarma"], cena: null },
];
for (const x of DNY) {
  test(`rámeček Pro rodiče a ceník ${x.den.slice(0, 10)}`, async ({ page, context }) => {
    test.slow();
    await falesnaRelace(context, null);
    await page.clock.setFixedTime(new Date(x.den));
    await page.addInitScript(() => { localStorage.setItem("matemax-trida", "9"); localStorage.setItem("matemax-hexik-uvod", "1"); localStorage.setItem("matemax-diag-done", "1"); });
    await page.setViewportSize({ width: 375, height: 900 });
    await page.goto("/");
    const r = page.getByTestId("domov-pro-rodice");
    await expect(r).toBeVisible({ timeout: 30_000 });
    if (x.pas) {
      await expect(r).toContainText("Pas do přijímaček: celá příprava do 30. dubna");
      await expect(r).toContainText(`${x.pas} Kč`);
      await expect(r).toContainText("Samo se neprodlouží. Jde i platit měsíčně, 99 Kč.");
      await expect(r.getByTestId("pro-rodice-pas")).toHaveAttribute("href", "/premium");
    } else {
      await expect(r).toContainText("99 Kč měsíčně");
      await expect(r).not.toContainText("Pas do přijímaček");
    }
    await bezPosunu(page);

    await page.goto("/cenik");
    const plany = page.getByTestId("cenik-plany");
    await expect(plany).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("body")).not.toContainText("Nejoblíbenější");
    if (x.cena) await expect(page.getByTestId("cenik-pas").getByRole("button")).toHaveText(`Koupit Pas za ${x.cena} Kč`);
    // Pořadí na obrazovce, na telefonu pod sebou a na počítači vedle sebe
    for (const [w, osa] of [[375, "y"], [1280, "x"]] as const) {
      await page.setViewportSize({ width: w, height: 900 });
      const mista = await plany.evaluate((el, o) => [...el.children].map((c) => ({ id: (c as HTMLElement).dataset.testid!.replace("cenik-", ""), p: c.getBoundingClientRect()[o] })), osa);
      expect(mista.sort((a, b) => a.p - b.p).map((m) => m.id), `${w} px`).toEqual(x.poradi);
    }
    await bezPosunu(page);
  });
}

test("ceník: Pas i měsíční platba vedou každá na svou platbu, chyba se ukáže u správné karty", async ({ page, context }) => {
  await falesnaRelace(context, null);
  await page.clock.setFixedTime(new Date("2027-01-10T10:00:00+01:00"));
  let volano = "";
  await page.route("**/api/stripe/create-checkout", (r) => { volano += "mesicne "; return r.fulfill({ status: 500, json: { error: "Zkouška chyby" } }); });
  await page.route("**/api/stripe/pas-checkout", (r) => { volano += "pas"; return r.fulfill({ json: { url: "/premium-aktivovan?pas=1" } }); });
  await page.goto("/cenik");
  await expect(page.getByTestId("cenik-pas")).toContainText("4 × 99 Kč = 396 Kč", { timeout: 30_000 });
  await page.getByRole("button", { name: "Platit měsíčně" }).click();
  await expect(page.getByTestId("cenik-mesicne").getByRole("alert")).toHaveText("Zkouška chyby");
  await expect(page.getByTestId("cenik-pas").getByRole("alert")).toHaveCount(0);
  await page.getByRole("button", { name: "Koupit Pas za 299 Kč" }).click();
  await page.waitForURL(/premium-aktivovan\?pas=1/);
  expect(volano).toBe("mesicne pas");
});

test("ceník s aktivním Pasem: žádný nákup", async ({ page, context }) => {
  await falesnaRelace(context, { user_id: "00000000-0000-4000-8000-000000000000", is_premium: true, trial_expires_at: null, premium_do: PAS_DO, stripe_subscription_id: null });
  await page.clock.setFixedTime(new Date("2027-01-10T10:00:00+01:00"));
  await page.goto("/cenik");
  await expect(page.getByTestId("cenik-pas")).toContainText("✓ Pas platí do 30. 4. 2027", { timeout: 30_000 });
  await expect(page.getByRole("button", { name: /Koupit|Platit měsíčně/ })).toHaveCount(0);
});

test("úspora proti měsíčnímu: ukáže se jen, když je pas opravdu levnější", () => {
  expect(mesicuDoKonce(d("2026-12-01T10:00:00Z"))).toBe(5);
  expect(usporaPasu(d("2026-12-01T10:00:00Z"))).toEqual({ mesicu: 5, mesicne: 495, pas: 399 });
  expect(usporaPasu(d("2027-01-10T10:00:00Z"))).toEqual({ mesicu: 4, mesicne: 396, pas: 299 });
  expect(usporaPasu(d("2027-02-10T10:00:00Z"))).toBeNull(); // 3 × 99 = 297 < 299
  expect(usporaPasu(d("2027-03-10T10:00:00Z"))).toBeNull(); // 2 × 99 = 198 < 199
});

test("e-mail rodiči po koupi pasu: do 30. 4. 2027, nic se neprodlužuje, měsíční se zruší", () => {
  const e = premiumAktivni("30. 4. 2027");
  expect(e.predmet).toBe("Pas do přijímaček je aktivní 👑");
  expect(e.odstavce.join(" ")).toContain("do 30. 4. 2027");
  expect(e.odstavce.join(" ")).toContain("měsíční předplatné se samo zruší");
  expect(premiumAktivni().predmet).toBe("Vítejte v MateMax Premium 👑");
});

async function falesnaRelace(context: BrowserContext, premiumRadek: Record<string, unknown> | null) {
  const fs = await import("fs");
  const env = fs.readFileSync(".env.local", "utf8");
  const ref = new URL(env.match(/NEXT_PUBLIC_SUPABASE_URL=(\S+)/)![1].replace(/["']/g, "")).hostname.split(".")[0];
  const user = { id: "00000000-0000-4000-8000-000000000000", aud: "authenticated", role: "authenticated", email: "zak@example.com", app_metadata: {}, user_metadata: { first_name: "Tomáš", trida: 9 }, created_at: "2026-10-01T00:00:00Z" };
  const relace = { access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 400 * 86400, user };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(relace)).toString("base64url"), domain: "localhost", path: "/" }]);
  await context.route("**/auth/v1/user**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(user) }));
  await context.route("**/rest/v1/**", (r) => {
    if (r.request().url().includes("/user_premium")) {
      return premiumRadek ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(premiumRadek) }) : r.fulfill({ status: 406, contentType: "application/json", body: JSON.stringify({ code: "PGRST116" }) });
    }
    return r.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });
}

async function bezPosunu(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `vodorovný posun při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}

test("Premium bez předplatného: Pas předvybraný, cena podle dne, platba jde na pas", async ({ page, context }) => {
  await falesnaRelace(context, null);
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  let volano = "";
  await page.route("**/api/stripe/pas-checkout", (r) => { volano = "pas"; return r.fulfill({ json: { url: "/premium-aktivovan?pas=1" } }); });
  await page.route("**/api/stripe/create-checkout", (r) => { volano = "mesicne"; return r.fulfill({ json: { url: "/premium-aktivovan" } }); });
  await page.goto("/premium");
  const pas = page.getByTestId("plan-pas");
  await expect(pas).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
  await expect(pas).toContainText(`${cenaPasu()} Kč`);
  await expect(pas).toContainText("Platí do 30. 4. 2027");
  if (usporaPasu()) await expect(page.getByTestId("pas-uspora")).toBeVisible();
  else await expect(page.getByTestId("pas-uspora")).toHaveCount(0);
  await expect(page.getByTestId("premium-zaplatit")).toHaveText(`Pokračovat k platbě · ${cenaPasu()} Kč`);
  await bezPosunu(page);
  await page.getByTestId("plan-mesicne").click();
  await expect(page.getByTestId("premium-zaplatit")).toHaveText("Pokračovat k platbě · 99 Kč/měs.");
  await page.getByTestId("plan-pas").click();
  await page.getByTestId("premium-zaplatit").click();
  await page.waitForURL(/premium-aktivovan\?pas=1/);
  expect(volano).toBe("pas");
  await expect(page.getByRole("heading", { name: "Pas do přijímaček je aktivní" })).toBeVisible();
  await expect(page.getByTestId("aktivovan-text")).toContainText("do 30. 4. 2027");
});

test("s platným pasem: stav pasu, žádné rušení předplatného ani nákup", async ({ page, context }) => {
  await falesnaRelace(context, { user_id: "00000000-0000-4000-8000-000000000000", is_premium: true, trial_expires_at: null, premium_do: PAS_DO, stripe_subscription_id: null });
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  await page.goto("/premium");
  await expect(page.getByTestId("pas-aktivni")).toContainText("Platí do 30. 4. 2027", { timeout: 20_000 });
  await expect(page.getByTestId("premium-zaplatit")).toHaveCount(0);
  await expect(page.getByText("Spravovat předplatné")).toHaveCount(0);
  await bezPosunu(page);
});

test("platí měsíčně: nabídka přechodu na pas se samozrušením měsíčního", async ({ page, context }) => {
  await falesnaRelace(context, { user_id: "00000000-0000-4000-8000-000000000000", is_premium: true, trial_expires_at: null, premium_do: null, stripe_subscription_id: "sub_123" });
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  await page.goto("/premium");
  const p = page.getByTestId("pas-prechod");
  await expect(p).toContainText("Měsíční předplatné se samo zruší ke konci zaplaceného měsíce", { timeout: 20_000 });
  await expect(p).toContainText(`Přejít na pas · ${cenaPasu()} Kč`);
  await bezPosunu(page);
});

test("skončený pas: zpátky zdarma", async ({ page, context }) => {
  await falesnaRelace(context, { user_id: "00000000-0000-4000-8000-000000000000", is_premium: true, trial_expires_at: null, premium_do: "2026-01-01T00:00:00Z", stripe_subscription_id: null });
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  await page.goto("/premium");
  await expect(page.getByTestId("premium-plany")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("pas-aktivni")).toHaveCount(0);
});
