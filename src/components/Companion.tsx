import { cn } from '@/lib/utils';
import type { CompanionStage } from '@/lib/gamification/companion';

/**
 * Pip, the growing companion. An original SVG plant that grows through 6 stages
 * with XP and droops (never dies) with inactivity. `wilt` is 0–1.
 */
export function Companion({ stage, wilt = 0, size = 160, className, label }: { stage: CompanionStage; wilt?: number; size?: number; className?: string; label?: string }) {
  const leaf = `color-mix(in srgb, #34c77b ${100 - wilt * 45}%, #a3a37a)`;
  const leafLight = `color-mix(in srgb, #6ee7a0 ${100 - wilt * 45}%, #c9c39a)`;
  const droop = wilt * 28; // degrees
  const stemH = [6, 22, 34, 46, 56, 62][stage];
  const top = 112 - stemH;
  const Leaf = ({ x, y, dir, s = 1, light }: { x: number; y: number; dir: 1 | -1; s?: number; light?: boolean }) => (
    <g transform={`translate(${x} ${y}) rotate(${dir * (-18 + droop)}) scale(${dir * s} ${s})`}>
      <path d="M0 0c6-9 17-12 26-8-4 10-15 14-26 8Z" fill={light ? leafLight : leaf} />
      <path d="M2 -1c7-3 13-4 19-5" stroke="#1f8a52" strokeOpacity=".35" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </g>
  );
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} className={cn('overflow-visible', className)} role="img" aria-label={label ?? 'Your companion plant'}>
      <ellipse cx="80" cy="150" rx="46" ry="6" fill="rgb(var(--surface-3))" />
      {/* plant */}
      <g className={wilt < 0.5 ? 'origin-[80px_112px] animate-sway' : undefined} style={{ transformBox: 'view-box' }}>
        {stage === 0 ? (
          <g>
            <ellipse cx="80" cy="110" rx="9" ry="6" fill="#a16207" />
            <path d="M80 106c0-5 3-8 7-9-1 5-3 8-7 9Z" fill={leaf} />
          </g>
        ) : (
          <g>
            <path d={`M80 114 C ${80 + wilt * 6} ${114 - stemH / 2}, ${80 + wilt * 14} ${top + 6}, ${80 + wilt * 16} ${top}`} stroke={leaf} strokeWidth="4" fill="none" strokeLinecap="round" />
            <Leaf x={80} y={108 - stemH * 0.25} dir={1} s={0.75} />
            <Leaf x={80} y={108 - stemH * 0.25} dir={-1} s={0.75} light />
            {stage >= 2 && <Leaf x={80 + wilt * 6} y={108 - stemH * 0.55} dir={1} s={0.9} light />}
            {stage >= 2 && <Leaf x={80 + wilt * 6} y={108 - stemH * 0.55} dir={-1} s={0.9} />}
            {stage >= 3 && <Leaf x={80 + wilt * 12} y={108 - stemH * 0.82} dir={1} s={1.05} />}
            {stage >= 3 && <Leaf x={80 + wilt * 12} y={108 - stemH * 0.82} dir={-1} s={1.05} light />}
            {stage === 4 && <circle cx={80 + wilt * 16} cy={top - 4} r="7" fill="#f9a8d4" stroke="#ec4899" strokeWidth="2" />}
            {stage === 5 && (
              <g transform={`translate(${80 + wilt * 16} ${top - 6})`}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cx="0" cy="-8" rx="6" ry="9" fill="#f472b6" transform={`rotate(${a})`} opacity={1 - wilt * 0.4} />
                ))}
                <circle r="5.5" fill="#fbbf24" />
                <g transform="translate(-34 24)">
                  {[0, 72, 144, 216, 288].map((a) => (
                    <ellipse key={a} cx="0" cy="-5" rx="3.6" ry="5.5" fill="#c4b5fd" transform={`rotate(${a})`} />
                  ))}
                  <circle r="3.2" fill="#fbbf24" />
                </g>
              </g>
            )}
          </g>
        )}
      </g>
      {/* pot */}
      <path d="M50 112h60l-7 36H57z" fill="rgb(var(--primary))" />
      <rect x="45" y="104" width="70" height="13" rx="6" fill="rgb(var(--primary))" />
      <rect x="45" y="104" width="70" height="5" rx="2.5" fill="#fff" opacity=".18" />
      {/* face */}
      <g fill="#fff">
        <circle cx="70" cy="128" r="2.6" />
        <circle cx="90" cy="128" r="2.6" />
      </g>
      <circle cx="64" cy="134" r="3" fill="#fda4af" opacity=".6" />
      <circle cx="96" cy="134" r="3" fill="#fda4af" opacity=".6" />
      <path d={wilt >= 0.5 ? 'M74 138c3-3 9-3 12 0' : 'M74 135c3 3.5 9 3.5 12 0'} stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      {wilt >= 0.6 && <path d="M100 118c2 3 2 6 0 7-2-1-2-4 0-7Z" fill="#7dd3fc" />}
    </svg>
  );
}
