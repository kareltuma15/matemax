import { test, expect } from "@playwright/test";
import { falesnyZak } from "./pomoc-zak";
import { allExamples } from "../src/data/examples";
import { normalizujZapis, prirustek } from "../src/lib/trenink-zapis-server";
import { navazatelny } from "../src/lib/trenink-zapis";

// Nález 30. 12. 2026: nedokončená sada se nikam nezapsala, rodič viděl nulu a žákovi přišel e-mail „ještě jsi nezačal“.
const TED = Date.parse("2027-01-05T15:00:00Z");

test("server: přírůstek se nezapočítá dvakrát a nesmysly odmítne", () => {
  expect(prirustek(null, [{ k: "zlomky", n: 3, ok: 2 }])).toEqual({ total: 3, correct: 2, xp_earned: 21 });
  expect(prirustek([{ n: 3, ok: 2 }], [{ k: "zlomky", n: 3, ok: 2 }])).toBeNull();
  expect(prirustek([{ n: 3, ok: 2 }], [{ k: "zlomky", n: 5, ok: 4 }, { k: "uhly", n: 2, ok: 1 }])).toEqual({ total: 4, correct: 3, xp_earned: 31 });
  const z = { kdy: "2027-01-05T14:50:00.000Z", sekund: 100, temata: [{ k: "p5_pocitani", s: "poradi", n: 3, ok: 2 }] };
  expect(normalizujZapis(z, TED)).toEqual(z);
  for (const spatne of [null, {}, { ...z, temata: [] }, { ...z, kdy: "x" }, { ...z, kdy: "2026-01-01T00:00:00Z" }, { ...z, temata: [{ k: "zlomky", n: 1, ok: 2 }] }, { ...z, temata: [{ k: "<b>", n: 1, ok: 1 }] }]) expect(normalizujZapis(spatne, TED)).toBeNull();
});

test("navázat jde jen na dnešní sadu stejného účtu", () => {
  const z = { uid: "a", kdy: "2027-01-05T10:00:00Z", sekund: 5, odpovedi: [{ tema: "zlomky", ok: true }], odeslano: 0 };
  expect(navazatelny(z, "a", new Date(TED))).toBe(z);
  expect(navazatelny(z, "b", new Date(TED))).toBeNull();
  expect(navazatelny(z, "a", new Date(TED + 86_400_000))).toBeNull();
});

test("odchod po dvou úlohách se zapíše, po návratu se doplní do stejné sady", async ({ page, context }) => {
  test.slow();
  await falesnyZak(context, 9);
  const zapisy: { kdy: string; temata: { n: number }[] }[] = [];
  await context.route("**/api/trenink-zapis", (r) => { zapisy.push(r.request().postDataJSON()); return r.fulfill({ status: 204 }); });
  const n = (i: number) => zapisy[i].temata.reduce((s, t) => s + t.n, 0);
  const odpovez = async () => {
    // Úlohy s výběrem nebo kreslením přeskočí (nezapisují se), na první s psaním odpoví správně
    const pole = page.getByPlaceholder("Tvoje odpověď"), dal = page.getByRole("button", { name: /^Další příklad/ }), sezeni = page.getByTestId("sezeni");
    await expect(sezeni).toBeAttached({ timeout: 30_000 });
    for (let i = 0; i < 6 && !(await pole.count()); i++) { await page.getByRole("button", { name: /Přeskočit úlohu/ }).first().click(); await page.waitForTimeout(200); }
    const id = await sezeni.getAttribute("data-aktualni");
    await pole.fill(String(allExamples.find((e) => e.id === id)!.odpoved));
    await pole.press("Enter");
    await expect(dal).toBeVisible({ timeout: 10_000 });
    await dal.click();
  };
  await page.goto("/trenink?tema=zlomky&dovednost=scitani_odcitani");
  await page.getByText("Základy umím").click({ timeout: 30_000 });
  await page.getByRole("button", { name: "Začít trénink" }).click();
  await odpovez();
  await odpovez();
  await page.getByRole("button", { name: "Ukončit sérii" }).click();
  // Bez potvrzení (zavřená stránka) se tentýž zápis pošle znovu, server ho podruhé nezapočítá (zapis-treninku-server.spec.ts)
  await expect.poll(() => zapisy.length && n(zapisy.length - 1), { timeout: 15_000 }).toBe(2);
  await page.goto("/trenink?tema=zlomky&dovednost=scitani_odcitani");
  await odpovez();
  await page.getByRole("button", { name: "Ukončit sérii" }).click();
  await expect.poll(() => n(zapisy.length - 1), { timeout: 15_000 }).toBe(3);
  expect(new Set(zapisy.map((z) => z.kdy)).size).toBe(1);
});
