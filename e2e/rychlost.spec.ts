import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { allExamples, examples, examples5 } from "../src/data/examples";
import { infoTridy, vsechnyInfo } from "../src/data/ulohy-seznam";

/** Zrychlení (30. 12. 2026): žák si stahuje jen úlohy své třídy a jen tam, kde je řeší. */

test("malý seznam úloh sedí s databází (jinak spusť node scripts/build-seznam-uloh.mjs)", () => {
  expect(vsechnyInfo.map((e) => e.id)).toEqual(allExamples.map((e) => e.id));
  allExamples.forEach((e, i) => {
    const m = vsechnyInfo[i];
    expect([m.tema, m.podtema, m.obtiznost, m.dovednost, m.rys, m.ae, m.obrazek, m.trida], e.id).toEqual([
      e.tema, e.podtema, e.obtiznost, e.dovednost || undefined,
      !!(e.konstrukce_scena || e.kroky_volby?.length), !!e.moznosti?.length, !!e.image, e.trida ?? 9,
    ]);
  });
  expect(infoTridy(9).map((e) => e.id)).toEqual(examples.map((e) => e.id));
  expect(infoTridy(5).map((e) => e.id)).toEqual(examples5.map((e) => e.id));
});

test("stránky a komponenty pro žáky neimportují úlohy obou tříd najednou", () => {
  const smi = /[\\/]app[\\/]\(app\)[\\/]admin[\\/]|[\\/]\(admin\)[\\/]|[\\/]app[\\/]api[\\/]|[\\/]nahled[\\/]|NahledKresleni|[\\/]lib[\\/](admin2[\\/]|analytika-server|obsah\.ts)/;
  const spatne: string[] = [];
  const projdi = (d: string) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) projdi(p);
      else if (/\.tsx?$/.test(f.name) && !smi.test(p) && /from "(@\/data\/examples|@\/data\/databaze(?:-5)?\.json|\.\/examples|@\/lib\/obsah)"/.test(fs.readFileSync(p, "utf8"))) spatne.push(p);
    }
  };
  projdi("src");
  expect(spatne).toEqual([]);
});

for (const [trida, tema] of [[5, "p5_pocitani"], [9, "zlomky"]] as const) {
  test(`${trida}. třída: trénink stáhne jen úlohy své třídy, Testy, Hexík a Profil žádné`, async ({ page }) => {
    // Úloha, jejíž zadání se pozná v kterémkoli staženém souboru
    const znak = { 5: '"P5_POC_03"', 9: '"MOC_018"' };
    const obsah: string[] = [];
    page.on("response", async (r) => { if (/\.js(\?|$)/.test(r.url())) obsah.push(await r.text().catch(() => "")); });
    // Celé úlohy se poznají podle řešení, malý seznam ho nemá
    const maUlohy = (t: 5 | 9) => obsah.some((s) => s.includes("reseni_kroky") && (s.includes(znak[t]) || s.includes(znak[t].replaceAll('"', '\\"'))));
    await page.addInitScript((t) => localStorage.setItem("matemax-trida", String(t)), trida);
    for (const adresa of ["/testy", "/sbirka", "/profil"]) { await page.goto(adresa); await page.waitForLoadState("networkidle"); }
    expect(maUlohy(5) || maUlohy(9), "Testy, Hexík a Profil").toBe(false);
    await page.goto(`/trenink?tema=${tema}`);
    await expect(page.getByTestId("ulohy-cekani")).toHaveCount(0, { timeout: 20_000 });
    await page.waitForLoadState("networkidle");
    expect(maUlohy(trida), "úlohy své třídy").toBe(true);
    expect(maUlohy(trida === 5 ? 9 : 5), "úlohy druhé třídy").toBe(false);
  });
}

test("když se úlohy nepodaří stáhnout, trénink to řekne a nabídne zkusit znovu", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("matemax-trida", "5"));
  await page.route(/\.js(\?|$)/, async (r) => {
    const o = await r.fetch(); const t = await o.text();
    return t.includes("reseni_kroky") && t.includes("P5_POC_03") ? r.abort() : r.fulfill({ response: o, body: t });
  });
  await page.goto("/trenink");
  await expect(page.getByTestId("ulohy-chyba")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Zkusit znovu" })).toBeVisible();
});
