import { expect, test } from "@playwright/test";

test.describe("MedicalTrack launch smoke suite", () => {
  test("renders landing page and /explore without horizontal overflow", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /study plan that fits real life/i })).toBeVisible();

    const overflowHome = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowHome).toBe(false);

    await page.getByRole("link", { name: /explore exams/i }).click();
    await expect(page).toHaveURL(/\/explore/);
    await expect(page.getByRole("heading", { name: /exam & pathway directory/i })).toBeVisible();

    const overflowExplore = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowExplore).toBe(false);
  });

  test("health endpoint responds with valid JSON status", async ({ request }) => {
    const response = await request.get("/api/health");
    expect([200, 503]).toContain(response.status());
    const body = (await response.json()) as { ok: boolean; database: string; timestamp: string };
    expect(typeof body.ok).toBe("boolean");
    expect(["ok", "error"]).toContain(body.database);
  });

  test("redirects unauthenticated users away from protected routes", async ({ page }) => {
    for (const protectedPath of ["/dashboard", "/today", "/progress", "/settings"]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/sign-in/);
    }
  });
});
