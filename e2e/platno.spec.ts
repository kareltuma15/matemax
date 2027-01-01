import { test, expect, type Page } from "@playwright/test";
import { allExamples, examples } from "../src/data/examples";
import { poradiMoznosti, scenarUlohy } from "../src/lib/platno";
import { PROCENTA_IDS } from "../src/lib/platno/procenta";
import { POHYB_PRACE_IDS } from "../src/lib/platno/pohyb-prace";
import { POMER_VEK_IDS } from "../src/lib/platno/pomer-vek";
import { SLOVNI_ROVNICE_IDS } from "../src/lib/platno/slovni-rovnice";
import { checkAnswer } from "../src/lib/normalize";
import { hodnota, prosty, spatneRovnosti, tokeny, zapis } from "../scripts/lib/pocty-5.mjs";

/**
 * Nápověda s plátnem (Karel schválil mockup 16. 12. 2026): scénář složí kroky, obrázky a otázky z čísel úlohy,
 * výsledek se ukáže až po „Ukaž mi celé řešení“, odměna platí podle stejných stupňů jako u textové nápovědy.
 */
const odhad = (t: string, s: number) => t.length * s * 0.58;
// i úlohy mimo trénink (22. 12. 2026), plátno mají dál kvůli historii a rozpracovaným sezením
const examples5 = allExamples.filter((e) => e.trida === 5);
const seScenarem = examples5.filter((e) => e.tema === "p5_pocitani").flatMap((e) => { const s = scenarUlohy(e); return s ? [{ e, s }] : []; });
/** Hodnota výrazu, ve kterém po nahrazení dvojice mohlo zůstat číslo samotné v závorce: (18) : 6 */
const bezPrazdnych = (t: (string | number)[]) => {
  const i = t.findIndex((x, j) => typeof x === "number" && "([".includes(String(t[j - 1] ?? "x")) && ")]".includes(String(t[j + 1] ?? "x")));
  return hodnota(i < 0 ? t : [...t.slice(0, i - 1), t[i], ...t.slice(i + 2)]);
};
const bezMezer = (t: string) => t.replace(/ /g, " ");

test.describe("scénář pořadí operací (bez prohlížeče)", () => {
  test("mají ho všechny úlohy „Vypočítej“ na pořadí operací v 5. třídě a v 9. třídě jen rovnice, výrazy, zlomky, procenta, pohyb, práce a poměr (e2e/platno-rovnice.spec.ts, e2e/platno-vyrazy.spec.ts, e2e/platno-zlomky.spec.ts, e2e/platno-procenta.spec.ts, e2e/platno-pohyb.spec.ts)", () => {
    const maji = examples5.filter((e) => e.podtema === "poradi_operaci" && /^Vypočítej: /.test(e.zadani));
    expect(maji.length).toBeGreaterThanOrEqual(69);
    for (const e of maji) expect(scenarUlohy(e), e.id).not.toBeNull();
    for (const e of examples.filter((x) => x.tema !== "rovnice" && x.tema !== "vyrazy" && x.tema !== "zlomky" && !PROCENTA_IDS.includes(x.id) && !POHYB_PRACE_IDS.includes(x.id) && !POMER_VEK_IDS.includes(x.id) && !SLOVNI_ROVNICE_IDS.includes(x.id))) expect(scenarUlohy(e), e.id).toBeNull();
  });

  test("výsledek sedí s uloženou odpovědí, každá rovnost platí, výsledek úlohy je až v řešení", () => {
    for (const { e, s } of seScenarem) {
      const posledni = s.kroky[s.kroky.length - 1], radky = s.kroky.flatMap((k) => k.radky ?? []);
      const vysledek = bezMezer(posledni.radky![0].vypocet.split(" = ").pop()!);
      expect(checkAnswer(vysledek, e.odpoved), `${e.id}: ${vysledek} × ${e.odpoved}`).toBe(true);
      expect(hodnota(tokeny(e.zadani.replace("Vypočítej:", ""))), e.id).toBe(hodnota(tokeny(vysledek)));
      for (const r of radky) {
        const { vadne, pocet } = spatneRovnosti(bezMezer(r.vypocet));
        expect(vadne, `${e.id}: ${r.vypocet}`).toEqual([]);
        expect(pocet, `${e.id}: ${r.vypocet}`).toBe(1);
      }
      // řešení je jen poslední krok a krok před ním nechává výpočet na žákovi (otazník místo výsledku)
      expect(s.kroky.filter((k) => k.druh === "reseni").length, e.id).toBe(1);
      const pred = s.kroky[s.kroky.length - 2];
      expect(pred.dopocitej, e.id).toBe(true);
      expect(pred.snimky.at(-1)!(odhad), e.id).toContain(">?</text>");
      expect(pred.druh, e.id).toBe(s.kroky[s.kroky.length - 3].druh);
      expect(s.kroky.slice(0, 2).map((k) => k.druh), e.id).toEqual(["kam", "krok"]);
    }
  });

  test("otázky: první možnost je správně, návnada nikdy není jiný správný začátek", () => {
    let otazek = 0;
    for (const { e, s } of seScenarem) {
      expect(s.kroky[0].otazka, e.id).toBeTruthy();
      for (const k of s.kroky) {
        if (!k.otazka) continue;
        otazek++;
        const [spravna, ...jine] = k.otazka.moznosti.map(bezMezer);
        expect(new Set(k.otazka.moznosti).size, e.id).toBe(k.otazka.moznosti.length);
        // výraz na plátně v tomhle kroku (texty ve SVG jdou za sebou)
        const vyraz = bezMezer([...k.pred!(odhad).matchAll(/>([^<>]+)<\/text>/g)].map((m) => m[1]).join(" "));
        const cely = hodnota(tokeny(vyraz)), pole = tokeny(vyraz)!;
        const nahrad = (dvojice: string) => {
          const t = tokeny(dvojice)!;
          const i = pole.findIndex((_, j) => t.every((x, n) => pole[j + n] === x));
          return i < 0 ? NaN : bezPrazdnych([...pole.slice(0, i), hodnota(t), ...pole.slice(i + 3)]);
        };
        expect(nahrad(spravna), `${e.id}: ${spravna}`).toBe(cely);
        // výraz násobený nulou vyjde nula i po špatném začátku (P5_POR_50)
        for (const j of jine) if (j !== "je to jedno" && cely !== 0) expect(nahrad(j), `${e.id}: ${vyraz} – ${j}`).not.toBe(cely);
      }
    }
    expect(otazek).toBeGreaterThan(100);
  });

  test("plátno: nic nepřečnívá, výraz na plátně je výraz ze zadání, text nejde pod čitelnou velikost", () => {
    const vady: string[] = [];
    for (const { e, s } of seScenarem) {
      for (const k of s.kroky) for (const f of [...(k.pred ? [k.pred] : []), ...k.snimky]) {
        const obraz = f(odhad), vyska = Number(obraz.match(/viewBox="0 0 360 (\d+)"/)![1]);
        for (const m of obraz.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]+)</g)) {
          const [x, y, v] = [Number(m[1]), Number(m[2]), Number(m[3])], w = odhad(m[5], v), od = m[4] === "middle" ? x - w / 2 : x;
          if (od < 0 || od + w > 360 || y > vyska - 3 || y - v < 0 || v < 17) vady.push(`${e.id}: ${m[5]} x ${od} y ${y} velikost ${v}`);
        }
      }
      expect(zapis(tokeny(bezMezer(s.zadani!.vyraz))!), e.id).toBe(zapis(tokeny(prosty(e.zadani.replace("Vypočítej:", "")))!));
    }
    expect(vady).toEqual([]);
  });

  test("správná odpověď nemá pořád stejné místo a při návratu je stejná", () => {
    const mista = [0, 0, 0];
    for (const { e, s } of seScenarem) s.kroky.forEach((k, i) => {
      if (k.otazka?.moznosti.length !== 3) return;
      const p = poradiMoznosti(e.id, i, 3);
      expect(p).toEqual(poradiMoznosti(e.id, i, 3));
      expect([...p].sort()).toEqual([0, 1, 2]);
      mista[p.indexOf(0)]++;
    });
    const celkem = mista[0] + mista[1] + mista[2];
    for (const m of mista) expect(m / celkem).toBeGreaterThan(0.2);
  });
});

const bezPreteceni = async (page: Page) => {
  const vad = await page.evaluate(() => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth) out.push(`stránka ${document.documentElement.scrollWidth}`);
    for (const el of document.querySelectorAll("[data-testid=platno] li, [data-testid=platno] button, [data-testid=platno] p, [data-testid=platno] div, [data-testid=platno-zadani]")) if (el.scrollWidth > el.clientWidth + 1) out.push(el.textContent ?? "");
    for (const t of document.querySelectorAll<SVGTextElement>("[data-testid=platno-obraz] text")) { const b = t.getBBox(); if (b.x < 0 || b.x + b.width > 360) out.push(`plátno: ${t.textContent}`); }
    return out;
  });
  expect(vad).toEqual([]);
};
const otevri = async (page: Page, id: string) => {
  await page.goto(`/nahled?ids=${id}`);
  const tl = page.getByTestId("napoveda-tlacitko");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  return tl;
};

test("průchod: otázka, krok, zbývá dopočítat, celé řešení jen na vyžádání; odměna klesá podle stupně", async ({ page }) => {
  await (await otevri(page, "P5_POC_02")).click();
  const platno = page.getByTestId("platno"), dal = page.getByTestId("platno-dalsi"), bublina = page.getByTestId("platno-bublina");
  await expect(bublina).toContainText("Co spočítáš jako první?");
  await expect(dal).toBeDisabled();
  await platno.getByRole("button", { name: "7 + 3" }).click();
  await expect(bublina).toContainText("Pozor.");
  await expect(bublina).toContainText("Na řadě je 56 : 7");
  await dal.click();
  await expect(page.getByTestId("platno-odmena")).toHaveText("plná odměna");
  await expect(page.getByTestId("platno-radky")).toContainText("56 : 7 = 8", { timeout: 8_000 });
  await expect(platno).toContainText("Od dalšího kroku je odměna poloviční");
  await dal.click();
  await expect(page.getByTestId("platno-odmena")).toHaveText("poloviční odměna");
  await platno.getByRole("button", { name: "3 · 5" }).click();
  await expect(bublina).toContainText("Ano.");
  await dal.click();
  await expect(page.getByTestId("platno-poradi")).toHaveText("Krok 4 z 4");
  await expect(dal).toBeDisabled();
  await expect(platno).not.toContainText("23");
  await bezPreteceni(page);
  // zpět a znovu dopředu: odpověď na otázku zůstane
  await page.getByTestId("platno-zpet").click();
  await expect(bublina).toContainText("Ano.");
  await dal.click();
  await page.getByTestId("platno-reseni").click();
  await expect(page.getByTestId("platno-odmena")).toHaveText("bez odměny");
  await expect(page.getByTestId("platno-radky")).toContainText("= 23", { timeout: 8_000 });
  await bezPreteceni(page);
});

test("odpověď jde napsat kdykoli; po 2. chybě se otevře nápověda, celé řešení se samo neukáže", async ({ page }) => {
  await otevri(page, "P5_POC_01");
  const vstup = page.getByLabel("Tvoje odpověď"), platno = page.getByTestId("platno");
  const zkus = async (x: string) => { await vstup.fill(x); await page.getByRole("button", { name: "Zkontrolovat" }).click(); };
  await zkus("96");
  await expect(page.getByTestId("napoveda-tlacitko")).toHaveClass(/napoveda-vyzva/);
  await page.getByRole("button", { name: "Zkusit znovu" }).click();
  await zkus("95");
  await expect(platno).toHaveAttribute("data-krok", "1");
  await expect(page.getByTestId("karta-chyba")).toContainText("co má přednost");
  // nezodpovězená otázka se chybou nepřeskočí
  await page.getByRole("button", { name: "Zkusit znovu" }).click();
  await zkus("94");
  await expect(platno).toHaveAttribute("data-krok", "1");
  await platno.getByRole("button", { name: "6 · 4" }).click();
  for (const x of ["93", "92", "91", "90"]) { await page.getByRole("button", { name: "Zkusit znovu" }).click(); await zkus(x); }
  await expect(platno).toHaveAttribute("data-krok", "3");
  await expect(platno).toHaveAttribute("data-stupen", "2");
  await page.getByRole("button", { name: "Zkusit znovu" }).click();
  await zkus("42");
  await expect(page.getByText("Správně!")).toBeVisible();
  await expect(page.getByTestId("platno-pozor")).toContainText("mají přednost");
});

test("nejmenší telefon 320 px: dlouhý výraz se vejde na dva řádky, schovat a vrátit se ke stejnému kroku, tmavý vzhled", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await (await otevri(page, "P5_TN2_02")).click();
  await expect(page.getByTestId("platno-otazka")).toBeVisible();
  await bezPreteceni(page);
  const platno = page.getByTestId("platno"), dal = page.getByTestId("platno-dalsi");
  await platno.getByRole("button", { name: "220 · 3" }).click();
  await dal.click();
  await bezPreteceni(page);
  await page.getByTestId("platno-schovat").click();
  await expect(platno).toHaveCount(0);
  await page.getByTestId("napoveda-tlacitko").click();
  await expect(platno).toHaveAttribute("data-krok", "2");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  const barvy = await page.getByTestId("platno-obraz").evaluate((el) => ({ pozadi: getComputedStyle(el).backgroundColor, text: getComputedStyle(el.querySelector("text")!).fill }));
  expect(barvy).toEqual({ pozadi: "rgb(22, 32, 58)", text: "rgb(238, 240, 255)" });
});
