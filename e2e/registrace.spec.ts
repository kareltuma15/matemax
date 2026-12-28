import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { jeVAplikaci } from "../src/lib/v-aplikaci";

// Kratší registrace (28. 12. 2026): e-mail a heslo, nebo Google; vše ostatní až po založení účtu. Supabase je v testech falešná.

const UID = "00000000-0000-4000-8000-000000000000";
const json = (body: unknown, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

async function falesnyServer(page: Page, signup?: { status: number; body: unknown }) {
  const poslano = { signup: [] as Record<string, unknown>[], dokonceni: [] as Record<string, unknown>[], meta: [] as Record<string, unknown>[], sbirka: [] as { state: { ziskano: number } }[] };
  const user = { id: UID, aud: "authenticated", role: "authenticated", email: "nekdo@example.invalid", app_metadata: {}, user_metadata: {} as Record<string, unknown>, identities: [{ id: "1" }], created_at: new Date().toISOString() };
  await page.context().addCookies([{ name: "vitej_e2e", value: "1", domain: "localhost", path: "/" }]);
  await page.route("**/auth/v1/signup**", (r) => {
    const b = r.request().postDataJSON() as { data: Record<string, unknown> };
    poslano.signup.push(b);
    if (signup) return r.fulfill(json(signup.body, signup.status));
    user.user_metadata = b.data;
    return r.fulfill(json({ access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user }));
  });
  await page.route("**/auth/v1/user**", (r) => {
    if (r.request().method() === "PUT") { const d = (r.request().postDataJSON() as { data: Record<string, unknown> }).data; poslano.meta.push(d); user.user_metadata = { ...user.user_metadata, ...d }; }
    return r.fulfill(json(user));
  });
  await page.route("**/rest/v1/**", (r) => {
    if (r.request().url().includes("/user_sbirka") && r.request().method() === "POST") poslano.sbirka.push(r.request().postDataJSON());
    return r.fulfill(json([]));
  });
  await page.route("**/api/welcome-email", (r) => r.fulfill(json({ ok: true })));
  await page.route("**/api/registrace/dokonceni", (r) => { poslano.dokonceni.push(r.request().postDataJSON()); return r.fulfill(json({ ok: true })); });
  return poslano;
}
async function vypln(page: Page) {
  await page.getByLabel("E-mail").fill("nekdo@example.invalid");
  await page.getByLabel("Heslo, aspoň 8 znaků").fill("dlouheheslo123");
}
async function bezPreteceni(page: Page) {
  for (const w of [320, 360, 375]) {
    await page.setViewportSize({ width: w, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${w} px`).toBeLessThanOrEqual(w);
  }
}

test("prohlížeč uvnitř Facebooku a Instagramu se pozná, běžný ne", () => {
  expect(jeVAplikaci("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22A [FBAN/FBIOS;FBAV/480.0]")).toBe(true);
  expect(jeVAplikaci("Mozilla/5.0 (Linux; Android 14; SM-A546B; wv) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 Instagram 350")).toBe(true);
  expect(jeVAplikaci("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36")).toBe(false);
  expect(jeVAplikaci("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1")).toBe(false);
  expect(jeVAplikaci(null)).toBe(false);
});

test("formulář pošle hotový už server a bez skriptu nejde odeslat", async ({ request }) => {
  const html = await (await request.get("/registrace?trida=5")).text();
  expect(html).toContain("Účet zdarma, bez karty");
  expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled/);
});

test("celá cesta: hotový příklad, účet, krystaly, jméno a odkud nás znáte", async ({ page }) => {
  test.slow();
  const p = await falesnyServer(page);
  await page.addInitScript(() => { if (!sessionStorage.getItem("t")) { sessionStorage.setItem("t", "1"); localStorage.setItem("matemax-uvod-priklad", "1"); } });
  await page.goto("/registrace?trida=5");
  await expect(page.getByTestId("reg-priklad")).toBeVisible();
  await expect(page.getByTestId("trida-5")).toHaveAttribute("aria-pressed", "true");
  await bezPreteceni(page);
  await page.screenshot({ path: ".shots/registrace-375.png", fullPage: true });
  await vypln(page);
  await page.getByRole("button", { name: "Vytvořit účet" }).click();
  await page.waitForURL("**/vitej");
  await expect(page.getByRole("heading", { name: "Účet je hotový" })).toBeVisible();
  expect(p.signup).toHaveLength(1);
  expect((p.signup[0] as { data: Record<string, unknown> }).data).toMatchObject({ trida: 5 });
  await expect.poll(() => p.dokonceni[0]).toMatchObject({ podminky: true, novinky: false });
  await expect(page.getByTestId("vitej-priklad")).toBeVisible();
  await expect.poll(() => p.sbirka.at(-1)?.state.ziskano).toBe(2);
  expect(await page.evaluate(() => localStorage.getItem("matemax-uvod-priklad"))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("matemax-trida"))).toBe("5");

  await page.getByTestId("odkud-skola").click();
  await expect.poll(() => p.meta.find((m) => m.odkud)?.odkud).toBe("skola");
  await page.getByLabel(/Stačí křestní jméno/).fill("Adélka");
  await page.getByLabel(/Stačí křestní jméno/).press("Enter");
  await expect(page.getByText("Jméno je uložené.")).toBeVisible();
  expect(p.meta.find((m) => m.first_name)).toMatchObject({ first_name: "Adélka", full_name: "Adélka" });
  await bezPreteceni(page);
  await page.screenshot({ path: ".shots/vitej-375.png", fullPage: true });
  await page.getByRole("link", { name: "Spustit diagnostiku" }).click();
  await page.waitForURL("**/diagnostika");
});

test("z reklamy: bez Google, třída posledním klepnutím založí účet", async ({ browser }) => {
  test.slow();
  const context = await browser.newContext({ userAgent: "Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0;]", viewport: { width: 360, height: 740 }, serviceWorkers: "block" });
  const page = await context.newPage();
  const p = await falesnyServer(page);
  await page.goto("/registrace");
  await expect(page.getByRole("heading", { name: "Účet zdarma, bez karty" })).toBeVisible();
  await expect(page.getByTestId("reg-google")).toHaveCount(0);
  await vypln(page);
  await page.getByRole("button", { name: "Vytvořit účet" }).click();
  await page.getByTestId("posledni-trida-9").click();
  await page.waitForURL("**/vitej");
  expect((p.signup[0] as { data: Record<string, unknown> }).data).toMatchObject({ trida: 9 });
  await context.close();
});

test("obsazený e-mail: chyba u pole s odkazem na přihlášení", async ({ page }) => {
  await falesnyServer(page, { status: 422, body: { code: 422, error_code: "user_already_exists", msg: "User already registered" } });
  await page.goto("/registrace?trida=9");
  await vypln(page);
  await page.getByRole("button", { name: "Vytvořit účet" }).click();
  await expect(page.getByTestId("chyba-email")).toContainText("Tenhle e-mail už účet má.");
  await expect(page.getByTestId("chyba-email").getByRole("link")).toHaveAttribute("href", "/prihlaseni");
  await expect(page.getByRole("button", { name: "Vytvořit účet" })).toBeEnabled();
});

test("Google: třída se zapamatuje a po návratu čeká souhlas; pozvánka se uloží", async ({ page }) => {
  let cil = "";
  await page.route("**/auth/v1/authorize**", (r) => { cil = r.request().url(); return r.fulfill({ status: 200, contentType: "text/html", body: "Google" }); });
  await page.goto("/registrace?trida=5&ref=abc123");
  await expect(page.getByText("Kamarád vás zve.")).toBeVisible();
  await page.getByTestId("reg-google").click();
  await expect.poll(() => cil).toContain("provider=google");
  expect(decodeURIComponent(decodeURIComponent(cil))).toContain("/auth/callback?next=/vitej?ref=abc123");
  await page.goto("/ochrana-udaju-neexistuje");
  expect(await page.evaluate(() => [localStorage.getItem("matemax-trida"), localStorage.getItem("matemax-pending-ref"), sessionStorage.getItem("matemax-registrace-cekajici")])).toEqual(["5", "ABC123", expect.stringContaining('"podminky":true')]);
});

test("z propojení s testy nanečisto se vrátí rovnou zpátky a jméno jde vyplnit předem", async ({ page }) => {
  test.slow();
  const p = await falesnyServer(page), zpet = "/propojit?klient=vysledky&state=abc123&uvod=qr&g=m9&test=2026-12-12";
  await page.goto(`/registrace?next=${encodeURIComponent(zpet)}&trida=9`);
  await page.getByLabel(/Stačí křestní jméno/).fill("Emo");
  await page.getByTestId("reg-name-navrh").click();
  await vypln(page);
  await page.getByRole("button", { name: "Vytvořit účet" }).click();
  await page.waitForURL("**/propojit?**");
  expect((p.signup[0] as { data: Record<string, unknown> }).data).toMatchObject({ first_name: "Ema", trida: 9 });
});

test("tmavý režim appky registraci neovlivní", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("matemax-theme", "dark"));
  await page.goto("/registrace?trida=9");
  const barvy = await page.evaluate(() => [".rg", ".rg h1", ".rg input", ".rg .go"].map((s) => { const c = getComputedStyle(document.querySelector(s)!); return [c.color, c.backgroundColor]; }));
  expect(barvy[0]).toEqual(["rgb(13, 27, 62)", "rgb(255, 255, 255)"]);
  expect(barvy[1][0]).toBe("rgb(13, 27, 62)");
  expect(barvy[2]).toEqual(["rgb(13, 27, 62)", "rgb(255, 255, 255)"]);
  expect(barvy[3][0]).toBe("rgb(13, 27, 62)");
  expect(fs.existsSync("src/app/(auth)/registrace")).toBe(false);
});

test("přihlášení přes Google: věta o souhlasu pod tlačítkem a souhlas čeká na uložení", async ({ page }) => {
  let cil = "";
  await page.route("**/auth/v1/authorize**", (r) => { cil = r.request().url(); return r.fulfill({ status: 200, contentType: "text/html", body: "Google" }); });
  await page.goto("/prihlaseni");
  const veta = page.getByTestId("prihlaseni-souhlas");
  await expect(veta.getByRole("link", { name: "obchodními podmínkami" })).toHaveAttribute("href", /obchodni-podminky/);
  await expect(veta.getByRole("link", { name: "zásadami ochrany osobních údajů" })).toHaveAttribute("href", /ochrana-osobnich-udaju/);
  await bezPreteceni(page);
  await page.screenshot({ path: ".shots/prihlaseni-375.png", fullPage: true });
  await page.getByRole("button", { name: "Přihlásit se přes Google" }).click();
  await expect.poll(() => cil).toContain("provider=google");
  await page.goto("/ochrana-udaju-neexistuje");
  expect(await page.evaluate(() => sessionStorage.getItem("matemax-registrace-cekajici"))).toContain('"podminky":true');
});
