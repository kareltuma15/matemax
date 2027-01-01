import { test, expect, type Page } from "@playwright/test";
import s5 from "../src/data/uloha-dne/5.json";
import s9 from "../src/data/uloha-dne/9.json";
import { examples } from "../src/data/ulohy-9";
import { examples5 } from "../src/data/ulohy-5";
import { jeHotovaUloha, otevriTruhluTydne, stavTydne, truhlaZaTyden, tydenUloh, ulohaDne, zapisUlohuDne } from "../src/lib/uloha-dne";
import { DENNI_STROP, slucSbirku, vychoziStav, type SbirkaStav } from "../src/lib/sbirka";
import { bezPreteceni, falesnyZak } from "./pomoc-zak";

/** Úloha dne (Karel schválil návrh 1. 1. 2027): jedna testová úloha denně pro celou třídu, za pět v týdnu truhla. */
const vyres = (dny: string[], s: SbirkaStav = vychoziStav()) => dny.reduce((a, d) => zapisUlohuDne(a, d, 20).s, s);

test.describe("logika (bez prohlížeče)", () => {
  for (const [trida, seznam, ulohy] of [[5, s5, examples5], [9, s9, examples]] as const) test(`${trida}. třída: seznam má jen testové úlohy z tréninku, bez opakování a stejného tématu po sobě`, () => {
    const mapa = new Map(ulohy.map((e) => [e.id, e]));
    expect(seznam.length).toBeGreaterThanOrEqual(105); // od 1. 1. do přijímaček (12. a 14. 4.)
    expect(new Set(seznam.map((x) => x.id)).size).toBe(seznam.length);
    seznam.forEach((x, i) => {
      const e = mapa.get(x.id);
      expect(e, x.id).toBeTruthy(); // vyřazená úloha v tréninku není
      expect(e!.dovednost, x.id).toBe("testove");
      expect(e!.tema, x.id).toBe(x.tema);
      if (i) expect(x.tema, `${i}`).not.toBe(seznam[i - 1].tema);
      if (x.u) { expect(x.u.length, x.id).toBeLessThanOrEqual(121); expect(x.u, x.id).not.toMatch(/[$\\]/); expect(e!.zadani.replace(/\s+/g, " ")).toContain(x.u.replace(/…$/, "").slice(0, 60)); }
    });
  });

  test("každý den jiná úloha, po konci seznamu znovu od začátku, letní čas nic neposune", () => {
    expect(ulohaDne(s9, "2027-01-01").id).toBe(s9[0].id);
    expect(ulohaDne(s9, "2027-03-28").id).toBe(s9[86].id);
    expect(ulohaDne(s9, "2027-03-29").id).toBe(s9[87].id);
    expect(ulohaDne(s9, "2027-05-21").id).toBe(s9[0].id);
    expect(ulohaDne(s9, "2026-12-31").id).toBe(s9[139].id);
  });

  test("krystaly jednou denně a do stropu, den se počítá i po chybě", () => {
    const a = zapisUlohuDne(vychoziStav(), "2027-01-08", 20);
    expect(a.vysledek).toBe(20);
    expect(zapisUlohuDne(a.s, "2027-01-08", 20).vysledek).toBe(0);
    expect(jeHotovaUloha(zapisUlohuDne(vychoziStav(), "2027-01-08", 0).s, "2027-01-08")).toBe(true);
    expect(zapisUlohuDne({ ...vychoziStav(), dnes: { d: "2027-01-08", k: DENNI_STROP - 5 } }, "2027-01-08", 20).vysledek).toBe(5);
  });

  test("pět dní v týdnu = truhla, jen jednou, a jde otevřít i další týden", () => {
    const ctyri = vyres(["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-15"]);
    expect(truhlaZaTyden(ctyri, "2027-01-16")).toBeNull();
    expect(stavTydne(ctyri, "2027-01-16")).toEqual({ druh: "chybi", n: 1 });
    const pet = vyres(["2027-01-17"], ctyri);
    expect(truhlaZaTyden(pet, "2027-01-17")).toBe("2027-01-11");
    expect(truhlaZaTyden(pet, "2027-01-20")).toBe("2027-01-11");
    expect(truhlaZaTyden(pet, "2027-01-26")).toBeNull();
    const o = otevriTruhluTydne(pet, 9, "2027-01-17", () => 0.5);
    expect(o.vysledek?.odmena?.sezona).toBe("zima");
    expect(o.s.utraceno).toBe(0); // zdarma
    expect(stavTydne(o.s, "2027-01-17")).toEqual({ druh: "otevreno" });
    expect(otevriTruhluTydne(o.s, 9, "2027-01-17").vysledek).toBeNull();
    // mimo sezónu (květen) Velká truhla
    expect(otevriTruhluTydne(vyres(["2027-05-03", "2027-05-04", "2027-05-05", "2027-05-06", "2027-05-07"]), 5, "2027-05-07").vysledek).toBeTruthy();
  });

  test("týden: splněno, dnes, zbývá; když už pět dní nevyjde, karta to neslibuje", () => {
    const s = vyres(["2027-01-11", "2027-01-13"]);
    expect(tydenUloh(s, "2027-01-14").map((x) => x.stav)).toEqual(["ano", "ne", "ano", "dnes", "ne", "ne", "ne"]);
    expect(stavTydne(s, "2027-01-15")).toEqual({ druh: "chybi", n: 3 });
    expect(stavTydne(s, "2027-01-16")).toEqual({ druh: "nestihne" });
  });

  test("sloučení dvou zařízení nechá dny i otevřené truhly z obou", () => {
    const a = vyres(["2027-01-11"]), b = { ...vyres(["2027-01-12"]), ulohaDne: { dny: ["2027-01-12"], truhly: ["2027-01-04"] } };
    for (const [x, y] of [[a, b], [b, a]]) expect(slucSbirku(x, y).ulohaDne).toEqual({ dny: ["2027-01-11", "2027-01-12"], truhly: ["2027-01-04"] });
  });
});

test.describe("v appce", () => {
  test.beforeEach(() => { test.skip(!!process.env.E2E_BASE_URL && !process.env.E2E_BASE_URL.includes("localhost"), "falešné přihlášení jde jen místně"); test.slow(); });
  const DEN = { 5: "2027-01-15", 9: "2027-01-16" } as const; // dny s úlohou na číslo
  const stavSbirky = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("matemax-sbirka") ?? "{}"));

  for (const trida of [9, 5] as const) test(`${trida}. třída: z Domova k úloze, vyřešit, truhla za pátou`, async ({ page, context }, info) => {
    const s = `${trida}-${info.project.name}`, udalosti: { event_name?: string }[] = [], zapisy: { temata: { n: number }[] }[] = [];
    await falesnyZak(context, trida, { udalosti });
    await context.route("**/api/trenink-zapis", (r) => { zapisy.push(r.request().postDataJSON()); return r.fulfill({ status: 204 }); });
    await page.clock.setFixedTime(new Date(`${DEN[trida]}T15:00:00+01:00`));
    await context.addInitScript((st) => { if (!localStorage.getItem("matemax-sbirka")) localStorage.setItem("matemax-sbirka", JSON.stringify(st)); }, vyres(["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14"]));
    await page.goto("/");
    const karta = page.getByTestId("uloha-dne-karta"), uloha = ulohaDne(trida === 5 ? s5 : s9, DEN[trida]);
    await expect(karta).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("uloha-dne-veta")).toContainText("chybí jedna úloha");
    await bezPreteceni(page);
    await karta.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `.shots/uloha-dne-domov-${s}.png` });
    await page.getByTestId("uloha-dne-odkaz").click();
    await expect(page.getByTestId("uloha-dne")).toHaveAttribute("data-uloha", uloha.id, { timeout: 30_000 });
    await bezPreteceni(page);
    await page.screenshot({ path: `.shots/uloha-dne-uloha-${s}.png`, fullPage: true });
    await vyresKartu(page, trida, uloha.id);
    await expect(page.getByTestId("uloha-dne-vysledek")).toContainText("+20 krystalů", { timeout: 20_000 });
    await bezPreteceni(page);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `.shots/uloha-dne-hotovo-${s}.png`, fullPage: true });
    await page.getByTestId("uloha-dne-truhla").click();
    await page.getByTestId("truhla-otevrit-hned").click({ timeout: 20_000 }).catch(() => {});
    await page.getByTestId("odhaleni-hotovo").click({ timeout: 30_000 });
    await expect(page.getByTestId("uloha-dne-truhla")).toHaveCount(0);
    const st = await stavSbirky(page);
    expect(st.ulohaDne.dny).toHaveLength(5);
    expect(st.ulohaDne.truhly).toEqual(["2027-01-11"]);
    expect(udalosti.filter((u) => u.event_name === "daily_task_completed")).toHaveLength(1);
    expect(zapisy).toHaveLength(1);
    expect(zapisy[0].temata[0].n).toBe(1);
    // Po návratu je hotovo a Domov říká, co bude zítra
    await page.goto("/uloha-dne");
    await expect(page.getByTestId("uloha-dne-hotovo")).toBeVisible({ timeout: 30_000 });
    await page.goto("/");
    await expect(page.getByTestId("uloha-dne-zitra")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("uloha-dne-odkaz")).toHaveCount(0);
  });

  test("nováček bez diagnostiky Úlohu dne na Domově nemá a stará adresa výzvy vede na ni", async ({ page, context }) => {
    await falesnyZak(context, 9);
    await context.addInitScript(() => localStorage.removeItem("matemax-diag-done"));
    await page.goto("/");
    await expect(page.getByTestId("domov-diagnostika")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("uloha-dne-karta")).toHaveCount(0);
    await page.goto("/vyzva");
    await expect(page).toHaveURL(/\/uloha-dne$/);
    await expect(page.getByTestId("uloha-dne")).toBeVisible({ timeout: 30_000 });
  });
});

/** Správná odpověď na dnešní úlohu podle druhu karty. */
async function vyresKartu(page: Page, trida: 5 | 9, id: string) {
  const ex = (trida === 5 ? examples5 : examples).find((e) => e.id === id)!;
  if (ex.moznosti?.length && !ex.tvrzeni && !ex.prirazeni) {
    await page.getByTestId("moznost-" + ex.odpoved).or(page.getByRole("button", { name: new RegExp(`^${ex.odpoved}\\b`) })).first().click();
    await page.getByRole("button", { name: /Ověřit|Zkontrolovat|Potvrdit/ }).first().click().catch(() => {});
  } else {
    await page.locator("input:visible").first().fill(ex.odpoved.replace(/[^\d,/.\-]/g, ""));
    await page.keyboard.press("Enter");
  }
  await page.getByRole("button", { name: /Další|Hotovo|Dokončit|Pokračovat/ }).first().click({ timeout: 8000 }).catch(() => {});
}
