import { ArrowLeft, ChevronLeft, ChevronRight, Printer } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Logomark } from '@/components/Logo';
import { useToday } from '@/hooks/useToday';
import { daysInMonth, formatDate, weekday } from '@/lib/date';
import { getCheckIn, isScheduled, isSuccess, scheduleLabel } from '@/lib/habits/schedule';
import { useData } from '@/store/store';
import { shiftMonth } from './heat';

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const PRINT_CSS = `
@page { size: A4 landscape; margin: 10mm; }
@media print {
  html, body { background: #fff !important; color: #000 !important; }
  .print-sheet { padding: 0 !important; max-width: none !important; }
  .print-table td, .print-table th { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
`;

/** A paper-friendly monthly habit tracker. Rendered outside the app layout. */
export default function PrintPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const today = useToday();
  const { habits, checkIns, profile } = useData();

  const raw = params.get('month') ?? '';
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? `${raw}-01` : `${today.slice(0, 7)}-01`;
  const monthLabel = formatDate(month, { month: 'long', year: 'numeric' });
  const n = daysInMonth(month);
  const days = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => `${month.slice(0, 8)}${String(i + 1).padStart(2, '0')}`),
    [month, n],
  );
  const rows = useMemo(
    () => habits.filter((h) => h.status === 'active').sort((a, b) => a.order - b.order),
    [habits],
  );

  useEffect(() => {
    const prev = document.title;
    document.title = `Sprig tracker — ${monthLabel}`;
    return () => void (document.title = prev);
  }, [monthLabel]);

  const go = (delta: number) =>
    setParams({ month: shiftMonth(month, delta).slice(0, 7) }, { replace: true });

  return (
    <div className="min-h-dvh bg-white text-black [color-scheme:light]">
      <style>{PRINT_CSS}</style>
      <div className="print-sheet mx-auto max-w-[1200px] px-4 py-6 sm:px-8">
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-300 bg-neutral-50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => navigate('/calendar')} className={btn}>
              <ArrowLeft className="size-4" aria-hidden /> Back to app
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => go(-1)}
                className={iconBtn}
                aria-label="Previous month"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              <span className="min-w-[8.5rem] text-center text-sm font-semibold" aria-live="polite">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={() => go(1)}
                className={iconBtn}
                aria-label="Next month"
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <p className="hidden text-xs text-neutral-600 md:block">Tip: landscape works best.</p>
            <button
              type="button"
              onClick={() => window.print()}
              className={`${btn} border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-700`}
            >
              <Printer className="size-4" aria-hidden /> Print
            </button>
          </div>
        </div>

        <header className="mb-5 flex items-end justify-between gap-4 border-b-2 border-black pb-3">
          <div className="flex items-center gap-3">
            <Logomark size={36} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-600">
                Sprig · Monthly habit tracker
              </p>
              <h1 className="font-display text-3xl font-bold leading-tight text-black">
                {monthLabel}
              </h1>
            </div>
          </div>
          <div className="text-right text-sm text-neutral-700">
            {profile.name && (
              <p>
                <span className="text-neutral-500">Name:</span>{' '}
                <span className="font-semibold text-black">{profile.name}</span>
              </p>
            )}
            <p className="text-xs text-neutral-500">
              Printed {formatDate(today, { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          </div>
        </header>

        {rows.length === 0 ? (
          <p className="rounded border border-dashed border-neutral-400 p-6 text-center text-sm text-neutral-600">
            No active habits yet — add one in the app and it will appear here, ready to tick off.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="print-table w-full min-w-[900px] table-fixed border-collapse text-[11px]">
              <caption className="sr-only">
                Habit check-ins for {monthLabel}: ✓ done, ½ tiny version, ○ rest day, empty box to
                fill in, grey not scheduled
              </caption>
              <colgroup>
                <col className="w-[170px]" />
                {days.map((d) => (
                  <col key={d} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="border border-neutral-400 bg-neutral-100 px-2 py-1 text-left font-semibold"
                  >
                    Habit
                  </th>
                  {days.map((d) => {
                    const wd = weekday(d);
                    const weekend = wd === 0 || wd === 6;
                    return (
                      <th
                        key={d}
                        scope="col"
                        className={`border border-neutral-400 px-0 py-0.5 text-center font-semibold ${weekend ? 'bg-neutral-200' : 'bg-neutral-100'}`}
                      >
                        <span className="block text-[9px] font-normal text-neutral-600">
                          {WEEKDAY_INITIALS[wd]}
                        </span>
                        {Number(d.slice(8))}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map((h) => (
                  <tr key={h.id}>
                    <th
                      scope="row"
                      className="border border-neutral-400 px-2 py-1.5 text-left align-middle font-normal"
                    >
                      <span className="block truncate font-semibold">
                        <span aria-hidden>{h.emoji}</span> {h.name}
                      </span>
                      <span className="block truncate text-[9px] text-neutral-600">
                        {scheduleLabel(h)}
                      </span>
                    </th>
                    {days.map((d) => {
                      const ci = getCheckIn(checkIns, h.id, d);
                      const done = isSuccess(h, ci);
                      const rest = !!ci?.skipped;
                      const scheduled = isScheduled(h, d);
                      const small = done && !!ci?.tiny;
                      const mark = small ? '½' : done ? '✓' : rest ? '○' : '';
                      const label = small
                        ? 'tiny version'
                        : done
                          ? 'done'
                          : rest
                            ? 'rest day'
                            : scheduled
                              ? 'open'
                              : 'not scheduled';
                      return (
                        <td
                          key={d}
                          className={`h-7 border border-neutral-400 p-0 text-center align-middle ${!scheduled && !done && !rest ? 'bg-neutral-100' : ''}`}
                        >
                          <span className="sr-only">{`${h.name}, ${Number(d.slice(8))}: ${label}`}</span>
                          <span
                            aria-hidden
                            className={`text-sm font-bold leading-none ${done ? 'text-black' : 'text-neutral-500'}`}
                          >
                            {mark}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {/* Spare rows for habits added on paper. */}
                {Array.from({ length: rows.length < 12 ? 2 : 0 }, (_, i) => (
                  <tr key={`blank-${i}`} aria-hidden>
                    <td className="h-7 border border-neutral-400" />
                    {days.map((d) => (
                      <td key={d} className="border border-neutral-400" />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[10px] text-neutral-600">
              ✓ done · ½ tiny version · ○ rest day · empty box: ready for your tick · grey: not
              scheduled
            </p>
          </div>
        )}

        <section className="mt-6 grid gap-4 sm:grid-cols-3 print:grid-cols-3">
          <NotesBox title="Notes" className="sm:col-span-2 print:col-span-2" lines={5} />
          <NotesBox title="Next month I'll try…" lines={5} />
        </section>
        <p className="mt-4 text-center text-[10px] text-neutral-500">
          Small steps, every day. Missed one? Fresh start tomorrow. 🌱
        </p>
      </div>
    </div>
  );
}

const btn =
  'inline-flex h-9 items-center gap-2 rounded-md border border-neutral-300 bg-white px-3 text-sm font-semibold text-black hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black';
const iconBtn =
  'grid size-9 place-items-center rounded-md border border-neutral-300 bg-white text-black hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black';

function NotesBox({
  title,
  lines,
  className,
}: {
  title: string;
  lines: number;
  className?: string;
}) {
  return (
    <div className={`rounded border border-neutral-400 p-3 ${className ?? ''}`}>
      <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-700">
        {title}
      </h2>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="h-7 border-b border-neutral-300" />
      ))}
    </div>
  );
}
