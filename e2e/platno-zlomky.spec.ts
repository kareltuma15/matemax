import { test, expect, type Page } from "@playwright/test";
import { examples } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";
import { scenarZlomku } from "../src/lib/platno/zlomky9";

/**
 * Nápověda s plátnem pro počítání se zlomky 9. třídy: společný jmenovatel, násobení, dělení převráceným zlomkem, smíšená čísla, zkracování (Karel 21. 12. 2026: „všude“).
 * Kroky skládá scénář z výrazu v zadání, proto testy hlídají matematiku: každý řádek postupu musí mít stejnou hodnotu jako výsledek.
 */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/\u00A0/g, " ");
// slovní úlohy se zlomky (pásek s dílky) hlídá e2e/platno-slovni-zlomky.spec.ts
const ulohy = examples.filter((e) => e.tema === "zlomky" && scenarZlomku(e.zadani, e.odpoved)).map((e) => ({ e, s: scenarUlohy(e) })).filter((u) => u.s).map((u) => ({ e: u.e, s: u.s! }));
const HORNI: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
/** Řádek postupu (jen čísla) → hodnota. */
function hodnota(radek: string): number {
  const js = b(radek).replace(/ /g, "").replace(/−/g, "-").replace(/·/g, "*").replace(/(\d+)\/(\d+)/g, "($1/$2)").replace(/:/g, "/")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `**${[...m].map((z) => HORNI[z]).join("")}`)
    .replace(/√\(/g, "Math.sqrt(").replace(/√(\d+(?:\.\d+)?)/g, "Math.sqrt($1)");
  if (!/^[\d.+\-*/()Mathsqrt]+$/.test(js)) throw new Error(`neznámý zápis: ${radek}`);
  return Function(`"use strict"; return (${js});`)() as number;
}

/** „5 1/4“, „−3/2“, „7“ → číslo. */
const cislo = (t: string) => {
  const o = b(t).trim().replace(/[−–]/g, "-"), m = o.match(/^(-?)(\d+) (\d+)\/(\d+)$/);
  if (m) return (m[1] ? -1 : 1) * (Number(m[2]) + Number(m[3]) / Number(m[4]));
  const z = o.match(/^(-?\d+)\/(\d+)$/);
  return z ? Number(z[1]) / Number(z[2]) : Number(o);
};

test.describe("scénáře zlomků (bez prohlížeče)", () => {
  test("aspoň 95 úloh má plátno; každý řádek postupu má hodnotu výsledku", () => {
    expect(ulohy.length).toBeGreaterThanOrEqual(95);
    for (const { e, s } of ulohy) {
      const v = cislo(e.odpoved);
      for (const r of s.kroky.flatMap((k) => k.radky ?? []).filter((r) => !r.vysledek)) expect(hodnota(r.vypocet), `${e.id}: ${r.vypocet}`).toBeCloseTo(v, 9);
      const konec = b(s.kroky.at(-1)!.radky![0].vypocet).replace(/^.*=\s*/, "");
      expect(cislo(konec), e.id).toBeCloseTo(v, 9);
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
      const v = b(s.kroky.at(-1)!.radky![0].vypocet).replace(/^.*=\s*/, "");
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

test("průchod na 320 px: smíšená čísla, společný jmenovatel, dělení, složený zlomek, zkracování", async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ["ZLO_034", "ZLO_052", "SES_ZLO_15", "ZLO3_10", "ZLO_049", "ZLO_001"]) {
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

test("dělení zlomkem: otázka na převrácený zlomek, špatná odpověď vysvětlí", async ({ page }) => {
  await page.goto("/nahled?ids=ZLO_034");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("platno-bublina")).toContainText("smíšená čísla");
  await page.getByTestId("platno-dalsi").click();
  await page.getByTestId("platno-otazka").getByRole("button", { name: "· 3/4" }).click();
  await expect(page.getByTestId("platno-bublina")).toContainText("převráceným zlomkem");
  await expect(page.getByTestId("platno-radky")).toContainText("9/4 · 4/3", { timeout: 8_000 });
});
