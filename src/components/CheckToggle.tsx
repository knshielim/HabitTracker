import { cn } from '@/lib/utils';

/** Circular animated checkbox. Uses aria-pressed semantics via role=checkbox. */
export function CheckToggle({ checked, onToggle, label, color = 'rgb(var(--success))', size = 28, partial = 0, disabled, variant = 'check' }: { checked: boolean; onToggle: () => void; label: string; color?: string; size?: number; partial?: number; disabled?: boolean; variant?: 'check' | 'skip' | 'frozen' }) {
  const r = size / 2 - 2;
  const c = 2 * Math.PI * r;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={cn('relative grid shrink-0 place-items-center rounded-full transition-transform duration-fast active:scale-90 disabled:cursor-not-allowed disabled:opacity-60', !checked && 'hover:scale-105')}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill={checked ? color : 'transparent'} stroke={checked ? color : 'rgb(var(--fg-subtle) / 0.6)'} strokeWidth={2} style={{ transition: 'fill 200ms, stroke 200ms' }} />
        {!checked && partial > 0 && (
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, partial))} style={{ transition: 'stroke-dashoffset 400ms var(--ease-out)' }} />
        )}
      </svg>
      {variant === 'skip' && !checked && <span className="relative text-[11px]" aria-hidden>😴</span>}
      {variant === 'frozen' && !checked && <span className="relative text-[11px]" aria-hidden>🧊</span>}
      {checked && (
        <svg viewBox="0 0 24 24" width={size * 0.55} height={size * 0.55} className="relative" aria-hidden>
          <path
            d="M5 12.5 10 17.5 19 7.5"
            fill="none"
            stroke="rgb(var(--surface))"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="check-draw"
          />
        </svg>
      )}
      {checked && variant === 'check' && (
        // A little leaf sprouts from every completed check-in.
        <svg viewBox="0 0 12 12" width={size * 0.42} height={size * 0.42} className="absolute -right-1 -top-1.5 animate-pop-in" aria-hidden>
          <path d="M1 11C1 5 5 1 11 1c0 6-4 10-10 10Z" fill="rgb(var(--leaf))" stroke="rgb(var(--surface))" strokeWidth="1.2" />
        </svg>
      )}
    </button>
  );
}
