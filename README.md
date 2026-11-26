# Dastarkhwan · دسترخوان

**An AI kitchen companion.** Tell the chef what's in your fridge, in English, Urdu or Roman Urdu, and get
real recipes you can cook today, with a hands-free cooking mode, smart timers and a halal filter.

> _"Fridge mein chicken, aloo aur dahi hai"_ → recipes that use them, ranked by how many ingredients match.
> _"Chicken karahi kaise banayein?"_ → no karahi in the database, so the AI writes one, clearly labelled.

## Features

- **AI Chef (Google Gemini).** Gemini reads the request (ingredients, dish, cuisine, diet, language), the server
  finds matching recipes in [TheMealDB](https://www.themealdb.com), and Gemini replies in the user's language.
  When the database has no match, Gemini writes a recipe, which is marked as AI-generated.
- **Cooking mode.** One step at a time in large text. The screen stays awake (Wake Lock API), steps can be read
  aloud (Speech Synthesis), and you can move between steps with the keyboard or by swiping.
- **Smart timers.** Durations in any step ("simmer for 20 minutes") become one-tap timers with sound and vibration.
- **Halal filter.** On by default. It hides recipes with pork or alcohol, checking every ingredient as well as the
  category.
- **Desi collection.** South Asian and Afghan dishes collected in one place.
- **Recipe tools.** Scale servings, tick off ingredients and copy a shopping list of what you still need.
- **Saved recipes, dark mode, accessible UI.** Keyboard navigation, focus states, reduced-motion support.

## Tech

Next.js 16 (App Router, Cache Components, Partial Prerendering) · React 19 · TypeScript · Tailwind CSS 4 ·
Google Gen AI SDK (`@google/genai`, structured JSON output) · TheMealDB API

### How the AI search works

```
User message ──► Gemini: extract intent (JSON schema) ──► TheMealDB: name / ingredient / cuisine / category
                                                               │  rank by ingredient overlap, halal check
                                                               ▼
                         Gemini: friendly reply (+ a written recipe if nothing matched) ──► UI
```

Gemini does not invent the database results: they come from the API. The Gemini key stays on the server in a
route handler, and requests are rate limited. Without a key, the app falls back to keyword search.

## Run locally

```bash
npm install
cp .env.example .env.local   # add GEMINI_API_KEY (free at https://aistudio.google.com/apikey)
npm run dev
```

## Background

Dastarkhwan grew out of _Forkify_, a recipe app I built while learning JavaScript in 2023. I rebuilt it from scratch
with a new design, stack and data source, and added the AI features.

Built by [Zubair Chohan](https://zubairchohan.vercel.app).
