# Architecture

Sprig is a static, local-first single-page app. There is no backend: all data lives in the browser (IndexedDB) and the app works fully offline as an installable PWA.

```mermaid
flowchart LR
  subgraph UI[React UI]
    Pages[Feature pages<br/>overview · habits · calendar · insights · achievements · challenges · journal · settings]
    Globals[Global panels<br/>command palette · habit editor · coach · weekly review · focus timer · share card]
  end
  Hooks[hooks<br/>useHabitActions · useToday · useTheme]
  Store[(Zustand store<br/>immer + persist)]
  IDB[(IndexedDB<br/>idb-keyval)]
  Lib[Pure domain logic — src/lib<br/>schedule · streaks · stats · freeze · tuning<br/>achievements · XP · companion<br/>insight engine · coach]
  AI[[Optional Gemini<br/>BYO key]]
  Pages --> Hooks --> Store
  Globals --> Hooks
  Pages --> Lib
  Store <--> IDB
  Store --> Lib
  Globals -. opt-in .-> AI
```

## Layers
| Layer | Path | Notes |
|---|---|---|
| Domain logic | `src/lib/**` | Pure functions, no React. Exhaustively unit-tested. |
| Data | `src/data/**` | Templates (48), tips, deterministic demo-data generator. |
| Store | `src/store/**` | Zustand + immer; persisted to IndexedDB with versioned migrations (`migrations.ts`). UI-only state in `ui.ts`. |
| Hooks | `src/hooks/**` | Side-effectful wrappers: sounds, confetti, undo toasts, achievement sync. |
| UI kit | `src/components/ui/**` | shadcn-style wrappers around Radix primitives. |
| Features | `src/features/<name>/**` | One folder per page/feature, lazy-loaded per route. |
| App shell | `src/app/**` | Router (HashRouter for GitHub Pages), layout, nav, hotkeys, background effects. |

## Data model
```ts
Habit     { id, name, emoji, color, category, type: 'boolean'|'count'|'duration'|'quit',
            target?, unit?, step?, schedule: { kind: 'daily'|'weekdays'|'timesPerWeek'|'everyNDays'|'timesPerMonth', days?, n? },
            timeOfDay, reminders[], why?, startDate, endDate?, order, status: 'active'|'paused'|'archived', createdAt, updatedAt }
CheckIn   { id, habitId, date 'YYYY-MM-DD', value, completed, skipped?, frozen?, note?, mood? 1-5, createdAt }
Profile   { id, name, avatar, freezeTokens (≤3), freezeAwards[], lastFreezeCheck?, companionName, onboarded, settings }
Settings  { theme, accent, weekStart, dayRolloverHour, backfillDays, sounds, reminders, reviewDay, soundscape, ai{…} }
DayLog    { date, mood?, note? }
JournalEntry { id, date, type: 'daily'|'weekly-review', content, wins?, obstacles?, plan?, mood? }
Routine   { id, name, emoji, habitIds[], timeOfDay }
Challenge { id, habitId, length 7|21|30|66, startDate, status }
ProfileData { profile, habits[], checkIns: Record<"habitId|date", CheckIn>, dayLogs, journal[], routines[], challenges[], achievements, focusSessions[] }
Root      { activeProfileId, profiles: Record<id, ProfileData> }   // persisted, schema v2
```

Check-ins are keyed `habitId|date` for O(1) lookup. XP, levels and streaks are **derived**, never stored, so undo/import can never desync them. Unlock timestamps for achievements are stored so the timeline is stable.

## Key algorithms
- **Streaks** (`lib/habits/streaks.ts`): walk scheduled days; skipped (rest) and frozen days are neutral; today never breaks a streak; periodic habits count consecutive weeks/months that met the quota.
- **Streak freezes** (`lib/habits/freeze.ts`): +1 token per 7-day streak milestone (max 3); a daily pass protects the longest at-risk streaks (≥3) when yesterday was missed.
- **Day rollover**: "today" = local date of `now − rolloverHour`.
- **Insight engine** (`lib/insights/engine.ts`): 18 rules (month/week over week, weekday patterns, streak at risk, phi-coefficient habit pairs, mood ↔ completion Pearson correlation, time-of-day, overload detection, milestones, template suggestions, most improved/slipping, difficulty tuning, weekend gap, fresh start…) produce ranked cards with optional actions.
- **Coach** (`lib/insights/coach.ts`): regex intent detection + fuzzy habit matching answers questions offline. With a user-supplied Gemini key, a compact stats summary (no notes unless opted in) is sent for richer answers.

## Storage & migrations
`zustand/persist` → `idb-keyval` (falls back to localStorage, then memory). `SCHEMA_VERSION` + `MIGRATIONS` upgrade older shapes step by step; imports go through the same migration + zod validation (`lib/schemas.ts`) with a preview step.

## Performance
Route-level code splitting (`React.lazy`), lazy global panels, manual chunks for React/Recharts/framer-motion, memoised selectors and computations, virtualised journal for long lists, confetti and html-to-image loaded on demand.
