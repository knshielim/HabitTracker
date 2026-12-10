import { CalendarDays, Flame, Sparkles, Trophy } from 'lucide-react';
import { useId, useMemo, useState, type ReactNode } from 'react';
import { YearHeatmap } from '@/components/YearHeatmap';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Select } from '@/components/ui/input';
import { addDays } from '@/lib/date';
import { dayRatio, globalStreak } from '@/lib/habits/stats';
import type { CheckInMap, DateKey, Habit } from '@/lib/types';

interface Props {
  habits: Habit[];
  checkIns: CheckInMap;
  today: DateKey;
  weekStart: 0 | 1;
  onSelectDay: (d: DateKey) => void;
}

export function YearView({ habits, checkIns, today, weekStart, onSelectDay }: Props) {
  const selectId = useId();
  const [habitId, setHabitId] = useState<string>('all');
  const visible = useMemo(
    () => habits.filter((h) => h.status !== 'archived').sort((a, b) => a.order - b.order),
    [habits],
  );
  const habit = visible.find((h) => h.id === habitId);
  const year = today.slice(0, 4);

  const stats = useMemo(() => {
    let active = 0;
    let perfect = 0;
    let elapsed = 0;
    for (let d = `${year}-01-01`; d <= today; d = addDays(d, 1)) {
      elapsed++;
      const r = dayRatio(habits, checkIns, d, weekStart);
      if (r.done > 0) active++;
      if (r.due > 0 && r.done === r.due) perfect++;
    }
    const streak = globalStreak(checkIns, today);
    return { active, perfect, elapsed, ...streak };
  }, [habits, checkIns, today, weekStart, year]);

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <BigStat
          icon={<CalendarDays aria-hidden />}
          label={`Active days in ${year}`}
          value={stats.active}
          hint={`out of ${stats.elapsed} so far`}
        />
        <BigStat
          icon={<Sparkles aria-hidden />}
          label={`Perfect days in ${year}`}
          value={stats.perfect}
          hint="every scheduled habit done"
        />
        <BigStat
          icon={<Trophy aria-hidden />}
          label="Longest show-up streak"
          value={`${stats.best}`}
          hint="days in a row"
        />
        <BigStat
          icon={<Flame aria-hidden />}
          label="Current streak"
          value={`${stats.current}`}
          hint={stats.current > 0 ? 'keep it growing' : 'today is a fresh start'}
        />
      </dl>

      <Card>
        <CardHeader
          title="Your year at a glance"
          subtitle="Each square is a day — the deeper the colour, the more you got done. Pick a day to see details."
          action={
            <div className="flex items-center gap-2">
              <label htmlFor={selectId} className="sr-only">
                Show habit
              </label>
              <Select
                id={selectId}
                value={habitId}
                onChange={(e) => setHabitId(e.target.value)}
                className="h-9 w-auto min-w-[9rem]"
              >
                <option value="all">All habits</option>
                {visible.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.emoji} {h.name}
                  </option>
                ))}
              </Select>
            </div>
          }
          className="flex-col sm:flex-row"
        />
        <CardBody>
          <YearHeatmap
            habits={habits}
            checkIns={checkIns}
            today={today}
            weekStart={weekStart}
            habit={habit}
            onSelectDay={onSelectDay}
          />
        </CardBody>
      </Card>
    </div>
  );
}

function BigStat({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint: string;
}) {
  return (
    <div className="card flex items-start gap-3 p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-primary [&_svg]:size-[18px]">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-fg-muted">{label}</dt>
        <dd className="font-display text-2xl font-bold tabular-nums text-fg">{value}</dd>
        <dd className="text-2xs text-fg-subtle">{hint}</dd>
      </div>
    </div>
  );
}
