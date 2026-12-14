import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { Card, CardHeader } from '@/components/ui/card';
import { HabitIcon } from '@/components/HabitIcon';
import { ProgressBar } from '@/components/ui/progress';
import { HABIT_COLORS } from '@/lib/colors';
import { computeStreak } from '@/lib/habits/streaks';
import type { DateKey, ProfileData } from '@/lib/types';
import { t } from '@/lib/i18n/en';

export function StreaksCard({ data, today }: { data: ProfileData; today: DateKey }) {
  const rows = useMemo(
    () =>
      data.habits
        .filter((h) => h.status === 'active')
        .map((h) => ({ h, s: computeStreak(h, data.checkIns, today, data.profile.settings.weekStart) }))
        .sort((a, b) => b.s.current - a.s.current)
        .slice(0, 6),
    [data.habits, data.checkIns, today, data.profile.settings.weekStart],
  );
  const max = Math.max(7, ...rows.map((r) => Math.max(r.s.current, r.s.best)));
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title={t.cards.streaks} action={<Link to="/habits" className="text-sm font-semibold text-primary hover:underline">{t.cards.viewAll}</Link>} />
      <ul className="flex flex-1 flex-col gap-4 p-5 2xl:justify-evenly">
        {rows.length === 0 && <li className="py-8 text-center text-sm text-fg-muted">Streaks appear after your first check-in 🔥</li>}
        {rows.map(({ h, s }) => (
          <li key={h.id}>
            <Link to={`/habits/${h.id}`} className="group flex items-center gap-3">
              <HabitIcon emoji={h.emoji} color={h.color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold group-hover:text-primary">{h.name}</span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-fg-muted">
                    {s.current} {s.unit}{s.current === 1 ? '' : 's'}
                  </span>
                </div>
                <ProgressBar value={(s.current / max) * 100} color={HABIT_COLORS[h.color].fg} size="sm" label={`${h.name} streak ${s.current} of best ${s.best}`} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
