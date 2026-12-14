# Progress — overnight build

Branch: `claude/determined-wright-0382ek` (run 13), fast-forwarded from run 12's `claude/determined-wright-pat5w5`; `main` exists and is the default branch. Status legend: [x] done · [~] partial · [ ] todo

## Phases
- [x] P0 Recon & setup — empty repo; Vite + React 18 + TS strict, Tailwind, ESLint/Prettier, Vitest, .gitignore
- [x] P1 Brand & design system — name "Sprig", logo, icons, tokens, themes, fonts, UI kit, `/#/design`
- [x] P2 App shell — sidebar, mobile drawer + bottom tabs, routing (HashRouter), command palette, hotkeys, toasts, onboarding, storage with schema versioning
- [x] P3 Core data model & logic — types, zod schemas, store, streaks/stats/freeze/tuning, demo data (~90 days)
- [x] P4 Dashboard — faithful to reference + live data, clickable charts, count-ups, tip, heatmap, companion
- [x] P5 Feature pages — habits, detail, calendar, insights, achievements, challenges, journal, settings
- [x] P6 Analytics & insights — 18-rule engine, coach, weekly report
- [x] P7 Extended features — see below
- [x] P8 PWA, import/export, a11y, performance — PWA via vite-plugin-pwa, zod-validated import with preview, lazy routes
- [x] P9 Tests & visual QA — 290+ unit/component tests, 93% coverage on lib+store, Playwright smoke (desktop+mobile), screenshots reviewed
- [x] P10 Docs & deploy — README, ARCHITECTURE, BRAND, CI + Pages workflows
- [x] P11 Polish loop — 32 passes done (see log); continue with 'Next up'
- [x] §2b Restyle: Sunrise Garden direction (DESIGN_DIRECTION.md), tokens, Fraunces, leaf cards, vine signature, seed packets, garden hero, logo, OG image, design review rounds 1–2 (DESIGN_REVIEW.md)

## §8 features
MUST
- [x] Streak freeze tokens (earn per 7-day streak, auto-apply, max 3) + rest days
- [x] Notes & mood per check-in
- [x] Focus timer (ring, pause, auto-log, persists across navigation, tab-title countdown)
- [x] Templates library (48)
- [x] Undo for check-offs and deletes
- [x] Shareable progress card (PNG / copy)

SHOULD
- [x] Challenges 7/21/30/66 with progress path & celebration
- [x] Weekly review ritual → journal
- [x] Journal page with search
- [x] Routines with one-tap complete
- [x] Daily quote / tip
- [x] Web Audio check-off sound (toggleable)
- [x] Print-friendly monthly tracker

WILD
- [x] Growing companion (Pip) that wilts but never dies, renameable
- [x] Year in pixels (mood/completion), exportable
- [x] Difficulty auto-tuning suggestions
- [x] Focus soundscapes (brown/pink/white noise)
- [x] Local multi-profile support
- [x] Calendar export (.ics)

## Polish loop log
- Pass 32 (run 13): coach answers *yesterday* and *best day* (new intents, help text, unit tests, demo-sweep questions; 311 tests); E2E taps each opening coach chip (verified it fails with the old pattern).
- Pass 31 (run 13): coach phrasing sweep: 40 natural questions, 27 fell to *unknown*; mapped the common ones onto existing answers (progress/consistency → recap, bad at/weak spots → worst habit, motivation/at risk → nudges, my week → this week), with test cases (308 tests).
- Pass 30 (run 13): demo sweep for coach answers found the coach misreading two of its own chips (*Any suggestions?*, *Which achievements are close?*); fixed the plural patterns and added a test that feeds every offered chip back to the coach (299 tests).
- Pass 29 (run 13): design review round 14 (Achievements timeline sticky at xl; Insights at 1280px, Settings and Challenges at 360px dark checked) and a 14-date demo sweep test for the tour's insight rules (297 tests).
- Pass 28 (run 13): design review round 13 (Overview card rows line up at 1280px and 1680px, footer no longer wraps, Journal/editor/Calendar at 1024px fine); screenshots refreshed; v1.11.0; docs and report updated. Full check (296 tests, coverage 92.8%) and E2E (33 runs) green.
- Pass 27 (run 13): **Make it a routine** from *Often done with* (`sharedRoutine`/`pairRoutineDraft` in `pairs.ts`, Undo, link when already bundled; unit + E2E); toasts step aside for every right-side sheet and a toast tap no longer closes the dialog under it (E2E on the Calendar day panel); demo Meditate↔Journal coupling so the pair holds on every weekday (found when the E2E failed after midnight; unit test sweeps 14 dates).
- Pass 26 (run 12): new feature **Often done with** (`src/lib/insights/pairs.ts`, shared with the habit-pair rule; link to the partner habit; unit + E2E tests); coach **"How am I doing?"** recap; Lighthouse 92/100/100/100; screenshots refreshed; v1.10.0. Full check (293 tests, coverage 93.0%) and E2E green.
- Pass 25 (run 12): **When you check it off** on the habit page (🌅/☀️/🌙 split from `slotCounts`, unit + E2E tests); fixed the By weekday best-day highlight landing a day late; design review round 12 (Challenges tiles and Settings data rows at 1024px; toasts no longer cover the coach input, with an E2E overlap guard); axe caught a 0% label at opacity-50, fixed.
- Pass 24 (run 11): design review round 11 (Insights + Habit detail at 1024px, Achievements at 360px: short weekday, stacked time-of-day ticks, wide Connections, paired stat cards, two-column badges); screenshots refreshed; v1.9.0. Full check (278 tests, coverage 92.9%) and E2E (23 runs) green.
- Pass 23 (run 11): new feature **Right time of day** (`src/lib/insights/timing.ts`, rule 21, *Move to Evening* action with undo, coach intent, demo data, unit + component tests); Shift reveals 1–9 key badges (unit + E2E); i18n leftovers (check-row labels, routine buttons, action toasts) done; journal already virtualised (checked).
- Pass 22 (run 10): new feature **number-key check-ins** (1–9 on the Overview, desktop hint, cheat-sheet line, component + E2E tests); Pip's growth path; screenshots refreshed; Lighthouse 92/100/100/100; v1.8.0. Full check (256 tests, coverage 92.8%) and E2E (23 runs) green.
- Pass 21 (run 10): "Resting until…" on check-in rows; the slipping-habit insight offers *Rest it a while*; design review round 10 (Overview at 1024px: Today's Habits gets the full row; Calendar/Journal at 768px fine); i18n finished for DayPanel, ShareCard, WeeklyReview and Settings.
- Pass 20 (run 9): design review round 9 at 768px (Pip in the hero from `md`, habit detail stat row, Notes & moods summary + show-more), reduced motion on the habit-page charts, habit editor copy into `en.ts`, every screenshot refreshed, v1.7.0; full check (250 tests) and E2E (22 runs) green; coverage 92.7%.
- Pass 19 (run 9): new feature **Rest one habit** (`habitRestSlots`/`habitRestRun` in `breaks.ts`, menu item, scoped dialog, resting badge, back-early note, coach answer, unit + component + E2E/axe tests); Habits page and Insights titles into `en.ts`.
- Pass 18 (run 8): new feature **Habits-left badge** (`src/lib/appBadge.ts`, Settings toggle, unit + E2E tests); dashboard card titles and range labels moved into `en.ts`; v1.6.0 changelog; Lighthouse 93/100/100/100; coach names the habits left today; full check (244 tests) and E2E (20 runs) green.
- Pass 17 (run 8): backup nudge E2E (axe, download, remembered); design review round 8 (habit editor at 360px: three icon rows + "More icons…", sticky footer, named time of day; coach: sprout avatar and a garden while it waits); framer-motion `domAnimation` (95 → 52 KB chunk).
- Pass 16 (run 7): coach answers "is my data backed up?" (last backup + unsaved count); full `check` (235 tests) and E2E (14 checks, incl. axe) green; docs, changelog v1.5.0 and report updated.
- Pass 15 (run 7): design review round 7 (Insights/Achievements at 1680px, onboarding at 360/768px): the onboarding sun no longer covers headings on phones. New feature **Backup nudge** (`src/lib/backup.ts` + dashboard card + last-backup line in Settings), with unit and component tests.
- Pass 14 (run 6): Welcome back "Streaks saved" follow-up; fixed the card's × button being covered on phones (caught by the new E2E); Settings tab row fades at the edge; design review round 6; full E2E (14 checks) and check green.
- Pass 13 (run 6): new feature **Welcome back** (dashboard card after 3+ quiet days: rest the missed days, restart with a tiny win), a coach "I fell off" intent, unit + component + E2E/axe tests, README feature tour (Welcome back, Take a break), all screenshots refreshed, v1.4.0 changelog. Lighthouse (fresh start, mobile sim): 85/100/100/100.
- Pass 12 (run 6): design review round 5 (Calendar, Journal, Challenges on a phone): tiny-version 🌱 in month cells and ½ on the print tracker, one-row Calendar header on phones, a day-panel summary that doesn't repeat itself, a Monthly Progress latest-point pill, lazy Recharts cards on the dashboard behind skeletons, and empty-state copy moved into `en.ts`.
- Pass 11 (run 5): tiny versions on all 48 templates, a coach intent for low-energy days, Pip reacting to tiny versions, page headers moved to i18n, an E2E tiny-version step, the Achievements Pip/hills overlap fixed in dark mode, the mobile Insights tile no longer truncating, and every screenshot refreshed.
- Pass 10 (run 5): new feature **Tiny versions**: a two-minute version per habit that still counts, with a row-menu action, editor field, detail-page count, a `tiny-saves` insight rule, demo data and CSV. Also v1.3.0 changelog.
- Pass 9 (run 5): design review round 4 (DESIGN_REVIEW.md), covering garden-hue habit and mood colours, seed-note chart tooltips, Pip on the Achievements level card, no more down arrows on the weekly note, and a fixed report header in dark mode. **Perf:** framer-motion features are lazy-loaded via LazyMotion, so the entry chunk drops from 113 to 82 KB gzipped.
- Pass 8 (run 4): design review round 3, covering the **Your garden** bed on Habits (new feature), garden-palette badges and AA avatars, an onboarding horizon instead of blobs, a garden 404 and vine splash, a Signature section on /design, the leaf progress row on Today's Habits and the Fraunces preload (Lighthouse 88–91/100/100/100). check + E2E + axe green, coverage 91.9%.
- Pass 7 (run 4): **Sunrise Garden restyle** (§2b). Three directions explored; cream-paper/fern palette with a moonlit dark mode; Fraunces display; leaf-shaped cards and pill buttons; the vine signature on every page title (it grows with today's progress); seed-packet stat tiles + Insights KPIs; asymmetric hero with Pip's sunrise window; stem bars that sprout leaves; sunny insight note; check-ins sprout a leaf; new leaf-tile logomark, icons and OG image; accent migration v3. Fixed calendar contrast (axe) and unchecked-ring 3:1.
- Pass 6 (run 3): fresh-start walkthrough — fixed 830px-wide dashboard on phones (year heatmap grid track) and added an E2E no-overflow guard; honest weekly note ("never 'Up 0 pts'") and monthly empty state; React Router v7 flags (console clean); Challenges empty state gets "Create a habit". Scripted keyboard walkthrough: all 251 focusable elements across 9 pages show a visible focus change. New feature: **Take a break** (bulk rest days, banner, back-early, coach intent).
- Pass 5 (run 2): if-then cues, PWA install shortcuts, dashboard 1280px layout tweak.
- Pass 4: mobile layout review — KPI labels wrap on small screens; docs, report, blockers finalised.
- Pass 3: axe-core scan of all pages (light/dark, desktop/mobile) — fixed dark-mode habit-colour contrast, calendar dl markup, unnamed progressbar, aria-hidden focusable chart, scroll region focus. Now zero serious/critical violations.
- Pass 2: Lighthouse 79→91 perf (stopped preloading Recharts, lazy command palette); A11y/BP/SEO 100. Added E2E smoke to CI. New feature: "Never miss twice".
- Pass 1: fixed demo data realism, heatmap fit/scroll, logomark gradient clash on mobile, clipped chart axes, donut legend overflow, truncated habit names, reduced-motion charts, AA tweak for success-strong.

## Next up (for the next run)
1. Keisha: merge PR #4 (`claude/determined-wright-0382ek`) into `main`, close PRs #1–#3, and enable Pages (see OVERNIGHT_REPORT.md)
2. Design review round 15: Habits grid view and the Journal search at 1600px+; the onboarding wizard at 1280px in dark mode
3. Routines tab: if two habits are *often done with* each other but sit in different routines, suggest moving one
4. Routines tab: show which habits in a routine are "often done with" each other, or suggest adding the partner to an existing routine
5. Lighthouse: run 13 measured 91/100/100/100; re-measure after any bundle change
