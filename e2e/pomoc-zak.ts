import { expect, type BrowserContext, type Page } from "@playwright/test";

/** Falešně přihlášený žák (jen místně): databáze odpovídá prázdně, `procvicovani` a Premium jde podstrčit. */
export async function falesnyZak(context: BrowserContext, trida: 5 | 9, data: { procvicovani?: unknown[]; premium?: unknown; udalosti?: unknown[] } = {}) {
  const fs = await import("fs");
  const ref = new URL(fs.readFileSync(".env.local", "utf8").match(/NEXT_PUBLIC_SUPABASE_URL=(\S+)/)![1].replace(/["']/g, "")).hostname.split(".")[0];
  const user = { id: "00000000-0000-4000-8000-000000000000", aud: "authenticated", role: "authenticated", email: "zak@example.com", app_metadata: {}, user_metadata: { first_name: "Tomáš", trida, jmeno_potvrzeno: true }, created_at: "2026-12-12T00:00:00Z" };
  const relace = { access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 86400 * 400, user };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(relace)).toString("base64url"), domain: "localhost", path: "/" }]);
  const json = (b: unknown) => ({ status: 200, contentType: "application/json", body: JSON.stringify(b) });
  await context.route("**/auth/v1/user**", (r) => r.fulfill(json(user)));
  await context.route("**/rest/v1/**", (r) => r.fulfill(json([])));
  await context.route("**/rest/v1/procvicovani**", (r) => r.fulfill(json(data.procvicovani ?? [])));
  await context.route("**/rest/v1/analytics_events**", (r) => { try { data.udalosti?.push(r.request().postDataJSON()); } catch { /* bez těla */ } return r.fulfill(json([])); });
  if (data.premium) await context.route("**/rest/v1/user_premium**", (r) => r.fulfill(json(data.premium)));
  await context.addInitScript((tr) => {
    localStorage.setItem("matemax-trida", String(tr)); localStorage.setItem("cookie-consent", "denied");
    localStorage.setItem("matemax-diag-done", "1");
  }, trida);
}

export async function bezPreteceni(page: Page, sirky = [320, 360, 375]) {
  for (const w of sirky) {
    await page.setViewportSize({ width: w, height: 760 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `přetékání při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}
