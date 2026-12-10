import { Home, Search } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/misc';
import { useUI } from '@/store/ui';

/** A seed that hasn't sprouted: an empty pot with a tiny curious shoot and a question mark. */
function UnsproutedIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 200" className={className} aria-hidden>
      <ellipse cx="120" cy="184" rx="84" ry="9" fill="rgb(var(--surface-3))" />
      <circle cx="186" cy="44" r="16" fill="rgb(var(--sun))" opacity=".85" />
      <g className="origin-[120px_128px] animate-sway">
        <path d="M120 128v-26" stroke="rgb(var(--primary))" strokeWidth="5" strokeLinecap="round" />
        <path d="M120 110c-12 0-19-7-20-18 12 0 19 7 20 18Z" fill="rgb(var(--leaf))" />
      </g>
      <path d="M78 136h84l-11 46H89z" fill="rgb(var(--clay))" />
      <rect x="70" y="124" width="100" height="18" rx="8" fill="rgb(var(--clay))" />
      <rect x="70" y="124" width="100" height="6" rx="3" fill="#fff" opacity=".2" />
      <text x="146" y="92" fontSize="34" fontWeight="700" fill="rgb(var(--fg-subtle))" fontFamily="'Fraunces Variable', Georgia, serif">
        ?
      </text>
      <circle cx="58" cy="70" r="4" fill="rgb(var(--primary-soft))" />
      <circle cx="44" cy="96" r="2.5" fill="rgb(var(--primary-soft))" />
    </svg>
  );
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export default function NotFoundPage() {
  const { pathname } = useLocation();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <div className="grid min-h-[70dvh] place-items-center py-10">
      <div className="flex max-w-md flex-col items-center text-center">
        <UnsproutedIllustration className="w-56 sm:w-64" />
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-fg-muted">404 · Page not found</p>
        <h1 ref={headingRef} tabIndex={-1} className="mt-2 font-display text-2xl font-bold tracking-tight outline-none sm:text-3xl">
          This page hasn’t sprouted yet
        </h1>
        <p className="mt-2 text-sm text-fg-muted">
          We looked everywhere, but <code className="rounded bg-surface-2 px-1.5 py-0.5 text-xs">{pathname}</code> doesn’t exist. Let’s get you back to growing.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link to="/">
              <Home aria-hidden /> Back to today
            </Link>
          </Button>
          <Button variant="secondary" onClick={() => useUI.getState().set({ palette: true })}>
            <Search aria-hidden /> Search Sprig <Kbd className="ml-1">{isMac ? '⌘K' : 'Ctrl K'}</Kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}
