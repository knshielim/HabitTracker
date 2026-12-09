import * as P from '@radix-ui/react-popover';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export const PopoverClose = P.Close;

export function PopoverContent({ children, className, align = 'end' }: { children: ReactNode; className?: string; align?: 'start' | 'center' | 'end' }) {
  return (
    <P.Portal>
      <P.Content align={align} sideOffset={8} className={cn('z-modal rounded-lg border border-border bg-surface p-3 shadow-pop data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95', className)}>
        {children}
      </P.Content>
    </P.Portal>
  );
}
