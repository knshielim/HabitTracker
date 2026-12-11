import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Flame, GripVertical, LayoutGrid, List, Plus, Search, Timer, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/PageHeader';
import { HabitIcon } from '@/components/HabitIcon';
import { EmptyState } from '@/components/EmptyState';
import { PlantIllustration, SearchIllustration } from '@/components/Illustrations';
import { useToday } from '@/hooks/useToday';
import { CATEGORIES, CATEGORY_KEYS, TIMES_OF_DAY, TIME_KEYS } from '@/lib/categories';
import { HABIT_COLORS, habitColorVars } from '@/lib/colors';
import { addDays, formatDate, rangeKeys } from '@/lib/date';
import { habitRestRun } from '@/lib/habits/breaks';
import { getCheckIn, isScheduled, isSuccess, scheduleLabel } from '@/lib/habits/schedule';
import { habitRatio } from '@/lib/habits/stats';
import { computeStreak } from '@/lib/habits/streaks';
import { t } from '@/lib/i18n/en';
import type { Category, CheckInMap, DateKey, Habit, HabitStatus, TimeOfDay } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useData, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { useFocus } from '@/features/focus/focusStore';
import { GardenBed } from './GardenBed';
import { HabitMenu } from './HabitMenu';
import { RoutinesTab } from './RoutinesTab';
import { TemplatesTab } from './TemplatesTab';

function Dots({ habit, map, today }: { habit: Habit; map: CheckInMap; today: DateKey }) {
  const days = rangeKeys(addDays(today, -13), today);
  const color = HABIT_COLORS[habit.color].fg;
  const done = days.filter((d) => isSuccess(habit, getCheckIn(map, habit.id, d))).length;
  return (
    <div className="flex gap-[3px]" role="img" aria-label={t.habitsPage.last14(done)}>
      {days.map((d) => {
        const ci = getCheckIn(map, habit.id, d);
        const ok = isSuccess(habit, ci);
        const sched = isScheduled(habit, d);
        return <span key={d} className={cn('size-2.5 rounded-[3px]', !sched && 'opacity-30')} style={{ background: ok ? color : ci?.skipped || ci?.frozen ? `${color}55` : 'rgb(var(--surface-3))' }} title={d} />;
      })}
    </div>
  );
}

function RestBadge({ to, className }: { to: DateKey; className?: string }) {
  const label = t.habitsPage.restingUntil(formatDate(to, { month: 'short', day: 'numeric' }));
  return <Badge className={className} tone="primary" title={label}><span aria-hidden>🌴</span> {t.habitsPage.resting}<span className="sr-only">: {label}</span></Badge>;
}

function useHabitStats(habit: Habit, map: CheckInMap, today: DateKey, ws: 0 | 1) {
  return useMemo(() => ({ streak: computeStreak(habit, map, today, ws), rate: habitRatio(habit, map, addDays(today, -29), today, ws).rate, rest: habitRestRun(habit, map, today) }), [habit, map, today, ws]);
}

function HabitRow({ habit, map, today, ws, sortable }: { habit: Habit; map: CheckInMap; today: DateKey; ws: 0 | 1; sortable: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: habit.id, disabled: !sortable });
  const { streak, rate, rest } = useHabitStats(habit, map, today, ws);
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn('flex items-center gap-3 border-b border-border px-3 py-3 last:border-0 sm:px-4', isDragging && 'relative z-10 rounded-lg bg-surface shadow-pop')}>
      {sortable && (
        <button {...attributes} {...listeners} className="cursor-grab touch-none rounded p-1 text-fg-subtle hover:bg-surface-2 active:cursor-grabbing" aria-label={t.habitsPage.reorderLabel(habit.name)}>
          <GripVertical className="size-4" />
        </button>
      )}
      <HabitIcon emoji={habit.emoji} color={habit.color} />
      <div className="min-w-0 flex-1">
        <Link to={`/habits/${habit.id}`} className="block truncate font-semibold hover:text-primary">{habit.name}</Link>
        <p className="truncate text-xs text-fg-muted">
          {scheduleLabel(habit)} · {TIMES_OF_DAY[habit.timeOfDay].label} · {CATEGORIES[habit.category].label}
          {habit.status !== 'active' && <Badge className="ml-2" tone={habit.status === 'paused' ? 'warning' : 'neutral'}>{habit.status}</Badge>}
          {rest && <RestBadge to={rest.to} className="ml-2" />}
        </p>
      </div>
      <div className="hidden md:block"><Dots habit={habit} map={map} today={today} /></div>
      <div className="hidden w-16 text-right sm:block">
        <p className="text-sm font-bold tabular-nums">{rate}%</p>
        <p className="text-[11px] text-fg-muted">{t.habitsPage.days30}</p>
      </div>
      <div className="w-14 text-right">
        <p className={cn('inline-flex items-center gap-0.5 text-sm font-bold tabular-nums', streak.current > 0 && 'habit-text')} style={habitColorVars(habit.color)}><Flame className="size-3.5" aria-hidden />{streak.current}</p>
        <p className="text-[11px] text-fg-muted">{streak.unit}s</p>
      </div>
      <HabitMenu habit={habit} />
    </li>
  );
}

function HabitGridCard({ habit, map, today, ws }: { habit: Habit; map: CheckInMap; today: DateKey; ws: 0 | 1 }) {
  const { streak, rate, rest } = useHabitStats(habit, map, today, ws);
  const c = HABIT_COLORS[habit.color];
  return (
    <Card interactive className="relative flex flex-col overflow-hidden p-5">
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: c.fg }} />
      <div className="flex items-start justify-between">
        <HabitIcon emoji={habit.emoji} color={habit.color} size="lg" />
        <HabitMenu habit={habit} />
      </div>
      <Link to={`/habits/${habit.id}`} className="mt-3 truncate font-display text-lg font-semibold hover:text-primary">{habit.name}</Link>
      <p className="text-xs text-fg-muted">{scheduleLabel(habit)} · {TIMES_OF_DAY[habit.timeOfDay].label}</p>
      <div className="my-4"><Dots habit={habit} map={map} today={today} /></div>
      <div className="mt-auto grid grid-cols-2 gap-2 rounded-lg bg-surface-2 p-3 text-center">
        <div><p className="habit-text font-display text-lg font-bold" style={habitColorVars(habit.color)}>{streak.current}</p><p className="text-[11px] text-fg-muted">{t.habitsPage.streakUnit(streak.unit)}</p></div>
        <div><p className="font-display text-lg font-bold">{rate}%</p><p className="text-[11px] text-fg-muted">{t.habitsPage.last30}</p></div>
      </div>
      {habit.status !== 'active' && <Badge className="absolute right-12 top-5" tone={habit.status === 'paused' ? 'warning' : 'neutral'}>{habit.status}</Badge>}
      {rest && <RestBadge to={rest.to} className="absolute right-12 top-5" />}
    </Card>
  );
}

export default function HabitsPage() {
  const data = useData();
  const today = useToday();
  const ws = data.profile.settings.weekStart;
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'habits';
  const [view, setView] = useState<'list' | 'grid'>(() => (typeof localStorage !== 'undefined' && localStorage.getItem('sprig-habits-view') === 'grid' ? 'grid' : 'list'));
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<HabitStatus | 'all'>('active');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [tod, setTod] = useState<TimeOfDay | 'all'>('all');
  const openEditor = useUI((s) => s.openEditor);
  const startFocus = useFocus((s) => s.start);
  // Deep link from the PWA "New habit" shortcut: /#/habits?new=1
  useEffect(() => {
    if (params.get('new') !== '1') return;
    openEditor();
    const next = new URLSearchParams(params);
    next.delete('new');
    setParams(next, { replace: true });
  }, [params, setParams, openEditor]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return data.habits.filter((h) => (status === 'all' || h.status === status) && (cat === 'all' || h.category === cat) && (tod === 'all' || h.timeOfDay === tod) && (!needle || h.name.toLowerCase().includes(needle) || (h.why ?? '').toLowerCase().includes(needle)));
  }, [data.habits, q, status, cat, tod]);
  const filtersActive = !!q || cat !== 'all' || tod !== 'all';
  const sortable = view === 'list' && !filtersActive;
  const counts = { active: data.habits.filter((h) => h.status === 'active').length, paused: data.habits.filter((h) => h.status === 'paused').length, archived: data.habits.filter((h) => h.status === 'archived').length };

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = data.habits.map((h) => h.id);
    const from = ids.indexOf(String(e.active.id));
    const to = ids.indexOf(String(e.over.id));
    useStore.getState().reorderHabits(arrayMove(ids, from, to));
  };
  const setViewPersist = (v: 'list' | 'grid') => {
    setView(v);
    try { localStorage.setItem('sprig-habits-view', v); } catch { /* ignore */ }
  };
  const durationHabits = data.habits.filter((h) => h.type === 'duration' && h.status === 'active');

  return (
    <div>
      <PageHeader title={t.pages.habits.title} subtitle={t.pages.habits.subtitle(counts)} actions={<Button onClick={() => openEditor()}><Plus /> {t.actions.newHabit}</Button>} />

      {params.get('focus') && (
        <Card className="mb-5 flex flex-col gap-3 border-primary/30 bg-primary-soft p-4 sm:flex-row sm:items-center">
          <Timer className="size-5 shrink-0 text-primary" aria-hidden />
          <p className="flex-1 text-sm font-medium">{durationHabits.length ? t.habitsPage.focusPick : t.habitsPage.focusNone}</p>
          <div className="flex flex-wrap gap-2">
            {durationHabits.map((h) => (
              <Button key={h.id} size="sm" variant="secondary" onClick={() => { startFocus(h.id, h.target ?? 25, today); setParams({}); }}>{h.emoji} {h.name}</Button>
            ))}
            <button onClick={() => setParams({})} className="rounded-md p-1.5 text-fg-muted hover:bg-surface" aria-label={t.habitsPage.dismiss}><X className="size-4" /></button>
          </div>
        </Card>
      )}

      <Tabs value={tab} onValueChange={(v) => setParams(v === 'habits' ? {} : { tab: v }, { replace: true })}>
        <TabsList className="mb-5">
          <TabsTrigger value="habits">{t.habitsPage.tabs.habits}</TabsTrigger>
          <TabsTrigger value="routines">{t.habitsPage.tabs.routines}</TabsTrigger>
          <TabsTrigger value="templates">{t.habitsPage.tabs.templates}</TabsTrigger>
        </TabsList>

        <TabsContent value="habits">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.habitsPage.search} aria-label={t.habitsPage.searchLabel} className="pl-9" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented size="sm" label={t.habitsPage.status.label} value={status} onChange={setStatus} options={(['active', 'paused', 'archived', 'all'] as const).map((v) => ({ value: v, label: t.habitsPage.status[v] }))} />
              <Select aria-label={t.habitsPage.categoryLabel} value={cat} onChange={(e) => setCat(e.target.value as Category | 'all')} className="h-9 w-[150px] text-xs">
                <option value="all">{t.habitsPage.allCategories}</option>
                {CATEGORY_KEYS.map((c) => <option key={c} value={c}>{CATEGORIES[c].emoji} {CATEGORIES[c].label}</option>)}
              </Select>
              <Select aria-label={t.habitsPage.timeLabel} value={tod} onChange={(e) => setTod(e.target.value as TimeOfDay | 'all')} className="h-9 w-[140px] text-xs">
                <option value="all">{t.habitsPage.anyTime}</option>
                {TIME_KEYS.map((k) => <option key={k} value={k}>{TIMES_OF_DAY[k].emoji} {TIMES_OF_DAY[k].label}</option>)}
              </Select>
              <Segmented size="sm" label={t.habitsPage.view.label} value={view} onChange={setViewPersist} options={[{ value: 'list', label: <span className="sr-only">{t.habitsPage.view.listSr}</span>, icon: <List />, title: t.habitsPage.view.list }, { value: 'grid', label: <span className="sr-only">{t.habitsPage.view.gridSr}</span>, icon: <LayoutGrid />, title: t.habitsPage.view.grid }]} />
            </div>
          </div>

          {data.habits.length === 0 ? (
            <Card><EmptyState illustration={<PlantIllustration />} title={t.empty.habitsTitle} body={t.empty.habitsBody} action={<div className="flex gap-2"><Button onClick={() => openEditor()}><Plus /> {t.habitsPage.create}</Button><Button variant="secondary" onClick={() => setParams({ tab: 'templates' })}>{t.habitsPage.browseTemplates}</Button></div>} /></Card>
          ) : filtered.length === 0 ? (
            <Card><EmptyState illustration={<SearchIllustration />} title={t.empty.searchTitle} body={status !== 'active' && !filtersActive ? t.habitsPage.noneWithStatus(status) : t.empty.searchBody} action={filtersActive ? <Button variant="secondary" onClick={() => { setQ(''); setCat('all'); setTod('all'); }}>{t.habitsPage.clearFilters}</Button> : undefined} /></Card>
          ) : view === 'list' ? (
            <Card className="overflow-hidden">
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={filtered.map((h) => h.id)} strategy={verticalListSortingStrategy}>
                  <ul aria-label={t.habitsPage.listLabel}>
                    {filtered.map((h) => <HabitRow key={h.id} habit={h} map={data.checkIns} today={today} ws={ws} sortable={sortable} />)}
                  </ul>
                </SortableContext>
              </DndContext>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filtered.map((h) => <HabitGridCard key={h.id} habit={h} map={data.checkIns} today={today} ws={ws} />)}
            </div>
          )}
          {sortable && filtered.length > 1 && <p className="mt-3 text-xs text-fg-muted">{t.habitsPage.reorderTip}</p>}
          <GardenBed habits={data.habits} map={data.checkIns} today={today} ws={ws} />
        </TabsContent>
        <TabsContent value="routines"><RoutinesTab /></TabsContent>
        <TabsContent value="templates"><TemplatesTab /></TabsContent>
      </Tabs>
    </div>
  );
}
