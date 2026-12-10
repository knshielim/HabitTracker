import { useId } from 'react';
import { cn } from '@/lib/utils';

export function Logomark({ size = 32, className }: { size?: number; className?: string }) {
  // Unique gradient id per instance: a hidden copy (e.g. the desktop sidebar) must not own the shared id.
  const id = `sprig-lm-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cn('shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3E9461" />
          <stop offset="1" stopColor="#245E3A" />
        </linearGradient>
      </defs>
      <path d="M26 0H54a10 10 0 0 1 10 10V38a26 26 0 0 1-26 26H10A10 10 0 0 1 0 54V26A26 26 0 0 1 26 0Z" fill={`url(#${id})`} />
      <path d="M16 34.5 26.5 45 43.5 25" fill="none" stroke="#FFF7E6" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M43.5 25c-.6-7.6 4.4-12.8 12-13.4.6 7.6-4.4 12.8-12 13.4Z" fill="#F6C96B" />
      <path d="M43.5 25c2.6-3.6 5.6-6.6 9.2-9" fill="none" stroke="#C98A1E" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Logomark size={size} />
      <span className="relative font-display text-[1.5rem] font-bold leading-none tracking-tight text-fg">
        sprig
        <svg viewBox="0 0 60 8" className="absolute -bottom-2 left-0 w-full text-leaf" aria-hidden>
          <path d="M1 5c8-3 16 2 26-1s20-2 32 0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
    </span>
  );
}
