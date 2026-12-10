import { ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Logomark } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { MOODS } from '@/features/habits/MoodPicker';
import { daysInMonth } from '@/lib/date';
import { dayRatio } from '@/lib/habits/stats';
import { toast } from '@/lib/toast';
import type { CheckInMap, DateKey, DayLog, Habit } from '@/lib/types';
import { cn, downloadFile } from '@/lib/utils';
import { HEAT_COLORS, heatLevel, ratioText, shortDayLabel } from './heat';

type Mode = 'mood' | 'completion';

interface Props {
  habits: Habit[];
  checkIns: CheckInMap;
  dayLogs: Record<DateKey, DayLog>;
  today: DateKey;
  weekStart: 0 | 1;
  userName?: string;
}

interface Pixel {
  key: string;
  date?: DateKey;
  bg?: string;
  title?: string;
  future?: boolean;
}

const MONTH_INITIALS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_NAMES = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(new Date(2024, i, 1, 12)),
);
const pad = (n: number) => String(n).padStart(2, '0');

export function YearInPixels({ habits, checkIns, dayLogs, today, weekStart, userName }: Props) {
  const thisYear = +today.slice(0, 4);
  const [year, setYear] = useState(thisYear);
  const [mode, setMode] = useState<Mode>('mood');
  const [exporting, setExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  const { rows, moodCounts, levelCounts, filled } = useMemo(() => {
    const moodCounts = new Map<number, number>();
    const levelCounts = [0, 0, 0, 0, 0, 0];
    let filled = 0;
    const rows: Pixel[][] = [];
    for (let day = 1; day <= 31; day++) {
      const row: Pixel[] = [];
      for (let m = 0; m < 12; m++) {
        const monthKey = `${year}-${pad(m + 1)}-01`;
        if (day > daysInMonth(monthKey)) {
          row.push({ key: `${m}-${day}` });
          continue;
        }
        const date = `${year}-${pad(m + 1)}-${pad(day)}`;
        const label = shortDayLabel(date);
        if (date > today) {
          row.push({ key: date, date, future: true, title: `${label}: still to come` });
          continue;
        }
        if (mode === 'mood') {
          const mood = dayLogs[date]?.mood;
          const info = mood ? MOODS.find((x) => x.value === mood) : undefined;
          if (info) {
            filled++;
            moodCounts.set(info.value, (moodCounts.get(info.value) ?? 0) + 1);
          }
          row.push({
            key: date,
            date,
            bg: info?.color,
            title: `${label}: ${info ? `${info.emoji} ${info.label}` : 'no mood logged'}`,
          });
        } else {
          const r = dayRatio(habits, checkIns, date, weekStart);
          const lvl = heatLevel(r.rate, r.due);
          if (r.due > 0) {
            levelCounts[lvl]++;
            filled++;
          }
          row.push({
            key: date,
            date,
            bg: r.due > 0 ? HEAT_COLORS[lvl] : undefined,
            title: `${label}: ${ratioText(r.done, r.due, r.rate)}`,
          });
        }
      }
      rows.push(row);
    }
    return { rows, moodCounts, levelCounts, filled };
  }, [year, mode, today, dayLogs, habits, checkIns, weekStart]);

  const summary =
    mode === 'mood'
      ? `Year in pixels for ${year} by mood: ${filled} days with a mood. ${MOODS.map((m) => `${m.label} ${moodCounts.get(m.value) ?? 0}`).join(', ')}.`
      : `Year in pixels for ${year} by completion: ${levelCounts[5]} perfect days out of ${filled} days with habits scheduled.`;

  const exportImage = async () => {
    const node = exportRef.current;
    if (!node) return;
    setExporting(true);
    try {
      const { toPng } = await import('html-to-image');
      const bg =
        getComputedStyle(node).backgroundColor || getComputedStyle(document.body).backgroundColor;
      const dataUrl = await toPng(node, { pixelRatio: 2, backgroundColor: bg, cacheBust: true });
      const blob = await (await fetch(dataUrl)).blob();
      downloadFile(`sprig-year-in-pixels-${year}-${mode}.png`, blob, 'image/png');
      toast({
        title: 'Image saved',
        description: 'Your year in pixels is ready to share.',
        emoji: '🖼️',
        tone: 'success',
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Couldn't create the image",
        description: 'Please try again — or take a screenshot instead.',
        tone: 'danger',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setYear((y) => y - 1)}
            aria-label="Previous year"
          >
            <ChevronLeft aria-hidden />
          </Button>
          <h2
            className="min-w-[4rem] text-center font-display text-lg font-semibold tabular-nums text-fg"
            aria-live="polite"
          >
            {year}
          </h2>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setYear((y) => y + 1)}
            disabled={year >= thisYear}
            aria-label="Next year"
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<Mode>
            label="Colour pixels by"
            value={mode}
            onChange={setMode}
            size="sm"
            options={[
              { value: 'mood', label: 'Mood' },
              { value: 'completion', label: 'Completion' },
            ]}
          />
          <Button variant="secondary" size="sm" onClick={exportImage} disabled={exporting}>
            {exporting ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Download aria-hidden />
            )}
            {exporting ? 'Exporting…' : 'Export as image'}
          </Button>
        </div>
      </div>

      <div ref={exportRef} className="card mx-auto max-w-[620px] bg-surface p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-semibold text-fg">{year} in pixels</p>
            <p className="text-xs text-fg-muted">
              {userName ? `${userName} · ` : ''}
              {mode === 'mood'
                ? 'One square per day, coloured by mood'
                : 'One square per day, coloured by habits completed'}
            </p>
          </div>
          <Logomark size={28} />
        </div>

        <div
          role="img"
          aria-label={summary}
          className="grid gap-[3px] text-fg-subtle"
          style={{ gridTemplateColumns: '1.25rem repeat(12, minmax(0, 1fr))' }}
        >
          <span aria-hidden />
          {MONTH_NAMES.map((n, i) => (
            <span key={n} className="pb-1 text-center text-2xs font-semibold" aria-hidden>
              <span className="sm:hidden">{MONTH_INITIALS[i]}</span>
              <span className="hidden sm:inline">{n}</span>
            </span>
          ))}
          {rows.map((row, i) => (
            <PixelRow key={i} day={i + 1} row={row} />
          ))}
        </div>

        <Legend mode={mode} moodCounts={moodCounts} levelCounts={levelCounts} />
      </div>
    </div>
  );
}

function PixelRow({ day, row }: { day: number; row: Pixel[] }) {
  return (
    <>
      <span
        className="flex items-center justify-end pr-1 text-[9px] tabular-nums leading-none"
        aria-hidden
      >
        {day === 1 || day % 5 === 0 ? day : ''}
      </span>
      {row.map((p) =>
        p.date ? (
          <span
            key={p.key}
            title={p.title}
            className={cn(
              'aspect-square rounded-[3px]',
              p.future ? 'border border-dashed border-border' : !p.bg && 'bg-surface-3',
            )}
            style={p.bg ? { background: p.bg } : undefined}
          />
        ) : (
          <span key={p.key} className="aspect-square" aria-hidden />
        ),
      )}
    </>
  );
}

function Legend({
  mode,
  moodCounts,
  levelCounts,
}: {
  mode: Mode;
  moodCounts: Map<number, number>;
  levelCounts: number[];
}) {
  if (mode === 'mood') {
    return (
      <ul
        className="mt-4 flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-xs text-fg-muted"
        aria-label="Mood legend"
      >
        {MOODS.map((m) => (
          <li key={m.value} className="flex items-center gap-1.5">
            <span className="size-3 rounded-[3px]" style={{ background: m.color }} aria-hidden />
            <span aria-hidden>{m.emoji}</span>
            {m.label}
            <span className="tabular-nums text-fg-subtle">({moodCounts.get(m.value) ?? 0})</span>
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] bg-surface-3" aria-hidden />
          Not logged
        </li>
      </ul>
    );
  }
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-fg-muted">
      <div
        className="flex items-center gap-1"
        aria-label="Legend: darker squares mean more habits completed"
      >
        <span aria-hidden>Less</span>
        {HEAT_COLORS.map((bg, i) => (
          <span key={i} className="size-3 rounded-[3px]" style={{ background: bg }} aria-hidden />
        ))}
        <span aria-hidden>More</span>
      </div>
      <span className="tabular-nums">
        {levelCounts[5]} perfect day{levelCounts[5] === 1 ? '' : 's'}
      </span>
    </div>
  );
}
