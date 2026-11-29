import type { Page } from "@playwright/test";

/**
 * Přizpůsobivý trénink se při prvním vstupu do dovednosti zeptá „Jak ti to jde?“ (src/lib/adaptivni.ts).
 * Testy, které zkouší něco jiného než tuhle otázku, si úroveň nastaví předem, ať začnou rovnou úlohou.
 * Klíč = "téma:dovednost", celé téma "téma:*".
 */
export async function nastavUroven(page: Page, klic: string, u: 0 | 1 | 2 | 3 = 1): Promise<void> {
  await page.addInitScript(([k, uroven]) => {
    const vse = JSON.parse(localStorage.getItem("matemax-urovne") ?? "{}");
    if (!vse[k]) vse[k] = { u: uroven, kdy: Date.now(), rychle: 0, chyby: 0, zdroj: "volba" };
    localStorage.setItem("matemax-urovne", JSON.stringify(vse));
  }, [klic, u] as const);
}
