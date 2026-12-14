import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardHeader } from '@/components/ui/card';
import { HexBadge } from '@/components/HexBadge';
import { ACHIEVEMENT_BY_ID, evaluateAchievements, nextAchievements } from '@/lib/gamification/achievements';
import { buildContext } from '@/lib/gamification/context';
import type { DateKey, ProfileData } from '@/lib/types';
import { t } from '@/lib/i18n/en';

export function AchievementsCard({ data, today }: { data: ProfileData; today: DateKey }) {
  const items = useMemo(() => {
    const unlocked = Object.values(data.achievements)
      .sort((a, b) => b.unlockedAt - a.unlockedAt)
      .slice(0, 3)
      .map((u) => ({ def: ACHIEVEMENT_BY_ID.get(u.id)!, locked: false, progress: 1 }))
      .filter((x) => x.def);
    const next = nextAchievements(evaluateAchievements(buildContext(data, today)), 4 - unlocked.length).map((s) => ({ def: s.def, locked: true, progress: s.ratio }));
    return [...unlocked, ...next].slice(0, 4);
  }, [data, today]);
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title={t.cards.achievements} subtitle={t.cards.unlocked(Object.keys(data.achievements).length)} action={<Link to="/achievements" className="text-sm font-semibold text-primary hover:underline">{t.cards.viewAll}</Link>} />
      <ul className="grid flex-1 grid-cols-2 gap-3 p-5 sm:grid-cols-4 xl:grid-cols-2 2xl:grid-cols-4">
        {items.length === 0 && <li className="col-span-full py-6 text-center text-sm text-fg-muted">Complete your first habit to earn a badge 🌱</li>}
        {items.map(({ def, locked, progress }) => (
          <li key={def.id}>
            <Link to="/achievements" className="flex flex-col items-center gap-2 rounded-lg p-2 text-center transition hover:bg-surface-2">
              <HexBadge emoji={def.emoji} color={def.color} locked={locked} progress={progress} size={56} />
              <span className="text-xs font-semibold leading-tight">{def.name}</span>
              <span className="line-clamp-2 text-[11px] leading-snug text-fg-muted">{locked ? `${Math.round(progress * 100)}% there` : def.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
