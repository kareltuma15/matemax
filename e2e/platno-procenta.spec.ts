import { test, expect, type Page } from "@playwright/test";
import { examples } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";
import { checkAnswer } from "../src/lib/normalize";
import { PROCENTA_IDS } from "../src/lib/platno/procenta";

/**
 * Nápověda s plátnem pro procenta (9. třída, slovní úlohy): celek je pásek 100 %, počítá se přes 1 %.
 * Testy hlídají matematiku: každý početní řádek musí sedět a řešení musí dát uloženou odpověď.
 */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/\u00a0/g, " ");
const ulohy = PROCENTA_IDS.map((id) => { const e = examples.find((x) => x.id === id)!; return { e, s: scenarUlohy(e)! }; });

const hodnota = (t: string): number => {
  const js = t.replace(/[ %]/g, "").replace(/,/g, ".").replace(/−/g, "-").replace(/·/g, "*").replace(/:/g, "/");
  return Function(`"use strict"; return (${js});`)() as number;
};
/** „100 − 99 = 1 %“ i „0,85 · 100 = 85 %“: všechny strany rovnosti mají stejnou hodnotu. */
function sedi(radek: string): string | null {
  const r = b(radek).replace(/^(Kontrola|Celé číslo): /, "").replace(/\s*(kg|ml|l|g|Kč)(?![\p{L}])/gu, "");
  if (r.includes("<")) { const c = r.split("<").map(hodnota); return c.every((v, i) => i === 0 || v > c[i - 1]) ? null : radek; }
  if (!/^[\d\s,%+−·:=()]+$/.test(r)) return `nečitelný řádek: ${radek}`;
  const strany = r.split("=").map(hodnota);
  return strany.every((v) => Math.abs(v - strany[0]) < 1e-6) ? null : radek;
}
const cislo = (t: string) => Number(b(t).replace(/(\d) (?=\d{3})/g, "$1").match(/\d+(?:,\d+)?/)![0].replace(",", "."));

test.describe.configure({ mode: "parallel" });
test.describe("scénáře procent (bez prohlížeče)", () => {
  test("100 úloh má plátno; výpočty sedí a řešení dá uloženou odpověď", () => {
    expect(ulohy.length).toBeGreaterThanOrEqual(100);
    expect(ulohy.filter((u) => !u.s).map((u) => u.e.id)).toEqual([]);
    const vady: string[] = [];
    for (const { e, s } of ulohy) {
      for (const r of s.kroky.flatMap((k) => k.radky ?? [])) {
        const v = sedi(r.vypocet);
        if (v) vady.push(`${e.id}: ${v}`);
        if (r.vypocet.length > 32) vady.push(`${e.id}: dlouhý řádek ${r.vypocet}`);
      }
      const konec = b(s.kroky.at(-1)!.radky![0].vypocet).replace(/^.*=\s*/, "");
      // co dítě opíše z plátna, políčko uzná
      if (!checkAnswer(konec, String(e.odpoved))) vady.push(`${e.id}: políčko neuzná ${konec}`);
      if (Math.abs(cislo(konec) - cislo(String(e.odpoved))) > 1e-6) vady.push(`${e.id}: řešení ${konec} ≠ ${e.odpoved}`);
    }
    expect(vady).toEqual([]);
  });

  test("kroky: kam se dívat, poslední výpočet na žákovi, výsledek až v řešení", () => {
    for (const { e, s } of ulohy) {
      expect(s.kroky[0].druh, e.id).toBe("kam");
      expect(s.kroky.at(-1)!.druh, e.id).toBe("reseni");
      expect(s.kroky.at(-2)!.dopocitej, e.id).toBe(true);
      expect(s.kroky.at(-2)!.text, e.id).toContain("políčka");
      expect(s.kroky.some((k) => k.otazka), `${e.id}: otázka na typickou chybu`).toBe(true);
      for (const k of s.kroky) {
        expect(k.text, e.id).not.toMatch(/undefined|NaN/);
        // číslo a jednotka se nerozdělí na dva řádky
        expect(k.text, e.id).not.toMatch(/\d (%|‰|Kč)/);
        if (!k.otazka) continue;
        // text před otázkou neprozradí správnou odpověď a plátno není prázdné
        expect(b(k.text).replace(/100 %/g, "celek").includes(b(k.otazka.moznosti[0])), `${e.id}: „${k.text}“ prozradí ${k.otazka.moznosti[0]}`).toBe(false);
        expect(k.pred!(odhad), `${e.id}: prázdné plátno u otázky`).toContain("<rect");
        expect(new Set(k.otazka.moznosti).size, e.id).toBe(k.otazka.moznosti.length);
        expect(k.otazka.moznosti.length, e.id).toBeGreaterThanOrEqual(2);
        expect(`${k.otazka.ok}|${k.otazka.chyba}`, e.id).not.toMatch(/(^|\|)(Ano|Pozor)/);
      }
    }
  });

  test("plátno: text nepřečnívá, žádná chybná čísla", () => {
    const vady: string[] = [];
    for (const { e, s } of ulohy) for (const k of s.kroky) for (const f of [...(k.pred ? [k.pred] : []), ...k.snimky]) {
      const o = f(odhad), vyska = Number(o.match(/viewBox="0 0 360 (\d+)"/)![1]);
      if (/NaN|undefined|Infinity/.test(o)) vady.push(`${e.id}: chybné číslo v obrázku`);
      for (const m of o.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]+)</g)) {
        const [x, y, v] = [Number(m[1]), Number(m[2]), Number(m[3])], w = odhad(m[5], v), od = m[4] === "middle" ? x - w / 2 : x;
        if (od < 0 || od + w > 362 || y > vyska - 3 || y - v < 0) vady.push(`${e.id}: ${m[5]} (${x}, ${y}, ${v})`);
      }
    }
    expect(vady).toEqual([]);
  });
});

const bezPreteceni = async (page: Page, co: string) => {
  const vad = await page.evaluate(() => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth) out.push(`stránka ${document.documentElement.scrollWidth}`);
    for (const el of document.querySelectorAll("[data-testid=platno] li, [data-testid=platno] button, [data-testid=platno] p")) if (el.scrollWidth > el.clientWidth + 1) out.push(el.textContent ?? "");
    for (const t of document.querySelectorAll<SVGTextElement>("[data-testid=platno-obraz] text")) { const r = t.getBBox(); if (r.x < 0 || r.x + r.width > 361) out.push(`plátno: ${t.textContent}`); }
    return out;
  });
  expect(vad, co).toEqual([]);
};

// tři části, ať běží souběžně
for (const [cast, ids] of Object.entries({ "z celku a kolik procent": ["PRO_005", "PRO_034", "PRO_035", "PRO_021", "PRO_026"], "změny": ["PRO_029", "PRO_020", "PRO_024", "t03_18", "PRO_031"], "složené a roztoky": ["SLO2_03", "PRO_067", "PRO_065", "SLO_016", "SLO_020"] })) test(`průchod na 320 px bez přetečení: ${cast}`, async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ids) {
    await page.goto(`/nahled?ids=${id}`);
    const tl = page.getByTestId("napoveda-tlacitko");
    await expect(tl).toBeVisible({ timeout: 30_000 });
    await tl.click();
    await expect(page.getByTestId("platno")).toBeVisible();
    for (let i = 0; i < 14; i++) {
      await bezPreteceni(page, `${id}, krok ${i + 1}`);
      const otazka = page.locator("[data-testid=platno-otazka] button:enabled");
      if (await otazka.count()) await otazka.nth(i % 2).click();
      if (await page.getByTestId("platno-reseni").count()) break;
      await page.getByTestId("platno-dalsi").click();
    }
    await page.getByTestId("platno-reseni").click();
    await expect(page.getByTestId("platno-radky").locator("li.vysledek")).toBeVisible({ timeout: 8_000 });
    await bezPreteceni(page, `${id}, řešení`);
  }
});

test("postupné změny: špatná odpověď „ze začátku“ vysvětlí, že se počítá z nové hodnoty", async ({ page }) => {
  await page.goto("/nahled?ids=PRO_046");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  for (let i = 0; i < 6; i++) {
    const spatna = page.getByTestId("platno-otazka").getByRole("button", { name: /30.000/ });
    if (await spatna.count()) { await spatna.click(); break; }
    const jina = page.locator("[data-testid=platno-otazka] button:enabled");
    if (await jina.count()) await jina.first().click();
    await page.getByTestId("platno-dalsi").click();
  }
  await expect(page.getByTestId("platno-bublina")).toContainText("z toho, co je teď");
});
