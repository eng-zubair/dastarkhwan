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

  test("credits TheMealDB in the footer without naming the AI provider", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "TheMealDB" })).toBeVisible();
    await expect(footer).not.toContainText("Gemini");
  });
});
