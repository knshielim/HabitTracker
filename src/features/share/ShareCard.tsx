import { Copy, Download, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Logomark } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Segmented } from '@/components/ui/segmented';
import { addDays, startOfWeekKey, weekday } from '@/lib/date';
import { buildContext } from '@/lib/gamification/context';
import { computeXp, levelFromXp, levelTitle } from '@/lib/gamification/xp';
import { dailySeries, globalStreak, rangeRatio } from '@/lib/habits/stats';
import { computeStreak } from '@/lib/habits/streaks';
import { toast } from '@/lib/toast';
import { useToday } from '@/hooks/useToday';
import { useData } from '@/store/store';
import { useUI } from '@/store/ui';

export const CARD_W = 600;
export const CARD_H = 340;

type Variant = 'brand' | 'light' | 'dark';

interface Palette {
  bg: string;
  fg: string;
  muted: string;
  panel: string;
  bar: string;
  track: string;
  future: string;
  pill: string;
  pillFg: string;
}

/** Explicit colours so the exported PNG looks identical regardless of the app's theme. */
const PALETTES: Record<Variant, Palette> = {
  brand: {
    bg: 'linear-gradient(135deg, #4b3bd9 0%, #6f5ff5 55%, #8b7dff 100%)',
    fg: '#ffffff',
    muted: 'rgba(255,255,255,0.78)',
    panel: 'rgba(255,255,255,0.13)',
    bar: '#6ee7a0',
    track: 'rgba(255,255,255,0.2)',
    future: 'rgba(255,255,255,0.1)',
    pill: 'rgba(255,255,255,0.18)',
    pillFg: '#ffffff',
  },
  light: {
    bg: 'linear-gradient(135deg, #ffffff 0%, #f4f2ff 100%)',
    fg: '#161625',
    muted: '#5c5c74',
    panel: '#f1f0fa',
    bar: '#5b4bea',
    track: '#e4e3f0',
    future: '#efeff6',
    pill: '#efedfe',
    pillFg: '#4838d6',
  },
  dark: {
    bg: 'linear-gradient(135deg, #12121d 0%, #1d1b33 100%)',
    fg: '#ededf6',
    muted: '#a8a8c0',
    panel: 'rgba(255,255,255,0.06)',
    bar: '#8e83ff',
    track: '#2c2c44',
    future: '#22223a',
    pill: '#26224e',
    pillFg: '#c9c3ff',
  },
};

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function useShareStats() {
  const data = useData();
  const today = useToday();
  return useMemo(() => {
    const ws = data.profile.settings.weekStart;
    const habits = data.habits.filter((h) => h.status === 'active');
    const start = startOfWeekKey(today, ws);
    const end = addDays(start, 6);
    const week = dailySeries(habits, data.checkIns, start, end, ws).map((d) => ({ ...d, future: d.date > today }));
    const weekRate = rangeRatio(habits, data.checkIns, start, today, ws).rate;
    const streak = globalStreak(data.checkIns, today).current;
    const top = habits
      .map((h) => ({ h, s: computeStreak(h, data.checkIns, today, ws) }))
      .filter((x) => x.s.current > 0)
      .sort((a, b) => b.s.current - a.s.current)
      .slice(0, 3);
    const lvl = levelFromXp(computeXp(buildContext(data, today), Object.keys(data.achievements)));
    return { name: data.profile.name || 'Friend', week, weekRate, streak, top, level: lvl.level, title: levelTitle(lvl.level) };
  }, [data, today]);
}

type Stats = ReturnType<typeof useShareStats>;

function unitLabel(n: number, unit: 'day' | 'week' | 'month') {
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
}

/** The exportable card. Fixed 600×340 so the PNG is always the same shape. */
function CardArt({ stats, variant }: { stats: Stats; variant: Variant }) {
  const p = PALETTES[variant];
  const font: CSSProperties = { fontFamily: '"Bricolage Grotesque Variable", "Plus Jakarta Sans Variable", system-ui, sans-serif' };
  return (
    <div
      style={{ width: CARD_W, height: CARD_H, background: p.bg, color: p.fg, fontFamily: '"Plus Jakarta Sans Variable", system-ui, sans-serif', borderRadius: 24, position: 'relative', overflow: 'hidden' }}
      className="flex flex-col p-7"
    >
      {/* decorative leaf glow */}
      <div aria-hidden style={{ position: 'absolute', right: -60, top: -60, width: 220, height: 220, borderRadius: 9999, background: variant === 'light' ? 'rgba(110,231,160,0.25)' : 'rgba(110,231,160,0.16)', filter: 'blur(40px)' }} />
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Logomark size={30} />
          <span style={{ ...font, fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>sprig</span>
        </div>
        <span style={{ background: p.pill, color: p.pillFg, borderRadius: 9999, padding: '5px 12px', fontSize: 12, fontWeight: 700 }}>
          Level {stats.level} · {stats.title}
        </span>
      </div>

      <div className="relative mt-5 grid flex-1 grid-cols-[1fr_1.15fr] gap-4">
        <div className="flex flex-col justify-center">
          <p style={{ color: p.muted, fontSize: 13, fontWeight: 600 }}>{stats.name}’s show-up streak</p>
          <p style={{ ...font, fontSize: 56, fontWeight: 800, lineHeight: 1, marginTop: 6, letterSpacing: '-0.03em' }}>
            🔥 {stats.streak}
          </p>
          <p style={{ color: p.muted, fontSize: 13, marginTop: 6 }}>{stats.streak === 1 ? 'day in a row' : 'days in a row'}</p>
        </div>
        <div style={{ background: p.panel, borderRadius: 16, padding: 14 }} className="flex flex-col">
          <div className="flex items-baseline justify-between">
            <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>This week</span>
            <span style={{ ...font, fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>{stats.weekRate}%</span>
          </div>
          <div className="mt-2 flex flex-1 items-end gap-2" style={{ minHeight: 70 }}>
            {stats.week.map((d) => (
              <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
                <div style={{ height: 62, width: '100%', borderRadius: 8, background: d.future ? p.future : p.track, display: 'flex', alignItems: 'flex-end', overflow: 'hidden' }}>
                  {!d.future && <div style={{ width: '100%', height: `${Math.max(d.due ? 6 : 0, d.rate)}%`, background: p.bar, borderRadius: 8 }} />}
                </div>
                <span style={{ fontSize: 10, fontWeight: 700, color: p.muted }}>{DAY_LETTERS[weekday(d.date)]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="relative mt-4 grid grid-cols-3 gap-2.5">
        {stats.top.length ? (
          stats.top.map(({ h, s }) => (
            <div key={h.id} style={{ background: p.panel, borderRadius: 12, padding: '9px 11px' }} className="flex min-w-0 items-center gap-2">
              <span style={{ fontSize: 20 }}>{h.emoji}</span>
              <span className="min-w-0">
                <span style={{ display: 'block', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.name}</span>
                <span style={{ display: 'block', fontSize: 11, color: p.muted }}>{unitLabel(s.current, s.unit)}</span>
              </span>
            </div>
          ))
        ) : (
          <div style={{ background: p.panel, borderRadius: 12, padding: '11px 12px', fontSize: 12, color: p.muted }} className="col-span-3">
            🌱 Every streak starts with day one. Check off a habit today!
          </div>
        )}
      </div>
      <p className="relative mt-3" style={{ fontSize: 11, color: p.muted, fontWeight: 600 }}>
        Tiny habits. Real growth.
      </p>
    </div>
  );
}

const canCopy = () => typeof window !== 'undefined' && typeof window.ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;

export default function ShareCard() {
  const open = useUI((s) => s.share);
  const stats = useShareStats();
  const [variant, setVariant] = useState<Variant>('brand');
  const [busy, setBusy] = useState<'png' | 'copy' | null>(null);
  const [scale, setScale] = useState(1);
  // Callback ref: the dialog content is portaled, so the node appears after the first commit.
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const nodeRef = useRef<HTMLDivElement>(null);

  // Scale the fixed-size card down to fit narrow screens.
  useEffect(() => {
    const el = frame;
    if (!el) return;
    const fit = () => setScale(Math.min(1, (el.clientWidth || CARD_W) / CARD_W));
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [frame]);

  const close = (o: boolean) => {
    if (!o) useUI.getState().set({ share: false });
  };

  const render = async (kind: 'png' | 'blob') => {
    const node = nodeRef.current;
    if (!node) throw new Error('Card not ready');
    const lib = await import('html-to-image');
    const opts = { pixelRatio: 2, width: CARD_W, height: CARD_H, cacheBust: true, style: { transform: 'none', margin: '0' } };
    return kind === 'png' ? lib.toPng(node, opts) : lib.toBlob(node, opts);
  };

  const download = async () => {
    setBusy('png');
    try {
      const url = (await render('png')) as string;
      const a = document.createElement('a');
      a.href = url;
      a.download = `sprig-progress-${variant}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast({ title: 'Image downloaded', emoji: '🖼️', tone: 'success' });
    } catch {
      toast({ title: 'Couldn’t create the image', description: 'Please try again, or take a screenshot instead.', tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    setBusy('copy');
    try {
      const blob = (await render('blob')) as Blob | null;
      if (!blob) throw new Error('empty');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast({ title: 'Image copied', emoji: '📋', description: 'Paste it anywhere to share your progress.', tone: 'success' });
    } catch {
      toast({ title: 'Couldn’t copy the image', description: 'Your browser may not allow it — try Download instead.', tone: 'danger' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent size="lg" title="Share your progress" description="A little card to celebrate how far you’ve come. Nothing is uploaded — it’s made right here on your device.">
        <div className="space-y-4">
          <Segmented<Variant>
            label="Card style"
            value={variant}
            onChange={setVariant}
            options={[
              { value: 'brand', label: 'Brand' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
          <div ref={setFrame} className="w-full">
            <div style={{ height: CARD_H * scale, width: CARD_W * scale }} className="mx-auto overflow-hidden rounded-[24px] shadow-lift">
              <div
                ref={nodeRef}
                role="img"
                aria-label={`Progress card: ${stats.streak}-day show-up streak, ${stats.weekRate}% of this week's habits done, level ${stats.level} ${stats.title}.`}
                style={{ width: CARD_W, height: CARD_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}
              >
                <CardArt stats={stats} variant={variant} />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {canCopy() && (
              <Button variant="secondary" onClick={() => void copy()} disabled={!!busy}>
                {busy === 'copy' ? <Loader2 className="animate-spin" aria-hidden /> : <Copy aria-hidden />} Copy image
              </Button>
            )}
            <Button onClick={() => void download()} disabled={!!busy}>
              {busy === 'png' ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />} Download PNG
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
