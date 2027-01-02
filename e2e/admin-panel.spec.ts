import { test, expect } from "@playwright/test";

// Starý admin skončil 30. 12. 2026: jeho adresy vedou do nového.
test("staré adresy adminu vedou do nového", async ({ page, context }) => {
  test.slow();
  await context.addCookies([{ name: "admin2_e2e", value: "1", domain: "localhost", path: "/" }]);
  for (const [stara, nova] of [["/admin", /\/admin\/novy$/], ["/admin/obsah", /\/admin\/novy\/obsah$/], ["/admin/novy/hlas", /\/admin\/novy\/zpravy\?tab=schranka$/], ["/admin/emaily", /\/admin\/novy\/zpravy$/]] as const) {
    await page.goto(stara);
    await expect(page).toHaveURL(nova, { timeout: 30_000 });
    await expect(page.getByTestId("admin2")).toBeVisible({ timeout: 30_000 });
  }
});
