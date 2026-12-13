import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import { useToasts, type ToastItem } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { useUI } from '@/store/ui';

function ToastView({ t }: { t: ToastItem }) {
  const dismiss = useToasts((s) => s.dismiss);
  // Reduced motion: toasts appear and leave at once, never sitting half-transparent mid-fade.
  const reduce = useReducedMotion();
  useEffect(() => {
    const id = window.setTimeout(() => dismiss(t.id), t.duration);
    return () => window.clearTimeout(id);
  }, [t.id, t.duration, dismiss]);
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 8, scale: 0.96, transition: { duration: 0.15 } }}
      className={cn(
        'pointer-events-auto flex w-full items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 shadow-pop',
        t.tone === 'celebrate' && 'border-primary/30 bg-gradient-to-r from-primary-soft to-surface',
        t.tone === 'danger' && 'border-danger/30',
      )}
      role="status"
    >
      {t.emoji && <span className="text-xl" aria-hidden>{t.emoji}</span>}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-fg">{t.title}</p>
        {t.description && <p className="mt-0.5 text-xs text-fg-muted">{t.description}</p>}
      </div>
      {t.action && (
        <button
          className="rounded-md px-2.5 py-1 text-sm font-semibold text-primary hover:bg-primary-soft"
          onClick={() => {
            t.action!.onClick();
            dismiss(t.id);
          }}
        >
          {t.action.label}
        </button>
      )}
      <button className="rounded-md p-1 text-fg-subtle hover:bg-surface-2 hover:text-fg" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
        <X className="size-4" />
      </button>
    </motion.div>
  );
}

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  // Side sheets (the coach, the calendar day panel) keep inputs at the bottom: on phones toasts
  // move to the top, on desktop they sit just left of the 440px sheet so they never cover them.
  const sheet = useUI((s) => s.coach || s.sheets > 0);
  return (
    <div
      data-toaster
      aria-live="polite"
      aria-atomic="false"
      className={cn(
        'pointer-events-none fixed inset-x-0 z-toast flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:left-auto lg:w-[380px] lg:items-end lg:px-0',
        sheet ? 'top-3 lg:top-auto lg:right-[calc(440px+1.5rem)]' : 'bottom-20 lg:right-6',
      )}
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastView key={t.id} t={t} />
        ))}
      </AnimatePresence>
    </div>
  );
}
