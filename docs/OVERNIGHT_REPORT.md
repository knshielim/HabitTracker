# Overnight report ☕

Good morning, Keisha! Here's what happened while you were asleep.

## TL;DR
- **New in run 13 (v1.11.0):** on a habit's page, **Often done with** now has a one-tap **Make it a routine** that bundles the two habits (with Undo), or links to the routine if they already share one. Design review rounds 13–14 lined up the dashboard cards at 1280px and 1600px+ (no more blank band under the charts) and kept the Achievements timeline beside the badge gallery as you scroll. A new test checks the demo’s insights hold up on any date. I also fixed three bugs. The coach answered "I'm not sure" to two of its own chips, including **Any suggestions?** on its opening screen, and it now understands everyday questions like "show my progress" or "I need motivation", plus two new ones: "What did I do yesterday?" and "Which day am I most productive?". Tapping *Undo* while the Calendar day panel was open closed the panel (and the toast covered its mood row), and on some weekdays the demo data lost its Meditate↔Journal link, which hid *Often done with* and failed an E2E test right after midnight.
- **New in run 12 (v1.10.0):** the habit page now shows **when you actually check it off** (a small 🌅/☀️/🌙 bar, with a note when that differs from the planned time) and **which habit it's most often done with**, linked, so you know what to stack it onto. The coach answers **"How am I doing?"** with a one-glance recap. I also fixed a bug: the habit page's By weekday chart highlighted the day *after* your best day on Monday-start weeks. Design review round 12 fixed cut-off challenge tiles and squeezed Settings rows at 1024px, and stopped the review-day toast covering the coach's message box. Lighthouse re-measured: **92 / 100 / 100 / 100**.
- **New in run 11 (v1.9.0):** **Right time of day**. Sprig now notices when a habit is filed under one time of day but you always check it off at another (say, Spanish set for the afternoon but done every evening), and offers a one-tap *Move to Evening* with Undo. The coach answers "What time of day do I usually read?" too. Hold **Shift** on the Overview to see which number key checks off which habit. Design review round 11 tidied Insights and the habit page at 1024px and halved the scroll on Achievements on phones. The i18n move is finished for check-in rows, routine buttons and toasts.
- **New in run 10 (v1.8.0):** **number-key check-ins**: on the Overview, press 1–9 to tick off the matching habit. There's a small hint in the card footer and a line in the `?` cheat sheet. **Pip's growth path** shows all six stages under the XP bar. A habit resting for a while now says "🌴 Resting until…" on its row, and the slipping-habit insight offers *Rest it a while*. Design review round 10 found the dashboard cramped at 1024px (progress labels cut off), so Today's Habits now gets the full row there. The day panel, share card, weekly review and all of Settings now read their copy from the i18n file, which finishes the i18n move. Lighthouse re-measured at **92 / 100 / 100 / 100**.
- **New in run 9 (v1.7.0):** **Rest one habit**. Sore knee or exam week? Pick *Rest for a while…* in a habit's menu and just that habit takes a few days off while the rest carry on; its streak waits, the list shows a 🌴 *resting* badge, and its page offers *Back early*. The coach suggests it when you mention an injury. Design review round 9 (tablet): Pip now sits in the dashboard hero from 768px up, the habit page fills its stat row, and Notes & moods reads "Felt great" with a mood summary instead of a wall of "Mood logged". Charts on the habit page now respect reduced motion. Habits page, Insights titles and the habit editor copy moved into the i18n file.
- **New in run 8 (v1.6.0):** a **habits-left badge** on the installed app's icon that counts down as you check things off and clears once the day is done. The habit editor is easier on phones (Next always in reach, fewer icons up front), the coach has a sprout face, and framer-motion's lazy chunk is 45% smaller: **Lighthouse Performance is now 93**. The coach now names the habits you still have left today. New E2E tests cover the backup nudge and the badge.
- **New in run 7 (v1.5.0):** a **backup nudge**. Because everything lives in your browser, the dashboard now suggests a one-click backup once a month's worth of real check-ins has never been saved (demo data never triggers it), and Settings shows when this device last backed up. Also design review round 7: the onboarding sun no longer covers headings on a 360px phone; Insights and Achievements hold up at 1680px.
- **New in run 6 (v1.4.0):** **Welcome back**. After a few quiet days, the dashboard greets you, offers to count those days as rest so your streaks survive, and suggests your steadiest habit as a tiny first win. The coach understands "I fell off, how do I restart?" too. Also: tiny versions in the Calendar and print tracker, a cleaner day panel and calendar header on phones, dashboard charts that load after the checklist, empty-state copy moved into the i18n file, and refreshed screenshots. A new E2E test caught (and I fixed) a covered close button on phones.
- **New in run 5 (v1.3.0):** **Tiny versions** (a two-minute version per habit that still counts on hard days, suggested on all 48 templates and understood by the coach and Pip), garden-tuned habit and mood colours, seed-note chart tooltips, Pip on the Achievements level card, garden tier chips, and an entry bundle that's 27% smaller because framer-motion now loads lazily.
- **Run 4: a full Sunrise Garden restyle**, with a cream-paper palette, Fraunces headings, leaf-shaped cards, a growing vine signature, seed-packet stats, Pip's window and a moonlit dark mode. Every feature and test still works.
- **Built "Sprig"**, a complete, local-first habit tracker (React 18 + TypeScript strict + Vite + Tailwind). It recreates the reference dashboard with live data and adds calendar, insights, an offline AI coach, achievements, challenges, a journal, settings, onboarding and a design-system page.
- **Quality:** 311 unit and component tests (92.8% coverage on `src/lib` + store), Playwright E2E and axe accessibility tests on desktop and mobile, and `npm run check` all pass. Lighthouse scores: **Performance 92 · Accessibility 100 · Best Practices 100 · SEO 100**.
- **Every [MUST], [SHOULD] and [WILD] feature from §8 is done**, plus twelve new ones: **Often done with** (with *Make it a routine*), **Right time of day**, **number-key check-ins**, **Rest one habit**, a **habits-left app badge**, a **backup nudge**, "Never miss twice", if-then plans, **Welcome back** (a guilt-free restart after a few quiet days), **Take a break** (plan holiday or sick days so streaks pause instead of breaking), **Your garden** (each habit is a plant that grows with its streak) and **Tiny versions**.
- **Live URL (after the two manual steps below):** https://knshielim.github.io/HabitTracker/
- **Run locally:** `npm ci && npm run dev`, then open http://localhost:5173/HabitTracker/ and choose **Load demo data**.

## ⚠️ What you need to do (about 2 minutes)
1. **Merge this run's branch into `main`.** `main` is the default branch. The latest work (runs 10–13) is on **`claude/determined-wright-0382ek`**, which contains everything from `…-pat5w5`, `…-ygnzyc` and `…-60hvjo`. Merge **PR #4** into `main`, then close PRs #1–#3 (everything in them is already in #4). The older `claude/determined-wright-*` branches hold nothing that isn't in #4 and can be deleted.
2. **Enable Pages** if you haven't yet: Settings → Pages → Build and deployment → Source: **GitHub Actions**. The next push to `main` (or Actions → *Deploy to GitHub Pages* → *Run workflow*) will publish the site.

All commits are authored as `knshielim <keishanalanishielim@gmail.com>`.

## The brand
- **Name: Sprig.** It scored 19/20 out of 12 candidates (see `docs/BRAND.md`). A sprig is a small shoot that grows, which fits "tiny habits, real growth".
- **Art direction: Sunrise Garden** (run 4). The first version looked like a generic SaaS dashboard (violet accent, white cards, icon-in-a-circle tiles), so I explored three directions in `docs/DESIGN_DIRECTION.md` and restyled the whole app without touching data, logic or tests. It feels like a cosy allotment at 7 am: cream paper, bark-brown ink and fern green, with marigold and terracotta accents. Dark mode is designed as a **moonlit greenhouse** with moss-black surfaces, moon-mint, firefly gold and faint stars.
- **Signature:** **the vine**, a hand-drawn stem that underlines every page title and grows a leaf for each sixth of today's habits you complete. It's backed up by **leaf-shaped cards** (two round corners, two tucked in), **seed-packet** stat tiles with original doodles, weekly bars drawn as **stems that sprout leaves**, check-ins that sprout a leaf, and **Pip** in a terracotta pot in a sunrise window at the top of the dashboard.
- **Logo:** a fern-green tile cut in the same leaf shape as the cards, with a cream check whose tip sprouts a sun-gold leaf. It reads clearly at 16 px. The favicons, PWA icons and a new garden OG image are generated from it.
- **Type:** **Fraunces** (soft serif, `SOFT` axis) for display and Plus Jakarta Sans for UI, both self-hosted.
- **Accessibility:** every token pair is measured for WCAG AA (table in BRAND.md), and the axe scan of every page in light/dark on desktop/mobile is clean. The design critique rounds are in `docs/DESIGN_REVIEW.md`.

## Features
| Area | Status |
|---|---|
| Dashboard (stat cards, today list, weekly bars → click a day, monthly line, streaks, achievements, insight banner, tip, year heatmap, companion, date navigator with backfill) | ✅ |
| Habits: 4 types, 5 schedule kinds, multi-step editor with live preview, list/grid, filters, search, drag-and-drop | ✅ |
| Habit detail (flame, 7/30/90/365 rates, heatmap, trend, weekday, averages, when you check it off, often done with, notes, pause/archive/delete with undo) | ✅ |
| Calendar month view + day panel, year heatmap, Year in Pixels (PNG export), print tracker | ✅ |
| Insights hub (5 chart types, leaderboard, improved/at risk, correlations, weekly HTML report) | ✅ |
| Offline insight engine (21 rule groups, 23+ insight types, incl. **Right time of day**) + "Ask your coach" chat; optional Gemini key | ✅ |
| Achievements (32), XP and levels, level-up animation, timeline | ✅ |
| Streak freezes, rest days, **Take a break** (multi-day), **Rest one habit**, **Welcome back**, **Tiny versions**, if-then cues, notes and mood, focus timer, 48 templates, undo everywhere, share card | ✅ |
| Challenges, weekly review, journal, routines, daily tip, sounds, print styles | ✅ |
| Companion, Year in Pixels, difficulty auto-tuning, soundscapes, multi-profile, .ics export | ✅ |
| Command palette, shortcuts, onboarding, themes and accents, JSON/CSV export, validated import with preview, schema migrations, error boundaries, 404, PWA | ✅ |
| Habits-left badge on the installed app icon (Badging API, toggle in Settings) | ✅ |
| Reminders | 🟡 Browser notifications work only while the app is open or installed; true push would need a server (not allowed by the brief) |
| i18n | ✅ Shell, nav, pages, dashboard, habits, editor, calendar day panel, share card, weekly review and Settings copy live in `src/lib/i18n/en.ts` (check-in rows, routine buttons and action toasts moved in run 11) |

## Key decisions (full log in `docs/DECISIONS.md`)
- Pinned stable major versions (React 18, Vite 5, Tailwind 3, Zod 3) rather than the newest majors, to keep the overnight build low-risk.
- XP, levels and streaks are **derived** from data rather than stored, so undo and import can never desync them.
- Rest days and freezes are neutral: they protect a streak but don't inflate it.
- To move faster, I built a shared foundation (tokens, UI kit, store, domain logic) and then had four parallel sub-agents build the page groups. Every result was type-checked, linted, tested and visually reviewed before I committed it.
- Blockers: none serious (see `docs/BLOCKERS.md`). Playwright, sharp and Lighthouse all worked.

## Ideas for next steps
- Web Push reminders via the service worker, plus optional encrypted sync.
- More AI providers behind the existing `AIProvider` interface.
- Add a second language: almost all copy is already in `src/lib/i18n/en.ts`.
- Rich home-screen widgets in the PWA manifest (install shortcuts are done).

## How to present it in an interview
> "Sprig is a local-first habit tracker I designed and built end to end. The core is a pure, heavily tested domain layer. The streak engine handles weekday schedules, N-times-per-week quotas, rest days, streak freezes and a configurable day-rollover hour for night owls. On top of that sits an offline insight engine that uses simple statistics such as phi-coefficient habit pairs and mood correlation to produce ranked, actionable insights, plus an intent-based coach you can chat with. Optionally, it can call Gemini with your own key, sending only a privacy-preserving summary. The UI is an accessible design system on Radix primitives with light/dark themes, and it scores 100 on Lighthouse accessibility with zero axe violations. It's an installable PWA with versioned storage migrations, zod-validated import/export and CI/CD to GitHub Pages."

## Stats
- **Commits:** the history on `main` has 69 commits after the earlier runs' branches were consolidated. Runs 10 and 11 added about 45 more, run 12 about 15 and run 13 about 12 (119 on this branch in total). All are Conventional Commits authored as knshielim.
- **Tests:** 311 unit/component tests (Vitest + Testing Library), plus 9 Playwright spec files on 2 devices: 33 runs, 1 skipped on mobile by design. They cover smoke, axe in light and dark, no horizontal overflow, welcome back, backup nudge, app badge, rest one habit, number keys, and (new in run 12) the time-of-day split, "often done with", and the coach recap with toasts kept off its input; run 13 added *Make it a routine* with Undo and toasts clear of the Calendar day panel.
- **Coverage (src/lib + store):** 92.8% statements, 89.3% branches
- **Lighthouse (production build, run 13):** Performance 91 (91–93 between runs) · Accessibility 100 · Best Practices 100 · SEO 100
