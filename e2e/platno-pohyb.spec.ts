import { test, expect, type Page } from "@playwright/test";
import { examples } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";
import { checkAnswer } from "../src/lib/normalize";
import { POHYB_PRACE_IDS } from "../src/lib/platno/pohyb-prace";

/**
 * Nápověda s plátnem pro pohyb, společnou práci a úměru (9. třída, slovní úlohy).
 * Testy hlídají matematiku: každý početní řádek musí sedět a výsledek z plátna musí políčko uznat.
 */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/\u00a0/g, " ");
const ulohy = POHYB_PRACE_IDS.map((id) => { const e = examples.find((x) => x.id === id)!; return { e, s: scenarUlohy(e)! }; });

/** Hodnota strany rovnosti. Když je v řádku čas na hodinách nebo hodiny i minuty, počítá se všechno v hodinách. */
const hodnota = (t: string, cas: boolean): number => {
  let js = t.replace(/(\d) (?=\d{3}(?!\d))/g, "$1").replace(/,/g, ".");
  if (cas) js = js.replace(/(\d+):(\d\d)/g, (_, h, m) => `(${Number(h)}+${Number(m)}/60)`).replace(/(\d+(?:\.\d+)?) h (\d+) min/g, "($1+$2/60)").replace(/(\d+) min/g, "($1/60)");
  js = js.replace(/km\/h|\p{L}+/gu, "").replace(/%/g, "").replace(/−/g, "-").replace(/·/g, "*").replace(/:/g, "/");
  return Function(`"use strict"; return (${js});`)() as number;
};
function sedi(radek: string): string | null {
  const r = b(radek), cas = /\d:\d\d/.test(r) || /\d h \d+ min/.test(r);
  const strany = r.split(/[=<]/).map((t) => hodnota(t, cas));
  if (r.includes("<")) return strany.every((v, i) => i === 0 || v > strany[i - 1]) ? null : radek;
  return strany.length > 1 && strany.every((v) => Math.abs(v - strany[0]) < 1e-6) ? null : `${radek} (${strany.join(" / ")})`;
}

test.describe.configure({ mode: "parallel" });
test.describe("scénáře pohybu a práce (bez prohlížeče)", () => {
  test("všechny zapsané úlohy mají plátno; výpočty sedí a políčko uzná výsledek", () => {
    expect(ulohy.length).toBeGreaterThanOrEqual(66);
    expect(ulohy.filter((u) => !u.s).map((u) => u.e?.id)).toEqual([]);
    const vady: string[] = [];
    for (const { e, s } of ulohy) {
      for (const r of s.kroky.flatMap((k) => k.radky ?? [])) {
        const v = sedi(r.vypocet);
        if (v) vady.push(`${e.id}: ${v}`);
        if (r.vypocet.length > 32) vady.push(`${e.id}: dlouhý řádek ${r.vypocet}`);
      }
      const konec = b(s.kroky.at(-1)!.radky![0].vypocet).replace(/^.*=\s*/, "");
      if (!checkAnswer(konec, String(e.odpoved))) vady.push(`${e.id}: políčko neuzná „${konec}“ (uloženo ${e.odpoved})`);
    }
    expect(vady).toEqual([]);
  });

  test("kroky: kam se dívat, poslední výpočet na žákovi, výsledek až v řešení", () => {
    const vady: string[] = [];
    for (const { e, s } of ulohy) {
      const chyba = (t: string) => vady.push(`${e.id}: ${t}`);
      if (s.kroky[0].druh !== "kam" || s.kroky.at(-1)!.druh !== "reseni") chyba("pořadí kroků");
      if (!s.kroky.at(-2)!.dopocitej || !s.kroky.at(-2)!.text.includes("políčka")) chyba("poslední výpočet není na žákovi");
      if (!s.kroky.some((k) => k.otazka)) chyba("chybí otázka na typickou chybu");
      for (const k of s.kroky) {
        if (/undefined|NaN|null/.test(k.text)) chyba(`text ${k.text}`);
        if (/\d (km|Kč|%|h|min)(?!\p{L})/u.test(k.text)) chyba(`číslo bez pevné mezery: ${k.text}`);
        if (!k.otazka) continue;
        const { moznosti, ok, chyba: spatne } = k.otazka;
        if (b(k.text).includes(b(moznosti[0]))) chyba(`„${k.text}“ prozradí ${moznosti[0]}`);
        if (!/<(rect|path)/.test(k.pred!(odhad))) chyba("prázdné plátno u otázky");
        if (k.pred!(odhad).includes(`>${b(moznosti[0])}<`)) chyba(`plátno prozradí ${moznosti[0]}`);
        if (new Set(moznosti).size !== moznosti.length || moznosti.length < 2) chyba(`možnosti ${moznosti}`);
        if (/^(Ano|Pozor)/.test(ok) || /^(Ano|Pozor)/.test(spatne)) chyba("odpověď začíná Ano/Pozor");
      }
    }
    expect(vady).toEqual([]);
  });

  test("plátno: text nepřečnívá ani se nepřekrývá, vozidla zůstanou na silnici", () => {
    const vady: string[] = [];
    for (const { e, s } of ulohy) s.kroky.forEach((k, ki) => [...(k.pred ? [k.pred] : []), ...k.snimky].forEach((f) => {
      const o = f(odhad), vyska = Number(o.match(/viewBox="0 0 360 ([\d.]+)"/)![1]), mista: { t: string; od: number; do: number; y: number }[] = [];
      if (/NaN|undefined|Infinity/.test(o)) vady.push(`${e.id}: chybné číslo v obrázku`);
      if (/(width|height)="-/.test(o)) vady.push(`${e.id}: záporný rozměr`);
      for (const m of o.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]+)</g)) {
        const [x, y, v] = [Number(m[1]), Number(m[2]), Number(m[3])], w = odhad(m[5], v), od = m[4] === "middle" ? x - w / 2 : x;
        if (od < 0 || od + w > 362 || y > vyska - 3 || y - v < -2) vady.push(`${e.id}/${ki}: přečnívá ${m[5]}`);
        for (const j of mista) if (Math.abs(j.y - y) < 12 && od < j.do - 1 && od + w > j.od + 1) vady.push(`${e.id}/${ki}: „${j.t}“ přes „${m[5]}“`);
        mista.push({ t: m[5], od, do: od + w, y });
      }
      for (const m of o.matchAll(/d="M([\d.-]+) [\d.]+ H([\d.-]+)"/g)) if (Number(m[1]) < 15 || Number(m[2]) > 345 || Number(m[2]) < 15) vady.push(`${e.id}/${ki}: vozidlo mimo silnici`);
    }));
    expect([...new Set(vady)]).toEqual([]);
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

const PRUCHODY = { "silnice": ["SLO_001", "SLO_037", "SLO_032", "SLO_006", "SLO3_24"], "dohánění a jiné": ["SLO_004", "TN2_15", "SLO_069", "SLO_008", "SLO3_26"], "práce": ["SLO_012", "SLO2_11", "SLO_013", "SLO_058", "SLD3_10"], "lidé a úměra": ["SLO_043", "SLD3_01", "SLO2_14", "SLD2_03", "G06_53"] };
for (const [cast, ids] of Object.entries(PRUCHODY)) test(`průchod na 320 px: ${cast}`, async ({ page }) => {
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
