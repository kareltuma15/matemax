import { test, expect, type Page } from "@playwright/test";
import { allExamples, examples, examples5 } from "../src/data/examples";
import { bezVerdiktu, stupneNapovedy } from "../src/lib/napovedy";

// Karta s více odpověďmi (podúlohy 4.1–4.3 a přiřazování A–F). Testuje se přes /nahled?ids=… — stejná karta jako v tréninku.
// Test nic nezapisuje na server.

const vic = allExamples.filter((e) => e.id.startsWith("P5_VIC_") && (e.podulohy || e.prirazeni));

async function karta(page: Page, id: string) {
  await page.goto(`/nahled?ids=${id}`);
  return page.getByTestId("vic-odpovedi");
}

test("data: 8 úloh s podúlohami a 7 s přiřazováním, odpověď úlohy odpovídá částem", () => {
  expect(vic.length).toBe(15);
  for (const e of vic) {
    if (e.podulohy) expect(e.odpoved, e.id).toBe(e.podulohy.map((p) => p.odpoved).join(" ; "));
    else expect(e.prirazeni!.polozky.length, e.id).toBe(3);
  }
});

test("všech 15 úloh se vykreslí jako karta s více odpověďmi", async ({ page }) => {
  await page.goto(`/nahled?ids=${vic.map((e) => e.id).join(",")}`);
  await expect(page.getByTestId("vic-odpovedi")).toHaveCount(15);
});

test("podúlohy: tlačítko Zkontrolovat je zamčené, dokud nejsou vyplněné všechny", async ({ page }) => {
  const k = await karta(page, "P5_VIC_03");
  const btn = k.getByRole("button", { name: "Zkontrolovat" });
  await expect(btn).toBeDisabled();
  await k.getByLabel("Výsledek podúlohy 1").fill("33");
  await k.getByLabel("Výsledek podúlohy 2").fill("18");
  await expect(btn).toBeDisabled();
  await k.getByLabel("Výsledek podúlohy 3").fill("75");
  await expect(btn).toBeEnabled();
});

test("podúlohy: všechno správně → Správně! a výsledek true", async ({ page }) => {
  const ex = vic.find((e) => e.id === "P5_VIC_06")!;
  const k = await karta(page, "P5_VIC_06");
  for (const [i, p] of ex.podulohy!.entries()) await k.getByLabel(`Výsledek podúlohy ${i + 1}`).fill(p.odpoved);
  await k.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(k.getByText("✓ Správně!")).toBeVisible();
});

test("podúlohy: jedna chyba → ukáže 2 z 3 a správný výsledek jen u chybné podúlohy", async ({ page }) => {
  const ex = vic.find((e) => e.id === "P5_VIC_03")!;
  const k = await karta(page, "P5_VIC_03");
  await k.getByLabel("Výsledek podúlohy 1").fill(ex.podulohy![0].odpoved);
  await k.getByLabel("Výsledek podúlohy 2").fill("99");
  await k.getByLabel("Výsledek podúlohy 3").fill(ex.podulohy![2].odpoved);
  await k.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(k.getByText("Správně 2 z 3")).toBeVisible();
  await expect(k.getByTestId("poduloha-2").getByText(/Správně:/)).toBeVisible();
  await expect(k.getByTestId("poduloha-1").getByText(/Správně:/)).toHaveCount(0);
});

test("podúlohy: čas a zaokrouhlení se čtou i s mezerou (19.25, 49 000)", async ({ page }) => {
  const k = await karta(page, "P5_VIC_08");
  await k.getByLabel("Výsledek podúlohy 1").fill("49 000");
  await k.getByLabel("Výsledek podúlohy 2").fill("48 700");
  await k.getByLabel("Výsledek podúlohy 3").fill("8 725");
  await k.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(k.getByText("✓ Správně!")).toBeVisible();
});

test("přiřazování: všechno správně → Správně!", async ({ page }) => {
  const ex = vic.find((e) => e.id === "P5_VIC_11")!;
  const k = await karta(page, "P5_VIC_11");
  const btn = k.getByRole("button", { name: "Zkontrolovat" });
  await expect(btn).toBeDisabled();
  for (const [i, p] of ex.prirazeni!.polozky.entries()) await k.getByRole("button", { name: `Položka ${i + 1}: ${"ABCDEF"[p.spravna]}` }).click();
  await expect(btn).toBeEnabled();
  await btn.click();
  await expect(k.getByText("✓ Správně!")).toBeVisible();
});

test("přiřazování: špatně → ukáže počet správných a správné přiřazení; po vyhodnocení už nejde měnit", async ({ page }) => {
  const ex = vic.find((e) => e.id === "P5_VIC_13")!;
  const pol = ex.prirazeni!.polozky;
  const k = await karta(page, "P5_VIC_13");
  // první dvě správně, třetí záměrně špatně
  await k.getByRole("button", { name: `Položka 1: ${"ABCDEF"[pol[0].spravna]}` }).click();
  await k.getByRole("button", { name: `Položka 2: ${"ABCDEF"[pol[1].spravna]}` }).click();
  await k.getByRole("button", { name: `Položka 3: ${"ABCDEF"[(pol[2].spravna + 1) % 6]}` }).click();
  await k.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(k.getByText("Správně 2 z 3")).toBeVisible();
  await expect(k.getByText(/správně je 1–A, 2–E, 3–D/)).toBeVisible();
  await expect(k.getByRole("button", { name: "Položka 1: B" })).toBeDisabled();
});

test("přiřazování: výběr jde před kontrolou změnit", async ({ page }) => {
  const k = await karta(page, "P5_VIC_10");
  const a = k.getByRole("button", { name: "Položka 1: A" });
  const b = k.getByRole("button", { name: "Položka 1: B" });
  await a.click();
  await expect(a).toHaveAttribute("aria-pressed", "true");
  await b.click();
  await expect(b).toHaveAttribute("aria-pressed", "true");
  await expect(a).toHaveAttribute("aria-pressed", "false");
});

// ───── pravda / nepravda (úloha 8) ─────
// Úlohy P5_VIC_16–25 jsou nejdřív v dávce k schválení (src/data/nahled-batch.json), potom v databázi; /nahled?ids= najde obojí.
test("pravda/nepravda: kontrola je zamčená, dokud nejsou všechna tvrzení označená; vše správně → Správně!", async ({ page }) => {
  await page.goto("/nahled?ids=P5_VIC_17");
  const k = page.getByTestId("vic-odpovedi");
  const btn = k.getByRole("button", { name: "Zkontrolovat" });
  await expect(btn).toBeDisabled();
  await k.getByRole("button", { name: "Tvrzení 1: NE" }).click();
  await k.getByRole("button", { name: "Tvrzení 2: ANO" }).click();
  await expect(btn).toBeDisabled();
  await k.getByRole("button", { name: "Tvrzení 3: NE" }).click();
  await btn.click();
  await expect(k.getByText("✓ Správně!")).toBeVisible();
});

test("pravda/nepravda: jedna chyba → 2 z 3, tlačítka se zamknou a špatné tvrzení je červené", async ({ page }) => {
  await page.goto("/nahled?ids=P5_VIC_17");
  const k = page.getByTestId("vic-odpovedi");
  await k.getByRole("button", { name: "Tvrzení 1: ANO" }).click(); // správně je NE
  await k.getByRole("button", { name: "Tvrzení 2: ANO" }).click();
  await k.getByRole("button", { name: "Tvrzení 3: NE" }).click();
  await k.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(k.getByText("Správně 2 z 3")).toBeVisible();
  await expect(k.getByRole("button", { name: "Tvrzení 2: ANO" })).toBeDisabled();
  await expect(k.getByTestId("tvrzeni-1")).toHaveCSS("border-top-color", "rgb(220, 38, 38)");
});

test("pravda/nepravda: všech 10 úloh se vykreslí a odpověď odpovídá tvrzením", async ({ page }) => {
  const ids = Array.from({ length: 10 }, (_, i) => `P5_VIC_${16 + i}`).join(",");
  await page.goto(`/nahled?ids=${ids}`);
  await expect(page.getByTestId("vic-odpovedi")).toHaveCount(10);
  await page.getByLabel("Vypsat správné odpovědi ke kontrole").check();
  await expect(page.getByText(/P5_VIC_16 .*správně: A ; N ; A ; A/)).toBeVisible();
  await expect(page.getByText(/P5_VIC_17 .*správně: N ; A ; N/)).toBeVisible();
});

test("tmavý režim: písmena A–F jsou čitelná a rovnice v zadání mají vlastní řádky", async ({ page }) => {
  await page.goto("/nahled?ids=P5_PRV_15,P5_LOG_04");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  const b = page.getByRole("button", { name: "Položka 1: A" });
  const jas = () => b.evaluate((e) => { const c = document.createElement("canvas").getContext("2d")!; const j = (v: string) => { c.fillStyle = v; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return (d[0] + d[1] + d[2]) / 3; }; const s = getComputedStyle(e); return j(s.color) - j(s.backgroundColor); });
  await expect.poll(jas).toBeGreaterThan(120);
  await b.click();
  await expect.poll(jas).toBeGreaterThan(120);
  const radek = page.getByText("AA + B = BCC");
  await expect(radek).toBeVisible();
  expect(await radek.evaluate((e) => getComputedStyle(e).whiteSpace)).toContain("pre-line");
});

test("nápověda ANO/NE a přiřazování neprozradí verdikt dřív než v řešení", () => {
  for (const e of [...examples, ...examples5].filter((x) => x.tvrzeni?.length || x.prirazeni)) {
    const s = stupneNapovedy(e);
    expect(s.at(-1)!.druh, e.id).toBe("reseni");
    for (const x of s.slice(0, -1)) for (const k of x.kroky) {
      expect(k, e.id).not.toMatch(/(tvrzení|rovnost) (ne)?platí|^(Plat|Neplat)í:|\([A-F]\)|to je [A-F]\.?$/);
      expect(k.length, e.id).toBeGreaterThan(8);
    }
  }
  expect(bezVerdiktu("Rozdíl je 40 − 35 = 5 %. První tvrzení platí.")).toBe("Rozdíl je 40 − 35 = 5 %.");
  expect(bezVerdiktu("Neplatí: třetina je 24 : 3 = 8 žáků.")).toBe("Třetina je 24 : 3 = 8 žáků.");
  expect(bezVerdiktu("Polovina: 24 : 2 = 12, to je D.")).toBe("Polovina: 24 : 2 = 12.");
});

test("karta s více odpověďmi má nápovědu po krocích: rozsvícení, Zkus sám, řešení; mobil bez přetékání", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/nahled?ids=GTN_03");
  const tl = page.getByTestId("napoveda-tlacitko");
  await tl.click();
  await expect(page.getByTestId("napoveda-stupen-1")).toContainText("jedno procento");
  await expect(page.locator("mark.napoveda-svit").first()).toContainText("200 žáků");
  await tl.click();
  await page.getByTestId("napoveda-zkus").getByRole("button", { name: "45", exact: true }).click();
  await expect(page.getByTestId("napoveda-zkus")).toContainText("15 · 3 = 45");
  await expect(page.getByTestId("napoveda-stupen-2")).not.toContainText("tvrzení platí");
  await tl.click();
  await tl.click();
  await expect(page.getByTestId("napoveda-vysledek")).toContainText("ANO, ANO, NE");
  await expect(tl).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  // odpověď jde pořád zadat
  for (const [i, o] of ["ANO", "ANO", "NE"].entries()) await page.getByRole("button", { name: `Tvrzení ${i + 1}: ${o}` }).click();
  await page.getByRole("button", { name: "Zkontrolovat" }).click();
  await expect(page.getByText("✓ Správně!")).toBeVisible();
});
