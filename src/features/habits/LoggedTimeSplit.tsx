import { Card, CardHeader } from '@/components/ui/card';
import { TIMES_OF_DAY } from '@/lib/categories';
import { t } from '@/lib/i18n/en';
import { TIMING_MIN_SHARE, slotCounts, type LoggedSlot } from '@/lib/insights/timing';
import type { CheckInMap, DateKey, Habit } from '@/lib/types';

const SLOTS: LoggedSlot[] = ['morning', 'afternoon', 'evening'];
/** Fewer same-day logs than this and the split would be noise. */
export const LOGGED_TIME_MIN = 3;

export interface LoggedTimeSummary {
  samples: number;
  parts: { slot: LoggedSlot; n: number; pct: number }[];
  message: string;
}

/** Rounded shares that always add up to 100 (largest remainder). */
function shares(counts: number[], total: number): number[] {
  const raw = counts.map((n) => (n / total) * 100);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) if (left-- > 0) out[i]++;
  return out;
}

export function loggedTimeSummary(habit: Habit, checkIns: CheckInMap, today: DateKey, rolloverHour = 0): LoggedTimeSummary {
  const { counts, samples, top, hits } = slotCounts(checkIns, today, rolloverHour, new Set([habit.id]));
  if (samples < LOGGED_TIME_MIN || !top) return { samples, parts: [], message: t.loggedTime.empty };
  const pcts = shares(SLOTS.map((s) => counts[s]), samples);
  const parts = SLOTS.map((slot, i) => ({ slot, n: counts[slot], pct: pcts[i] }));
  const name = (s: LoggedSlot) => TIMES_OF_DAY[s].label.toLowerCase();
  let message: string;
  if (hits / samples < TIMING_MIN_SHARE) message = t.loggedTime.mixed;
  else if (habit.timeOfDay === 'anytime') message = t.loggedTime.anytime(name(top));
  else if (habit.timeOfDay === top) message = t.loggedTime.matches(name(top));
  else message = t.loggedTime.differs(name(top), name(habit.timeOfDay));
  return { samples, parts, message };
}

/** A small 🌅/☀️/🌙 bar showing when a habit actually gets checked off. */
export function LoggedTimeSplit({ summary, color }: { summary: LoggedTimeSummary; color: string }) {
  const { parts, samples, message } = summary;
  const top = Math.max(...parts.map((p) => p.n));
  return (
    <Card>
      <CardHeader title={t.loggedTime.title} subtitle={parts.length ? t.loggedTime.subtitle(samples) : undefined} />
      <div className="space-y-3 px-5 pb-5 pt-4">
        {parts.length > 0 && (
          <>
            <div className="flex h-3 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={parts.map((p) => t.loggedTime.segment(TIMES_OF_DAY[p.slot].label, p.pct, p.n)).join(', ')}>
              {parts.filter((p) => p.n > 0).map((p) => (
                <span key={p.slot} className="h-full border-r-2 border-surface last:border-r-0" style={{ width: `${p.pct}%`, background: p.n === top ? color : `${color}66` }} />
              ))}
            </div>
            <ul className="grid grid-cols-3 gap-2 text-center" aria-hidden>
              {parts.map((p) => (
                <li key={p.slot} className={p.n ? undefined : 'text-fg-muted'}>
                  <span className={p.n ? 'text-base' : 'text-base opacity-50 grayscale'}>{TIMES_OF_DAY[p.slot].emoji}</span>
                  <p className="font-display text-lg font-bold tabular-nums">{p.pct}%</p>
                  <p className="text-xs text-fg-muted">{TIMES_OF_DAY[p.slot].label}</p>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="text-sm text-fg-muted">{message}</p>
      </div>
    </Card>
  );
}
