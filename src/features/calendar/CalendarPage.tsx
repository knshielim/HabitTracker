import { CalendarDays, Grid3x3, LayoutGrid, Palmtree, Plus, Printer } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { CalendarIllustration } from '@/components/Illustrations';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToday } from '@/hooks/useToday';
import type { DateKey } from '@/lib/types';
import { useData } from '@/store/store';
import { DayPanel } from './DayPanel';
import { MonthView } from './MonthView';
import { YearInPixels } from './YearInPixels';
import { YearView } from './YearView';
import { useUI } from '@/store/ui';
import { t } from '@/lib/i18n/en';

type View = 'month' | 'year' | 'pixels';
const VIEWS: View[] = ['month', 'year', 'pixels'];

export default function CalendarPage() {
  const { habits, checkIns, dayLogs, profile } = useData();
  const { weekStart } = profile.settings;
  const today = useToday();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const rawView = params.get('view');
  const view: View = VIEWS.includes(rawView as View) ? (rawView as View) : 'month';
  const [month, setMonth] = useState<DateKey>(() => `${today.slice(0, 7)}-01`);
  const [selected, setSelected] = useState<DateKey | null>(null);

  const setView = (v: string) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (v === 'month') next.delete('view');
        else next.set('view', v);
        return next;
      },
      { replace: true },
    );

  const openDay = useCallback((d: DateKey) => setSelected(d), []);
  const hasHabits = habits.some((h) => h.status !== 'archived');

  return (
    <div>
      <PageHeader
        title={t.pages.calendar.title}
        subtitle={t.pages.calendar.subtitle}
        actions={
          <>
            <Button variant="secondary" onClick={() => useUI.getState().set({ breakDialog: true })}>
              <Palmtree aria-hidden /> Take a break
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate(`/print?month=${month.slice(0, 7)}`)}
            >
              <Printer aria-hidden />
              <span>
                Print <span className="max-sm:hidden">monthly </span>tracker
              </span>
            </Button>
          </>
        }
      />

      {!hasHabits ? (
        <div className="card">
          <EmptyState
            illustration={<CalendarIllustration />}
            title={t.empty.calendarTitle}
            body={t.empty.calendarBody}
            action={
              <Button asChild>
                <Link to="/habits">
                  <Plus aria-hidden /> Add a habit
                </Link>
              </Button>
            }
          />
        </div>
      ) : (
        <Tabs value={view} onValueChange={setView}>
          <TabsList aria-label="Calendar view" className="mb-5 max-w-full overflow-x-auto">
            <TabsTrigger value="month">
              <CalendarDays aria-hidden /> Month
            </TabsTrigger>
            <TabsTrigger value="year">
              <LayoutGrid aria-hidden /> Year
            </TabsTrigger>
            <TabsTrigger value="pixels">
              <Grid3x3 aria-hidden /> Year in pixels
            </TabsTrigger>
          </TabsList>
          <TabsContent value="month" className="focus-visible:outline-none">
            <MonthView
              month={month}
              onMonthChange={setMonth}
              habits={habits}
              checkIns={checkIns}
              dayLogs={dayLogs}
              today={today}
              weekStart={weekStart}
              onSelectDay={openDay}
            />
          </TabsContent>
          <TabsContent value="year" className="focus-visible:outline-none">
            <YearView
              habits={habits}
              checkIns={checkIns}
              today={today}
              weekStart={weekStart}
              onSelectDay={openDay}
            />
          </TabsContent>
          <TabsContent value="pixels" className="focus-visible:outline-none">
            <YearInPixels
              habits={habits}
              checkIns={checkIns}
              dayLogs={dayLogs}
              today={today}
              weekStart={weekStart}
              userName={profile.name}
            />
          </TabsContent>
        </Tabs>
      )}

      <DayPanel date={selected} today={today} onOpenChange={(o) => !o && setSelected(null)} />
    </div>
  );
}
