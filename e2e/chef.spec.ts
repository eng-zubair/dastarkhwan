import { AI_KARAHI, CHEF_REPLY, TERIYAKI, expect, mockChef, test } from "./fixtures";

test.describe("AI chef", () => {
  test("answers a question with a reply, an AI recipe and database recipes", async ({ page }) => {
    const sent = await mockChef(page);
    await page.goto("/");
    await page.getByLabel("Ask the AI chef").fill("Chicken karahi kaise banayein?");
    await page.getByRole("button", { name: "Ask" }).click();

    await expect(page.getByText("Chicken karahi kaise banayein?")).toBeVisible();
    await expect(page.getByText(CHEF_REPLY.reply)).toBeVisible();
    await expect(page.getByText("Written for you by AI")).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(TERIYAKI.title) })).toBeVisible();
    // Halal filter is on by default: the bacon recipe is hidden and the user is told.
    await expect(page.getByText("Bacon Butty")).toHaveCount(0);
    await expect(page.getByText(/1 non-halal recipe hidden/)).toBeVisible();
    expect(sent).toEqual(["Chicken karahi kaise banayein?"]);
  });

  test("shows the AI disclaimer under the chat box, not in the footer", async ({ page }) => {
    await page.goto("/");
    const note = page.getByText("AI-written recipes are marked. Always use your own judgement in the kitchen.");
    await expect(note).toHaveCount(1);
    await expect(note).toBeVisible();
    await expect(page.getByRole("contentinfo").getByText(/own judgement/)).toHaveCount(0);

    const box = await page.getByLabel("Ask the AI chef").locator("xpath=ancestor::form").boundingBox();
    const noteBox = await note.boundingBox();
    expect(noteBox!.y).toBeGreaterThan(box!.y + box!.height);
    expect(noteBox!.y - (box!.y + box!.height)).toBeLessThan(40);
  });

  test("sends a suggestion with one tap", async ({ page }) => {
    const sent = await mockChef(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Fridge mein chicken, aloo aur dahi hai" }).click();
    await expect(page.getByText(CHEF_REPLY.reply)).toBeVisible();
    expect(sent).toEqual(["Fridge mein chicken, aloo aur dahi hai"]);
  });

  test("shows the server's message when the user is rate limited", async ({ page }) => {
    await mockChef(page, { error: "Bohat zyada requests. Thori der baad try karein." }, 429);
    await page.goto("/");
    await page.getByLabel("Ask the AI chef").fill("chicken");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Bohat zyada requests. Thori der baad try karein.")).toBeVisible();
    await expect(page.getByLabel("Ask the AI chef")).toBeFocused();
  });

  test("does not send one-letter messages", async ({ page }) => {
    const sent = await mockChef(page);
    await page.goto("/");
    await page.getByLabel("Ask the AI chef").fill("a");
    await expect(page.getByRole("button", { name: "Ask" })).toBeDisabled();
    await page.keyboard.press("Enter");
    expect(sent).toEqual([]);
  });

  test("opens the AI recipe, marked as AI-written, and cooks it step by step", async ({ page }) => {
    await mockChef(page);
    await page.goto("/");
    await page.getByLabel("Ask the AI chef").fill("karahi");
    await page.keyboard.press("Enter");
    await page.getByRole("link", { name: /Written for you by AI/ }).click();

    await expect(page).toHaveURL(`/recipe/ai/${AI_KARAHI.id}`);
    await expect(page.getByRole("heading", { level: 1, name: AI_KARAHI.title })).toBeVisible();
    await expect(page.getByText(/This recipe was written by AI\. Quantities and timings/)).toBeVisible();
    await expect(page.getByText(/recipe database/)).toHaveCount(0);

    await page.getByRole("button", { name: "Start cooking mode" }).click();
    const dialog = page.getByRole("dialog", { name: `Cooking mode: ${AI_KARAHI.title}` });
    await expect(dialog.getByText("Step 1 of 3")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Start 8 min timer" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText("Step 2 of 3")).toBeVisible();
    await dialog.getByRole("button", { name: "Next" }).click();
    await expect(dialog.getByText(/Last step/)).toBeVisible();
    await dialog.getByRole("button", { name: "Finish" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("shows a picture of a similar dish on the AI recipe, credited to Wikipedia", async ({ page }) => {
    await mockChef(page, {
      ...CHEF_REPLY,
      aiRecipe: {
        ...AI_KARAHI,
        image: "https://www.themealdb.com/images/category/chicken.png",
        photo: {
          source: "wikipedia",
          article: "Chicken karahi",
          articleUrl: "https://en.wikipedia.org/wiki/Chicken_karahi",
          fileUrl: "https://en.wikipedia.org/wiki/File:Punjabi_Chicken_Karahi.JPG",
        },
      },
    });
    await page.goto("/");
    await page.getByLabel("Ask the AI chef").fill("karahi");
    await page.keyboard.press("Enter");
    await page.getByRole("link", { name: /Written for you by AI/ }).click();

    await expect(page.getByRole("img", { name: AI_KARAHI.title })).toBeVisible();
    await expect(page.getByText("Written fresh by your AI chef")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Wikipedia" })).toHaveAttribute(
      "href",
      "https://en.wikipedia.org/wiki/File:Punjabi_Chicken_Karahi.JPG",
    );
  });

  test("gives an AI recipe without a checked photo a designed cover, not an empty box", async ({ page }) => {
    await mockChef(page);
    await page.goto("/");
    await page.getByLabel("Ask the AI chef").fill("karahi");
    await page.keyboard.press("Enter");
    await page.getByRole("link", { name: /Written for you by AI/ }).click();

    const cover = page.getByTestId("recipe-cover");
    await expect(cover).toBeVisible();
    await expect(cover).toContainText(AI_KARAHI.title);
    await expect(cover).toContainText(`${AI_KARAHI.area} · ${AI_KARAHI.category}`);
    await expect(page.getByRole("img", { name: AI_KARAHI.title })).toHaveCount(0);
  });

  test("explains that AI recipes stay on the device that asked for them", async ({ page }) => {
    await page.goto("/recipe/ai/ai-something-else");
    await expect(page.getByRole("heading", { name: "This AI recipe isn't on this device" })).toBeVisible();
  });
});
