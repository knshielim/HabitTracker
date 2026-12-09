import { Maximize2, Minimize2, Pause, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ProgressRing } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { HABIT_COLORS } from '@/lib/colors';
import { sounds, confetti } from '@/lib/feedback';
import { startNoise, stopNoise } from '@/lib/soundscape';
import { toast } from '@/lib/toast';
import { selectActive, useStore } from '@/store/store';
import { celebrateAfterCheckIn } from '@/hooks/useHabitActions';
import { focusElapsed, useFocus } from './focusStore';

const fmt = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** Floating focus timer. Keeps running while you navigate; shows a countdown in the tab title. */
export default function FocusWidget() {
  const f = useFocus();
  const habit = useStore((s) => selectActive(s).habits.find((h) => h.id === f.habitId));
  const soundscape = useStore((s) => selectActive(s).profile.settings.soundscape);
  const [, setTick] = useState(0);
  const [noise, setNoise] = useState(false);
  const finished = useRef(false);
  const total = f.durationMin * 60_000;
  const elapsed = focusElapsed(f);
  const remaining = total - elapsed;
  const running = !!f.startedAt;

  const finish = (complete: boolean) => {
    const st = useFocus.getState();
    const minutes = Math.round(focusElapsed(st) / 60_000);
    if (habit && st.date && minutes > 0) {
      const d = selectActive(useStore.getState());
      const before = d.habits.filter((h) => d.checkIns[`${h.id}|${st.date}`]?.completed).length;
      useStore.getState().logFocus(habit.id, minutes, st.date);
      toast({ title: `${minutes} min logged for ${habit.name}`, emoji: '⏱️', tone: complete ? 'celebrate' : 'default' });
      celebrateAfterCheckIn(st.date, before);
    } else if (habit) toast({ title: 'Session ended — under a minute, nothing logged' });
    stopNoise();
    setNoise(false);
    st.reset();
    document.title = 'Sprig — tiny habits, real growth';
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTick((x) => x + 1), 500);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!habit) return;
    document.title = running ? `${fmt(remaining)} · ${habit.name}` : `⏸ ${fmt(remaining)} · ${habit.name}`;
    if (remaining <= 0 && !finished.current) {
      finished.current = true;
      if (selectActive(useStore.getState()).profile.settings.sounds) sounds.celebrate();
      void confetti('small');
      finish(true);
    }
    if (remaining > 0) finished.current = false;
  });

  useEffect(() => () => stopNoise(), []);

  if (!f.habitId || !habit) return null;
  const color = HABIT_COLORS[habit.color].fg;
  const pctDone = Math.min(100, (elapsed / total) * 100);

  const toggleNoise = () => {
    if (noise) stopNoise();
    else startNoise(soundscape === 'off' ? 'brown' : soundscape);
    setNoise(!noise);
  };

  if (f.minimized) {
    return (
      <button onClick={() => f.setMinimized(false)} className="no-print fixed bottom-20 right-4 z-overlay flex items-center gap-2 rounded-full border border-border bg-surface py-1.5 pl-1.5 pr-4 shadow-pop lg:bottom-6" aria-label={`Focus timer for ${habit.name}: ${fmt(remaining)} left. Expand.`}>
        <ProgressRing value={pctDone} size={32} stroke={4} color={color}><span className="text-xs">{habit.emoji}</span></ProgressRing>
        <span className="font-display text-sm font-bold tabular-nums">{fmt(remaining)}</span>
      </button>
    );
  }

  return (
    <section aria-label="Focus timer" className="no-print fixed bottom-20 right-4 z-overlay w-[280px] rounded-xl border border-border bg-surface p-5 shadow-pop lg:bottom-6">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">Focus session</p>
          <p className="truncate font-semibold">{habit.emoji} {habit.name}</p>
        </div>
        <button onClick={() => f.setMinimized(true)} className="rounded-md p-1.5 text-fg-muted hover:bg-surface-2" aria-label="Minimise timer"><Minimize2 className="size-4" /></button>
      </div>
      <div className="my-4 flex justify-center">
        <ProgressRing value={pctDone} size={150} stroke={10} color={color}>
          <div className="text-center">
            <p className="font-display text-3xl font-bold tabular-nums" aria-live="off">{fmt(remaining)}</p>
            <p className="text-xs text-fg-muted">of {f.durationMin} min</p>
          </div>
        </ProgressRing>
      </div>
      <p className="sr-only" aria-live="polite">{running ? '' : 'Timer paused'}</p>
      <div className="flex items-center justify-center gap-2">
        <Button size="icon" variant="secondary" onClick={toggleNoise} aria-label={noise ? 'Stop soundscape' : 'Play focus soundscape'} aria-pressed={noise}>{noise ? <Volume2 /> : <VolumeX />}</Button>
        {running ? <Button onClick={f.pause} className="w-24"><Pause /> Pause</Button> : <Button onClick={f.resume} className="w-24"><Play /> Resume</Button>}
        <Button size="icon" variant="secondary" onClick={() => finish(false)} aria-label="Finish and log minutes"><Square /></Button>
      </div>
      <p className="mt-3 text-center text-[11px] text-fg-muted">Keeps running while you browse <Maximize2 className="inline size-3" aria-hidden /></p>
    </section>
  );
}
