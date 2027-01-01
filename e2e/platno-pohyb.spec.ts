import { test, expect, type Page } from "@playwright/test";
import { examples } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";
import { checkAnswer } from "../src/lib/normalize";
import { POHYB_PRACE_IDS } from "../src/lib/platno/pohyb-prace";
import { POMER_VEK_IDS } from "../src/lib/platno/pomer-vek";
import { SLOVNI_ROVNICE_IDS } from "../src/lib/platno/slovni-rovnice";

/**
 * Nápověda s plátnem pro pohyb, společnou práci, úměru, poměr, měřítko, věk, peníze a rovnice ze zadání (9. třída, slovní úlohy).
 * Testy hlídají matematiku: každý početní řádek musí sedět a výsledek z plátna musí políčko uznat.
 */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/\u00a0/g, " ");
const ulohy = [...POHYB_PRACE_IDS, ...POMER_VEK_IDS, ...SLOVNI_ROVNICE_IDS].map((id) => { const e = examples.find((x) => x.id === id)!; return { e, s: scenarUlohy(e)! }; });

/** Hodnota strany rovnosti. Když je v řádku čas na hodinách nebo hodiny i minuty, počítá se všechno v hodinách. */
const hodnota = (t: string, cas: boolean, x?: number): number => {
  let js = t.replace(/(\d) (?=\d{3}(?!\d))/g, "$1").replace(/,/g, ".");
  if (cas) js = js.replace(/(\d+):(\d\d)/g, (_, h, m) => `(${Number(h)}+${Number(m)}/60)`).replace(/(\d+(?:\.\d+)?) h (\d+) min/g, "($1+$2/60)").replace(/(\d+) min/g, "($1/60)");
  if (x !== undefined) js = js.replace(/(\d)x/g, "$1·x").replace(/x/g, () => `(${x})`);
  js = js.replace(/(\d+)\/(\d+)/g, "($1/$2)").replace(/c?m²|km\/h|\p{L}+/gu, "").replace(/%/g, "").replace(/−/g, "-").replace(/·/g, "*").replace(/:/g, "/");
  return Function(`"use strict"; return (${js});`)() as number;
};
function sedi(radek: string, vysledky: number[] = []): string | null {
  const r = b(radek), cas = /\d:\d\d/.test(r) || /\d h \d+ min/.test(r);
  if (/(^|[\d( ])x\b/.test(r)) {
    // rovnice s x: platí pro některý z výsledků, ke kterým plátno dojde
    const [l, p] = r.split("=");
    return vysledky.some((x) => Math.abs(hodnota(l, false, x) - hodnota(p, false, x)) < 1e-6) ? null : `${radek} neplatí pro ${vysledky.join(", ")}`;
  }
  const strany = r.split(/[=<]/).map((t) => hodnota(t, cas));
  if (r.includes("<")) return strany.every((v, i) => i === 0 || v > strany[i - 1]) ? null : radek;
  return strany.length > 1 && strany.every((v) => Math.abs(v - strany[0]) < 1e-6) ? null : `${radek} (${strany.join(" / ")})`;
}

test.describe.configure({ mode: "parallel" });
test.describe("scénáře pohybu a práce (bez prohlížeče)", () => {
  test("všechny zapsané úlohy mají plátno; výpočty sedí a políčko uzná výsledek", () => {
    expect(ulohy.length).toBeGreaterThanOrEqual(187);
    expect(ulohy.filter((u) => !u.s).map((u) => u.e?.id)).toEqual([]);
    const vady: string[] = [];
    for (const { e, s } of ulohy) {
      const radky = s.kroky.flatMap((k) => k.radky ?? []), vysledky = radky.filter((r) => !/\dx/.test(r.vypocet)).map((r) => parseFloat(b(r.vypocet).split("=").at(-1)!.replace(/ (?=\d{3})/g, "").replace(",", "."))).concat(parseFloat(String(e.odpoved).replace(",", "."))).filter((x) => !Number.isNaN(x));
      for (const r of radky) {
        let v: string | null;
        try { v = sedi(r.vypocet, vysledky); } catch { v = `nečitelný řádek ${r.vypocet}`; }
        if (v) vady.push(`${e.id}: ${v}`);
        if (r.vypocet.length > 32) vady.push(`${e.id}: dlouhý řádek ${r.vypocet}`);
      }
      const konec = b(s.kroky.at(-1)!.radky![0].vypocet).replace(/^.*=\s*/, "");
      const [prvni, ...dalsi] = String(e.odpoved).split(";").map((o) => o.trim());
      // úloha s více políčky: ostatní výsledky plátno neprozradí
      if (dalsi.length) for (const d of dalsi) if (d !== prvni && (radky.some((r) => new RegExp(`(^|\\D)${d}($|\\D)`).test(b(r.vypocet).split("=").at(-1)!)) || new RegExp(`(^|\\D)${d}($|\\D)`).test(b(s.kroky.at(-1)!.text).split(". ").slice(1).join(". ")))) vady.push(`${e.id}: prozradí další výsledek ${d}`);
      if (dalsi.length && !s.kroky.at(-2)!.text.includes("prvního políčka")) vady.push(`${e.id}: chybí „do prvního políčka“`);
      const vyber = e.moznosti?.filter((m) => new RegExp(`(^|\\D)${konec.replace(/^v /, "")}`).test(b(m)));
      if (vyber?.length) { if (vyber.length !== 1 || vyber[0] !== e.odpoved) vady.push(`${e.id}: výsledek „${konec}“ neukáže na jednu možnost`); }
      else if (!checkAnswer(konec, prvni)) vady.push(`${e.id}: políčko neuzná „${konec}“ (uloženo ${e.odpoved})`);
    }
    expect(vady).toEqual([]);
  });

  test("kroky: kam se dívat, poslední výpočet na žákovi, výsledek až v řešení", () => {
    const vady: string[] = [];
    for (const { e, s } of ulohy) {
      const chyba = (t: string) => vady.push(`${e.id}: ${t}`);
      if (s.kroky[0].druh !== "kam" || s.kroky.at(-1)!.druh !== "reseni") chyba("pořadí kroků");
      if (!s.kroky.at(-2)!.dopocitej || !/políčka|vyber správnou/.test(s.kroky.at(-2)!.text)) chyba("poslední výpočet není na žákovi");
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

const PRUCHODY = { "rovnice ze zadání": ["ROV3_18", "SLO3_30", "ROV3_24", "ROV3_16", "TN2_13"], "peníze a směsi": ["ROV_067", "SLO2_17", "SLO_073", "SLO_064", "SLO_018"], "nabídka odpovědí": ["G05_64", "TN2_20", "SLO3_19", "SLO2_08", "t08_20"], "silnice": ["SLO_001", "SLO_037", "SLO_032", "SLO_006", "SLO3_24"], "dohánění a jiné": ["SLO_004", "TN2_15", "SLO_069", "SLO_008", "SLO3_26"], "práce": ["SLO_012", "SLO2_11", "SLO_013", "SLO_058", "SLD3_10"], "poměr a měřítko": ["t01_18", "t01_14", "SLO3_23", "SLD1_16", "GEO_053"], "věk a x": ["SLO_024", "SLO_021", "SLO_060", "SLO_077", "SLO_025"], "nové práce": ["t08_19", "t08_08", "t08_04", "t08_13", "t08_16"], "lidé a úměra": ["SLO_043", "SLD3_01", "SLO2_14", "SLD2_03", "G06_53"] };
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
