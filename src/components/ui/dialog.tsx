import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useUI } from '@/store/ui';
import { cn } from '@/lib/utils';

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

/** Tapping a toast (e.g. its Undo) shouldn't count as a click outside and close the dialog underneath. */
const keepOpenForToasts = (e: { target: EventTarget | null; preventDefault: () => void }) => {
  if (e.target instanceof Element && e.target.closest('[data-toaster]')) e.preventDefault();
};

export function DialogContent({ children, className, title, description, hideTitle, size = 'md' }: { children: ReactNode; className?: string; title: ReactNode; description?: ReactNode; hideTitle?: boolean; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const w = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size];
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-modal bg-[rgb(10_10_20/0.45)] backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <D.Content
        onInteractOutside={keepOpenForToasts}
        className={cn(
          'fixed left-1/2 top-1/2 z-modal flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border border-border bg-surface shadow-pop duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          w,
          className,
        )}
      >
        <div className={cn('flex items-start justify-between gap-4 px-6 pt-6', hideTitle && 'sr-only')}>
          <div>
            <D.Title className="font-display text-lg font-semibold">{title}</D.Title>
            {description ? <D.Description className="mt-1 text-sm text-fg-muted">{description}</D.Description> : <D.Description className="sr-only">{typeof title === 'string' ? title : 'Dialog'}</D.Description>}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-4">{children}</div>
        <D.Close className="absolute right-4 top-4 rounded-md p-1.5 text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg" aria-label="Close">
          <X className="size-4" />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}

/** A slide-over panel (side sheet) built on Dialog. */
export function SheetContent({ children, title, description, side = 'right', className }: { children: ReactNode; title: ReactNode; description?: ReactNode; side?: 'right' | 'left' | 'bottom'; className?: string }) {
  const pos = {
    right: 'inset-y-0 right-0 h-full w-[min(440px,100vw)] border-l data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right',
    left: 'inset-y-0 left-0 h-full w-[min(300px,88vw)] border-r data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left',
    bottom: 'inset-x-0 bottom-0 max-h-[90dvh] rounded-t-2xl border-t data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom',
  }[side];
  useEffect(() => {
    if (side !== 'right') return;
    const bump = (n: number) => useUI.getState().set({ sheets: Math.max(0, useUI.getState().sheets + n) });
    bump(1);
    return () => bump(-1);
  }, [side]);
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-modal bg-[rgb(10_10_20/0.4)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <D.Content onInteractOutside={keepOpenForToasts} className={cn('fixed z-modal flex flex-col border-border bg-surface shadow-pop duration-300 data-[state=closed]:animate-out data-[state=open]:animate-in', pos, className)}>
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <D.Title className="truncate font-display text-lg font-semibold">{title}</D.Title>
            {description ? <D.Description className="mt-0.5 text-sm text-fg-muted">{description}</D.Description> : <D.Description className="sr-only">{typeof title === 'string' ? title : 'Panel'}</D.Description>}
          </div>
          <D.Close className="rounded-md p-1.5 text-fg-muted hover:bg-surface-2 hover:text-fg" aria-label="Close">
            <X className="size-4" />
          </D.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </D.Content>
    </D.Portal>
  );
}
