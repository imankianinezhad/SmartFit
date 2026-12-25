# SmartFit Nutrition – Personal Diet & Fitness Planner

**اسمارت‌فیت نوتریشن – برنامه‌ریز شخصی رژیم غذایی و تناسب اندام**

A bilingual (English / Persian with full right-to-left layout) nutrition and fitness web app that combines nutrition science, Iranian food culture, Canadian grocery availability, practical meal planning and sports-supplement management.

Developer: **Iman Kiani** – [imankiani.com](https://imankiani.com)

> SmartFit is an educational tool. It does not diagnose, treat or prescribe. Always confirm targets and supplements with a physician, pharmacist or registered dietitian – especially with a medical condition, during pregnancy or breastfeeding, or under 18.

---

## Contents

1. [Project overview](#1-project-overview)
2. [Features](#2-features)
3. [Technology stack](#3-technology-stack)
4. [Installation](#4-installation)
5. [Environment variables](#5-environment-variables)
6. [Database setup](#6-database-setup)
7. [Running locally](#7-running-locally)
8. [Building for production](#8-building-for-production)
9. [Deployment (Vercel / Netlify)](#9-deployment)
10. [Future improvements](#10-future-improvements)

Also: [Nutrition methodology](#nutrition-methodology) · [Testing](#testing) · [Security & privacy](#security--privacy) · [Project structure](#project-structure) · [Known limitations](#known-limitations)

---

## Combined site: workout + nutrition

`npm run build` creates one static site in `dist/`: the workout app (`workout/index.html`) on the front page and SmartFit under `/nutrition/`. Both use the same Supabase project and the same sign-in. Run `supabase/setup.sql` once in the Supabase SQL Editor; it is safe to repeat. `npm run build:local` still builds the original standalone SmartFit, and the Playwright tests use that build.

## 1. Project overview

SmartFit builds personalised calorie, protein, carbohydrate, fat, fibre and water targets from a detailed profile, then helps you hit them with a food log, an Iranian + international recipe library, a smart recipe finder, daily and 7/14/30-day meal plans with grocery lists, a supplement planner, micronutrient analysis, workout nutrition and progress tracking. Every screen, notification, chart label, recipe and report is available in English and Persian.

It runs **entirely in the browser with no server and no paid service** (local mode). Optionally, connect a free Supabase project for accounts and multi-device sync protected by Row Level Security.

A demo account with three weeks of realistic data is one click away on the sign-in screen (`demo@smartfit.local` / `demo1234`, created locally in your browser).

## 2. Features

| Area | What it does |
|---|---|
| **Bilingual UI** | English default and Persian (Farsi) with full RTL layout, Vazirmatn font, Persian digits and the Solar Hijri calendar for dates. Language and theme are remembered. Every key is type-checked so no string can be missing in Persian. |
| **Design** | Responsive (mobile bottom navigation + drawer, desktop sidebar), light/dark/system theme, accessible labels, keyboard-friendly modals, reduced-motion support. |
| **Profile** | Age, sex, height, weight, target weight, 5 activity levels, exercise and resistance-training frequency, workout type/duration/time, 5 goals, diet preferences, allergies, intolerances, optional medical conditions, meal schedule & times, cooking equipment, water target. Validated with zod. |
| **Calculator** | Mifflin-St Jeor BMR, TDEE, goal-adjusted calories, protein / carbs / fat / fibre / water, all with explained assumptions. Users can override any target; mismatched custom macros are flagged. Safety rules for pregnancy, breastfeeding, under-18s, underweight, eating-disorder history, kidney disease, diabetes and seniors. |
| **Protein calculator** | Goal-specific g/kg range, daily target, per-meal amount, consumed vs remaining today, breakfast/lunch/dinner/snack distribution, reference weight for BMI ≥ 30. |
| **Food log** | Search foods and recipes in English or Persian, add with quantity and unit, edit and delete, instant recalculation, water tracking, “log today’s plan”, “copy yesterday”, daily report export. |
| **Food database** | 104 foods per 100 g with 22 nutrients (CNF/USDA, rounded), Iranian ingredients (kashk, dried limes, barberries, fenugreek, pomegranate molasses, sangak/barbari/lavash…), Canadian store notes (Walmart, Costco, Loblaws, No Frills, Real Canadian Superstore, Metro, Sobeys, FreshCo), substitutes with nutrition impact, custom foods. |
| **Household units** | g, kg, ml, tablespoon, teaspoon, cup, bowl, piale, kafgir, ladle, slice, piece, serving, scoop – always marked approximate (≈) with the gram weight shown. |
| **Recipes** | 55 recipes: Ghormeh Sabzi, Gheimeh, Fesenjan, Zereshk Polo, Baghali Polo, Adas Polo, Loobia Polo, Tahchin, Joojeh Kabab, Koobideh, Abgoosht, Ash Reshteh, Mirza Ghasemi, Kookoo Sabzi, Dolmeh, Sabzi Polo ba Mahi, Kashk-e Bademjan and more, plus Mediterranean, Italian, Asian, American, Mexican and Middle Eastern dishes. English + Persian names, prep/cook time, difficulty, ingredients, steps, full nutrition, suggested portion. Favourites, adjustable servings, ingredient replacement with recalculated nutrition, add to log or plan, PDF/print/share. |
| **Smart recipe finder** | Ingredients you have / avoid, goal, max kcal, min protein, max time, meal type, cuisine, diet/allergy/equipment filters; ranked by ingredient coverage and goal fit, showing what you’d still need. |
| **Daily planner** | Up to 8 meal slots (breakfast, morning snack, lunch, afternoon snack, pre-workout, post-workout, dinner, evening snack). Pre/post-workout meals appear only on training days when your schedule leaves room. Portions are scaled to the day’s targets; each meal shows its % of daily calories. Replace a meal, add/remove items, rebalance. |
| **Weekly/monthly plans** | 7, 14 or 30 days; variety rules (no repeats in a row, cuisine balance), training vs rest days with ±5% calories, regenerate a day, manual edits, multiple saved plans, active plan, planned-vs-actual comparison. |
| **Grocery list** | Raw-ingredient quantities by category (all days or per week), check-off with progress, supplement reminders, export/share. |
| **Supplements** | Library of 13 supplements (creatine incl. loading, whey concentrate/isolate/hydrolysate, vitamin D, B12, omega-3, magnesium, calcium, zinc, electrolytes, multivitamin, iron) with evidence grade, purpose, timing, interactions, Canadian availability and NPN note. Personal schedule (brand, dose, times, daily/training/rest days), in-app reminders, daily check-off, 14-day history and adherence. Whey and creatine guides. Never prescribes. |
| **Vitamins & minerals** | 17 micronutrients from your log vs Health Canada DRIs by age, sex, pregnancy and lactation; low/borderline/adequate/above-UL status, supplement contribution, food sources first, UL warnings (supplement-only ULs handled correctly), sodium CDRR, clear uncertainty notes. |
| **Workouts** | Log type, duration, intensity, muscles, performance notes; pre/post-workout and hydration guidance from your weight and session; training vs rest day targets and actual intake comparison chart. |
| **Progress** | Weight, waist, hips, chest, arm, thigh, body fat, notes; weight & waist trend chart; goal progress; weekly and monthly reports covering intake, protein adherence, workouts and measurements – not weight alone. |
| **Dashboard** | Calorie ring, macro bars, water, supplements today, today’s meal schedule, weight trend, workouts this week, safety notices. |
| **Export & sharing** | PDF (rasterised so Persian shapes correctly), print (native text, print stylesheet), native share sheet (PDF file where supported), and opt-in read-only share links – for meal plans, recipes, grocery lists, nutrition, supplement and progress reports in either language. |
| **Data control** | Export/import JSON backup, load sample data, delete account and all data. |

## 3. Technology stack

- **React 19 + TypeScript (strict)**, built with **Vite**
- **Tailwind CSS v4** with a small shadcn-style component set (`src/components/ui.tsx`) and **lucide-react** icons
- **Recharts** for charts, **jsPDF + html2canvas-pro** for PDF export
- **zod** for input validation, **react-router** (hash routing – works on any static host)
- **Supabase** (Postgres + Auth + RLS) – optional, lazy-loaded only when configured
- **Vitest** (unit tests) and **Playwright** (end-to-end tests)
- Fonts self-hosted via **@fontsource** (Vazirmatn, Inter) – no external CDNs or image hosts

## 4. Installation

Requirements: **Node.js 20.19+ or 22+** and npm.

```bash
git clone <your-repo-url> smartfit
cd smartfit
npm install
```

## 5. Environment variables

Copy `.env.example` to `.env.local` (git-ignored) and fill in only what you need.

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | no | Your Supabase project URL. |
| `VITE_SUPABASE_ANON_KEY` | no | The project’s public **anon** key (browser-safe; data is protected by RLS). |
| `VITE_BACKEND` | no | `local` or `supabase` to force a backend. |

With no variables set the app runs in **local mode**. **Never** put the Supabase `service_role` key in any `VITE_` variable – everything prefixed `VITE_` is bundled into public JavaScript. No secrets are hard-coded anywhere in this repository.

## 6. Database setup

### Local mode (default – nothing to set up)

Accounts are stored in `localStorage` with salted PBKDF2-SHA256 password hashes (150,000 iterations); each user’s data is stored under its own key. Data stays on the device. Use **Settings → Export backup** to move data between browsers.

### Supabase (optional, free tier)

1. Create a project at [supabase.com](https://supabase.com).
2. Run the schema: open **SQL Editor** and paste `supabase/migrations/0001_init.sql`, or with the Supabase CLI:
   ```bash
   supabase link --project-ref <your-ref>
   supabase db push
   ```
3. (Optional) load reference data (foods, recipes, supplements) – the app already ships this data, the tables are for reporting or future server features:
   ```bash
   npm run seed:sql        # regenerates supabase/seed.sql from src/data/*.ts
   psql "$DATABASE_URL" -f supabase/seed.sql   # or paste into the SQL editor
   ```
4. Put the project URL and anon key in `.env.local` and restart the dev server.
5. In **Authentication → URL configuration**, add your local and deployed URLs. If email confirmation is on, users are asked to confirm before signing in.

**Schema summary.** `profiles` (one row per user: profile, settings, favourites, active plan) and eight per-user tables – `food_log_entries`, `water_logs`, `meal_plans`, `supplement_schedules`, `supplement_logs`, `workouts`, `progress_entries`, `custom_foods` – each keyed by `(user_id, id)` with a `jsonb` payload and size limits. **Every table has RLS** allowing `select/insert/update/delete` only where `user_id = auth.uid()`. `shared_links` can only be inserted when the owner’s `allowShareLinks` setting is on; anonymous visitors cannot read the table and can only fetch one non-expired link by its exact 192-bit token through the `get_shared_link()` security-definer function. Reference tables (`foods`, `recipes`, `supplements`) are public read-only. These policies were verified against Postgres: a second user cannot read or insert another user’s rows, sharing without opt-in is rejected, and anonymous table reads are denied.

## 7. Running locally

```bash
npm run dev          # http://localhost:5173
```

Click **Try the demo account** to explore with sample data, or create your own account.

Other scripts:

```bash
npm run typecheck    # TypeScript (strict)
npm run lint         # oxlint
npm test             # Vitest unit tests
npm run test:e2e     # Playwright end-to-end (builds are served with vite preview)
npm run seed:sql     # regenerate supabase/seed.sql
```

## 8. Building for production

```bash
npm run build        # type-checks, then outputs static files to dist/
npm run preview      # serve dist/ at http://localhost:4173
```

The output is a static site (HTML/CSS/JS/fonts). Charts, PDF and Supabase code are split into separate chunks and only load when needed.

## 9. Deployment

Because the app uses hash routing, any static host works without rewrite rules.

**Vercel**
1. Push the repository to GitHub and import it in Vercel.
2. Framework preset: *Vite* (build `npm run build`, output `dist` – also set in `vercel.json`).
3. Optionally add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under *Environment Variables*.

**Netlify**
1. *Add new site → Import from Git*.
2. Build command and publish directory are read from `netlify.toml` (`npm run build`, `dist`).
3. Optionally add the Supabase variables under *Site configuration → Environment variables*.

Both configs add basic security headers (`nosniff`, `no-referrer`, `DENY` framing). Remember to add the deployed URL to Supabase’s allowed redirect URLs if you use Supabase.

## 10. Future improvements

- Background push reminders (service worker + Web Push) so supplement reminders work when the app is closed
- Installable PWA with offline caching
- Barcode scanning and an import from Health Canada’s Canadian Nutrient File API for packaged foods
- Real photos for recipes (currently illustrated cards, to avoid third-party image hosting)
- Revocable share links in local mode (needs a server)
- Lab-value tracking (vitamin D, ferritin, B12) to pair with the micronutrient estimates
- More Persian regional dishes and user-submitted recipes
- Integration with wearables (steps, heart rate) to refine activity estimates

---

## Nutrition methodology

| Item | Method |
|---|---|
| BMR | Mifflin-St Jeor: 10·kg + 6.25·cm − 5·age + 5 (male) / − 161 (female) |
| TDEE | BMR × 1.2 / 1.375 / 1.55 / 1.725 / 1.9 |
| Goal | Weight loss −20%, fat loss −15%, muscle gain +10%, maintenance/healthy 0%; deficit capped at 1,000 kcal/day; floors 1,200 (female) / 1,500 (male) kcal |
| Safety | No deficit for pregnancy, breastfeeding (+330 kcal), under-18s, BMI < 18.5 or eating-disorder history; kidney disease limits protein to 0.6–0.8 g/kg; senior protein ≥ 1.0 g/kg |
| Training days | +5% on training days, matching reduction on rest days so the weekly average equals the target |
| Protein | g/kg by goal (e.g. fat loss 1.6–2.2, muscle gain 1.6–2.2, weight loss 1.2–1.6 or 1.6–2.0 with resistance training, healthy 0.8–1.2) positioned by resistance-training frequency; reference weight (BMI 25 or target, whichever is higher) when BMI ≥ 30; 0.4–0.55 g/kg per meal |
| Fat / carbs | Fat 25–30% of energy (≥ 0.6 g/kg); carbohydrate = remaining energy |
| Fibre | 14 g per 1,000 kcal |
| Water | ≈ 35 ml/kg + exercise allowance (bounded 1.5–5 L), user override |
| Micronutrients | Health Canada / IOM DRIs by life stage incl. 2011 vitamin D & calcium and 2019 sodium & potassium; < 67% = likely low, 67–99% = borderline; ULs for magnesium, folate, niacin and vitamin E apply to supplements only |
| Sources | Canadian Nutrient File, USDA FoodData Central, Health Canada DRI tables, NIH ODS fact sheets, ISSN position stands (protein, creatine, nutrient timing), ACSM hydration guidance, Compendium of Physical Activities (METs) |

All values are rounded estimates; household measures are approximate and labelled with ≈.

## Testing

- **Unit tests (Vitest, 46 tests)** – `src/__tests__/`: BMR/TDEE/macro maths, safety rules, overrides, training/rest balancing, protein distribution, unit conversions and serving sizes, recipe totals, substitutions, diet/allergy filtering, Persian search normalisation, 7/14/30-day plan generation (calorie and protein accuracy, variety, diet compliance, workout slots, replace/regenerate), grocery lists, DRIs and micronutrient status, i18n completeness (every key, matching placeholders, bilingual content), password hashing, account isolation, share-link encoding, demo data.
- **End-to-end tests (Playwright)** – `e2e/`: every page in English and Persian on desktop and mobile (no console errors, correct `dir`, no horizontal overflow), sign-up validation and onboarding, food logging and instant recalculation, daily and 7-day plans with replace/regenerate, grocery check-off, PDF download, recipe servings and substitution, language switching, opt-in share links opened in a fresh browser, supplement/workout/progress forms.

```bash
npx playwright install chromium   # once, or set PW_CHROME=/path/to/chrome
npm run build:local && npm run test:e2e
```

## Security & privacy

- No API keys or secrets in the code; `.env*` files are git-ignored (except `.env.example`).
- Supabase mode: Row Level Security on every table; share links are opt-in, expire after 30 days, use 192-bit random tokens and are revoked when sharing is turned off.
- Local mode: salted PBKDF2 password hashes with constant-time comparison; data never leaves the device. Share links in local mode embed a compressed snapshot after `#` (fragments are never sent to servers) – anyone with the link can read it and it cannot be revoked; the Settings page explains this before you enable sharing.
- Medical conditions are optional and only used for safety adjustments.
- No analytics, trackers, external fonts or image CDNs.

## Project structure

```
src/
  backend/        local + Supabase backends, crypto, defaults/migration
  components/     UI kit, layout, charts helpers, export/PDF, reports
  data/           foods, recipes, supplements, DRIs (bilingual)
  engine/         nutrition, foods/units, planner, micronutrients (pure functions)
  hooks/          reminders
  i18n/           en.ts, fa.ts, provider (numbers, dates, direction)
  pages/          one file per screen
  store/          app store (debounced persistence), demo data
  __tests__/      unit tests
e2e/              Playwright tests
supabase/         migrations/0001_init.sql, seed.sql
scripts/          generate-seed.mjs
```

## Known limitations

- Reminders work only while the app is open in a browser tab (no background push yet).
- Nutrient values are rounded database averages; regional products (kashk, dried limes, barberries, pomegranate molasses) are estimates and vary by brand.
- Local-mode data is tied to one browser profile; clearing site data deletes it (export backups regularly).
- Local-mode share links cannot be revoked; use Supabase for revocable links.
- PDFs are image-based (for correct Persian shaping), so their text is not selectable; use Print → “Save as PDF” for selectable text.
- Charts keep Latin digits on their axes in Persian mode.
- The app gives general education only and is not a substitute for professional care.

## License

No license has been chosen yet – all rights reserved by the author until one is added.
