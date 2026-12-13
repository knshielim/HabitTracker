import { Check } from 'lucide-react';
import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { Avatar } from '@/components/ui/misc';
import { Label } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { AVATARS } from '@/lib/defaults';
import type { Accent } from '@/lib/types';
import { t } from '@/lib/i18n/en';
import { cn } from '@/lib/utils';

const c = t.settings.pickers;

/** Accent options. Swatch colours mirror the light-mode `--primary` for each `[data-accent]` in index.css. */
export const ACCENTS: { id: Accent; label: string; swatch: string; dark: string }[] = [
  { id: 'fern', label: c.accents.fern, swatch: '#2d7547', dark: '#8fd6a0' },
  { id: 'sunset', label: c.accents.sunset, swatch: '#b44320', dark: '#f5a06e' },
  { id: 'ocean', label: c.accents.ocean, swatch: '#1f5f80', dark: '#7cc3e3' },
  { id: 'rose', label: c.accents.rose, swatch: '#b02a60', dark: '#f496be' },
  { id: 'iris', label: c.accents.iris, swatch: '#5b4bea', dark: '#b2a8ff' },
  { id: 'teal', label: c.accents.teal, swatch: '#0f6e66', dark: '#6ed6c4' },
];

/** Arrow-key handling shared by our custom radio groups (roving tabindex). */
function useRovingRadios<T>(options: T[], value: T, onChange: (v: T) => void) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent) => {
    const i = Math.max(0, options.indexOf(value));
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % options.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp')
      next = (i - 1 + options.length) % options.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = options.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next]);
    refs.current[next]?.focus();
  };
  return { refs, onKeyDown };
}

export function AccentPicker({
  value,
  onChange,
  label = c.accentLabel,
  className,
}: {
  value: Accent;
  onChange: (a: Accent) => void;
  label?: string;
  className?: string;
}) {
  const ids = ACCENTS.map((a) => a.id);
  const { refs, onKeyDown } = useRovingRadios(ids, value, onChange);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('grid grid-cols-3 gap-2 sm:grid-cols-6', className)}
      onKeyDown={onKeyDown}
    >
      {ACCENTS.map((a, i) => {
        const on = a.id === value;
        return (
          <button
            key={a.id}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(a.id)}
            className={cn(
              'flex flex-col items-center gap-1.5 rounded-lg border p-2.5 text-xs font-medium transition-all hover:bg-surface-2',
              on ? 'border-primary bg-primary-soft/60 text-fg' : 'border-border text-fg-muted',
            )}
          >
            <span
              className="relative grid size-8 place-items-center rounded-full shadow-xs"
              style={{ background: `linear-gradient(135deg, ${a.swatch}, ${a.dark})` }}
            >
              {on && <Check className="size-4 text-white" strokeWidth={3} aria-hidden />}
            </span>
            {a.label}
          </button>
        );
      })}
    </div>
  );
}

export function AvatarPicker({
  name,
  value,
  onChange,
  label = c.avatarLabel,
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
  label?: string;
}) {
  const options = ['initials', ...AVATARS];
  const { refs, onKeyDown } = useRovingRadios(
    options,
    options.includes(value) ? value : 'initials',
    onChange,
  );
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-wrap gap-2"
      onKeyDown={onKeyDown}
    >
      {options.map((a, i) => {
        const on = a === value || (a === 'initials' && !options.includes(value));
        return (
          <button
            key={a}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={a === 'initials' ? c.useInitials : c.avatarOption(a)}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(a)}
            className={cn(
              'rounded-full p-0.5 ring-2 ring-offset-2 ring-offset-surface transition-all hover:scale-105',
              on ? 'ring-primary' : 'ring-transparent',
            )}
          >
            <Avatar name={name || c.fallbackName} avatar={a} size={40} />
          </button>
        );
      })}
    </div>
  );
}

/** A labelled switch row with an optional description. */
export function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  children,
}: {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <Label htmlFor={id}>{label}</Label>
        {description && (
          <p id={`${id}-d`} className="mt-0.5 text-xs text-fg-muted">
            {description}
          </p>
        )}
        {children}
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-describedby={description ? `${id}-d` : undefined}
        className="mt-0.5"
      />
    </div>
  );
}
