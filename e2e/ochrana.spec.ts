import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { neaktivniUcty, hraniceRetence, smiOslovovat, vek15, NEAKTIVNI_LET, TABULKY_RETENCE, CHYBY_DNI } from "../src/lib/ochrana";
import { coPoslat } from "../src/lib/emaily/rozhodnuti";
import { TABULKY_ZAKA } from "../src/lib/smazani-uctu";

// Ochrana osobních údajů (Karel 3. 12. 2026): věk a souhlas rodiče, změna souhlasů v profilu, smazání účtu,
// 3 roky bez aktivity, mazání záznamů po 12 měsících.

test.describe("pravidla (bez prohlížeče)", () => {
  test("souhlas: bez údaje o věku (výchozí = mladší 15 let) jen se souhlasem rodiče", () => {
    expect(vek15({ vek15: true })).toBe(true);
    expect(vek15({})).toBe(null);
    expect(smiOslovovat({ vek15: true }, false)).toBe(true);
    expect(smiOslovovat({ vek15: false }, false)).toBe(false);
    expect(smiOslovovat({}, false)).toBe(false);
    expect(smiOslovovat({ vek15: false }, true)).toBe(true);
  });

  test("připomínky e-mailem jsou součást služby: chodí i bez souhlasu rodiče, jen odhlášení je zastaví (varianta 2)", () => {
    const v = { trida: 9 as const, registrace: "2026-11-20", emailPotvrzen: true, testovaci: false, diagnostika: null, treninky: [], stav: {}, dnes: "2026-11-24", ted: "2026-11-24T15:00:00Z" };
    expect(coPoslat(v)).toBe("nezacal");
    expect(coPoslat({ ...v, stav: { odhlaseno: true } })).toBe(null);
  });

  test("3 roky bez aktivity: 30 dní předem upozornit, smazat až po upozornění bez nové aktivity", () => {
    const dnes = "2029-12-10";
    const r = neaktivniUcty([
      { user_id: "aktivni", posledni: "2029-11-01", upozorneno_smazani: null },
      { user_id: "upozornit", posledni: "2026-12-20", upozorneno_smazani: null },
      { user_id: "brzy", posledni: "2027-02-01", upozorneno_smazani: null },
      { user_id: "smazat", posledni: "2026-10-01", upozorneno_smazani: "2029-11-05" },
      { user_id: "cerstve-upozorneni", posledni: "2026-10-01", upozorneno_smazani: "2029-12-01" },
      { user_id: "vratil-se", posledni: "2029-11-20", upozorneno_smazani: "2029-11-05" },
    ], dnes);
    expect(r.upozornit).toEqual(["upozornit"]);
    expect(r.smazat).toEqual(["smazat"]);
    expect(NEAKTIVNI_LET).toBe(3);
  });

  test("mazání záznamů: hranice přesně 12 měsíců zpět; smazání účtu pokryje odpovědi, aktivitu i souhlasy", () => {
    expect(hraniceRetence(Date.parse("2026-12-03T10:00:00Z"))).toBe("2025-12-03T10:00:00.000Z");
    expect(hraniceRetence(Date.parse("2026-12-03T10:00:00Z"), 90)).toBe("2026-09-04T10:00:00.000Z");
    // Karel 4. 12. 2026: události a návštěvy smazat, odpovědi jen odpojit od účtu, chyby po 90 dnech (sloupec cas)
    const pravidla = Object.fromEntries(TABULKY_RETENCE.map((r) => [r.tabulka, r]));
    expect(pravidla.analytics_events).toMatchObject({ akce: "smazat", dni: null });
    expect(pravidla.navstevy_ucet).toMatchObject({ akce: "smazat", dni: null });
    expect(pravidla.odpovedi).toMatchObject({ akce: "odpojit", dni: null });
    expect(pravidla.chyby).toMatchObject({ akce: "smazat", sloupec: "cas", dni: 90 });
    expect(CHYBY_DNI).toBe(90);
    for (const pokrok of ["sm2_cards", "user_premium", "souhlasy", "ucet_aktivita"]) expect(pravidla[pokrok], pokrok).toBeUndefined();
    const t = TABULKY_ZAKA.map((x) => x.tabulka);
    for (const nutne of ["analytics_events", "odpovedi", "souhlasy", "push_subscriptions", "parent_child_link", "ucet_aktivita", "user_premium"]) expect(t, nutne).toContain(nutne);
  });
});

async function falesnaRelace(context: BrowserContext, meta: Record<string, unknown> = {}) {
  const fs = await import("fs");
  const env = fs.readFileSync(".env.local", "utf8");
  const ref = new URL(env.match(/NEXT_PUBLIC_SUPABASE_URL=(\S+)/)![1].replace(/["']/g, "")).hostname.split(".")[0];
  const user = { id: "00000000-0000-4000-8000-000000000000", aud: "authenticated", role: "authenticated", email: "zak@example.com", app_metadata: {}, user_metadata: { first_name: "Tomáš", trida: 9, ...meta }, created_at: "2026-10-01T00:00:00Z" };
  const relace = { access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 86400, user };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(relace)).toString("base64url"), domain: "localhost", path: "/" }]);
  await context.route("**/auth/v1/user**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(user) }));
  await context.route("**/rest/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
}

/** Podvržená API soukromí: stav se mění podle akcí jako na serveru. */
async function falesneSoukromi(page: Page, vychozi: Record<string, unknown>) {
  let stav = { vek15: null, souhlasRodice: false, smiOslovovat: false, novinky: false, pripominkyOdhlaseny: false, zarizeniSUpozornenim: 0, ...vychozi } as Record<string, unknown>;
  const akce: Record<string, unknown>[] = [];
  await page.route("**/api/ucet/soukromi", async (route) => {
    if (route.request().method() === "POST") {
      const b = JSON.parse(route.request().postData() ?? "{}");
      akce.push(b);
      if (b.akce === "vek") stav = { ...stav, vek15: b.vek15, smiOslovovat: b.vek15 || stav.souhlasRodice };
      if (b.akce === "novinky") stav = { ...stav, novinky: b.hodnota };
      if (b.akce === "pripominky") stav = { ...stav, pripominkyOdhlaseny: b.odhlaseno };
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(stav) });
  });
  return akce;
}

test("profil: bez souhlasu rodiče jsou novinky vypnuté s vysvětlením, připomínky jdou vypnout vždy (varianta 2)", async ({ page, context }) => {
  await falesnaRelace(context);
  await falesneSoukromi(page, {});
  await page.goto("/nahled?soukromi=1");
  const s = page.getByTestId("soukromi-uctu");
  await expect(s).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("soukromi-vek")).toHaveCount(0);
  await expect(page.getByTestId("soukromi-rodic")).toContainText("zapne rodič");
  await expect(page.getByTestId("prepinac-novinky")).toBeDisabled();
  await expect(page.getByTestId("prepinac-pripominky")).toBeEnabled();
  await page.getByTestId("prepinac-pripominky").click();
  await expect(page.getByTestId("prepinac-pripominky")).toHaveAttribute("aria-checked", "false");
});

test("profil: se souhlasem rodiče jdou novinky a připomínky přepnout", async ({ page, context }) => {
  await falesnaRelace(context);
  const akce = await falesneSoukromi(page, { souhlasRodice: true, smiOslovovat: true });
  await page.goto("/nahled?soukromi=1");
  await expect(page.getByTestId("prepinac-novinky")).toBeEnabled({ timeout: 30_000 });
  await expect(page.getByTestId("soukromi-rodic")).toHaveCount(0);
  await page.getByTestId("prepinac-novinky").click();
  await expect(page.getByTestId("prepinac-novinky")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("prepinac-pripominky").click();
  await expect(page.getByTestId("prepinac-pripominky")).toHaveAttribute("aria-checked", "false");
  expect(akce.map((x) => x.akce)).toEqual(["novinky", "pripominky"]);
});

test("profil: blok E-maily a upozornění má tři přepínače; vypnutí upozornění smaže jen adresu tohoto zařízení (Karel 4. 12. 2026)", async ({ page, context }) => {
  await falesnaRelace(context);
  // Podvržený odběr upozornění v tomhle prohlížeči (headless Chromium skutečný push neumí)
  await page.addInitScript(() => {
    const w = window as unknown as { __odhlaseno: boolean };
    w.__odhlaseno = false;
    Object.defineProperty(Notification, "permission", { configurable: true, get: () => "granted" });
    const sub = { endpoint: "https://push.example/tohle-zarizeni", unsubscribe: async () => { w.__odhlaseno = true; return true; }, toJSON: () => ({}) };
    const reg = { pushManager: { getSubscription: async () => (w.__odhlaseno ? null : sub) } };
    Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { getRegistration: async () => reg, ready: Promise.resolve(reg), register: async () => reg, addEventListener: () => {}, removeEventListener: () => {} } });
  });
  const akce = await falesneSoukromi(page, { zarizeniSUpozornenim: 2 });
  await page.goto("/nahled?soukromi=1");
  const s = page.getByTestId("soukromi-uctu");
  await expect(s).toBeVisible({ timeout: 30_000 });
  await expect(s).toContainText("E-maily a upozornění");
  await expect(page.getByRole("switch", { name: "Tipy a novinky" })).toBeVisible();
  await expect(page.getByRole("switch", { name: "Připomínky tréninku" })).toBeVisible();
  const z = page.getByRole("switch", { name: "Upozornění na tomto zařízení" });
  await expect(z).toHaveAttribute("aria-checked", "true", { timeout: 15_000 });
  await z.click();
  await expect(z).toHaveAttribute("aria-checked", "false");
  // Přepínač se přepne hned, požadavek a odhlášení doběhnou až potom
  await expect.poll(() => akce).toEqual([{ akce: "push_vypnout", endpoint: "https://push.example/tohle-zarizeni" }]);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __odhlaseno: boolean }).__odhlaseno)).toBe(true);
});

test("profil: smazání účtu až po napsání SMAZAT, pak odhlášení", async ({ page, context }) => {
  await falesnaRelace(context, { vek15: true });
  await falesneSoukromi(page, { vek15: true, smiOslovovat: true });
  let telo: Record<string, unknown> | null = null;
  await page.route("**/api/ucet/smazat", async (route) => { telo = JSON.parse(route.request().postData() ?? "{}"); await route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }); });
  await page.goto("/nahled?soukromi=1");
  const sm = page.getByTestId("smazat-ucet");
  await expect(sm).toBeVisible({ timeout: 30_000 });
  await sm.getByRole("button", { name: /Smazat účet/ }).click();
  await expect(page.getByTestId("smazat-tlacitko")).toBeDisabled();
  await page.getByTestId("smazat-potvrzeni").fill("smazat");
  await page.getByTestId("smazat-tlacitko").click();
  await expect(page).toHaveURL(/ucet=smazan/, { timeout: 15_000 });
  expect(telo).toEqual({ potvrzeni: "smazat" });
});

test("rodič: potvrzení reportu s nepovinným souhlasem za dítě", async ({ page }) => {
  let telo: Record<string, unknown> | null = null;
  await page.route("**/api/parent-link/potvrdit", async (route) => { telo = JSON.parse(route.request().postData() ?? "{}"); await route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }); });
  await page.goto(`/rodice/potvrdit?t=${"a".repeat(32)}`);
  await expect(page.getByTestId("rodice-souhlas")).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("rodice-souhlas").locator("input").check();
  await page.getByTestId("rodice-potvrdit-tlacitko").click();
  await expect(page.getByTestId("rodice-potvrdit-hotovo")).toBeVisible();
  expect(telo).toEqual({ t: "a".repeat(32), souhlas: true });
});
