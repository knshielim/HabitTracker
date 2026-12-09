# Blockers & fallbacks

Anything that didn't go to plan overnight, what was tried, and what was chosen instead.

| What happened | Tried | Fallback chosen |
|---|---|---|
| The session may only push to `claude/determined-wright-q9dsn1`, and the repo was empty, so that branch became the default and there is no `main` to open a PR into | Checked the repo's branches and default branch via the GitHub API | Kept all work on the session branch, documented the 2-minute steps to create `main` and enable Pages in OVERNIGHT_REPORT.md and README |
| Browser notifications can't fire when the app is closed without a push server (the brief forbids a backend) | — | Reminders fire via the Notifications API while the app is open or installed; this limit is stated honestly in Settings |
| Lighthouse Performance started at 79 because Recharts was preloaded on first paint | Bundle analysis of the build output | Removed the manual `charts`/`motion` chunks and lazy-loaded the command palette → 91 |
| Each scheduled run gets its own push-only session branch (`…-q9dsn1` → `…-wltwd6` → `…-y406kk`); the `…-wltwd6` run ended without releasing its lock | Compared the branches: each is a strict ancestor of the next, and the stale lock was ~2 h old (> 45 min) | Fast-forwarded onto the newest branch, took over the lock and kept going on `…-y406kk`; the report says to create `main` from it |
