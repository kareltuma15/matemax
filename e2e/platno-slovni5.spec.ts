import { test, expect, type Page } from "@playwright/test";
import { examples5 } from "../src/data/examples";
import { scenarUlohy } from "../src/lib/platno";
import { checkAnswer } from "../src/lib/normalize";
import { SLOVNI5_IDS } from "../src/lib/platno/slovni-5";
import { spatneRovnosti } from "../scripts/lib/pocty-5.mjs";

/** Nápověda s plátnem pro slovní úlohy 5. třídy na pásky (dva údaje, tempo, věk, hmotnosti). Slova jsou psaná ručně, testy hlídají čísla. */
const odhad = (t: string, s: number) => t.length * s * 0.58;
const b = (t: string) => t.replace(/\u00A0/g, " ");
const ulohy = SLOVNI5_IDS.map((id) => { const e = examples5.find((x) => x.id === id)!; return { e, s: scenarUlohy(e)! }; });
const texty = (s: (typeof ulohy)[number]["s"]) => [s.rada, s.pozor, ...s.kroky.flatMap((k) => [k.text, ...(k.otazka ? [k.otazka.otazka, k.otazka.ok, k.otazka.chyba, ...k.otazka.moznosti] : []), ...(k.radky ?? []).map((r) => r.vypocet)])].map(b);
/** Výsledek další otázky se v úloze objeví jako mezivýpočet nebo číslo ze zadání. */
const SMI = ["P5_SLT_03", "P5_SLT_13", "P5_SLT_14"];

test.describe.configure({ mode: "parallel" });
test.describe("slovní úlohy 5. třídy (bez prohlížeče)", () => {
  test("výsledek sedí s uloženou odpovědí, každá rovnost platí, další výsledky se neprozradí", () => {
    expect(ulohy.length).toBeGreaterThanOrEqual(107);
    const vady: string[] = [];
    for (const { e, s } of ulohy) {
      const konec = b(s.kroky.at(-1)!.radky![0].vypocet).split(" = ").pop()!;
      const [prvni, ...dalsi] = e.odpoved.split(";").map((o) => o.trim()), spravne = e.prirazeni ? e.prirazeni.nabidka[e.prirazeni.polozky[0].spravna] : prvni;
      if (!checkAnswer(konec, spravne)) vady.push(`${e.id}: vyšlo ${konec}, uloženo ${spravne}`);
      for (const t of texty(s)) if (!/\d:\d\d|kg = /.test(t) && spatneRovnosti(t).vadne.length) vady.push(`${e.id}: ${t}`);
      if (e.podulohy && !SMI.includes(e.id)) for (const d of dalsi) if (texty(s).some((t) => new RegExp(`(^|[^\\d ])\\s?${d}($|\\D)`).test(t.split(" = ").pop()!) && t.includes(" = "))) vady.push(`${e.id}: prozradí ${d}`);
      // zápor, zlomek ani desetinné číslo do 5. třídy nepatří
      for (const t of texty(s)) if (/(^|[\s(])−\d|\d,\d|\d\/\d|(^|\W)x($|\W)/.test(t)) vady.push(`${e.id}: mimo učivo ${t}`);
    }
    expect(vady).toEqual([]);
  });

  test("kroky: otázka hned na začátku, poslední výpočet na žákovi, správná možnost není v textu", () => {
    const vady: string[] = [];
    for (const { e, s } of ulohy) {
      const pred = s.kroky.at(-2)!, vyber = e.moznosti?.length || e.prirazeni;
      if (s.kroky[0].druh !== "kam" || !s.kroky[0].otazka) vady.push(`${e.id}: první krok`);
      if (!pred.dopocitej || !pred.text.includes(vyber ? "vyber správnou odpověď" : e.podulohy ? "napiš do prvního políčka" : "napiš do políčka")) vady.push(`${e.id}: ${pred.text}`);
      for (const k of s.kroky) {
        if (k.text.length > 190) vady.push(`${e.id}: dlouhý text ${k.text.length}`);
        if (!k.otazka) continue;
        if (new Set(k.otazka.moznosti).size !== k.otazka.moznosti.length || b(k.text).includes(b(k.otazka.moznosti[0]))) vady.push(`${e.id}: možnosti ${k.otazka.moznosti}`);
        if (/^(Ano|Pozor)/.test(k.otazka.ok + k.otazka.chyba)) vady.push(`${e.id}: Ano/Pozor`);
        if (!/<rect/.test(k.pred!(odhad))) vady.push(`${e.id}: prázdné plátno u otázky`);
      }
    }
    expect(vady).toEqual([]);
  });

  test("plátno: popisky se vejdou, nic nepřečnívá ani se nepřekrývá", () => {
    const vady: string[] = [];
    for (const { e, s } of ulohy) s.kroky.forEach((k, ki) => [...(k.pred ? [k.pred] : []), ...k.snimky].forEach((f) => {
      const o = f(odhad), vyska = Number(o.match(/viewBox="0 0 360 ([\d.]+)"/)![1]), mista: { t: string; od: number; do: number; y: number }[] = [];
      if (/NaN|undefined|Infinity|width="-/.test(o)) vady.push(`${e.id}: chybné číslo`);
      for (const m of o.matchAll(/<rect x="([\d.-]+)"[^>]*?width="([\d.-]+)"/g)) if (Number(m[1]) + Number(m[2]) > 356) vady.push(`${e.id}/${ki}: pásek přečnívá`);
      for (const m of o.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]+)</g)) {
        const [x, y, v] = [Number(m[1]), Number(m[2]), Number(m[3])], w = odhad(m[5], v), od = m[4] === "middle" ? x - w / 2 : x;
        if (od < 0 || od + w > 362 || y > vyska - 3) vady.push(`${e.id}/${ki}: přečnívá ${m[5]}`);
        for (const j of mista) if (Math.abs(j.y - y) < 12 && od < j.do - 1 && od + w > j.od + 1) vady.push(`${e.id}/${ki}: „${j.t}“ přes „${m[5]}“`);
        mista.push({ t: m[5], od, do: od + w, y });
      }
    }));
    expect([...new Set(vady)]).toEqual([]);
  });
});

const bezPreteceni = async (page: Page, co: string) => {
  const vad = await page.evaluate(() => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth) out.push(`stránka ${document.documentElement.scrollWidth}`);
    for (const el of document.querySelectorAll("[data-testid=platno] li, [data-testid=platno] button, [data-testid=platno] p, [data-testid=platno] div")) if (el.scrollWidth > el.clientWidth + 1) out.push(el.textContent ?? "");
    for (const t of document.querySelectorAll<SVGTextElement>("[data-testid=platno-obraz] text")) { const r = t.getBBox(); if (r.x < 0 || r.x + r.width > 360) out.push(`plátno: ${t.textContent}`); }
    return out;
  });
  expect(vad, co).toEqual([]);
};
/** Projde nápovědu až k řešení, u otázek střídá správnou a špatnou odpověď. */
async function projdi(page: Page, id: string) {
  await page.goto(`/nahled?ids=${id}`);
  const tl = page.getByTestId("napoveda-tlacitko"), platno = page.getByTestId("platno");
  await expect(tl).toBeVisible({ timeout: 30_000 });
  await tl.click();
  for (let i = 0; i < 12; i++) {
    await bezPreteceni(page, `${id}, krok ${i + 1}`);
    const otazka = page.locator("[data-testid=platno-otazka] button:enabled");
    if (await otazka.count()) await otazka.nth(i % 3).click();
    if (await page.getByTestId("platno-reseni").count()) break;
    await page.getByTestId("platno-dalsi").click();
  }
  await expect(page.getByTestId("platno-odmena")).not.toHaveText("bez odměny");
  await page.getByTestId("platno-reseni").click();
  await expect(page.getByTestId("platno-odmena")).toHaveText("bez odměny");
  await expect(page.getByTestId("platno-radky")).toContainText("sedí", { timeout: 8_000 });
  await bezPreteceni(page, `${id}, řešení`);
  return platno;
}

for (const [popis, ids] of [
  ["peníze, rozdíl, pochod, přiřazování", ["P5_SLV_21", "P5_SLO_29", "P5_TN2_07", "P5_PRI_03"]],
  ["věk, hmotnosti, více políček", ["P5_SLV_36", "P5_SLV_45", "P5_SLT_08", "P5_SLT_07"]],
  ["tempo, čas, nabídka odpovědí", ["P5_SLV_12", "P5_SLO_44", "P5_G07_11", "P5_TN2_21"]],
] as const) test(`průchod na 320 px: ${popis}`, async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of ids) await projdi(page, id);
});
