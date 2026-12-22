import { test, expect, type Page } from "@playwright/test";
import { allExamples, examples } from "../src/data/examples";
import kresleni from "../src/data/napovedy/kresleni.json";
import { kostra } from "../src/lib/diagram-geometrie";
import type { KresleniVse } from "../src/lib/kresleni";

/**
 * Kreslení nápovědy do obrázků (Karel schválil mockup 7. 12. 2026): kreslí se jen kroky postupu – 1 údaje
 * (zvýraznit a pojmenovat písmeny ze vzorce), 2 vzorec, 3 dosazení, 4 výsledek; každý stupeň přidá vrstvu.
 * Zápisy: scripts/build-kresleni.mjs → src/data/napovedy/kresleni.json.
 */

const VSE = kresleni as unknown as KresleniVse;
const sObrazkem = allExamples.filter((e) => (e.tema === "uhly" || e.tema === "geometrie") && e.image?.kind === "parametric");
const cisla = (s: string) => (s.match(/\d{1,3}(?: \d{3})+|\d+(?:,\d+)?/g) ?? []).map((x) => x.replace(/ /g, ""));

test.describe("zápisy kreslení (bez prohlížeče)", () => {
  test("každá úloha s obrázkem z čísel v úhlech a geometrii má kreslení a všechny zmíněné části obrázku existují", () => {
    expect(sObrazkem.length).toBeGreaterThanOrEqual(65);
    for (const e of sObrazkem) {
      const z = VSE[e.id];
      expect(z, `${e.id} nemá kreslení`).toBeTruthy();
      if (e.image?.kind !== "parametric") continue;
      const k = kostra(e.image.diagram);
      for (const jm of z.svit) expect(jm in k.cary || jm in k.uhly || jm in k.plochy || jm in k.popisky, `${e.id}: ${jm}`).toBe(true);
      for (const jm of Object.keys(z.pismena ?? {})) expect(k.popisky[jm], `${e.id}: popisek ${jm}`).toBeTruthy();
      for (const p of z.pomocne ?? []) expect(k.pomocna(p), `${e.id}: pomocná ${p.prvek}`).toBeTruthy();
      for (const kde of z.vysledekNa) if (kde !== "stred" && !kde.startsWith("pomocne:")) expect(k.popisky[kde], `${e.id}: výsledek na ${kde}`).toBeTruthy();
    }
  });

  test("výsledek se ukáže až ve 4. stupni a sedí s odpovědí úlohy", () => {
    for (const e of sObrazkem) {
      const z = VSE[e.id];
      const hlavni = cisla(e.odpoved)[0];
      expect(cisla(z.reseni), `${e.id}: ${z.reseni}`).toContain(hlavni);
      expect(cisla(z.vysledek), `${e.id}: ${z.vysledek}`).toContain(hlavni);
      // shodné úhly: výsledek je číslo ze zadání / obrázku, to se prozradit smí
      const vZadani = new Set([...cisla(e.zadani), ...(JSON.stringify(e.image).match(/\d+(?:\.\d+)?/g) ?? []).map((x) => x.replace(".", ","))]);
      if (vZadani.has(hlavni)) continue;
      for (const t of [z.vzorec, z.dosazeni, ...Object.values(z.pismena ?? {})]) expect(cisla(t), `${e.id}: „${t}“ prozradí výsledek`).not.toContain(hlavni);
    }
  });
});

test("všechny úlohy ve všech stupních: popisky uvnitř obrázku a nepřekrývají se", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/nahled?kresleni=1");
  await expect(page.locator('[data-testid^="kresleni-uloha-"]').first()).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[data-testid^="kresleni-uloha-"]')).toHaveCount(Object.keys(VSE).length);
  const chyby = await page.evaluate(() => {
    const out: string[] = [];
    for (const sec of document.querySelectorAll<HTMLElement>('[data-testid^="kresleni-uloha-"]')) {
      const id = sec.dataset.testid!.replace("kresleni-uloha-", "");
      sec.querySelectorAll<SVGSVGElement>("svg[data-kresleni]").forEach((svg) => {
        const st = svg.dataset.kresleni;
        const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, sc = r.width / vb.width;
        const texty = [...svg.querySelectorAll("text")].filter((t) => getComputedStyle(t).opacity !== "0" && t.textContent!.trim()).map((t) => {
          const q = t.getBoundingClientRect();
          return { t: t.textContent!, kr: !!t.closest(".kr-vrstva"), x1: (q.left - r.left) / sc, y1: (q.top - r.top) / sc, x2: (q.right - r.left) / sc, y2: (q.bottom - r.top) / sc };
        });
        for (const a of texty) if (a.x1 < -1 || a.y1 < -1 || a.x2 > vb.width + 1 || a.y2 > vb.height + 1) out.push(`${id} stupeň ${st}: „${a.t}“ mimo obrázek`);
        for (let i = 0; i < texty.length; i++) for (let j = i + 1; j < texty.length; j++) {
          const a = texty[i], c = texty[j];
          if (!a.kr && !c.kr) continue;
          if (a.t === c.t && Math.abs(a.x1 - c.x1) < 4 && Math.abs(a.y1 - c.y1) < 4) continue; // písmeno vrcholu nakreslené znovu nad čáru
          const ox = Math.min(a.x2, c.x2) - Math.max(a.x1, c.x1), oy = Math.min(a.y2, c.y2) - Math.max(a.y1, c.y1);
          if (ox > 2 && oy > 3) out.push(`${id} stupeň ${st}: „${a.t}“ × „${c.t}“ se překrývají`);
        }
      });
    }
    return out;
  });
  expect(chyby).toEqual([]);
});

async function bezPreteceni(page: Page) {
  for (const w of [320, 375]) {
    await page.setViewportSize({ width: w, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `přetékání při ${w} px`).toBeLessThanOrEqual(w + 1);
  }
}

test("karta: kreslený obrázek je v nejnovější nápovědě, každý stupeň přidá vrstvu (údaje → vzorec → dosazení → výsledek)", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/nahled?ids=GEOB1_04");
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  const obr = page.getByTestId("napoveda-stupen-1").getByTestId("napoveda-obrazek");
  await expect(obr.locator("svg")).toHaveAttribute("data-kresleni", "1");
  await expect(obr).toContainText("a = 12 cm");
  await expect(obr).toContainText("v = 5 cm");
  await expect(obr).not.toContainText("50");
  await tl.click();
  // obrázek se přesune do nového stupně, v předchozím už není
  await expect(page.getByTestId("napoveda-obrazek")).toHaveCount(1);
  await expect(page.getByTestId("napoveda-stupen-2").getByTestId("kresleni-pruh")).toHaveText("S = (a + c) : 2 · v");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-3").getByTestId("kresleni-pruh")).toHaveText("S = (12 + 8) : 2 · 5 = 10 · 5");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-4").getByTestId("kresleni-pruh")).toHaveText("S = 50 cm²");
  await expect(page.getByTestId("napoveda-stupen-4").getByTestId("napoveda-obrazek").locator(".kr-vysledek")).toHaveText("S = 50 cm²");
  // nahoře zůstává původní obrázek bez kreslení
  await expect(page.locator("svg[data-kresleni]")).toHaveCount(1);
  await bezPreteceni(page);
});

test("karta s možnostmi (paprsky): kreslení i u výběru z možností; střídavé úhly kreslí Z přes vrcholové úhly", async ({ page }) => {
  await page.goto("/nahled?ids=PAP_1,UHL_D1");
  const karty = page.getByTestId("napoveda");
  await expect(karty.first()).toBeVisible({ timeout: 30_000 });
  const pap = karty.nth(0);
  for (let i = 0; i < 2; i++) await pap.getByTestId("napoveda-tlacitko").click();
  await expect(pap.getByTestId("kresleni-pruh")).toHaveText("α + 126°30′ = 180°");
  await expect(pap.getByTestId("napoveda-obrazek")).toContainText("180°");
  const z = karty.nth(1);
  for (let i = 0; i < 3; i++) await z.getByTestId("napoveda-tlacitko").click();
  await expect(z.getByTestId("napoveda-stupen-3")).toContainText("písmene Z");
  await expect(z.getByTestId("napoveda-obrazek")).toContainText("Z");
  await expect(z.getByTestId("kresleni-pruh")).toHaveText("úhly v rozích Z jsou stejně velké");
});

test("úloha bez kreslení (obrázek ze souboru) neukáže v nápovědě obrázek navíc", async ({ page }) => {
  const bez = examples.find((e) => e.tema === "uhly" && e.image?.kind === "static");
  test.skip(!bez, "žádná úloha s obrázkem ze souboru");
  await page.goto(`/nahled?ids=${bez!.id}`);
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toBeVisible();
  await expect(page.getByTestId("napoveda-obrazek").locator("svg, img")).toHaveCount(0);
});
