import { test, expect, type BrowserContext } from "@playwright/test";
import { cenaPasu, pasVPopredi } from "../src/lib/pas";
import { sestavDoporucenouSadu } from "../src/lib/doporuceni";
import { novinky } from "../src/lib/novinky";

// Dárek po testu nanečisto (ochutnávka, Karel 20. 11. 2026): bez Premium 10 příkladů zdarma
// z každého doporučeného Premium tématu, dítěti žádná cena, ta je jen v rámečku Pro rodiče.

// Stejný podepsaný odkaz jako v doporuceni.spec.ts (cvičný klíč): zlomky (zdarma), slovní úlohy: pohyb a geometrie (Premium)
const UKAZKA = "eyJ2IjoxLCJzcmMiOiJuYW5lY2lzdG8iLCJnIjoibTkiLCJ0ZXN0Ijp7Im4iOjEsImQiOiIyMDI2LTExLTE0In0sImRhbHNpIjoiMjAyNi0xMi0xMiIsInRvcCI6W3siayI6Inpsb21reSIsInB0cyI6MiwibWF4Ijo2LCJqIjoiZG9sYWRpdCJ9LHsiayI6InNsb3ZuaV91bG9oeSIsInMiOiJwb2h5YiIsInB0cyI6MCwibWF4IjoyLCJqIjoiemF0aW0xIn0seyJrIjoiZ2VvbWV0cmllIiwicHRzIjo1LCJtYXgiOjksImoiOiJ6aG9yc2lsbyJ9XSwiaWF0IjoxNzk0NTI4MDAwLCJleHAiOjE4MDQ4OTYwMDB9.aPSi-sFhLQ-Y4-JIBG-JA_sYE4Qb-5vId_XgyBTujX8";
const KLIC_DARKU = "m9-1-2026-11-14";
const TOP = [
  { k: "zlomky", pts: 2, max: 6, j: "doladit" },
  { k: "slovni_ulohy", s: "pohyb", pts: 0, max: 2, j: "zatim1" },
  { k: "geometrie", pts: 5, max: 9, j: "zhorsilo" },
];

async function falesnaRelace(context: BrowserContext) {
  const fs = await import("fs");
  const env = fs.readFileSync(".env.local", "utf8");
  const ref = new URL(env.match(/NEXT_PUBLIC_SUPABASE_URL=(\S+)/)![1].replace(/["']/g, "")).hostname.split(".")[0];
  const user = { id: "00000000-0000-4000-8000-000000000000", aud: "authenticated", role: "authenticated", email: "zak@example.com", app_metadata: {}, user_metadata: { first_name: "Tomáš", trida: 9 }, created_at: "2026-10-01T00:00:00Z" };
  const relace = { access_token: "x", refresh_token: "y", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 86400, user };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: "base64-" + Buffer.from(JSON.stringify(relace)).toString("base64url"), domain: "localhost", path: "/" }]);
  await context.route("**/auth/v1/user**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(user) }));
  await context.route("**/rest/v1/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
}

test("strop tématu: omezené téma dá jen kolik smí, zbytek připadne dalším tématům", () => {
  const ulohy = ["zlomky", "slovni_ulohy", "geometrie"].flatMap((tema) =>
    [1, 2, 3].flatMap((o) => Array.from({ length: 8 }, (_, i) => ({ id: `${tema}-${o}-${i}`, tema, obtiznost: o, dovednost: tema === "slovni_ulohy" && i < 4 ? "pohyb" : undefined }))));
  const strop = (t: string) => (t === "slovni_ulohy" ? 2 : t === "geometrie" ? 0 : Infinity);
  const sada = sestavDoporucenouSadu(TOP as never, ulohy, () => false, (u) => u.dovednost, () => 0, strop);
  expect(sada).toHaveLength(10);
  expect(sada.filter((id) => id.startsWith("slovni_ulohy")).length).toBe(2);
  expect(sada.filter((id) => id.startsWith("geometrie")).length).toBe(0);
  expect(sada.filter((id) => id.startsWith("zlomky")).length).toBe(8);
});

test("bez Premium: dárek po testu místo zámků, cena jen pro rodiče", async ({ page, context }) => {
  await falesnaRelace(context);
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "9"));
  await page.goto(`/trenink?doporuceni=${UKAZKA}`);
  const obrazovka = page.getByTestId("doporuceni-po-testu");
  await expect(page.getByTestId("darek-pruh")).toContainText("Dárek po testu", { timeout: 20_000 });
  await expect(page.getByTestId("darek-stitek")).toHaveCount(2);
  await expect(page.getByTestId("darek-stitek").first()).toContainText("10 příkladů zdarma");
  await expect(obrazovka).not.toContainText("🔒");
  await expect(page.getByTestId("doporuceni-start")).toContainText("dárkový trénink");
  // Dítěti žádná cena, ta je jen v rámečku Pro rodiče
  const rodice = page.getByTestId("pro-rodice");
  await expect(rodice).toContainText(pasVPopredi() ? `${cenaPasu()} Kč` : "99 Kč měsíčně");
  const textBezRodicu = await obrazovka.evaluate((el) => {
    const kopie = el.cloneNode(true) as HTMLElement;
    kopie.querySelectorAll("[data-testid=pro-rodice]").forEach((x) => x.remove());
    return kopie.innerText;
  });
  expect(textBezRodicu).not.toMatch(/Kč|Kup|Vyzkoušet Premium|Řekni rodičům/);

  // Hlavní trénink míchá i Premium témata
  await page.getByTestId("doporuceni-start").click();
  const ulohy = (await page.getByTestId("sezeni").getAttribute("data-ulohy"))!.split(",");
  expect(ulohy).toHaveLength(10);
  await expect(page.getByTestId("sezeni")).toHaveAttribute("data-darek", "slovni_ulohy,geometrie");
});

test("dárek z tématu se počítá: zbývá 3 z 10 → trénink tématu má 3 příklady bez zámku", async ({ page, context }) => {
  await falesnaRelace(context);
  await page.addInitScript((klic) => {
    localStorage.setItem("matemax-trida", "9");
    localStorage.setItem("matemax-darek-po-testu", JSON.stringify({ klic, pouzito: { geometrie: 7, slovni_ulohy: 10 } }));
  }, KLIC_DARKU);
  await page.goto(`/trenink?doporuceni=${UKAZKA}`);
  await expect(page.getByTestId("darek-stitek")).toHaveCount(1, { timeout: 20_000 });
  await expect(page.getByTestId("darek-stitek")).toContainText("zbývá 3 z 10");
  await expect(page.getByTestId("doporuceni-po-testu")).toContainText("Dárek hotový");
  await page.getByTestId("darek-trenovat").click();
  const ulohy = (await page.getByTestId("sezeni").getAttribute("data-ulohy"))!.split(",");
  expect(ulohy).toHaveLength(3);
  await expect(page.getByTestId("darek-v-treninku")).toContainText(/zbývá|zdarma/);
  await expect(page.getByTestId("upgrade-card")).toHaveCount(0);
});

// Premium na Domově (Karel 21. 11. 2026, varianta B): mapa témat se zámky hned pod Dnešním tréninkem,
// pod ní rámeček Pro rodiče s cenou. Dítěti jinde žádná cena, stará tmavá karta „Odemkni…“ je pryč.
for (const sirka of [320, 375]) {
  test(`Domov bez Premium ${sirka} px: mapa témat se zámky a Pro rodiče nahoře, cena jen pro rodiče`, async ({ page, context }, info) => {
    test.skip(info.project.name !== "mobile", "telefon");
    await page.setViewportSize({ width: sirka, height: 800 });
    await falesnaRelace(context);
    await page.addInitScript(() => { localStorage.setItem("matemax-trida", "9"); localStorage.setItem("matemax-hexik-uvod", "1"); localStorage.setItem("matemax-diag-done", "1"); });
    await page.goto("/");
    const mapa = page.getByTestId("domov-temata");
    await expect(mapa).toBeVisible({ timeout: 20_000 });
    await expect(mapa.locator("a[data-tema]")).toHaveCount(9);
    await expect(mapa.locator("a[data-zamceno]")).toHaveCount(6);
    await expect(mapa.locator("a[data-zamceno]").first()).toHaveAttribute("href", "/premium");
    await expect(page.getByTestId("domov-temata-souhrn")).toHaveText("3 otevřená · 6 v Premium");
    const rodice = page.getByTestId("domov-pro-rodice");
    await expect(rodice).toBeVisible();
    await expect(rodice).toContainText(pasVPopredi() ? `${cenaPasu()} Kč` : "99 Kč měsíčně");
    await expect(page.getByTestId("domov-premium")).toHaveCount(0);
    // Rámeček je v horní části Domova (dřív byla karta až pod misemi a Bossem)
    const y = (await rodice.boundingBox())!.y;
    // 1. 1. 2027 přibyla nad mapu témat schválená Úloha dne; na 320 px se texty lámou, proto vyšší mez
    expect(y).toBeLessThan(sirka === 320 ? 1500 : 1400);
    // Cena nikde mimo rámeček Pro rodiče
    const mimo = await page.evaluate(() => {
      const kopie = document.body.cloneNode(true) as HTMLElement;
      kopie.querySelectorAll("[data-testid=pro-rodice]").forEach((x) => x.remove());
      return /Kč/.test(kopie.innerText);
    });
    expect(mimo).toBe(false);
    // Nic mimo obrazovku
    const sirokych = await mapa.evaluate((el, W) => Array.from(el.querySelectorAll<HTMLElement>("*")).filter((x) => x.getBoundingClientRect().right > W + 1).length, sirka);
    expect(sirokych).toBe(0);
    await page.screenshot({ path: `.shots/domov-premium-${sirka}.png`, fullPage: true });
  });
}

// Karel 22. 11. 2026 z počítače: trénoval na telefonu, na počítači „2 dny v řadě“, ale týden prázdný.
// Počty po dnech ze serveru (matemax-dny-server, plní je obnova po přihlášení) se počítají do týdne;
// uvítání Hexíka v úzkém pravém sloupci má kroky pod sebou, ne jedno slovo na řádek.
test("Domov na počítači: týden i s tréninky z jiného zařízení, kroky Hexíka čitelné", async ({ page, context }, info) => {
  test.skip(info.project.name !== "desktop", "počítač");
  await page.setViewportSize({ width: 1366, height: 900 });
  await falesnaRelace(context);
  // Server: dnes 7 a včera 14 příkladů (tabulka sessions), prohlížeč počítače nemá nic
  const d = new Date(); const k = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const vcera = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  await context.route("**/rest/v1/sessions**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ date: k(d), total: 7 }, { date: k(vcera), total: 14 }]) }));
  await page.addInitScript(() => { localStorage.setItem("matemax-trida", "9"); localStorage.setItem("matemax-diag-done", "1"); });
  await page.goto("/");
  await expect(page.getByText("21 příkladů")).toBeVisible({ timeout: 20_000 });
  const kroky = page.getByTestId("hexik-uvod").locator("ol > li");
  await expect(kroky).toHaveCount(3);
  const sirky = await kroky.evaluateAll((li) => li.map((x) => x.getBoundingClientRect().width));
  // v širokém levém sloupci tři vedle sebe, každý krok dost široký na text (dřív ~70 px = slovo na řádek)
  for (const w of sirky) expect(w).toBeGreaterThan(180);
});

// Karel 22. 11. 2026 (mockup domov-pocitac.html): na počítači mise a Boss vlevo vedle sebe, velký odpočet adventu
// místo řádku „Za 9 dní“, vpravo jen přehledy. Na telefonu odpočet hned pod rámečkem Pro rodiče, mise dole.
// Odpočet ukazuje první „Brzy“ novinku z kroniky. Od 29. 11. je v kronice novinka Cvičný test (datum 29. 11.), která
// před 29. 11. vychází jako „Brzy“ a předběhne advent – proto den, kdy je advent první „Brzy“ (teď 29. 11., za 2 dny).
const DEN_ADVENT = Array.from({ length: 13 }, (_, i) => `2026-11-${String(18 + i).padStart(2, "0")}`)
  .find((d) => novinky(d, 9).find((n) => n.stav === "brzy")?.vizual === "truhla-vanocni");
test("Domov: rozložení na počítači a velký odpočet adventu", async ({ page, context }, info) => {
  test.slow(); // Domov s 3D Hexíkem se při souběhu celé sady načítá pomalu
  // Od 10. 12. je v kronice novinka Nápověda po krocích, která v listopadu vychází jako „Brzy“ před adventem, a advent už běží:
  // žádný takový den není. Zkouška rozložení ožije, až bude v kronice další odpočet s truhlou.
  test.skip(!DEN_ADVENT, "odpočet adventu skončil, advent běží");
  const dni = novinky(DEN_ADVENT!, 9).find((n) => n.stav === "brzy")!.dniDoStartu;
  await page.clock.setFixedTime(new Date(`${DEN_ADVENT}T10:00:00`));
  await falesnaRelace(context);
  await page.addInitScript(() => { localStorage.setItem("matemax-trida", "9"); localStorage.setItem("matemax-diag-done", "1"); });
  const pc = info.project.name === "desktop";
  await page.setViewportSize(pc ? { width: 1366, height: 900 } : { width: 375, height: 800 });
  await page.goto("/");
  const odpocet = page.getByTestId("chysta-se");
  await expect(odpocet).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("chysta-se-dni")).toContainText(String(dni));
  await expect(odpocet).toContainText("7 věcí, které jinde nejsou");
  await odpocet.getByRole("button", { name: "Podívat se, co bude v okénkách" }).click();
  await expect(page.getByTestId("chysta-se-veci").locator("li")).toHaveCount(7);
  // malý řádek „Za N dní…“ v novinkách už není
  await expect(page.getByTestId("novinky-domov")).not.toContainText(`Za ${dni} d`);
  const mise = page.getByTestId("domov-mise-boss");
  const box = async (l: import("@playwright/test").Locator) => (await l.boundingBox())!;
  if (pc) {
    // Mise i odpočet jsou v levém (širokém) sloupci, odhad vpravo
    const odhad = await box(page.getByTestId("domov-odhad"));
    expect((await box(mise)).x + (await box(mise)).width).toBeLessThan(odhad.x);
    expect((await box(odpocet)).width).toBeGreaterThan(600);
  } else {
    // Telefon: odpočet nad odhadem, mise pod ním
    const odhad = await box(page.getByTestId("domov-odhad"));
    expect((await box(odpocet)).y).toBeLessThan(odhad.y);
    if (await mise.isVisible()) expect((await box(mise)).y).toBeGreaterThan(odhad.y);
  }
  await page.screenshot({ path: `.shots/domov-rozlozeni-${info.project.name}.png`, fullPage: true });
});
