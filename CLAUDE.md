@AGENTS.md

# Dastarkhwan: working rules

## Test-driven development (required)

Every change to behaviour starts with a test:

1. **Red:** write or change a test that describes the new behaviour or reproduces the bug. Run it and
   see it fail for the expected reason.
2. **Green:** make the smallest change that passes it.
3. **Refactor:** tidy up with the tests green.

Before calling work done, all four must pass: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
CI runs the same four on every push and pull request.

## Tests

- Vitest + React Testing Library. Tests sit next to the code: `src/**/foo.test.ts(x)`.
- `npm test` runs once; `npm run test:watch` watches.
- Library code runs in Node. Component and hook tests start with `// @vitest-environment jsdom`.
- Never call the real TheMealDB or Gemini from a test:
  - `test/mealdb-fixtures.ts`: `fakeMealDb()` stubs `fetch` with TheMealDB-shaped answers, `rawMeal()` builds a meal.
  - `src/lib/chef.test.ts` shows how to mock `./mealdb` and `./gemini` to test ranking and replies.
  - `test/recipes.ts`: `summary()` and `aiRecipe()` for UI tests.
- `server-only` is aliased to a stub and `next/cache` is mocked in `test/setup.ts`, so `"use cache"`
  functions run uncached in tests.
- Vitest cannot render `async` Server Components (pages such as `src/app/recipe/[id]/page.tsx`). Test the
  logic they call instead; end-to-end page tests would need Playwright.

## Shell on this machine

Windows. The Bash tool can fail with fork errors; use PowerShell. PowerShell 5.1 mangles double quotes in
`git commit -m`, so write commit messages to a file and use `git commit -F <file>`.
