import { useId } from 'react';
import { cn } from '@/lib/utils';

export function Logomark({ size = 32, className }: { size?: number; className?: string }) {
  // Unique gradient id per instance: a hidden copy (e.g. the desktop sidebar) must not own the shared id.
  const id = `sprig-lm-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cn('shrink-0', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7B6CFF" />
          <stop offset="1" stopColor="#4B3BD9" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${id})`} />
      <path d="M17 34.5 27.5 45 44.5 25" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44.5 25c-.6-7.6 4.4-12.8 12-13.4.6 7.6-4.4 12.8-12 13.4Z" fill="#6EE7A0" />
      <path d="M44.5 25c2.6-3.6 5.6-6.6 9.2-9" fill="none" stroke="#2F9E62" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Logomark size={size} />
      <span className="font-display text-[1.35rem] font-bold tracking-tight text-fg">sprig</span>
    </span>
  );
}
