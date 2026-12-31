import { test, expect, type Page } from "@playwright/test";
import { examples5 } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";
import { ULOHY_S_DILKY } from "../src/lib/platno/slovni-dilky";
import { spatneRovnosti } from "../scripts/lib/pocty-5.mjs";

/** Nápověda s plátnem: slovní úlohy 5. třídy s dílky (Karel 16. 12. 2026). Slova jsou psaná ručně, proto testy hlídají čísla. */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/\u00A0/g, " ");
const ulohy = ULOHY_S_DILKY.map((id) => { const e = examples5.find((x) => x.id === id)!; return { e, s: scenarUlohy(e)! }; });
const texty = (s: (typeof ulohy)[number]["s"]) => [s.rada, s.pozor, ...s.kroky.flatMap((k) => [k.text, ...(k.otazka ? [k.otazka.otazka, k.otazka.ok, k.otazka.chyba, ...k.otazka.moznosti] : []), ...(k.radky ?? []).map((r) => r.vypocet)])].map(b);

test.describe("scénáře s dílky (bez prohlížeče)", () => {
  test("výsledek sedí s uloženou odpovědí, každá rovnost platí, čísla ze zadání jsou v nápovědě", () => {
    expect(ulohy.length).toBeGreaterThanOrEqual(45);
    for (const { e, s } of ulohy) {
      expect(s, e.id).toBeTruthy();
      const vysledek = b(s.kroky.at(-1)!.radky![0].vypocet).split(" = ").pop()!.replace(/ /g, "");
      expect(vysledek, e.id).toBe(String(parseInt(e.odpoved, 10)));
      for (const t of texty(s)) expect(spatneRovnosti(t).vadne, `${e.id}: ${t}`).toEqual([]);
      const vse = texty(s).join(" ").replace(/(\d) (?=\d{3})/g, "$1");
      for (const c of e.zadani.match(/\d+/g) ?? []) expect(vse, `${e.id}: chybí ${c}`).toContain(c);
    }
  });

  test("kroky: stupně odměny, otázka hned na začátku, výsledek na plátně až v řešení", () => {
    for (const { e, s } of ulohy) {
      expect(s.kroky[0].druh, e.id).toBe("kam");
      expect(s.kroky[0].otazka, e.id).toBeTruthy();
      expect(s.kroky.filter((k) => k.druh === "reseni").length, e.id).toBe(1);
      const pred = s.kroky.at(-2)!;
      expect(pred.dopocitej, e.id).toBe(true);
      expect(pred.druh, e.id).toBe(s.kroky.at(-3)!.druh);
      expect(pred.snimky.at(-1)!(odhad), e.id).toContain(">?</text>");
      expect(pred.text, e.id).toContain(e.moznosti?.length ? "vyber správnou odpověď" : e.podulohy ? "napiš do prvního políčka" : "napiš do políčka");
      for (const k of s.kroky) if (k.otazka) expect(new Set(k.otazka.moznosti).size, e.id).toBe(k.otazka.moznosti.length);
      expect(s.kroky.at(-1)!.radky!.some((r) => r.poznamka?.endsWith("sedí")), `${e.id}: zkouška`).toBe(true);
    }
  });

  test("plátno: text nepřečnívá a je čitelný, dílky se vejdou do šířky", () => {
    const vady: string[] = [];
    for (const { e, s } of ulohy) for (const k of s.kroky) for (const f of [...(k.pred ? [k.pred] : []), ...k.snimky]) {
      const o = f(odhad), vyska = Number(o.match(/viewBox="0 0 360 (\d+)"/)![1]);
      if (/NaN|undefined/.test(o)) vady.push(`${e.id}: chybné číslo v obrázku`);
      for (const m of o.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]+)</g)) {
        const [x, y, v] = [Number(m[1]), Number(m[2]), Number(m[3])], w = odhad(m[5], v), od = m[4] === "middle" ? x - w / 2 : x;
        if (od < 0 || od + w > 360 || y > vyska - 3 || v < 17) vady.push(`${e.id}: ${m[5]}`);
      }
      for (const m of o.matchAll(/<rect [^>]*?x="([\d.-]+)"[^>]*?width="([\d.-]+)"/g)) if (Number(m[1]) < 0 || Number(m[1]) + Number(m[2]) > 360) vady.push(`${e.id}: rám ${m[0]}`);
    }
    expect(vady).toEqual([]);
  });
});

const bezPreteceni = async (page: Page, co: string) => {
  const vad = await page.evaluate(() => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth) out.push(`stránka ${document.documentElement.scrollWidth}`);
    for (const el of document.querySelectorAll("[data-testid=platno] li, [data-testid=platno] button, [data-testid=platno] p, [data-testid=platno] div")) if (el.scrollWidth > el.clientWidth + 1) out.push(el.textContent ?? "");
    for (const t of document.querySelectorAll<SVGTextElement>("[data-testid=platno-obraz] text")) { const r = t.getBBox(); if (r.x < 0 || r.x + r.width > 360) out.push(`plátno: ${t.textContent}`); }
    return out;
  });
  expect(vad, co).toEqual([]);
};
/** Projde nápovědu až k řešení, u otázek střídá správnou a špatnou odpověď. */
async function projdi(page: Page, id: string) {
  await page.goto(`/nahled?ids=${id}`);
  const tl = page.getByTestId("napoveda-tlacitko"), platno = page.getByTestId("platno");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  for (let i = 0; i < 12; i++) {
    await bezPreteceni(page, `${id}, krok ${i + 1}`);
    const otazka = page.locator("[data-testid=platno-otazka] button:enabled");
    if (await otazka.count()) await otazka.nth(i % 3).click();
    if (await page.getByTestId("platno-reseni").count()) break;
    await page.getByTestId("platno-dalsi").click();
  }
  await expect(page.getByTestId("platno-odmena")).not.toHaveText("bez odměny");
  await page.getByTestId("platno-reseni").click();
  await expect(page.getByTestId("platno-odmena")).toHaveText("bez odměny");
  await expect(page.getByTestId("platno-radky")).toContainText("sedí", { timeout: 8_000 });
  await bezPreteceni(page, `${id}, řešení`);
  return platno;
}

test("průchod na 320 px: násobek, součet s rozdílem, věk, váhy, části celku, úloha s nabídkou", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ["P5_SLV_27", "P5_SLV_41", "P5_G07_41", "P5_SLO_12", "P5_SLV_43", "P5_DIL_11", "P5_DIL_13"]) await projdi(page, id);
  const platno = await projdi(page, "P5_TN2_14");
  await expect(platno).toContainText("480 : 12 = 40");
  // u úlohy s nabídkou je plátno mezi zadáním a možnostmi
  const y = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())!.y;
  expect(await y(platno)).toBeLessThan(await y(page.getByRole("button", { name: /^A\s*40 korun/ })));
});

test("špatná odpověď ukáže radu scénáře, správná upozornění na typickou chybu", async ({ page }) => {
  await page.goto("/nahled?ids=P5_SLO_23");
  const tl = page.getByTestId("napoveda-tlacitko"), vstup = page.getByLabel("Tvoje odpověď");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await page.getByTestId("platno").getByRole("button", { name: "otci" }).click();
  await expect(page.getByTestId("platno-bublina")).toContainText("Méně let je synovi");
  await vstup.fill("12");
  await page.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(page.getByTestId("karta-chyba")).toContainText("kolik dílků");
  await page.getByRole("button", { name: "Zkusit znovu" }).click();
  await vstup.fill("10");
  await page.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(page.getByTestId("platno-pozor")).toContainText("synův dílek");
});
