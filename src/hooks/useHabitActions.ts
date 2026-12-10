import { useCallback } from 'react';
import { dayRatio } from '@/lib/habits/stats';
import { isSuccess } from '@/lib/habits/schedule';
import { confetti, haptic, sounds } from '@/lib/feedback';
import { t } from '@/lib/i18n/en';
import { toast, undoToast } from '@/lib/toast';
import type { CheckIn, DateKey, Habit } from '@/lib/types';
import { selectActive, useStore } from '@/store/store';

function soundsOn() {
  return selectActive(useStore.getState()).profile.settings.sounds;
}

/** Celebrate milestones that a check-in may have triggered. */
export function celebrateAfterCheckIn(date: DateKey, before: number) {
  const s = useStore.getState();
  const d = selectActive(s);
  const r = dayRatio(d.habits, d.checkIns, date, d.profile.settings.weekStart);
  if (r.due > 0 && r.done === r.due && before < r.due) {
    void confetti('big');
    if (soundsOn()) sounds.celebrate();
    toast({ title: t.toasts.perfectDay, tone: 'celebrate', emoji: '🎉' });
  }
  const unlocked = s.syncAchievements(date);
  for (const a of unlocked) {
    void confetti('small');
    toast({ title: `Achievement unlocked: ${a.name}`, description: a.description, emoji: a.emoji, tone: 'celebrate', duration: 5000 });
  }
  const challenges = s.syncChallenges(date);
  for (const c of challenges) {
    const h = d.habits.find((x) => x.id === c.habitId);
    void confetti('big');
    toast({ title: `${c.length}-day challenge complete!`, description: h ? `You finished ${h.name}. Legendary.` : undefined, emoji: '🏆', tone: 'celebrate', duration: 6000 });
  }
}

export function useHabitActions() {
  const toggle = useCallback((habit: Habit, date: DateKey, opts: { silent?: boolean } = {}) => {
    const s = useStore.getState();
    const d = selectActive(s);
    const before = dayRatio(d.habits, d.checkIns, date, d.profile.settings.weekStart).done;
    const { prev, next } = s.toggleCheckIn(habit.id, date);
    const done = next ? isSuccess(habit, next) : false;
    haptic();
    if (soundsOn()) (done ? sounds.check : sounds.uncheck)();
    if (!opts.silent) {
      undoToast(done ? t.toasts.checked(habit.name) : t.toasts.unchecked(habit.name), () => useStore.getState().restoreCheckIn(habit.id, date, prev), done ? habit.emoji : undefined);
    }
    if (done) celebrateAfterCheckIn(date, before);
    return done;
  }, []);

  const add = useCallback((habit: Habit, date: DateKey, delta: number) => {
    const s = useStore.getState();
    const d = selectActive(s);
    const before = dayRatio(d.habits, d.checkIns, date, d.profile.settings.weekStart).done;
    const { prev, next } = s.addValue(habit.id, date, delta);
    const wasDone = isSuccess(habit, prev);
    const nowDone = isSuccess(habit, next);
    if (soundsOn()) (nowDone && !wasDone ? sounds.check : sounds.tick)();
    if (nowDone && !wasDone) {
      haptic();
      undoToast(t.toasts.checked(habit.name), () => useStore.getState().restoreCheckIn(habit.id, date, prev), habit.emoji);
      celebrateAfterCheckIn(date, before);
    }
  }, []);

  const skip = useCallback((habit: Habit, date: DateKey) => {
    const { prev, next } = useStore.getState().skipDay(habit.id, date);
    if (next?.skipped) undoToast(t.toasts.skipped(habit.name), () => useStore.getState().restoreCheckIn(habit.id, date, prev), '😴');
  }, []);

  const slip = useCallback((habit: Habit, date: DateKey) => {
    const { prev } = useStore.getState().logSlip(habit.id, date);
    undoToast('Slip logged — tomorrow is a fresh start 🌱', () => useStore.getState().restoreCheckIn(habit.id, date, prev));
  }, []);

  const tiny = useCallback((habit: Habit, date: DateKey) => {
    const s = useStore.getState();
    const d = selectActive(s);
    const before = dayRatio(d.habits, d.checkIns, date, d.profile.settings.weekStart).done;
    const { prev } = s.logTiny(habit.id, date);
    haptic();
    if (soundsOn()) sounds.check();
    undoToast(t.toasts.tiny(habit.name), () => useStore.getState().restoreCheckIn(habit.id, date, prev), '🌱');
    celebrateAfterCheckIn(date, before);
  }, []);

  const deleteHabit = useCallback((habit: Habit) => {
    const snap = useStore.getState().deleteHabit(habit.id);
    if (snap) undoToast(t.toasts.deleted(habit.name), () => useStore.getState().restoreHabit(snap), '🗑️');
  }, []);

  const setStatus = useCallback((habit: Habit, status: Habit['status']) => {
    const prev = habit.status;
    useStore.getState().updateHabit(habit.id, { status });
    const verb = status === 'paused' ? 'Paused' : status === 'archived' ? 'Archived' : 'Resumed';
    undoToast(`${verb} “${habit.name}”`, () => useStore.getState().updateHabit(habit.id, { status: prev }));
  }, []);

  const completeRoutine = useCallback((routineId: string, date: DateKey) => {
    const s = useStore.getState();
    const d = selectActive(s);
    const before = dayRatio(d.habits, d.checkIns, date, d.profile.settings.weekStart).done;
    const r = d.routines.find((x) => x.id === routineId);
    const prevs = s.completeRoutine(routineId, date);
    if (!prevs.length) {
      toast({ title: 'Routine already complete ✨' });
      return;
    }
    if (soundsOn()) sounds.celebrate();
    undoToast(`${r?.name ?? 'Routine'} complete — ${prevs.length} habit${prevs.length === 1 ? '' : 's'} checked`, () => {
      const st = useStore.getState();
      for (const p of prevs) st.restoreCheckIn(p.habitId, date, p.value === -1 ? undefined : (p as CheckIn));
    }, r?.emoji);
    celebrateAfterCheckIn(date, before);
  }, []);

  return { toggle, add, skip, tiny, slip, deleteHabit, setStatus, completeRoutine };
}
