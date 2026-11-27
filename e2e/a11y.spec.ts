import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { TERIYAKI, expect, mockChef, test } from "./fixtures";

/**
 * Fails on serious or critical WCAG 2.1 A/AA problems. The YouTube embed is excluded: its
 * markup is YouTube's, not ours.
 */
async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("iframe")
    .analyze();
  const serious = violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .flatMap((v) =>
      v.nodes.map((n) => `${v.id}: "${n.html.slice(0, 90)}" ${n.any[0]?.message ?? ""}`.trim()),
    );
  expect(serious).toEqual([]);
}

const pages = [
  ["home", "/"],
  ["explore", "/search"],
  ["explore results", "/search?a=India"],
  ["recipe", `/recipe/${TERIYAKI.id}`],
  ["saved", "/saved"],
];

for (const [name, path] of pages) {
  test(`${name} page has no serious accessibility problems`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectAccessible(page);
  });
}

test("dark mode has no serious accessibility problems", async ({ page }) => {
  await page.goto(`/recipe/${TERIYAKI.id}`);
  await page.getByRole("button", { name: "Toggle dark mode" }).click();
  await expectAccessible(page);
});

test("chef answer has no serious accessibility problems", async ({ page }) => {
  await mockChef(page);
  await page.goto("/");
  await page.getByLabel("Ask the AI chef").fill("karahi");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Written for you by AI")).toBeVisible();
  await expectAccessible(page);
});

test("cooking mode has no serious accessibility problems", async ({ page }) => {
  await page.goto(`/recipe/${TERIYAKI.id}`);
  await page.getByRole("button", { name: "Start cooking mode" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectAccessible(page);
});

test("a keyboard user can skip straight to the content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
});
