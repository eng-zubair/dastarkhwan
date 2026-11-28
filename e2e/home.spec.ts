import { expect, test } from "./fixtures";

test.describe("Home page", () => {
  test("shows the Roman Urdu headline with its English translation", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Aaj kya pakayein?" })).toBeVisible();
    await expect(page.getByText("What should we cook today?")).toBeVisible();
  });

  test("keeps the AI chef's status dot glowing", async ({ page }) => {
    await page.goto("/");
    const dot = page.getByTestId("live-dot");
    await expect(dot).toBeVisible();
    const animation = await dot.evaluate((el) => {
      const style = getComputedStyle(el);
      return { name: style.animationName, count: style.animationIterationCount };
    });
    expect(animation).toEqual({ name: "glow", count: "infinite" });
  });

  test("draws no inner square around the chat box's text field when it is clicked", async ({ page }) => {
    await page.goto("/");
    const field = page.getByLabel("Ask the AI chef");
    await field.click();
    await expect(field).toBeFocused();
    expect(await field.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
  });

  test("still shows a focus ring on recipe cards for keyboard users", async ({ page }) => {
    await page.goto("/");
    const card = page.locator("article a").first();
    await card.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(card).toBeFocused();
    expect(await card.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  });

  test("sets the Urdu subtitle right beside the Desi Dastarkhwan heading", async ({ page, isMobile }) => {
    await page.goto("/");
    const h = (await page.getByRole("heading", { level: 2, name: "Desi Dastarkhwan" }).boundingBox())!;
    const urdu = (await page.getByText("دیسی ذائقے").boundingBox())!;
    if (isMobile) {
      // Too narrow for one line: it wraps to sit right under the heading, at its left edge.
      expect(Math.abs(urdu.x - h.x)).toBeLessThan(4);
      expect(urdu.y - (h.y + h.height)).toBeGreaterThanOrEqual(0);
      expect(urdu.y - (h.y + h.height)).toBeLessThan(8);
    } else {
      // Same line as the heading (their boxes overlap vertically), just after it.
      expect(urdu.y).toBeLessThan(h.y + h.height);
      expect(urdu.y + urdu.height).toBeGreaterThan(h.y);
      expect(urdu.x - (h.x + h.width)).toBeGreaterThanOrEqual(0);
      expect(urdu.x - (h.x + h.width)).toBeLessThan(32);
    }
  });

  test("credits TheMealDB in the footer without naming the AI provider", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "TheMealDB" })).toBeVisible();
    await expect(footer).not.toContainText("Gemini");
  });
});
