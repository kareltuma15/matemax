import { test, expect, type Page } from "@playwright/test";
import { examples } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";
import { SLOVNI_ROVNICE_IDS } from "../src/lib/platno/slovni-rovnice";
import { platiRovnice } from "../src/lib/platno/rovnice";

/**
 * Nápověda s plátnem pro rovnice 9. třídy (Karel 21. 12. 2026: „rozbor jako ve Vyhodnocení všude“).
 * Kroky skládá scénář z rovnice v zadání, proto testy hlídají matematiku: každý řádek postupu musí mít stejné řešení jako zadání.
 */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/ /g, " ");
const ulohy = examples.filter((e) => !SLOVNI_ROVNICE_IDS.includes(e.id) && e.tema === "rovnice").map((e) => ({ e, s: scenarUlohy(e) })).filter((u) => u.s).map((u) => ({ e: u.e, s: u.s! }));
const reseni = (odpoved: string) => {
  const o = odpoved.replace(/\$|\s/g, "").replace(/^x=/, "").replace(/[−–]/g, "-").replace(",", ".");
  return o.includes("/") ? Number(o.split("/")[0]) / Number(o.split("/")[1]) : Number(o);
};

test.describe("scénáře rovnic (bez prohlížeče)", () => {
  test("aspoň 90 rovnic má plátno; každý řádek postupu má stejné řešení jako zadání", () => {
    expect(ulohy.length).toBeGreaterThanOrEqual(90);
    for (const { e, s } of ulohy) {
      const x = reseni(e.odpoved);
      const radky = s.kroky.flatMap((k) => k.radky ?? []).filter((r) => !r.vysledek).map((r) => b(r.vypocet)).filter((r) => /x/.test(r));

      for (const r of radky) expect(platiRovnice(r, x), `${e.id}: ${r}`).toBe(true);
      expect(b(s.kroky.at(-1)!.radky![0].vypocet), e.id).toMatch(/^x = /);
    }
  });

  test("kroky: kam se dívat, poslední výpočet na žákovi, výsledek až v řešení, otázky bez opakování", () => {
    for (const { e, s } of ulohy) {
      expect(s.kroky[0].druh, e.id).toBe("kam");
      expect(s.kroky.filter((k) => k.druh === "reseni").length, e.id).toBe(1);
      expect(s.kroky.at(-1)!.druh, e.id).toBe("reseni");
      const pred = s.kroky.at(-2)!;
      expect(pred.dopocitej, e.id).toBe(true);
      expect(pred.druh, e.id).toBe(s.kroky.at(-3)!.druh);
      expect(pred.text, e.id).toContain("políčka");
      // výsledek se před řešením nikde neukáže
      const x = b(s.kroky.at(-1)!.radky![0].vypocet).split(" = ").pop()!;
      for (const k of s.kroky.slice(0, -1)) for (const r of k.radky ?? []) expect(b(r.vypocet), e.id).not.toMatch(new RegExp(`^x = ${x.replace(/[()/]/g, "\\$&")}$`));
      expect(s.kroky.filter((k) => k.otazka).length, e.id).toBeLessThanOrEqual(3);
      for (const k of s.kroky) if (k.otazka) {
        expect(k.otazka.moznosti.length, e.id).toBeGreaterThanOrEqual(2);
        expect(new Set(k.otazka.moznosti).size, e.id).toBe(k.otazka.moznosti.length);
      }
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
async function projdi(page: Page, id: string) {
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
  await expect(page.getByTestId("platno-odmena")).toHaveText("bez odměny");
  await expect(page.getByTestId("platno-radky").locator("li.vysledek")).toBeVisible({ timeout: 8_000 });
  await bezPreteceni(page, `${id}, řešení`);
}

test("průchod na 320 px: závorka, minus před závorkou, převody, zlomky, desetinná čísla", async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ["SES_ROV_07", "G05_51", "ROV1_04", "ROV3_01", "ROV3_32"]) await projdi(page, id);
  await expect(page.getByTestId("platno-radky")).toContainText(/x\s=\s−3\s:\s\(−1\)\s=\s3/);
});

test("roznásobení: otázka na typickou chybu, špatná odpověď vysvětlí, správná pokračuje", async ({ page }) => {
  await page.goto("/nahled?ids=SES_ROV_07");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await page.getByTestId("platno-dalsi").click();
  await expect(page.getByTestId("platno-bublina")).toContainText("Kolik je 3(x + 2)?");
  await page.getByTestId("platno-otazka").getByRole("button", { name: "3x + 2" }).click();
  await expect(page.getByTestId("platno-bublina")).toContainText("Násobí se oba členy");
  await expect(page.getByTestId("platno-radky")).toContainText("3x + 6 − 5 = 2x + 8", { timeout: 8_000 });
  await page.getByLabel("Tvoje odpověď").fill("13");
  await page.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(page.getByTestId("karta-chyba")).toContainText("Dosaď svůj výsledek");
});
