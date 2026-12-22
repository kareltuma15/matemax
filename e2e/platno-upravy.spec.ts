import { test, expect, type Page } from "@playwright/test";
import { examples } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";
import { scenarUprav } from "../src/lib/platno/upravy";

/**
 * Nápověda s plátnem pro úpravy výrazů s písmeny (9. třída, Karel 21. 12. 2026): roznásobení šipkami, vzorce, každý s každým,
 * minus před závorkou, sčítání podobných členů, vytýkání a rozklad. Platí i pro úlohy s nabídkou odpovědí.
 * Matematiku hlídá vlastní počítání: každý řádek postupu má pro náhodná čísla stejnou hodnotu jako zadání.
 */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/\u00A0/g, " ");
const ulohy = examples
  .filter((e) => e.tema === "vyrazy" && !e.image && scenarUprav(e.zadani, e.odpoved, !!e.moznosti?.length))
  .map((e) => ({ e, s: scenarUlohy(e)! }))
  .filter((u) => ["Úprava výrazu", "Rozklad výrazu", "Rozdíl čtverců"].includes(u.s.nazev)); // výpočty s čísly mají e2e/platno-vyrazy.spec.ts

const PISMENA = { a: 1.37, b: -0.61, k: 0.83, m: 2.11, n: -1.29, p: 0.47, x: 1.73, y: -0.93 } as Record<string, number>;
/** Text výrazu (řádek postupu, zadání bez TeXu) → hodnota pro zvolená čísla za písmena. */
function hodnota(t: string): number {
  let js = b(t).replace(/\$/g, "").replace(/\\left|\\right/g, "").replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))").replace(/\\cdot|\\times|·/g, "*")
    .replace(/\^\{(\d)\}/g, "^$1").replace(/[−–]/g, "-").replace(/²/g, "^2").replace(/³/g, "^3").replace(/\s+/g, "")
    .replace(/(?<=[\d)a-z])(?=[a-z(])/g, "*").replace(/[a-z]/g, (p) => `(${PISMENA[p]})`);
  // mocnina: (…)^2 → ((…)**2), aby šlo i −x²
  for (let i = js.indexOf("^"); i >= 0; i = js.indexOf("^")) {
    let od = i - 1;
    if (js[od] === ")") { for (let h = 0; od >= 0; od--) { if (js[od] === ")") h++; if (js[od] === "(" && --h === 0) break; } }
    else while (od > 0 && /[\d.]/.test(js[od - 1])) od--;
    js = `${js.slice(0, od)}((${js.slice(od, i)})**${js[i + 1]})${js.slice(i + 2)}`;
  }
  if (!/^[\d.+\-*/()]+$/.test(js)) throw new Error(`neznámý zápis: ${t} → ${js}`);
  return Function(`"use strict"; return (${js});`)() as number;
}
const vyrazZadani = (z: string) => { const m = [...z.matchAll(/\$([^$]+)\$/g)].map((x) => x[1].replace(/=\s*\?\s*$/, "")).sort((a, c) => c.length - a.length)[0]; return m ?? z.slice(z.lastIndexOf(":") + 1).replace(/^[^(\d−-]*/, "").replace(/[?.]$/, ""); };

test.describe("scénáře úprav výrazů (bez prohlížeče)", () => {
  test("aspoň 30 úloh má plátno; každý řádek postupu i výsledek má hodnotu zadání", () => {
    expect(ulohy.length).toBeGreaterThanOrEqual(30);
    const vady: string[] = [];
    for (const { e, s } of ulohy) {
      if (s.nazev === "Rozdíl čtverců" || scenarUprav(e.zadani, e.odpoved, !!e.moznosti?.length)?.nazev === "Rozdíl čtverců") continue; // čísla hlídá vlastní test níž
      const v = hodnota(vyrazZadani(e.zadani));
      for (const r of s.kroky.flatMap((k) => k.radky ?? [])) {
        const h = hodnota(r.vypocet);
        if (Math.abs(h - v) > 1e-9 * Math.max(1, Math.abs(v))) vady.push(`${e.id}: ${r.vypocet} (${h} ≠ ${v})`);
      }
      if (Math.abs(hodnota(e.odpoved) - v) > 1e-9 * Math.max(1, Math.abs(v))) vady.push(`${e.id}: odpověď ${e.odpoved}`);
    }
    expect(vady).toEqual([]);
  });

  test("kroky: kam se dívat, poslední úprava na žákovi, výsledek až v řešení, otázky neprozradí výsledek", () => {
    for (const { e, s } of ulohy) {
      expect(s.kroky[0].druh, e.id).toBe("kam");
      expect(s.kroky.at(-1)!.druh, e.id).toBe("reseni");
      expect(s.kroky.filter((k) => k.druh === "reseni").length, e.id).toBe(1);
      expect(s.kroky.at(-2)!.dopocitej, e.id).toBe(true);
      expect(s.kroky.at(-2)!.text, e.id).toContain(e.moznosti?.length ? "vyber správnou odpověď" : "políčka");
      expect(s.kroky.filter((k) => k.otazka).length, e.id).toBeLessThanOrEqual(3);
      const vysledek = b(s.kroky.at(-1)!.radky![0].vypocet).replace(/\s/g, "");
      for (const k of s.kroky.slice(0, -1)) {
        if (k.otazka) { expect(new Set(k.otazka.moznosti).size, e.id).toBeGreaterThanOrEqual(2); expect(k.otazka.moznosti[0].replace(/\s/g, ""), `${e.id}: ${k.otazka.otazka}`).not.toBe(vysledek); }
        for (const r of k.radky ?? []) expect(b(r.vypocet).replace(/\s/g, ""), e.id).not.toBe(vysledek);
      }
      for (const k of s.kroky) expect(k.text, e.id).not.toMatch(/undefined|NaN|· −\d|: \.|\(\)/);
    }
  });

  test("plátno: text nepřečnívá a je čitelný, žádná chybná čísla", () => {
    const vady: string[] = [];
    for (const { e, s } of ulohy) for (const k of s.kroky) for (const f of [...(k.pred ? [k.pred] : []), ...k.snimky]) {
      const o = f(odhad), vyska = Number(o.match(/viewBox="0 0 360 (\d+)"/)![1]);
      if (/NaN|undefined|Infinity/.test(o)) vady.push(`${e.id}: chybné číslo v obrázku`);
      for (const m of o.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]+)</g)) {
        const [x, y, v] = [Number(m[1]), Number(m[2]), Number(m[3])], w = odhad(m[5], v), od = m[4] === "middle" ? x - w / 2 : x;
        if (od < 0 || od + w > 362 || y > vyska - 3 || y - v < 0 || v < 14) vady.push(`${e.id}: ${m[5]} (${x}, ${y}, ${v})`);
      }
    }
    expect(vady).toEqual([]);
  });

  test("2025² − 2024² přes vzorec, bez umocňování", () => {
    const e = examples.find((x) => x.id === "VYR3_04")!, s = scenarUlohy(e)!;
    expect(s.kroky.at(-1)!.radky![0].vypocet).toBe("1 · 4049 = 4049");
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

test("průchod na 320 px: roznásobení, vzorec, každý s každým, vytýkání, rozklad, úloha s nabídkou", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ["SES_VYR_04", "SES_VYR_12", "SES_VYR_10", "SES_VYR_17", "SES_VYR_09", "SES_VYR_14", "VYR3_02", "TN2_06"]) {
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

test("minus před závorkou: špatná odpověď vysvětlí znaménka", async ({ page }) => {
  await page.goto("/nahled?ids=SES_VYR_04");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await page.getByTestId("platno-otazka").getByRole("button", { name: "−2y − 8" }).click();
  await expect(page.getByTestId("platno-bublina")).toContainText("znaménka");
  await expect(page.getByTestId("platno-radky")).toContainText("5 − 2y + 8", { timeout: 8_000 });
});
