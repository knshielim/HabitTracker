import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { TEMPLATES } from '@/data/templates';
import { useHabitActions } from '@/hooks/useHabitActions';
import { useToday } from '@/hooks/useToday';
import { TIMES_OF_DAY } from '@/lib/categories';
import { t } from '@/lib/i18n/en';
import type { InsightAction } from '@/lib/insights/types';
import type { TimeOfDay } from '@/lib/types';
import { toast } from '@/lib/toast';
import { selectActive, useStore } from '@/store/store';
import { useUI } from '@/store/ui';

const findHabit = (id: unknown) => (typeof id === 'string' ? selectActive(useStore.getState()).habits.find((h) => h.id === id) : undefined);

/** Returns a handler that executes an insight's call-to-action (navigate or run a named command). */
export function useInsightAction() {
  const navigate = useNavigate();
  const today = useToday();
  const { toggle, setStatus } = useHabitActions();

  return useCallback(
    (action: InsightAction) => {
      const p = action.payload ?? {};
      switch (action.command) {
        case 'check-in': {
          const h = findHabit(p.habitId);
          if (h) toggle(h, today);
          break;
        }
        case 'pause-habit': {
          const h = findHabit(p.habitId);
          if (h) setStatus(h, 'paused');
          break;
        }
        case 'rest-habit': {
          const h = findHabit(p.habitId);
          if (h) useUI.getState().set({ breakDialog: true, breakHabitId: h.id, coach: false });
          break;
        }
        case 'add-template': {
          const id = String(p.templateId ?? '');
          const added = useStore.getState().addFromTemplate(id);
          const tpl = TEMPLATES.find((x) => x.id === id);
          if (added) toast({ title: `Added “${tpl?.name ?? 'new habit'}”`, description: 'Small start, big future. You’ve got this!', emoji: tpl?.emoji ?? '🌱', tone: 'success' });
          else toast({ title: 'Couldn’t find that template', tone: 'danger' });
          break;
        }
        case 'apply-tuning': {
          const h = findHabit(p.habitId);
          const target = Number(p.target);
          if (h && Number.isFinite(target) && target > 0) {
            const prev = h.target;
            useStore.getState().updateHabit(h.id, { target });
            toast({
              title: `${h.name} target set to ${target}`,
              emoji: '🎚️',
              tone: 'success',
              action: { label: 'Undo', onClick: () => useStore.getState().updateHabit(h.id, { target: prev }) },
            });
          }
          break;
        }
        case 'set-time-of-day': {
          const h = findHabit(p.habitId);
          const slot = String(p.timeOfDay);
          if (h && slot in TIMES_OF_DAY) {
            const prev = h.timeOfDay;
            const next = slot as TimeOfDay;
            useStore.getState().updateHabit(h.id, { timeOfDay: next });
            toast({
              title: t.toasts.movedTime(h.name, TIMES_OF_DAY[next].label.toLowerCase()),
              emoji: TIMES_OF_DAY[next].emoji,
              tone: 'success',
              action: { label: 'Undo', onClick: () => useStore.getState().updateHabit(h.id, { timeOfDay: prev }) },
            });
          }
          break;
        }
        case 'weekly-review':
          useUI.getState().set({ review: true, coach: false });
          break;
        default:
          break;
      }
      if (action.to) {
        if (useUI.getState().coach) useUI.getState().set({ coach: false });
        navigate(action.to);
      }
    },
    [navigate, today, toggle, setStatus],
  );
}
