import { test, expect, type Page } from "@playwright/test";
import { examples } from "../src/data/examples";
import { KOSTRA_9, MIMO_2027, SIMULACE_MAX, sestavSimulaci9, vhodneUlohy } from "../src/lib/simulace-9";
import { bodyCasti, typCasti, vyhodnotTest5, type CastTestu, type OdpovedCasti } from "../src/lib/cvicny-test-5";
import { checkAnswer } from "../src/lib/normalize";

// Simulace přijímaček pro 9. třídu: 16 úloh, 70 minut, 50 bodů, první zdarma, další v Premium.

function nahoda(seed: number) {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}
function spravna(c: CastTestu): OdpovedCasti {
  switch (c.typ) {
    case "text": return { text: c.ex.odpoved };
    case "rys": return { rys: true };
    case "AE": return { volby: [c.ex.spravna!] };
    case "AN": return { volby: c.ex.tvrzeni!.map((t) => (t.pravda ? 0 : 1)) };
    case "AF": return { volby: c.ex.prirazeni!.polozky.map((p) => p.spravna) };
  }
}
const kusy = (seed = 1, nedavne: string[] = []) => sestavSimulaci9(examples, nedavne, nahoda(seed)).flatMap((u) => u.casti);

test.describe("skládání a body (bez prohlížeče)", () => {
  test("300 simulací: vždy 16 úloh za 50 bodů, jen 9. třída, žádná úloha dvakrát", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const t = sestavSimulaci9(examples, [], nahoda(seed));
      expect(t.map((u) => u.cislo)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
      const c = t.flatMap((u) => u.casti);
      expect(c.reduce((s, x) => s + x.body, 0), `seed ${seed}`).toBe(SIMULACE_MAX);
      expect(new Set(c.map((x) => x.ex.id)).size).toBe(c.length);
      for (const x of c) { expect(x.ex.tema.startsWith("p5_")).toBe(false); expect(typCasti(x.ex)).toBe(x.typ); }
    }
  });

  test("ručně vybrané úlohy existují a mají na své místo správný typ", () => {
    for (const u of KOSTRA_9) for (const c of u.casti) for (const id of c.navic ?? []) {
      const e = examples.find((x) => x.id === id);
      expect(e, id).toBeTruthy();
      expect(c.typy, id).toContain(typCasti(e!));
    }
  });

  test("odpověď psaná do pole je krátká a kontrola ji uzná", () => {
    // samotné číslo bez jednotky musí stačit
    const bezJednotky = (o: string) => o.match(/^[−-]?\d+(?:[,/]\d+)?/)![0];
    const videne = new Set<string>();
    for (const u of KOSTRA_9) for (const c of u.casti) for (const e of vhodneUlohy(examples, c)) {
      if (typCasti(e) !== "text" || videne.has(e.id)) continue;
      videne.add(e.id);
      expect(checkAnswer(bezJednotky(e.odpoved), e.odpoved), `${e.id}: ${e.odpoved}`).toBe(true);
      expect(e.odpoved.length, `${e.id}: ${e.odpoved}`).toBeLessThanOrEqual(14);
      expect(e.odpoved, `${e.id}: ${e.odpoved}`).not.toMatch(/ a |;|,\s/);
    }
  });

  test("každé místo má dost úloh a žádná není mimo test 2027", () => {
    for (const u of KOSTRA_9) for (const c of u.casti) {
      const v = vhodneUlohy(examples, c);
      expect(v.length, `úloha ${u.cislo}`).toBeGreaterThanOrEqual(7);
      for (const e of v) { expect(MIMO_2027.has(e.id)).toBe(false); expect(e.zadani, e.id).not.toMatch(/válec|válc|kužel|jehlan|součin užitím vzorce/i); }
    }
  });

  test("tři simulace po sobě: úlohy se neopakují, dokud jsou jiné", () => {
    const a = kusy(5).map((c) => c.ex.id);
    const b = kusy(6, a).map((c) => c.ex.id);
    const c = kusy(7, [...b, ...a]).map((x) => x.ex.id);
    expect(b.filter((id) => a.includes(id))).toEqual([]);
    expect(c.filter((id) => b.includes(id))).toEqual([]);
  });

  test("bodování jako u přijímaček: ANO/NE 4–2–0–0, přiřazování 6–4–2–0, celý test 50", () => {
    const t = sestavSimulaci9(examples, [], nahoda(3)), c = t.flatMap((u) => u.casti);
    expect(vyhodnotTest5(t, Object.fromEntries(c.map((x) => [x.ex.id, spravna(x)]))).body).toBe(50);
    expect(vyhodnotTest5(t, {}).body).toBe(0);
    const dily = (x: CastTestu, dobre: number) => { const v = spravna(x).volby!; return bodyCasti(x, { volby: v.map((k, i) => (i < dobre ? k : x.typ === "AN" ? 1 - (k as number) : ((k as number) + 1) % 6)) }); };
    const an = c.find((x) => x.typ === "AN")!, af = c.find((x) => x.typ === "AF")!;
    expect([3, 2, 1, 0].map((k) => dily(an, k))).toEqual([4, 2, 0, 0]);
    expect([3, 2, 1, 0].map((k) => dily(af, k))).toEqual([6, 4, 2, 0]);
  });
});

const spust = async (page: Page) => {
  await page.goto("/cermat-test?cely=1");
  await page.getByTestId("cvicny-test-5-start").click();
  await expect(page.getByTestId("cvicny-test-5-bezi")).toBeVisible();
};
const odevzdejPrazdny = async (page: Page) => {
  await page.getByTestId("cvicny-test-5-odevzdat").click();
  await page.getByTestId("odevzdat-i-tak").click();
  await expect(page.getByTestId("cvicny-test-5-vysledky")).toBeVisible();
};

test.describe("obrazovky", () => {
  test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem("matemax-trida", "9")); });

  test("z Testů do simulace: jedna úloha, čísla, vzorce, obnovení stránky, výsledek a návrat k řešení", async ({ page }) => {
    await page.goto("/testy");
    await expect(page.getByTestId("testy-cely")).toContainText("celá simulace přijímaček");
    await page.goto("/cermat-test?cely=1");
    await expect(page.getByTestId("cvicny-test-5")).toContainText("16 úloh, 70 minut, 50 bodů");
    await expect(page.getByTestId("simulace-zdarma")).toBeVisible();
    await page.getByTestId("cvicny-test-5-start").click();
    await expect(page.locator("[data-testid^=uloha-]:visible")).toHaveCount(1);
    await page.getByTestId("vstup-1").fill("7");
    await expect(page.getByTestId("cislo-1")).toHaveAttribute("data-stav", "2");
    await page.getByTestId("dalsi-uloha").click();
    await expect(page.getByTestId("uloha-2")).toBeVisible();
    await page.getByTestId("vzorce").click();
    await expect(page.getByTestId("prehled-vzorcu")).toBeVisible();
    await expect(page.getByTestId("prehled-vzorcu").locator(".katex").first()).toBeVisible();
    await expect(page.getByTestId("prehled-vzorcu")).not.toContainText("$");
    await expect(page.getByTestId("uloha-2")).toBeHidden();
    await page.getByTestId("vzorce").click();
    await expect(page.getByTestId("uloha-2")).toBeVisible();
    await page.getByTestId("cislo-16").click();
    await expect(page.getByTestId("dalsi-uloha")).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId("vstup-1")).toHaveValue("7");
    await odevzdejPrazdny(page);
    await expect(page.getByTestId("cvicny-test-5-body")).toContainText("z 50");
    await expect(page.getByTestId("uloha-body-16")).toBeVisible();
    // další simulace je v Premium, k té první se jde vrátit
    await expect(page.getByTestId("simulace-premium")).toBeVisible();
    await expect(page.getByTestId("novy-test")).toHaveCount(0);
    await page.goto("/cermat-test?cely=1");
    await expect(page.getByTestId("simulace-premium")).toBeVisible();
    await expect(page.getByTestId("cvicny-test-5-start")).toHaveCount(0);
    await page.getByTestId("posledni-rozbor").click();
    await expect(page.getByTestId("cvicny-test-5-body")).toContainText("z 50");
    await page.goto("/testy");
    await expect(page.getByTestId("testy-cely")).toContainText(/Naposledy \d+ z 50 bodů/);
  });

  test("všechno správně = 50 bodů (bez rýsování 44)", async ({ page }) => {
    await spust(page);
    const ulozene = await page.evaluate(() => JSON.parse(localStorage.getItem("simulace-9-rozpracovany")!).ulohy as { cislo: number; casti: { id: string }[] }[]);
    for (const u of ulozene) {
      await page.getByTestId(`cislo-${u.cislo}`).click();
      for (const [i, c] of u.casti.entries()) {
        const ex = examples.find((e) => e.id === c.id)!, ozn = u.casti.length > 1 ? `${u.cislo}.${i + 1}` : `${u.cislo}`;
        const typ = typCasti(ex)!;
        if (typ === "text") await page.getByTestId(`vstup-${ozn}`).fill(ex.odpoved);
        if (typ === "AE") await page.getByTestId(`moznost-${ozn}-${"ABCDE"[ex.spravna!]}`).click();
        if (typ === "AN") for (const [k, t] of ex.tvrzeni!.entries()) await page.getByTestId(`an-${ozn}-${k + 1}-${t.pravda ? "ano" : "ne"}`).click();
        if (typ === "AF") for (const [k, p] of ex.prirazeni!.polozky.entries()) await page.getByTestId(`af-${ozn}-${k + 1}-${"ABCDEF"[p.spravna]}`).click();
      }
    }
    await odevzdejPrazdny(page);
    await expect(page.getByTestId("cvicny-test-5-body")).toContainText("44 z 50");
  });

  test("320 a 375 px: nic nepřetéká do strany", async ({ page }) => {
    for (const w of [320, 375]) {
      await page.setViewportSize({ width: w, height: 720 });
      await page.goto("/cermat-test?cely=1");
      const start = page.getByTestId("cvicny-test-5-start"), bezi = page.getByTestId("cvicny-test-5-bezi");
      await expect(start.or(bezi)).toBeVisible();
      if (await start.isVisible()) await start.click();
      for (let i = 1; i <= 16; i++) {
        await page.getByTestId(`cislo-${i}`).click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w} px, úloha ${i}`).toBeLessThanOrEqual(0);
      }
      await page.getByTestId("vzorce").click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w} px, vzorce`).toBeLessThanOrEqual(0);
    }
  });
});
