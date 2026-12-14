<div align="center">

<img src="src/assets/brand/logomark.svg" width="88" alt="Sprig logo" />

# Sprig

**Tiny habits. Real growth.**

A beautiful, private, offline-first habit tracker with streaks, analytics, achievements, an on-device coach — and a little plant that grows with you.

[![CI](https://github.com/knshielim/HabitTracker/actions/workflows/ci.yml/badge.svg)](https://github.com/knshielim/HabitTracker/actions/workflows/ci.yml)
[![Deploy](https://github.com/knshielim/HabitTracker/actions/workflows/deploy.yml/badge.svg)](https://github.com/knshielim/HabitTracker/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2d7547.svg)](LICENSE)
![React 18](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-offline-22c55e)

**[Live demo → knshielim.github.io/HabitTracker](https://knshielim.github.io/HabitTracker/)**

<img src="docs/screenshots/overview-desktop-light.png" alt="Sprig dashboard in light mode" width="900" />

</div>

---

## 🌱 Design: Sunrise Garden

Sprig is designed to look like a cosy allotment at 7 am rather than another SaaS dashboard: cream paper, bark-brown ink, fern green, and marigold and terracotta accents. The display face is **Fraunces**, cards are cut like **leaves**, and stats sit on **seed packets** with hand-drawn doodles. The signature element is **the vine**, which underlines every page and grows a leaf as you complete today's habits. Dark mode is a **moonlit greenhouse** with its own palette, not an inverted day. On the Habits page, **Your garden** shows every habit as a plant that grows from seed to bloom with its streak. See [`docs/DESIGN_DIRECTION.md`](docs/DESIGN_DIRECTION.md), [`docs/BRAND.md`](docs/BRAND.md) and the live design system at `/#/design`.

<img src="docs/screenshots/overview-desktop-dark.png" alt="Sprig dashboard in dark mode — the moonlit greenhouse" width="900" />

## ✨ Feature tour

| | |
|---|---|
| <img src="docs/screenshots/overview-desktop-dark.png" alt="Dashboard, dark mode" /> | **Dashboard.** Live stat cards with count-up numbers, a today checklist with animated check marks, routines you can complete in one tap, weekly bars you can click to jump to a day, a monthly trend line, habit streaks, achievements, a top insight, a year heatmap and **Pip**, your companion plant. |
| <img src="docs/screenshots/habits-desktop-light.png" alt="Habits list" /> | **Habits.** Yes/No, count, duration (with a focus timer) and quit habits. Flexible schedules: daily, specific weekdays, N× per week, every N days, N× per month. List or grid view, filters, search, drag-and-drop ordering, routines and **48 one-click templates**. |
| <img src="docs/screenshots/calendar-desktop-light.png" alt="Calendar" /> | **Calendar.** Month view with completion rings, a day panel for backfilling, notes and mood, a GitHub-style year heatmap, a **Year in Pixels** view you can export as an image, and a print-friendly monthly tracker. |
| <img src="docs/screenshots/insights-desktop-dark.png" alt="Insights" /> | **Insights.** Completion over time, by habit, category, weekday and time of day. A streak leaderboard, most improved, needs attention, habit-pair and mood correlations, 21 ranked insight rules (including **Right time of day**, which notices a habit you always do in the evening but filed under morning and moves it in one tap), and a downloadable weekly report. |
| <img src="docs/screenshots/habit-detail-desktop-light.png" alt="Habit detail page" /> | **Habit detail.** A big streak flame, 7/30/90/365-day rates, a personal year heatmap, trend and weekday charts, **when you actually check it off** (🌅/☀️/🌙) and the habit it's **most often done with**, with a one-tap **Make it a routine** to stack them. |
| <img src="docs/screenshots/achievements-desktop-light.png" alt="Achievements" /> | **Achievements.** 32 badges, XP and levels with a level-up celebration, "almost there" nudges and an unlock timeline. |
| <img src="docs/screenshots/welcome-back-desktop-light.png" alt="Welcome back card on the dashboard" /> | **Welcome back.** After a few quiet days, Sprig skips the guilt: it offers to count those days as rest (so streaks survive) and suggests your steadiest habit as a tiny first win. The coach answers "I fell off, how do I restart?" the same way. |
| <img src="docs/screenshots/break-dialog-desktop-light.png" alt="Take a break dialog" /> <img src="docs/screenshots/break-calendar-desktop-light.png" alt="Calendar with planned rest days marked by palm trees" /> | **Take a break.** Travelling or unwell? Pick a weekend, a week or any range and every habit in it becomes a rest day, marked with a 🌴 on the calendar. Streaks wait for you, one tap undoes it, and you can come back early. Days done as a **tiny version** get a 🌱 in the same cells. |

**Also included:**
- 🧊 **Streak freezes.** Earn one for each 7-day streak; they're used automatically if you miss a day.
- 😴 **Rest days** that never break a streak.
- 🌴 **Take a break.** Going away or feeling unwell? Plan up to 30 days off and every habit in that stretch becomes a rest day — your streaks wait for you, and you can come back early.
- 🩹 **Rest one habit.** Sore knee or exam week? Give a single habit a few days off from its menu while the rest of your garden carries on; its streak waits and it shows a 🌴 *resting* badge.
- 🔗 **If-then plans.** Anchor a habit to something you already do ("After I pour my morning coffee…").
- 🔁 **Never miss twice.** A gentle nudge when a habit slipped yesterday, because one miss is fine — two is the start of a new pattern.
- 🔢 **Habits-left badge.** Install Sprig and its app icon shows how many habits are left today, clearing itself once you're done.
- 💾 **Backup nudge.** Everything lives in your browser, so once a month's worth of real check-ins has never been saved, the dashboard gently suggests a one-click backup (and Settings shows when you last made one).
- 👋 **Welcome back.** Away for a few days? The dashboard greets you, offers to count those days as rest so streaks survive, and suggests one easy habit to restart with.
- 🌱 **Tiny versions.** Give each habit a two-minute version for low-energy days ("Read one page"). It still counts, so a hard day never has to break a streak.
- 📓 **Journal and weekly review.** A guided three-step reflection every Sunday.
- 🏁 **Challenges.** 7, 21, 30 or 66 days, with a winding progress path.
- ⏱️ **Focus timer.** Keeps running while you navigate, shows a countdown in the tab title, and can play brown/pink/white noise.
- 💬 **Ask your coach.** An offline chat ("When do I usually skip exercise?", "How am I doing?"), with **optional** Gemini answers if you bring your own key.
- 🖼️ **Shareable progress card** (PNG / copy to clipboard).
- 📅 **Calendar export** of reminders as an `.ics` file.
- 👨‍👩‍👧 **Multiple local profiles**, so several people can share one device.
- ⌨️ **Command palette** (`Ctrl/⌘ K`), keyboard shortcuts (`?`), and **number keys 1–9** to check off today's habits straight from the Overview (hold `Shift` to see which key is which).
- 🌗 **Themes.** Light, dark or system, plus six accent colours.
- 📦 **Your data.** JSON export/import with validation and a preview step, CSV export, demo data reset, and storage schema migrations.
- 📲 **Installable PWA** that works fully offline.

### 🔒 Privacy
No account, no server, no tracking. Everything is stored in your browser's IndexedDB. The optional AI coach sends a compact stats summary (no notes unless you opt in) **directly from your browser** to Google, using a key that never leaves your device and is stripped from exports.

## 🧱 Tech stack

React 18 · TypeScript (strict) · Vite 5 · Tailwind CSS 3 + CSS-variable design tokens · Radix UI primitives (shadcn-style) · Zustand (+ immer, persist → IndexedDB via idb-keyval) · React Router (HashRouter) · react-hook-form + zod · Recharts · framer-motion · date-fns · dnd-kit · cmdk · @tanstack/react-virtual · html-to-image · canvas-confetti · vite-plugin-pwa · Vitest + Testing Library · Playwright · ESLint + Prettier · GitHub Actions.

## 🗺️ Architecture

```mermaid
flowchart LR
  UI[Feature pages & global panels] --> Hooks[useHabitActions · useToday]
  Hooks --> Store[(Zustand store)]
  Store <--> IDB[(IndexedDB)]
  UI --> Lib[Pure domain logic<br/>streaks · stats · freezes · achievements · insight engine · coach]
  Store --> Lib
  UI -. optional BYO key .-> Gemini[[Gemini API]]
```

All business logic lives in **`src/lib`** as pure, heavily unit-tested functions; streaks, XP and levels are *derived* rather than stored, so undo and import can never leave them out of sync. See **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** for the data model and algorithms.

```
src/
  app/            router, layout shell, nav, command palette, hotkeys, background effects
  components/ui/  accessible primitives (button, dialog, menu, tabs, …)
  components/     composite pieces (heatmap, hex badge, companion, insight card, …)
  features/       overview · habits · calendar · insights · coach · achievements ·
                  challenges · journal · settings · onboarding · share · focus · design
  lib/            date, schedule, streaks, stats, freeze, tuning, gamification,
                  insights engine, coach, AI providers, schemas, i18n
  store/          zustand store, migrations, storage adapter, UI state
  data/           templates, tips, demo data generator
docs/             brand, architecture, decisions, progress, screenshots, report
e2e/              Playwright smoke test
```

## 🚀 Run locally

```bash
npm ci
npm run dev          # http://localhost:5173/HabitTracker/
npm run check        # typecheck + lint + unit tests + build
npm run test:e2e     # Playwright smoke test (desktop + mobile)
npm run coverage     # coverage for src/lib and the store
npm run screenshots  # regenerate docs/screenshots (after npm run build)
```

On the first run, choose **Load demo data** to explore 90 days of realistic history, or **Start fresh**.

## 🌍 Deploy

Every push to `main` runs [`deploy.yml`](.github/workflows/deploy.yml), which builds with `base=/<repo-name>/` and publishes to GitHub Pages.

> **One-time setup:** make sure a `main` branch exists (create it from the build branch if needed), then go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.

## 🧪 Quality

- 250+ unit and component tests. Coverage of `src/lib` and the store is above 90%.
- Exhaustive tests for streaks: schedules, rest days, freezes, day rollover, periodic quotas.
- A Playwright smoke test on desktop and mobile that fails on any console error.
- WCAG 2.1 AA colour contrast (measured; see [docs/BRAND.md](docs/BRAND.md)), full keyboard navigation, `prefers-reduced-motion` respected, aria-live toasts and text summaries for charts.

## 🛣️ Roadmap

- Optional encrypted sync between devices (e.g. via a user-owned file or WebDAV)
- Web Push reminders through the service worker when the app is closed
- More AI providers behind the existing provider interface
- Translations (strings are already centralised in `src/lib/i18n/en.ts`)
- Apple Health / Google Fit import for step and sleep habits

## 🙏 Credits

Designed and built by **Shielim Keisha Nalani ([@knshielim](https://github.com/knshielim))**.
Fonts: Fraunces and Plus Jakarta Sans (OFL), self-hosted via Fontsource. Icons: Lucide. All illustrations and the Sprig logo are original SVG.

Licensed under the [MIT License](LICENSE).
