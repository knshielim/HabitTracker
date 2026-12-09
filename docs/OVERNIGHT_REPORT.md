# Overnight report ☕

Good morning, Keisha! Here's what happened while you were asleep.

## TL;DR
- **Built "Sprig"**, a complete, local-first habit tracker (React 18 + TypeScript strict + Vite + Tailwind). It recreates the reference dashboard with live data and adds calendar, insights, an offline AI coach, achievements, challenges, a journal, settings, onboarding and a design-system page.
- **Quality:** 193 unit and component tests (91% coverage on `src/lib` + store), Playwright E2E and axe accessibility tests on desktop and mobile, and `npm run check` all pass. Lighthouse scores: **Performance 91 · Accessibility 100 · Best Practices 100 · SEO 100**.
- **Every [MUST], [SHOULD] and [WILD] feature from §8 is done**, plus three new ones: "Never miss twice", if-then plans and **Take a break** (plan holiday/sick days so streaks pause instead of breaking).
- **Live URL (after the two manual steps below):** https://knshielim.github.io/HabitTracker/
- **Run locally:** `npm ci && npm run dev`, then open http://localhost:5173/HabitTracker/ and choose **Load demo data**.

## ⚠️ What you need to do (about 2 minutes)
1. **Create `main` from the newest branch.** The work happened over several scheduled runs, and each run could only push to its own session branch. Each branch builds on the one before, so **`claude/determined-wright-y406kk` contains everything** (the older `…-q9dsn1` and `…-wltwd6` branches are strict ancestors and can be deleted afterwards). Pick one:
   - **On GitHub:** Branches → New branch → name it `main`, source `claude/determined-wright-y406kk`. Then Settings → General → Default branch → `main`.
   - **Locally:** `git fetch origin && git push origin origin/claude/determined-wright-y406kk:refs/heads/main`, then switch the default branch as above.
2. **Enable Pages:** Settings → Pages → Build and deployment → Source: **GitHub Actions**. The next push to `main` (or Actions → *Deploy to GitHub Pages* → *Run workflow*) will publish the site.

All 70+ commits are authored as `knshielim <keishanalanishielim@gmail.com>`.

## The brand
- **Name: Sprig.** It scored 19/20 out of 12 candidates (see `docs/BRAND.md`). A sprig is a small shoot that grows, which fits "tiny habits, real growth".
- **Logo:** a violet rounded square with a white check mark whose tip sprouts a green leaf, meaning completion that grows. It's an original SVG and reads clearly at 16 px. The favicons, PWA icons (including maskable) and the OG image are all generated from it.
- **Palette:** Iris violet `#5B4BEA` as primary, leaf green for success and warm orange for streak flames. There are full light and dark themes and 6 user-selectable accents, and every text/background pair is measured for WCAG AA.
- **Type:** Bricolage Grotesque for display and Plus Jakarta Sans for UI, both self-hosted.
- **Signature:** **Pip**, an SVG plant on the dashboard. It grows through 6 stages as you level up and droops (but never dies) when you're away. You can rename it.

## Features
| Area | Status |
|---|---|
| Dashboard (stat cards, today list, weekly bars → click a day, monthly line, streaks, achievements, insight banner, tip, year heatmap, companion, date navigator with backfill) | ✅ |
| Habits: 4 types, 5 schedule kinds, multi-step editor with live preview, list/grid, filters, search, drag-and-drop | ✅ |
| Habit detail (flame, 7/30/90/365 rates, heatmap, trend, weekday, averages, notes, pause/archive/delete with undo) | ✅ |
| Calendar month view + day panel, year heatmap, Year in Pixels (PNG export), print tracker | ✅ |
| Insights hub (5 chart types, leaderboard, improved/at risk, correlations, weekly HTML report) | ✅ |
| Offline insight engine (19 rules) + "Ask your coach" chat; optional Gemini key | ✅ |
| Achievements (32), XP and levels, level-up animation, timeline | ✅ |
| Streak freezes, rest days, **Take a break** (multi-day), if-then cues, notes and mood, focus timer, 48 templates, undo everywhere, share card | ✅ |
| Challenges, weekly review, journal, routines, daily tip, sounds, print styles | ✅ |
| Companion, Year in Pixels, difficulty auto-tuning, soundscapes, multi-profile, .ics export | ✅ |
| Command palette, shortcuts, onboarding, themes and accents, JSON/CSV export, validated import with preview, schema migrations, error boundaries, 404, PWA | ✅ |
| Reminders | 🟡 Browser notifications work only while the app is open or installed; true push would need a server (not allowed by the brief) |
| i18n | 🟡 Shell, nav and core strings live in `src/lib/i18n/en.ts`; some page-level copy is still inline |

## Key decisions (full log in `docs/DECISIONS.md`)
- Pinned stable major versions (React 18, Vite 5, Tailwind 3, Zod 3) rather than the newest majors, to keep the overnight build low-risk.
- XP, levels and streaks are **derived** from data rather than stored, so undo and import can never desync them.
- Rest days and freezes are neutral: they protect a streak but don't inflate it.
- To move faster, I built a shared foundation (tokens, UI kit, store, domain logic) and then had four parallel sub-agents build the page groups. Every result was type-checked, linted, tested and visually reviewed before I committed it.
- Blockers: none serious (see `docs/BLOCKERS.md`). Playwright, sharp and Lighthouse all worked.

## Ideas for next steps
- Web Push reminders via the service worker, plus optional encrypted sync.
- More AI providers behind the existing `AIProvider` interface.
- Move the remaining page copy into the i18n file, then add a second language.
- Rich home-screen widgets in the PWA manifest (install shortcuts are done).

## How to present it in an interview
> "Sprig is a local-first habit tracker I designed and built end to end. The core is a pure, heavily tested domain layer. The streak engine handles weekday schedules, N-times-per-week quotas, rest days, streak freezes and a configurable day-rollover hour for night owls. On top of that sits an offline insight engine that uses simple statistics such as phi-coefficient habit pairs and mood correlation to produce ranked, actionable insights, plus an intent-based coach you can chat with. Optionally, it can call Gemini with your own key, sending only a privacy-preserving summary. The UI is an accessible design system on Radix primitives with light/dark themes, and it scores 100 on Lighthouse accessibility with zero axe violations. It's an installable PWA with versioned storage migrations, zod-validated import/export and CI/CD to GitHub Pages."

## Stats
- **Commits:** 70+ (Conventional Commits)
- **Tests:** 193 unit/component (Vitest + Testing Library) + 4 Playwright specs × 2 devices (smoke, axe light/dark, no-horizontal-overflow)
- **Coverage (src/lib + store):** 91.5% statements/lines
- **Lighthouse (production build, mobile simulation):** Performance 91 · Accessibility 100 · Best Practices 100 · SEO 100
- **Source:** ~16.5k lines of TypeScript/TSX
