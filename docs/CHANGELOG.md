# Changelog

All notable changes to Sprig. Format based on [Keep a Changelog](https://keepachangelog.com/).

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
