import type { Mood } from '@/lib/types';
import { cn } from '@/lib/utils';

export const MOODS: { value: Mood; emoji: string; label: string; color: string }[] = [
  { value: 1, emoji: '😞', label: 'Rough', color: '#c9524a' },
  { value: 2, emoji: '😕', label: 'Meh', color: '#d26a3a' },
  { value: 3, emoji: '😐', label: 'Okay', color: '#d6a72c' },
  { value: 4, emoji: '🙂', label: 'Good', color: '#7f9e2f' },
  { value: 5, emoji: '😄', label: 'Great', color: '#3a9558' },
];

export function MoodPicker({ value, onChange, size = 'md' }: { value?: Mood; onChange: (m: Mood | undefined) => void; size?: 'sm' | 'md' }) {
  return (
    <div role="radiogroup" aria-label="Mood" className="flex gap-1.5">
      {MOODS.map((m) => {
        const active = value === m.value;
        return (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={m.label}
            title={m.label}
            onClick={() => onChange(active ? undefined : m.value)}
            className={cn(
              'grid place-items-center rounded-full border-2 transition-all duration-fast hover:scale-110',
              size === 'sm' ? 'size-8 text-base' : 'size-11 text-2xl',
              active ? 'scale-110 border-primary bg-primary-soft' : 'border-transparent bg-surface-2 grayscale-[40%]',
            )}
          >
            <span aria-hidden>{m.emoji}</span>
          </button>
        );
      })}
    </div>
  );
}
