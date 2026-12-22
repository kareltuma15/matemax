import { test, expect, type Page } from "@playwright/test";
import { allExamples } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";

/**
 * Nápověda s plátnem pro výpočty výrazů 9. třídy: mocniny, odmocniny, zlomková čára, dosazování (Karel 21. 12. 2026: „všude“).
 * Kroky skládá scénář z výrazu v zadání, proto testy hlídají matematiku: každý řádek postupu musí mít stejnou hodnotu jako výsledek.
 */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/\u00A0/g, " ");
// úpravy výrazů s písmeny (roznásobení, vzorce, rozklad) hlídá e2e/platno-upravy.spec.ts
// mocniny a odmocniny jsou od 22. 12. 2026 v tématu Zlomky a část úloh je mimo trénink; plátno musí mít všechny
const MOCNINY = ["mocniny", "odmocniny"];
const ulohy = allExamples.filter((e) => e.tema === "vyrazy" || (e.tema === "zlomky" && MOCNINY.includes(e.podtema))).map((e) => ({ e, s: scenarUlohy(e) })).filter((u) => u.s && !["Počítání se zlomky", "Úprava výrazu", "Rozklad výrazu", "Rozdíl čtverců"].includes(u.s.nazev)).map((u) => ({ e: u.e, s: u.s! }));
const HORNI: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
/** Řádek postupu (jen čísla) → hodnota. */
function hodnota(radek: string): number {
  const js = b(radek).replace(/ /g, "").replace(/−/g, "-").replace(/·/g, "*").replace(/:/g, "/").replace(/(\d),(\d)/g, "$1.$2")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `**${[...m].map((z) => HORNI[z]).join("")}`)
    .replace(/√\(/g, "Math.sqrt(").replace(/√(\d+(?:\.\d+)?)/g, "Math.sqrt($1)");
  if (!/^[\d.+\-*/()Mathsqrt]+$/.test(js)) throw new Error(`neznámý zápis: ${radek}`);
  return Function(`"use strict"; return (${js});`)() as number;
}

test.describe("scénáře výpočtů výrazů (bez prohlížeče)", () => {
  test("aspoň 95 úloh má plátno; každý řádek postupu má hodnotu výsledku", () => {
    expect(ulohy.length).toBeGreaterThanOrEqual(95);
    for (const { e, s } of ulohy) {
      const v = Number(e.odpoved.replace(/\s/g, "").replace(/[−–]/g, "-").replace(",", "."));
      for (const r of s.kroky.flatMap((k) => k.radky ?? []).filter((r) => !r.vysledek)) expect(hodnota(r.vypocet), `${e.id}: ${r.vypocet}`).toBeCloseTo(v, 9);
      const konec = b(s.kroky.at(-1)!.radky![0].vypocet).split(" = ").pop()!;
      expect(Number(konec.replace(/\s/g, "").replace(/−/g, "-").replace(",", ".")), e.id).toBeCloseTo(v, 9);
    }
  });

  test("kroky: kam se dívat, poslední výpočet na žákovi, výsledek až v řešení, otázky s jinými možnostmi", () => {
    for (const { e, s } of ulohy) {
      expect(s.kroky[0].druh, e.id).toBe("kam");
      expect(s.kroky.filter((k) => k.druh === "reseni").length, e.id).toBe(1);
      expect(s.kroky.at(-1)!.druh, e.id).toBe("reseni");
      expect(s.kroky.at(-2)!.dopocitej, e.id).toBe(true);
      expect(s.kroky.at(-2)!.text, e.id).toContain("políčka");
      expect(s.kroky.filter((k) => k.otazka).length, e.id).toBeLessThanOrEqual(3);
      for (const k of s.kroky) if (k.otazka) expect(new Set(k.otazka.moznosti).size, e.id).toBeGreaterThanOrEqual(2);
      // mezivýsledky nikdy nejsou jen výsledek úlohy
      const v = b(s.kroky.at(-1)!.radky![0].vypocet).split(" = ").pop()!;
      for (const k of s.kroky.slice(0, -1)) for (const r of k.radky ?? []) expect(b(r.vypocet), e.id).not.toBe(v);
    }
  });

  test("plátno: text nepřečnívá a je čitelný, žádná chybná čísla", () => {
    const vady: string[] = [];
    for (const { e, s } of ulohy) for (const k of s.kroky) for (const f of [...(k.pred ? [k.pred] : []), ...k.snimky]) {
      const o = f(odhad), vyska = Number(o.match(/viewBox="0 0 360 (\d+)"/)![1]);
      if (/NaN|undefined|Infinity/.test(o)) vady.push(`${e.id}: chybné číslo v obrázku`);
      for (const m of o.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]+)</g)) {
        const [x, y, v] = [Number(m[1]), Number(m[2]), Number(m[3])], w = odhad(m[5], v), od = m[4] === "middle" ? x - w / 2 : x;
        if (od < 0 || od + w > 362 || y > vyska - 3 || y - v < 0 || v < 17) vady.push(`${e.id}: ${m[5]} (${x}, ${y}, ${v})`);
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

test("průchod na 320 px: mocnina, dosazení záporného čísla, odmocnina, zlomek", async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ["MOC_033", "VYR_041", "t04_18", "VYR_023", "VYR_059"]) {
    await page.goto(`/nahled?ids=${id}`);
    const tl = page.getByTestId("napoveda-tlacitko");
    await expect(tl).toBeVisible({ timeout: 30_000 });
    await tl.click();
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

test("dosazení záporného čísla: otázka na závorku, špatná odpověď vysvětlí", async ({ page }) => {
  await page.goto("/nahled?ids=VYR_041");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("platno-bublina")).toContainText("do závorky");
  await page.getByTestId("platno-dalsi").click();
  await page.getByTestId("platno-otazka").getByRole("button", { name: "−2²" }).click();
  await expect(page.getByTestId("platno-bublina")).toContainText("Bez závorky");
  await expect(page.getByTestId("platno-radky")).toContainText("(−2)² − 3 · (−2) + 2", { timeout: 8_000 });
});
