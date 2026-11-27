import { expect, test } from "./fixtures";

test.describe("Security", () => {
  for (const path of ["/", "/search?q=chicken", "/api/chef"]) {
    test(`${path} sends security headers`, async ({ request }) => {
      const res = await request.get(path);
      const h = res.headers();
      expect(h["content-security-policy"]).toContain("default-src 'self'");
      expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
      expect(h["content-security-policy"]).not.toContain("unsafe-eval");
      expect(h["x-content-type-options"]).toBe("nosniff");
      expect(h["x-frame-options"]).toBe("DENY");
      expect(h["x-powered-by"]).toBeUndefined();
    });
  }

  test("the chef API only accepts POST", async ({ request }) => {
    expect((await request.get("/api/chef")).status()).toBe(405);
  });

  test("the chef API rejects oversized messages before doing any work", async ({ request }) => {
    const res = await request.post("/api/chef", { data: { message: "x".repeat(5000) } });
    expect(res.status()).toBe(400);
  });

  test("search text is shown as text, never run as HTML", async ({ page }) => {
    let dialogs = 0;
    page.on("dialog", (d) => {
      dialogs++;
      return d.dismiss();
    });
    const payload = `<img src=x onerror="alert(1)">`;
    await page.goto(`/search?q=${encodeURIComponent(payload)}`);
    await expect(page.getByRole("heading", { level: 2 })).toContainText(payload);
    expect(dialogs).toBe(0);
  });

  test("recipe pages load with no CSP violations (YouTube embed, images, fonts)", async ({ page }) => {
    // The auto fixture in fixtures.ts fails the test on any CSP console error.
    await page.goto("/recipe/52772");
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.mouse.wheel(0, 4000);
    await page.waitForLoadState("networkidle");
  });
});
