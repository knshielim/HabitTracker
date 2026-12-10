/** Original inline-SVG illustrations for empty states. They use theme tokens so they adapt to dark mode. */
const P = 'rgb(var(--primary))';
const PS = 'rgb(var(--primary-soft))';
const S3 = 'rgb(var(--surface-3))';
const SU = 'rgb(var(--surface))';
const G = 'rgb(var(--leaf))';

export function PlantIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden>
      <ellipse cx="100" cy="146" rx="70" ry="8" fill={S3} />
      <circle cx="152" cy="34" r="14" fill="rgb(var(--sun))" opacity=".8" />
      <path d="M100 112V62" stroke={G} strokeWidth="5" strokeLinecap="round" />
      <path d="M100 84c-20 0-32-12-34-30 20 0 32 12 34 30Z" fill={G} opacity=".85" />
      <path d="M100 72c16-2 28-14 30-32-18 2-28 14-30 32Z" fill="#6ee7a0" />
      <path d="M70 108h60l-8 38H78z" fill={P} />
      <rect x="64" y="100" width="72" height="14" rx="6" fill={P} />
      <rect x="64" y="100" width="72" height="5" rx="2.5" fill="#fff" opacity=".2" />
    </svg>
  );
}

export function CalendarIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden>
      <ellipse cx="100" cy="148" rx="72" ry="7" fill={S3} />
      <rect x="40" y="30" width="120" height="110" rx="16" fill={SU} stroke={S3} strokeWidth="3" />
      <rect x="40" y="30" width="120" height="28" rx="14" fill={P} />
      <rect x="62" y="20" width="8" height="20" rx="4" fill={PS} />
      <rect x="130" y="20" width="8" height="20" rx="4" fill={PS} />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3, 4].map((c) => <rect key={`${r}${c}`} x={52 + c * 20} y={68 + r * 17} width="14" height="11" rx="3" fill={(r * 5 + c) % 3 === 0 ? G : S3} opacity={(r * 5 + c) % 3 === 0 ? 0.85 : 1} />),
      )}
    </svg>
  );
}

export function TrophyIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden>
      <ellipse cx="100" cy="148" rx="60" ry="7" fill={S3} />
      <path d="M70 30h60v26a30 30 0 0 1-60 0z" fill="#f59e0b" />
      <path d="M70 38H54a16 16 0 0 0 18 22M130 38h16a16 16 0 0 1-18 22" fill="none" stroke="#f59e0b" strokeWidth="6" />
      <rect x="93" y="84" width="14" height="26" fill="#d97706" />
      <rect x="74" y="108" width="52" height="14" rx="5" fill={P} />
      <rect x="66" y="122" width="68" height="16" rx="6" fill={P} opacity=".85" />
      <path d="m100 40 4 9 10 1-7.5 6.5 2.3 9.7L100 61l-8.8 5.2 2.3-9.7L86 50l10-1z" fill="#fff" opacity=".9" />
    </svg>
  );
}

export function JournalIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden>
      <ellipse cx="100" cy="148" rx="66" ry="7" fill={S3} />
      <rect x="52" y="24" width="96" height="116" rx="12" fill={P} />
      <rect x="60" y="24" width="88" height="116" rx="10" fill={SU} stroke={S3} strokeWidth="2" />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="72" y={46 + i * 16} width={i === 4 ? 40 : 64} height="6" rx="3" fill={S3} />)}
      <path d="m132 112 22-34 8 5-22 34-10 4z" fill="#f59e0b" />
    </svg>
  );
}

export function ChartIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden>
      <ellipse cx="100" cy="148" rx="72" ry="7" fill={S3} />
      <rect x="36" y="26" width="128" height="112" rx="16" fill={SU} stroke={S3} strokeWidth="3" />
      {[38, 62, 48, 80, 66].map((h, i) => <rect key={i} x={54 + i * 20} y={120 - h} width="12" height={h} rx="5" fill={i === 3 ? P : PS} />)}
      <path d="M54 92 74 70l20 10 20-28 22 14" fill="none" stroke={G} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SearchIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" className={className} aria-hidden>
      <ellipse cx="100" cy="148" rx="60" ry="7" fill={S3} />
      <circle cx="90" cy="70" r="38" fill={PS} stroke={P} strokeWidth="8" />
      <path d="m118 98 28 28" stroke={P} strokeWidth="12" strokeLinecap="round" />
      <path d="M76 62a16 16 0 0 1 16-12" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".7" />
    </svg>
  );
}
