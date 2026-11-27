import { TERIYAKI, expect, test } from "./fixtures";

test.describe("Recipe page (live TheMealDB data)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/recipe/${TERIYAKI.id}`);
    await expect(page.getByRole("heading", { level: 1, name: TERIYAKI.title })).toBeVisible();
  });

  test("scales ingredient quantities", async ({ page }) => {
    const firstQuantity = page.getByRole("region", { name: "Ingredients" }).locator("li").first().locator("span.font-semibold");
    const before = await firstQuantity.textContent();
    await page.getByRole("button", { name: "2×" }).click();
    await expect(firstQuantity).not.toHaveText(before ?? "");
  });

  test("ticks off ingredients the user already has", async ({ page }) => {
    const first = page.getByRole("region", { name: "Ingredients" }).getByRole("button").first();
    await first.click();
    await expect(first).toHaveAttribute("aria-pressed", "true");
  });

  test("starts a timer from a step", async ({ page }) => {
    await page.getByRole("button", { name: /Start .* timer/ }).first().click();
    await expect(page.getByText(/Step \d/).last()).toBeVisible();
  });

  test("opens cooking mode and closes it with Escape", async ({ page }) => {
    await page.getByRole("button", { name: "Start cooking mode" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText(/Step 1 of \d+/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("saves the recipe and lists it on the Saved page", async ({ page }) => {
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-pressed", "true");
    await page.goto("/saved");
    await expect(page.getByRole("link", { name: new RegExp(TERIYAKI.title) })).toBeVisible();
  });
});

test("unknown recipes show the not-found page and are kept out of search engines", async ({ page, request }) => {
  // The recipe page streams, so Next.js keeps status 200 and adds a noindex tag instead
  // (see node_modules/next/dist/docs/01-app/03-api-reference/04-functions/not-found.md).
  // Crawlers read the server HTML, so that is what is checked.
  expect(await (await request.get("/recipe/1")).text()).toContain('<meta name="robots" content="noindex"/>');
  await page.goto("/recipe/1");
  await expect(page.getByRole("heading", { name: "This plate is empty" })).toBeVisible();
});

test("unknown pages return a real 404", async ({ request }) => {
  expect((await request.get("/no-such-page")).status()).toBe(404);
});

test.describe("Halal filter (live TheMealDB data)", () => {
  test("hides the whole Pork category until the filter is turned off", async ({ page }) => {
    await page.goto("/search?c=Pork");
    await expect(page.getByText(/non-halal recipes are hidden/)).toBeVisible();
    await page.getByRole("switch", { name: "Halal" }).click();
    await expect(page.getByText("Not halal").first()).toBeVisible();
  });

  test("remembers the choice after a reload", async ({ page }) => {
    await page.goto("/saved");
    const toggle = page.getByRole("switch", { name: "Halal" });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await page.reload();
    await expect(page.getByRole("switch", { name: "Halal" })).toHaveAttribute("aria-checked", "false");
  });
});
