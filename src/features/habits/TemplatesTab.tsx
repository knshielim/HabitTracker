import { Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { HabitIcon } from '@/components/HabitIcon';
import { Badge } from '@/components/ui/badge';
import { TEMPLATES } from '@/data/templates';
import { CATEGORIES, CATEGORY_KEYS } from '@/lib/categories';
import { scheduleLabel } from '@/lib/habits/schedule';
import { undoToast } from '@/lib/toast';
import type { Category } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useHabits, useStore } from '@/store/store';
import { useUI } from '@/store/ui';

export function TemplatesTab() {
  const [cat, setCat] = useState<Category | 'all' | 'popular'>('popular');
  const habits = useHabits();
  const openEditor = useUI((s) => s.openEditor);
  const owned = new Set(habits.map((h) => h.name.toLowerCase()));
  const list = TEMPLATES.filter((t) => (cat === 'all' ? true : cat === 'popular' ? t.popular : t.category === cat));
  const chips: { key: typeof cat; label: string }[] = [{ key: 'popular', label: '⭐ Popular' }, { key: 'all', label: 'All' }, ...CATEGORY_KEYS.filter((c) => c !== 'custom').map((c) => ({ key: c, label: `${CATEGORIES[c].emoji} ${CATEGORIES[c].label}` }))];
  return (
    <div>
      <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-thin" role="tablist" aria-label="Template categories">
        {chips.map((c) => (
          <button key={c.key} role="tab" aria-selected={cat === c.key} onClick={() => setCat(c.key)} className={cn('shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition', cat === c.key ? 'border-primary bg-primary text-primary-fg' : 'border-border bg-surface hover:bg-surface-2')}>
            {c.label}
          </button>
        ))}
      </div>
      <p className="mb-4 text-sm text-fg-muted">{TEMPLATES.length} curated habits. Add one in a click, or customise it first.</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {list.map((t) => {
          const has = owned.has(t.name.toLowerCase());
          return (
            <Card key={t.id} interactive className="flex flex-col p-4">
              <div className="flex items-start gap-3">
                <HabitIcon emoji={t.emoji} color={t.color} />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold">{t.name}</h3>
                  <p className="text-xs text-fg-muted">
                    {scheduleLabel(t)}
                    {t.target ? ` · ${t.target} ${t.type === 'duration' ? 'min' : t.unit}` : ''}
                    {t.type === 'quit' ? ' · avoid' : ''}
                  </p>
                </div>
                {t.popular && <Badge tone="primary" className="shrink-0">Popular</Badge>}
              </div>
              <p className="mt-3 flex-1 text-sm italic text-fg-muted">“{t.why}”</p>
              {t.tinyVersion && (
                <p className="mt-2 text-xs text-fg-muted">
                  <span aria-hidden>🌱 </span>
                  <span className="font-semibold text-fg">Tiny version:</span> {t.tinyVersion}
                </p>
              )}
              <div className="mt-4 flex gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  variant={has ? 'secondary' : 'primary'}
                  onClick={() => {
                    const id = useStore.getState().addFromTemplate(t.id);
                    if (id) undoToast(`Added “${t.name}”`, () => useStore.getState().deleteHabit(id), t.emoji);
                  }}
                >
                  <Plus /> {has ? 'Add again' : 'Add'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => openEditor({ templateId: t.id })} aria-label={`Customise ${t.name}`}>
                  <SlidersHorizontal /> Customise
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
