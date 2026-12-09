# Decisions log

Format: date | decision | why | alternatives considered

- 2026-12-09 | Work on branch `claude/determined-wright-q9dsn1` instead of `main` / `feature/overnight-build` | The cloud environment only permits pushing to this session branch; it will be opened as a PR into `main` | Pushing straight to `main` (not permitted here)
- 2026-12-09 | Pin well-established major versions (React 18.3, Vite 5.4, Tailwind 3.4, TS 5.6, Vitest 2.1, Recharts 2.13, Zod 3.23, React Router 6.28) rather than the newest majors | The spec asks for React 18; these versions are battle-tested together and their APIs are stable, which matters for an unattended build | Latest majors (Vite 8, Tailwind 4, Zod 4, Router 7) — more migration risk with no reviewer around
- 2026-12-09 | Dates are stored as local `YYYY-MM-DD` keys; "today" is derived from the day-rollover hour | Habits are about calendar days in the user's timezone, not instants; string keys make streak maths trivial and DST-proof | Storing timestamps and converting everywhere
- 2026-12-09 | Rest days (skips) and streak freezes are *neutral*: they neither extend nor break a streak | Honest numbers — a streak counts days you actually did the thing — while never punishing planned rest | Counting freezes as completions (inflates streaks)
- 2026-12-09 | Periodic habits (N× per week/month) measure streaks in weeks/months | A "3× per week" habit has no meaningful day streak | Counting days with completions (would break every unscheduled day)
- 2026-12-09 | "Quit" habits are checked off daily as "stayed on track"; a slip is logged explicitly | Keeps every habit type on the same check-in model and stats engine; avoids silently auto-crediting days the user never confirmed | Auto-success unless a slip is logged
- 2026-12-09 | The global "show-up streak" counts consecutive days with at least one completed habit | Encouraging rather than perfectionist, matching the "no guilt" tone | Requiring 100% of habits each day
