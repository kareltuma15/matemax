import { test, expect, type Page } from "@playwright/test";
import { examples, examples5 } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";
import { ULOHY_S_DILKY } from "../src/lib/platno/slovni-dilky";
import { scenarSlovnichZlomku } from "../src/lib/platno/slovni-zlomky";
import { POHYB_PRACE_IDS } from "../src/lib/platno/pohyb-prace";
import { POMER_VEK_IDS } from "../src/lib/platno/pomer-vek";
import { SLOVNI_ROVNICE_IDS } from "../src/lib/platno/slovni-rovnice";
import { SLOVNI5_IDS } from "../src/lib/platno/slovni-5";

/**
 * Nápověda s plátnem pro slovní úlohy se zlomky 9. třídy (Karel 21. 12. 2026): celek je pásek z dílků,
 * odebrané části se škrtají, „ze zbytku“ se bere až ze zbytku, poslední výpočet je na žákovi.
 * Testy hlídají matematiku: každý čistě početní řádek musí sedět a řešení musí dát uloženou odpověď.
 */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/ /g, " ");
const ulohy9 = examples
  .filter((e) => e.tema === "zlomky" && !e.moznosti && !e.image && scenarSlovnichZlomku(e.zadani, e.odpoved))
  .map((e) => ({ e, s: scenarUlohy(e)! }));
// 5. třída: části počítá každou zvlášť (N : b · a), zlomky nesčítá
const ulohy5 = examples5.filter((e) => e.tema === "p5_zlomky").map((e) => ({ e, s: scenarUlohy(e)! })).filter((u) => u.s);
const ulohy = [...ulohy9, ...ulohy5];

const hodnota = (t: string): number => {
  const js = t.replace(/ /g, "").replace(/−/g, "-").replace(/·/g, "*").replace(/(\d+)\/(\d+)/g, "($1/$2)").replace(/:/g, "/");
  return Function(`"use strict"; return (${js});`)() as number;
};
/** Řádek jen z čísel a znamének (jednotky a „Kontrola:“ pryč): všechny strany rovnosti mají stejnou hodnotu. */
function sedi(radek: string): string | null {
  const r = b(radek).replace(/^Kontrola: /, "").replace(/ = celek$/, "").replace(/\s*(kg|l|Kč|m|km)\b/g, "");
  if (!/^[\d\s/+−·:=()]+$/.test(r)) return null;
  const strany = r.split("=").map((x) => hodnota(x.trim()));
  return strany.every((v) => Math.abs(v - strany[0]) < 1e-9) ? null : radek;
}
const cislo = (t: string) => {
  const o = b(t).trim().replace(/[−–]/g, "-").replace(/\s*[^\d\s/.-]+$/, ""), z = o.match(/^(-?\d+)\/(\d+)$/);
  return z ? Number(z[1]) / Number(z[2]) : Number(o.replace(/ /g, ""));
};

test.describe("scénáře slovních úloh se zlomky (bez prohlížeče)", () => {
  test("aspoň 18 úloh 9. třídy a 30 úloh 5. třídy má plátno; výpočty sedí a řešení dá uloženou odpověď", () => {
    expect(ulohy9.length).toBeGreaterThanOrEqual(18);
    expect(ulohy5.length).toBeGreaterThanOrEqual(30);
    // páťáci nesčítají zlomky s různým jmenovatelem
    for (const { e, s } of ulohy5) for (const r of s.kroky.flatMap((k) => k.radky ?? [])) expect(r.vypocet, e.id).not.toMatch(/\d\/\d+ \+ \d/);
    const vady: string[] = [];
    for (const { e, s } of ulohy) {
      for (const r of s.kroky.flatMap((k) => k.radky ?? [])) { const v = sedi(r.vypocet); if (v) vady.push(`${e.id}: ${v}`); }
      // výpočet se nezalomí (pevné mezery): na 320 px se vejde asi 32 znaků
      for (const r of s.kroky.flatMap((k) => k.radky ?? [])) if (r.vypocet.length > 32) vady.push(`${e.id}: dlouhý řádek ${r.vypocet}`);
      const konec = b(s.kroky.at(-1)!.radky![0].vypocet).replace(/^.*=\s*/, "");
      if (Math.abs(cislo(konec) - cislo(e.odpoved)) > 1e-9) vady.push(`${e.id}: řešení ${konec} ≠ ${e.odpoved}`);
    }
    expect(vady).toEqual([]);
  });

  test("kroky: kam se dívat, poslední výpočet na žákovi, výsledek až v řešení", () => {
    for (const { e, s } of ulohy) {
      expect(s.kroky[0].druh, e.id).toBe("kam");
      expect(s.kroky.at(-1)!.druh, e.id).toBe("reseni");
      expect(s.kroky.at(-2)!.dopocitej, e.id).toBe(true);
      expect(s.kroky.at(-2)!.text, e.id).toContain("políčka");
      for (const k of s.kroky) if (k.otazka) expect(new Set(k.otazka.moznosti).size, e.id).toBeGreaterThanOrEqual(2);
      // čeština: žádné „z 4 dílky“, „na 3 stejných dílků“
      for (const k of s.kroky) expect(k.text, e.id).not.toMatch(/z [2-4] dílky|[2-4] stejných|Nezšk/);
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

test("průchod na 320 px: zbytek, část ze zbytku, zlomek z čísla, zvětšené číslo, pozpátku", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ["G05_30", "G05_29", "ZLO_063", "ZLO_056", "SES_ZLO_18", "ZLO_059", "P5_ZLO_06", "P5_ZLO_39", "P5_G02_29"]) {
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

test("část ze zbytku: špatná odpověď „z celku“ vysvětlí, že se bere ze zbytku", async ({ page }) => {
  await page.goto("/nahled?ids=G05_29");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("platno-bublina")).toContainText("ze zbytku");
  for (let i = 0; i < 4 && !(await page.getByTestId("platno-otazka").count()); i++) await page.getByTestId("platno-dalsi").click();
  await page.getByTestId("platno-otazka").getByRole("button", { name: /z celku/ }).click();
  await expect(page.getByTestId("platno-bublina")).toContainText("ze zbývající");
});

test("úloha s více výsledky nedostane automatické plátno (vypsalo by i odpovědi na další otázky)", () => {
  // výjimka: ručně psané scénáře s dílky vedou k první otázce a říkají to (hlídá e2e/platno-dilky.spec.ts , e2e/platno-pohyb.spec.ts a e2e/platno-slovni5.spec.ts)
  const vic = [...examples, ...examples5].filter((e) => e.odpoved.includes(";") && ![...ULOHY_S_DILKY, ...POHYB_PRACE_IDS, ...POMER_VEK_IDS, ...SLOVNI_ROVNICE_IDS, ...SLOVNI5_IDS].includes(e.id) && scenarUlohy(e));
  expect(vic.map((e) => e.id)).toEqual([]);
});
