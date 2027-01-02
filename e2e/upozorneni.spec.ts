import fs from "fs";
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { falesnyZak, bezPreteceni } from "./pomoc-zak";
import { allExamples } from "../src/data/examples";
import { pushProZaka, textSerie, textTestu, textUlohy, UKAZKY_PUSH, type VstupPush } from "../src/lib/push-zakum";
import { coNabidnout } from "../src/lib/upozorneni-zarizeni";
import { bezpecnyOdkaz, skupinyZUprav, ZVUK_TYPU, ZVUKY } from "../src/lib/admin-telegram";
import { NAZVY_UPOZORNENI } from "../src/lib/admin-push";

/** Upozornění žákům, nabídka po druhém tréninku a zvuky pro Karla přes Telegram (schváleno 2. 1. 2027). */
const v = (x: Partial<VstupPush> = {}): VstupPush => ({ beh: "serie", dnes: "2027-01-13", treninky: ["2027-01-11", "2027-01-12"], ulohaHotova: false, emailDnes: false, pushDnes: false, tema: "Obvod a obsah", ...x });

test.describe("upozornění žákům (bez prohlížeče)", () => {
  test("série v ohrožení: jen večer, od 2 dnů, ze skutečných dnů", () => {
    expect(pushProZaka(v())).toMatchObject({ sablona: "push_serie", titulek: "2 dny v řadě 🔥", url: "/trenink" });
    expect(pushProZaka(v({ beh: "uloha" }))).toBeNull(); // běžící sérii připomene až večerní běh
    expect(pushProZaka(v({ treninky: ["2027-01-12"] }))).toBeNull();
    expect(pushProZaka(v({ treninky: ["2027-01-10", "2027-01-11"] }))).toBeNull(); // včera chybí, série už neběží
    expect(pushProZaka(v({ treninky: ["2027-01-11", "2027-01-12", "2027-01-12"] }))?.titulek).toBe("2 dny v řadě 🔥"); // dva tréninky za den nejsou dva dny
  });
  test("nic navíc: kdo dnes trénoval, dostal e-mail nebo jiné upozornění", () => {
    for (const beh of ["serie", "uloha"] as const) for (const x of [{ treninky: ["2027-01-12", "2027-01-13"] }, { emailDnes: true }, { pushDnes: true }, { treninky: [] }])
      expect(pushProZaka(v({ beh, ...x })), JSON.stringify(x)).toBeNull();
  });
  test("Úloha dne: pondělí, středa, pátek, trénink do týdne a úloha nevyřešená", () => {
    const u = (dnes: string, x: Partial<VstupPush> = {}) => pushProZaka(v({ beh: "uloha", dnes, treninky: ["2027-01-10"], ...x }));
    expect(u("2027-01-11")).toMatchObject({ titulek: "Úloha dne je tady 🎯", text: "Dnes: Obvod a obsah. Jedna úloha a až 20 krystalů.", url: "/uloha-dne" });
    expect(u("2027-01-12")).toBeNull();
    expect(u("2027-01-13")?.titulek).toBe("Máš chvilku?");
    expect(u("2027-01-15")?.titulek).toBe("Páteční úloha čeká 🎁");
    expect(u("2027-01-13", { ulohaHotova: true })).toBeNull();
    expect(u("2027-01-18")).toBeNull(); // 8 dní bez tréninku = ticho
  });
  test("texty: krátké, česky skloněné, bez streaku a bez jména", () => {
    expect([2, 4, 5, 6].map((n) => textSerie(n).titulek)).toEqual(["2 dny v řadě 🔥", "4 dny v řadě 🔥", "5 dní v řadě 🔥", "6 dní v řadě 🔥"]);
    expect(textSerie(12)).toEqual({ titulek: "Už 12 dní v řadě 🔥", text: "Stačí jeden krátký trénink a máš jich 13." });
    const vse = [...[2, 7, 12, 30, 31, 60].map(textSerie), ...["2027-01-11", "2027-01-13", "2027-01-15"].map((d) => textUlohy(d, "Konstrukční úlohy")!), { ...textTestu("18:35", "/") }, ...Object.values(UKAZKY_PUSH).flat()];
    for (const t of vse) { expect(t.titulek.length).toBeLessThanOrEqual(32); expect(t.text.length).toBeLessThanOrEqual(90); expect(t.titulek + t.text).not.toMatch(/streak|undefined|NaN|—/i); }
  });
  test("nabídka: po druhém tréninku, po odmítnutí za 14 dní a nejvýš dvakrát, iPhone nejdřív návod", () => {
    const n = (x: Partial<Parameters<typeof coNabidnout>[0]> = {}) => coNabidnout({ kde: "trenink", treninku: 2, iphone: false, plocha: false, umi: true, povoleni: "default", odmitnuto: [], dnes: "2027-01-20", ...x });
    expect(n()).toBe("nabidka");
    expect(n({ treninku: 1 })).toBeNull();
    expect(n({ povoleni: "granted" })).toBeNull();
    expect(n({ povoleni: "denied" })).toBeNull();
    expect(n({ odmitnuto: ["2027-01-10"] })).toBeNull();
    expect(n({ odmitnuto: ["2027-01-06"] })).toBe("nabidka");
    expect(n({ odmitnuto: ["2026-11-01", "2026-12-01"] })).toBeNull();
    expect(n({ iphone: true, umi: false, povoleni: null })).toBe("navod");
    expect(n({ iphone: true, plocha: true })).toBe("nabidka");
    expect(n({ kde: "domov" })).toBeNull();
    expect(n({ kde: "domov", iphone: true, plocha: true, treninku: 0 })).toBe("nabidka");
  });
});

test.describe("zvuky přes Telegram (bez prohlížeče)", () => {
  test("každý druh má zvuk, jen souhrn zůstává v adminu, soubory existují a vejdou se do limitu", () => {
    expect(Object.keys(ZVUK_TYPU).sort()).toEqual(Object.keys(NAZVY_UPOZORNENI).sort());
    expect(Object.entries(ZVUK_TYPU).filter(([, z]) => !z).map(([t]) => t)).toEqual(["souhrn"]);
    for (const z of Object.keys(ZVUKY)) expect(fs.statSync(`public/zvuky/${z.replace("_", "-")}.mp3`).size, z).toBeLessThan(300_000);
  });
  test("odkaz nikdy nenese ID žáka", () => {
    expect(bezpecnyOdkaz("/admin/novy/zaci/3f2b1c9a-1111-4222-8333-444455556666")).toBe("https://matemax.matematika-snadno.cz/admin/novy/zaci");
    expect(bezpecnyOdkaz("/admin/novy/rust?tab=penize&zak=3f2b1c9a")).toBe("https://matemax.matematika-snadno.cz/admin/novy/rust");
    expect(bezpecnyOdkaz("https://jinde.example/x")).toBe("https://matemax.matematika-snadno.cz/admin/novy");
  });
  test("text bez jména dodává každé volání, kde je v titulku jméno", () => {
    const soubory = (fs.readdirSync("src", { recursive: true }) as string[]).filter((f) => /^(app|lib).*\.ts$/.test(f) && !f.endsWith("admin-push.ts")).map((f) => `src/${f}`);
    let n = 0;
    for (const f of soubory) for (const radek of fs.readFileSync(f, "utf8").split("\n").filter((r) => /await upozorniAdmina\("(?!test|souhrn)/.test(r))) {
      n++;
      // Volání má pět argumentů, poslední je text pro Telegram
      const cizi = [...radek.matchAll(/, (`[^`]*`|"[^"]*"|titulek)\);/g)].at(-1)?.[1] ?? "";
      expect(cizi, `${f}: chybí text bez jména`).not.toMatch(/^$|^["`]\/admin/);
      expect(cizi, `${f}: jméno v textu pro cizí službu`).not.toMatch(/jmeno|kdo\b|osloveni|email|user\.id|userId/i);
    }
    expect(n).toBeGreaterThanOrEqual(10);
  });
  test("najde skupiny, kam bota někdo přidal, a zapomene ty, odkud odešel", () => {
    const g = (id: number, title: string) => ({ id, type: "group", title });
    expect(skupinyZUprav([
      { my_chat_member: { chat: g(-1, "Platba"), from: { first_name: "Karel" }, new_chat_member: { status: "member" } } },
      { message: { chat: { id: 5, type: "private" } } },
      { my_chat_member: { chat: g(-2, "Staré"), new_chat_member: { status: "member" } } },
      { my_chat_member: { chat: g(-2, "Staré"), new_chat_member: { status: "kicked" } } },
      { message: { chat: g(-1, "MateMax Platba"), from: { first_name: "Jiný" } } },
    ])).toEqual([{ chatId: -1, nazev: "MateMax Platba", pridal: "Karel" }]);
  });
});

/** Prohlížeč bez okna má upozornění rovnou zakázaná. Skutečný telefon, kterého se ještě nikdo neptal, hlásí „default“. */
const nikdoSeNeptal = (c: BrowserContext) => c.addInitScript(() => Object.defineProperty(Notification, "permission", { get: () => "default" }));

async function trenuj(page: Page) {
  await page.goto("/trenink?tema=zlomky&dovednost=scitani_odcitani");
  const umim = page.getByText("Základy umím"), sezeni = page.getByTestId("sezeni");
  await expect(umim.or(sezeni).first()).toBeAttached({ timeout: 30_000 });
  if (await umim.count()) { await umim.click(); await page.getByRole("button", { name: "Začít trénink" }).click(); }
  await expect(sezeni).toBeAttached({ timeout: 15_000 });
  const pole = page.getByPlaceholder("Tvoje odpověď"), preskoc = page.getByRole("button", { name: /Přeskočit úlohu/ });
  for (let i = 0; i < 5; i++) {
    await expect(pole.or(preskoc).first()).toBeVisible({ timeout: 15_000 });
    const id = await sezeni.getAttribute("data-aktualni");
    if (await pole.count()) {
      await pole.fill(String(allExamples.find((e) => e.id === id)!.odpoved));
      await pole.press("Enter");
      await page.getByRole("button", { name: /^Další příklad/ }).click({ timeout: 10_000 });
    } else await preskoc.first().click();
    if (i < 4) await expect(sezeni).not.toHaveAttribute("data-aktualni", id!, { timeout: 10_000 });
  }
  await expect(page.getByTestId("jeste-pet")).toBeAttached({ timeout: 15_000 });
}

test.describe("nabídka v appce", () => {
  test("po prvním tréninku nic, po druhém nabídka; Teď ne ji schová i příště", async ({ page, context }) => {
    test.slow();
    await falesnyZak(context, 9, {});
    await nikdoSeNeptal(context);
    await trenuj(page);
    await page.getByRole("button", { name: "Pokračovat v tréninku" }).click({ timeout: 15_000 });
    await page.waitForTimeout(800);
    await expect(page.getByTestId("nabidka-upozorneni")).toHaveCount(0);
    await trenuj(page);
    const uroven = page.getByTestId("uroven-modal"); // oslava nové úrovně vyskočí před nabídkou
    await uroven.waitFor({ timeout: 6_000 }).then(() => uroven.getByRole("button", { name: "Pokračovat" }).click(), () => null);
    const n = page.getByTestId("nabidka-upozorneni");
    await expect(n).toHaveAttribute("data-stav", "nabidka", { timeout: 15_000 });
    await expect(n).toContainText("nejvýš jednou denně");
    await bezPreteceni(page);
    await n.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    await n.screenshot({ path: test.info().outputPath("nabidka.png") });
    await page.getByTestId("upozorneni-ne").click();
    await expect(n).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("matemax-upozorneni-odmitnuto") ?? "[]").length)).toBe(1);
  });

  test("iPhone: v prohlížeči návod, z plochy nabídka na Domově", async ({ browser }) => {
    test.slow();
    const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
    const c = await browser.newContext({ userAgent: ua, viewport: { width: 375, height: 760 }, baseURL: "http://localhost:3000" });
    await falesnyZak(c, 5, {});
    await nikdoSeNeptal(c);
    await c.addInitScript(() => { localStorage.setItem("matemax-dokonceno-treninku", "1"); localStorage.setItem("matemax-first-session-done", "1"); });
    const p = await c.newPage();
    await p.goto("/");
    await expect(p.getByTestId("uloha-dne-karta")).toBeVisible({ timeout: 30_000 });
    await expect(p.getByTestId("nabidka-upozorneni")).toHaveCount(0);
    await c.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
    await p.goto("/");
    await expect(p.getByTestId("nabidka-upozorneni")).toHaveAttribute("data-stav", "nabidka", { timeout: 30_000 });
    await c.close();

    const c2 = await browser.newContext({ userAgent: ua, viewport: { width: 375, height: 760 }, baseURL: "http://localhost:3000" });
    await falesnyZak(c2, 9, {});
    await c2.addInitScript(() => { localStorage.setItem("matemax-dokonceno-treninku", "1"); localStorage.setItem("matemax-first-session-done", "1"); });
    const q = await c2.newPage();
    await trenuj(q);
    const n = q.getByTestId("nabidka-upozorneni");
    await expect(n).toHaveAttribute("data-stav", "navod", { timeout: 15_000 });
    await expect(n).toContainText("Přidat na plochu");
    await bezPreteceni(q);
    await n.scrollIntoViewIfNeeded();
    await q.waitForTimeout(1500);
    await n.screenshot({ path: test.info().outputPath("navod.png") });
    await c2.close();
  });
});

test.describe("admin s demo daty", () => {
  test.skip(!process.env.ADMIN2_E2E, "potřebuje dev server s ADMIN2_E2E=1");
  test("Telegram: pět zvuků, najít skupinu a připojit; detail zprávy ukáže texty", async ({ page, context }) => {
    await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
    await page.goto("/admin/novy/nastaveni/telefon");
    const t = page.getByTestId("a2-telegram");
    await expect(t.locator(".a2-tg-skupina")).toHaveCount(5, { timeout: 30_000 });
    await page.getByTestId("a2-tg-najit").click();
    await expect(page.getByTestId("a2-tg-nalezena")).toContainText("MateMax Trénink");
    for (const w of [320, 375]) { await page.setViewportSize({ width: w, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w); }
    await t.screenshot({ path: test.info().outputPath("telegram.png") });
    await page.getByTestId("a2-tg-nalezena").getByRole("button", { name: "Trénink" }).click();
    await expect(page.getByText("Připojeno. Zvuk máš ve skupině.")).toBeVisible();
    await page.goto("/admin/novy/zpravy/sablona/push_serie");
    await expect(page.getByTestId("a2-ck-push")).toContainText("Už 12 dní v řadě", { timeout: 30_000 });
  });
});
