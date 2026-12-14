# Changelog

All notable changes to Sprig. Format based on [Keep a Changelog](https://keepachangelog.com/).

## [1.11.0] — 2026-12-14
### Added
- **Make it a routine:** next to *Often done with* on the habit page, one tap bundles the habit and its usual partner into a routine (named after both, at the habit's time of day) with Undo. If they already share a routine, the line links to it instead.

- The coach answers **"What did I do yesterday?"** (what you checked off, or a kind word if it was quiet) and **"Which day am I most productive?"** (your power day over 12 weeks, and the trickiest one).
- The coach understands more everyday phrasings: "show my progress", "how consistent am I?", "what am I bad at?", "I need motivation", "which habit is at risk?", "how is my week going?" and "list my habits".

### Changed
- Achievements at 1280px+: the *Recently unlocked* timeline stays beside the badge gallery as you scroll.
- Overview at 1280px and 1600px+: the cards in each row line up. Charts grow into the extra height, the streak list spreads out, and Today's Habits is grounded with a strip of garden hills when it stretches. The card footer no longer wraps "Add habit" onto two lines.
- Toasts step aside for every side sheet (the Calendar day panel as well as the coach).

### Fixed
- Tapping *Undo* on a toast while the Calendar day panel was open closed the panel.
- The coach didn't understand two of its own suggestion chips, **Any suggestions?** (one of the four opening chips) and **Which achievements are close?**, because it only matched the singular words. Every chip it offers is now tested.
- Demo data: Meditate and Journal now stay linked on every weekday. Before, *Often done with* disappeared on some days because the demo is generated relative to today.

## [1.10.0] — 2026-12-13
### Added
- **When you check it off:** the habit page shows a small 🌅/☀️/🌙 bar of when the habit actually gets checked off (same-day check-ins over the last four weeks). The note under it says whether that matches the planned time of day.
- **Often done with:** the habit page names the habit most often done on the same days (the phi link the habit-pair insight already used), with a link to it and how often they land together. Handy for habit stacking.
- The coach answers "How am I doing?" / "Give me a summary" with an at-a-glance recap: today, this week, this month, days in a row, strongest habit and the one that needs love.

### Changed
- Challenges at 1024px: the Spark/Momentum/Transform/Lifestyle tiles sit two by two until there's room for four, so their names no longer get cut off.
- Settings → Your data: action rows wrap their buttons under the label instead of squeezing the label to one word per line.
- Toasts move clear of the coach's message box while the coach is open (to the top on phones, beside the sheet on desktop).

### Fixed
- Habit page **By weekday** chart: the best-day highlight landed a day late when the week starts on Monday (bars were rotated, their colours weren't).

## [1.9.0] — 2026-12-13
### Added
- **Right time of day:** a new insight rule compares a habit's time-of-day setting with when you actually check it off (same-day check-ins over the last four weeks, at least 8 of them, 70% in one slot, respecting the day-rollover hour). It offers a one-tap **Move to Evening** with Undo. The coach answers "What time of day do I usually read?" from the same data.
- Hold **Shift** on the Overview to see a 1–9 badge on each of Today's Habits. Digits still check off while Shift is held.

### Changed
- Insights at 1024px: the best-weekday tile shows "Thu" instead of a truncated "Thurs…", time-of-day ticks stack the emoji above the label so they no longer collide, the check-ins tile no longer breaks "CHECK-/INS", and Connections spans the row with its cards side by side.
- Habit detail at 1024px: current streak and best day share a row, and the trend and weekday charts sit side by side.
- Achievements on phones: the badge gallery is two compact columns (the page is about 40% shorter at 360px).
- Check-in row labels, menu items, routine buttons and the remaining action toasts moved into `src/lib/i18n/en.ts`.

### Fixed
- The routine button tooltip said "1 remaining habits".

## [1.8.0] — 2026-12-13
### Added
- **Number-key check-ins:** on the Overview, keys 1–9 tick off the matching habit in Today's Habits (same order as the list), with a small desktop-only hint in the card footer and a line in the `?` cheat sheet. It uses the same toggle as a click, so undo, sounds, freezes and achievements all work.
- **Pip's growth path:** six stage icons under the XP bar show where Pip has been and what it grows into next.
- A habit resting for several days now says "🌴 Resting until Dec 20" on its check-in row (dashboard, calendar day panel) instead of a bare "Rest day".
- The slipping-habit insight offers **Rest it a while**, which opens that habit's rest dialog.

### Changed
- Dashboard between 1024 and 1279px: Today's Habits takes the full row, with Weekly Progress and Habit Streaks side by side beneath it, so progress labels and if-then cues are no longer cut off.
- The Calendar day panel, share card, weekly review and all of Settings now read their copy from `src/lib/i18n/en.ts`.

## [1.7.0] — 2026-12-11
### Added
- **Rest one habit:** "Rest for a while…" in any habit's menu turns just that habit's next few days (3, 7, 14 or a custom range, up to 30) into rest days while the others carry on. Its streak waits, the list shows a 🌴 *resting* badge, and its page offers "Back early" (or "Cancel rest" before it starts). Undo works on both.

### Changed
- Habit detail: the best-day card fills its row on tablets; Notes & moods says how each mood-only day felt, sums up the mood and shows six entries with "Show all".
- Dashboard on tablets: Pip's window joins the hero beside the seed packets from 768px up (phones still meet Pip after the checklist).
- The coach suggests resting one habit when you mention an injury, and names any habits currently resting.
- Habits page, Insights card titles and the habit editor copy moved into `src/lib/i18n/en.ts`.

### Fixed
- The trend and weekday charts on a habit's page now respect reduced motion.

## [1.6.0] — 2026-12-10
### Added
- **Habits-left badge:** when Sprig is installed as an app, its icon shows how many habits are still left today and clears once they're done (Badging API). On by default, switchable under Settings → Reminders & sound; browsers without the API skip it quietly.
- The coach answers "what's left?" / "how many habits are left?" by naming up to three pending habits (rest days excluded), and says so when nothing is due.
- E2E: the backup nudge (appears, passes axe in both themes, downloads, stays away) and the app badge (follows check-offs and the setting).

### Changed
- Habit editor on phones: three rows of icons with "More icons…", a footer that sticks to the bottom of the dialog, and the chosen time of day named under the emoji-only picker.
- The coach has a sprout face instead of a robot, and a small garden fills the panel until the first question.
- framer-motion now loads its lighter `domAnimation` features: the lazy motion chunk drops from 95 KB to 52 KB (18 KB gzipped).

## [1.5.0] — 2026-12-10
### Added
- **Backup nudge:** Sprig is local-first, so clearing site data would erase everything. Once 30+ real check-ins have never been captured by a backup (and the last backup, if any, is two weeks old), the dashboard shows a calm "Tuck your garden in safely" note with one-click JSON download and a "Remind me next week" snooze. Demo data never triggers it. The coach answers "Is my data backed up?" the same way. Settings → Your data now says when this device last saved a backup; exports and restores both count.

### Fixed
- Onboarding on phones: the sun (and moon) no longer sits on top of the step headings; it tucks into the header gap below `sm`.

## [1.4.0] — 2026-12-10
### Added
- **Welcome back:** after three or more quiet days, the dashboard greets you by name, offers to count those days (inside your backfill limit) as rest days so streaks carry on, and suggests your steadiest habit as a tiny first win. One tap logs the tiny version; "Not now" hides it for that stretch. After resting, the card says "Streaks saved" and keeps the restart tip until you close it. No new stored data: it is derived from check-ins and writes ordinary rest days, with undo.
- The coach answers "I fell off / I've been away / how do I restart?" with the same welcome back and restart suggestion.
- Tiny versions show up in the Calendar: a 🌱 beside the mood in month cells (and in each cell's label), and a ½ mark with a legend on the printable tracker.
- Take a break and Welcome back screenshots in the README feature tour.
- E2E: Welcome back appears after a quiet stretch, passes axe, and rests the missed days.

### Changed
- The dashboard's Weekly and Monthly chart cards load Recharts lazily behind skeletons, so the checklist, stats and Pip paint first.
- Monthly Progress labels its latest point with a pill that sits on the side away from the incoming line.
- The Calendar day panel's summary no longer repeats itself; it says how many are left today (and that a tiny version counts).
- On phones the Calendar header reads "Print tracker", so both actions fit on one row.
- Empty states on every page read their copy from `src/lib/i18n/en.ts`.

## [1.3.0] — 2026-12-10
### Added
- **Tiny versions:** each habit can have a two-minute version for low-energy days ("Read one page"). Log it from the row menu and it still counts toward the streak; it shows with a seedling, the detail page counts the days it saved, and a new insight rule celebrates tiny saves (or gently suggests a smaller target when the tiny version becomes the norm). Never-miss-twice nudges name the tiny version.
- Every template suggests a tiny version, shown on its card and copied into the new habit.
- The coach answers low-energy questions ("I'm too tired today") with the tiny version of each habit still open today.
- Pip notices tiny versions: "loves a small step. Tiny roots still hold the soil."
- Pip visits the Level card on Achievements and shows when it grows next.
- The E2E smoke test logs a tiny version from the dashboard.

### Changed
- Chart tooltips are garden "seed notes" (sun-dashed border, sprout by the title).
- Habit and mood colours are retuned to garden hues (Lavender, Fern, Terracotta, Pond, Petal, Eucalyptus, Marigold, Poppy, Forget-me-not, Moss). Ids are unchanged, so stored data is untouched. The weekly report reuses the same palette.
- Page headers read their copy from `src/lib/i18n/en.ts`.
- Achievement tier chips use garden materials (copper, pebble, marigold, plum).
- framer-motion's animation features load lazily, which cuts the entry chunk from 113 KB to 82 KB gzipped.

### Fixed
- The weekly note no longer pairs "Great consistency!" with a down arrow; dips get a sprout, never a down arrow.
- The weekly report header stayed white-on-light-green in dark mode; it now uses fixed AA colours.
- The Insights completion tile no longer truncates its subtitle on phones.

## [1.2.0] — 2026-12-10
### Changed
- **Sunrise Garden restyle:** cream-paper palette with fern green, marigold and terracotta; a designed moonlit dark mode; Fraunces display type; leaf-shaped cards; pill buttons; custom focus rings and scrollbars.
- New leaf-tile logomark, favicons, PWA icons and a garden OG image.
- Dashboard: an asymmetric hero with a big greeting, Pip's sunrise window and seed-packet stat tiles; weekly bars drawn as stems that sprout leaves; a sunny insight note.
- Fern is the new default accent; storage migration v3 moves the old default (Iris) to Fern and keeps every other choice. The accents are renamed Terracotta, Pond, Petal, Lavender and Eucalyptus.

### Added
- **The vine:** a hand-drawn signature under every page title that grows a leaf as today's habits get done.
- Completed check-ins sprout a little leaf, and Today's Habits shows a row of leaves that fill in.
- **Your garden** on the Habits page: every active habit is a plant that grows from seed to bloom with its streak.
- A *Signature* section on the Design System page (the vine, a seed packet and the doodles).
- Garden-palette achievement badges, a garden onboarding horizon, a 404 illustration and a vine splash screen.
- `docs/DESIGN_DIRECTION.md` and `docs/DESIGN_REVIEW.md`.

### Fixed
- Calendar day numbers for upcoming and out-of-month days now meet AA contrast.
- Unchecked habit rings meet 3:1 non-text contrast.

## [1.1.0] — 2026-12-09
### Added
- **Take a break:** plan up to 30 days of rest days from the Calendar or command palette, with a dashboard banner, "I'm back early" and undo. The coach answers holiday/sick-day questions.
- **If-then plans:** an optional cue anchoring each habit to an existing routine.
- PWA install shortcuts (New habit, Calendar, Insights).
- E2E guard against horizontal page overflow on every page, fresh and with demo data.

### Fixed
- The year heatmap widened the dashboard to 830 px on phones.
- The weekly card said "Up 0 pts on last week" for brand-new users; the monthly chart now shows a friendly empty state.
- React Router v7 future-flag warnings in the console.
- Challenges offered no way forward when you had no habits yet.

## [1.0.0] — 2026-12-09
### Added
- Dashboard with live stats, today checklist, weekly & monthly charts, streaks, achievements, insight banner, year heatmap and the Pip companion.
- Habits: four habit types, five schedule kinds, editor with live preview, list/grid, filters, search, drag-and-drop, routines, 48 templates, detail page.
- Calendar month/year/year-in-pixels views, day panel with backfill, mood and notes; print tracker.
- Insights hub with 18-rule offline engine, weekly HTML report, and an offline coach chat with optional Gemini.
- Achievements (32), XP/levels, challenges, journal, weekly review.
- Streak freezes, rest days, focus timer with soundscapes, share card, .ics export, multi-profile, command palette, shortcuts, onboarding.
- Settings: themes, accents, week start, day rollover, backfill limit, reminders, data import/export/reset.
- PWA, CI and GitHub Pages deployment, unit/component/E2E tests.
