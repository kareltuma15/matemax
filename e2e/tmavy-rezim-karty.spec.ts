import { test, expect, type Page } from "@playwright/test";

// Tmavý režim karet úloh (22. 12. 2026): písmo se zesvětlilo, ale rámečky nápovědy a vyhodnocení zůstaly bílé.
// Měří se kontrast každého textu proti jeho skutečnému pozadí, s nápovědou i po chybné odpovědi.

const KARTY: [string, string][] = [
  ["ano/ne", "GTN_03"], ["přiřazování", "UPR_06"], ["podúlohy", "TLS_06"], ["podúlohy 5. třída", "P5_SKL_09"],
  ["výběr A–E", "VYR3_01"], ["psaná odpověď", "UHL_D1"], ["psaná odpověď se vzorcem", "ZLO_001"], ["psaná odpověď 5. třída", "P5_GRA_01"],
  ["porovnávání", "ZLO_036"], ["rýsování", "KONS1_01"], ["rýsování 5. třída", "P5_RYN_01"],
];

const spatneCitelne = (page: Page) => page.evaluate(() => {
  const jas = (c: number[]) => { const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const barva = (s: string) => { const m = (s.match(/[\d.]+/g) ?? []).map(Number); return s.startsWith("color(") ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, m[3] ?? 1]; };
  const vysl = new Set<string>();
  for (const karta of document.querySelectorAll(".karta-ulohy")) {
    const w = document.createTreeWalker(karta, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const text = w.currentNode.textContent!.trim(), el = w.currentNode.parentElement!;
      if (!text || el.closest("svg, .katex-mathml, :disabled") || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      let p: Element | null = el, bg = [15, 23, 42];
      for (; p; p = p.parentElement) { const b = barva(getComputedStyle(p).backgroundColor); if (b[3] > 0.6) { bg = b; break; } }
      const a = jas(barva(getComputedStyle(el).color).slice(0, 3)), b = jas(bg.slice(0, 3));
      const kontrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (kontrast < 3) vysl.add(`${kontrast.toFixed(1)} ${text.slice(0, 40)}`);
    }
  }
  return [...vysl];
});

for (const [druh, id] of KARTY) {
  test(`tmavý režim: ${druh} – všechno je čitelné, i nápověda a vyhodnocení po chybě`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("matemax-theme", "dark"));
    await page.setViewportSize({ width: 375, height: 900 });
    await page.goto(`/nahled?ids=${id}`);
    const karta = page.locator(".karta-ulohy").first();
    await expect(karta).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await spatneCitelne(page), "zadání").toEqual([]);
    const tl = page.getByTestId("napoveda-tlacitko").first();
    for (let i = 0; i < 4 && (await tl.count()); i++) await tl.click();
    await page.waitForTimeout(3500); // kroky nápovědy naskakují postupně
    expect(await spatneCitelne(page), "nápověda").toEqual([]);

    // chybná odpověď
    const pole = karta.locator("input[type=text]");
    for (let i = 0; i < (await pole.count()); i++) await pole.nth(i).fill("9999");
    const skupiny = karta.getByRole("group");
    for (let i = 0; i < (await skupiny.count()); i++) await skupiny.nth(i).getByRole("button").last().click();
    const zkontroluj = karta.getByRole("button", { name: /^Zkontrolovat/ });
    if (await zkontroluj.count() && await zkontroluj.first().isEnabled()) await zkontroluj.first().click();
    else if (await pole.count()) await pole.first().press("Enter");
    else await karta.locator("button.text-left").last().click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(3000);
    expect(await spatneCitelne(page), "po odpovědi").toEqual([]);
  });
}

// Papír na rýsování a obrázky ze souborů mají tmavé čáry: i v tmavém režimu musí ležet na bílé.
for (const [druh, id, prvek] of [["papír na rýsování", "P5_RYN_01", ".papir svg"], ["papír na rýsování 9. třída", "KONS1_01", ".papir svg"], ["obrázek 5. třída", "P5_SKL_09", "img"], ["obrázek 9. třída", "OBR_01", "img"]]) {
  test(`tmavý režim: ${druh} zůstává na bílém pozadí`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("matemax-theme", "dark"));
    await page.goto(`/nahled?ids=${id}`);
    const obr = page.locator(`.karta-ulohy ${prvek}`).filter({ visible: true });
    await expect(obr.first()).toBeVisible();
    const pozadi = await obr.evaluateAll((vse) => {
      const nej = vse.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
      for (let p: Element | null = nej; p; p = p.parentElement) { const b = getComputedStyle(p).backgroundColor; if (b !== "rgba(0, 0, 0, 0)") return b; }
      return "";
    });
    expect(pozadi).toBe("rgb(255, 255, 255)");
  });
}
