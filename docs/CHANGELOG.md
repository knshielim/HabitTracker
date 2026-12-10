# Changelog

All notable changes to Sprig. Format based on [Keep a Changelog](https://keepachangelog.com/).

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
