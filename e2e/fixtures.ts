import { test as base, expect, type Page } from "@playwright/test";

/** Live TheMealDB recipe used across tests: Teriyaki Chicken Casserole (has a real method). */
export const TERIYAKI = { id: "52772", title: "Teriyaki Chicken Casserole" };

export const AI_KARAHI = {
  id: "ai-chicken-karahi",
  title: "Chicken Karahi",
  description: "A tomato-rich wok curry from Peshawar.",
  image: null,
  category: "Chicken",
  area: "Pakistan",
  tags: [],
  youtube: null,
  source: null,
  totalTime: "45 min",
  servings: 4,
  ingredients: [
    { name: "Chicken", measure: "1 kg" },
    { name: "Tomatoes", measure: "4" },
    { name: "Green chillies", measure: "3" },
  ],
  steps: [
    "Heat oil in a karahi and fry the chicken on high heat for 8 minutes.",
    "Add the tomatoes, cover and cook for 15 minutes until soft.",
    "Add chillies and ginger, cook 5 minutes more and serve.",
  ],
  halal: true,
  aiGenerated: true,
};

export const CHEF_REPLY = {
  engine: "gemini",
  reply: "Maine aap ke liye Chicken Karahi likhi hai. Chicken Handi bhi try karein!",
  recipes: [
    { id: TERIYAKI.id, title: TERIYAKI.title, image: null, category: "Chicken", area: "Japanese", halal: true },
    { id: "999001", title: "Bacon Butty", image: null, category: "Pork", area: "British", halal: false },
  ],
  aiRecipe: AI_KARAHI,
};

/** Answers the AI chef's API from the test, so no request reaches Gemini. */
export async function mockChef(page: Page, body: unknown = CHEF_REPLY, status = 200) {
  const requests: string[] = [];
  await page.route("**/api/chef", async (route) => {
    requests.push(route.request().postDataJSON().message);
    await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  });
  return requests;
}

/** Fails the test if the page logs a Content-Security-Policy violation. */
export const test = base.extend<{ cspViolations: string[] }>({
  cspViolations: [
    async ({ page }, use) => {
      const violations: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error" && /Content.Security.Policy/i.test(msg.text())) violations.push(msg.text());
      });
      await use(violations);
      expect(violations, "CSP violations").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
