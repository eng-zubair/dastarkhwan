@AGENTS.md

# Dastarkhwan: working rules

## Test-driven development (required)

Every change to behaviour starts with a test:

1. **Red:** write or change a test that describes the new behaviour or reproduces the bug. Run it and
   see it fail for the expected reason.
2. **Green:** make the smallest change that passes it.
3. **Refactor:** tidy up with the tests green.

Before calling work done, these must pass: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`,
and for UI or page changes `npm run test:e2e`. CI runs all of them, plus the security checks below, on every
push and pull request.

Pick the test level that can see the behaviour: a unit test for logic in `src/lib`, a component test for a
client component, a Playwright test for pages, navigation, headers and accessibility.

## Security checks

- `npm run audit`: fails on high or critical vulnerabilities in shipped packages (also in CI).
- CI runs gitleaks over the whole git history; never commit `.env*` files (only `.env.example`).
- Security headers and the CSP live in `src/lib/security-headers.ts` (unit tested) and are checked on real
  responses in `e2e/security.spec.ts`. Adding a new external image host, script, font or embed means updating
  the CSP **and** its test first; the e2e fixture fails any page that logs a CSP violation.
- Text from users or from TheMealDB goes into Gemini prompts only through `quote()` in `src/lib/chef.ts`.
- Dependabot opens weekly update PRs; merge them only when CI is green.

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
  logic they call, and cover the page in Playwright.

## End-to-end tests (Playwright, `e2e/`)

- `npm run test:e2e` builds the app and runs it with `next start` on port 3100, on desktop and mobile Chrome.
  Locally it reuses a server already running on 3100, so restart it after code changes.
- Recipe and search pages use live TheMealDB data. The AI chef is never called for real: tests answer
  `/api/chef` with `mockChef()` from `e2e/fixtures.ts`.
- `e2e/a11y.spec.ts` runs axe (WCAG 2.1 AA) on every page, in dark mode, on a chef answer and in cooking mode.
  New pages or dialogs get an entry there. Colours must pass contrast: use `bg-brand-fill text-on-brand`
  (and `bg-leaf-fill text-on-leaf`) for filled buttons, never `bg-brand text-white`.
- Import `test` and `expect` from `./fixtures`, not `@playwright/test`, so the CSP-violation check runs.

## Plan

`docs/ROADMAP.md` holds the plan, what is done, and open decisions.

## Shell on this machine

Windows. The Bash tool can fail with fork errors; use PowerShell. PowerShell 5.1 mangles double quotes in
`git commit -m`, so write commit messages to a file and use `git commit -F <file>`.
