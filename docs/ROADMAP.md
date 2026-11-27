# Dastarkhwan roadmap

All work is test-driven (see `CLAUDE.md`).

## Done

| Phase | What | Where |
|---|---|---|
| 0 | Vitest + Testing Library, CI | `vitest.config.mts`, `.github/workflows/ci.yml` |
| 1 | Tests for the existing app | `src/**/*.test.ts(x)` |
| 2 | Test-first fixes: timer labels, "0.5" quantities, vague-request ranking | `src/lib/timer.ts`, `measure.ts`, `chef.ts` |
| 3 | Playwright E2E on desktop and mobile, axe accessibility checks | `e2e/` |
| 3 | Security: CSP and security headers, prompt-injection guard, `npm audit`, gitleaks, Dependabot | `src/lib/security-headers.ts`, `chef.ts`, CI |
| 3 | Fixes found by the new tests: colour contrast (light and dark), unnamed nav links on phones, `X-Powered-By` header | `globals.css`, `site-header.tsx`, `next.config.ts` |

## Known gaps (found while building the tests)

1. **AI recipe links only work on one device.** AI recipes live in the browser's localStorage
   (`aiRecipeStore`), so the Share button on an AI recipe gives others a link to "This AI recipe isn't on this
   device".
2. **The rate limit is per server instance.** `/api/chef` keeps request counts in memory. On Vercel, requests
   spread over many short-lived instances, so the 20-per-10-minutes limit is weak protection for the Gemini quota.
3. **Saved recipes stay on one device** (localStorage). Fine without accounts.
4. **TheMealDB has no Pakistani recipes**, so "desi" means Indian, Bangladeshi and Afghan dishes plus AI-written
   ones.

## Next: a small database (decision needed)

Gaps 1 and 2 need storage on the server; gap 4 and the feedback loop below benefit from it.

**Recommendation:** one free Postgres database (Neon, connected through the Vercel Marketplace, so the
connection string arrives as an environment variable). Tables:

- `ai_recipes`: Gemini-written recipes by slug, so AI recipe links work for anyone.
- `rate_limits`: request counts per IP and window, shared by all instances.
- `feedback`: anonymous events (see below).
- later `recipes`: Dastarkhwan's own reviewed desi recipes.

At ~100 chats a day this stays far inside free limits. A Redis store (Upstash) would fit rate limiting
slightly better, but one database is simpler to run and test.

TDD approach: a `RecipeStore` / `RateLimiter` interface with an in-memory version used in unit tests, and the
Postgres version tested against a throwaway database in CI.

## Later: a learning loop (instead of training a model)

Fine-tuning a model is not worth it here: too little data, real cost, and Gemini already cooks well. The
weak spots are ranking, Urdu vocabulary and missing desi recipes, and those can learn from usage:

1. **Collect signals** (anonymous, no personal data): 👍/👎 on chef answers, which recipe card was opened,
   saved, or cooked to the last step, and searches that found nothing.
2. **Ranking learns popularity:** recipes that people open, save and finish for a kind of request get a small,
   capped boost in `findRecipes`.
3. **Vocabulary grows:** a weekly report of failed searches ("bhindi gosht", "shami kabab") shows which Roman
   Urdu words and dishes to add to `URDU_WORDS` / `DISH_WORDS`.
4. **Desi recipes grow:** AI recipes with good feedback are reviewed by a person and promoted to the `recipes`
   table, so the database fills with real Pakistani dishes over time.
5. **Evals keep it honest:** real queries with their expected top results become a "golden set" test
   (`chef.eval.test.ts`). Every ranking change must keep or improve the score, so learning never silently
   makes results worse.

Privacy: no accounts, no IPs stored with feedback, query text kept only in aggregate counts, and a one-line
note in the footer.

## Other polish ideas

- Search page: show the number of results and keep the scroll position when going back.
- AI recipe page: a "Regenerate" button and a "Report a problem" link.
- Offline support for saved recipes (service worker), useful in a kitchen with weak signal.
