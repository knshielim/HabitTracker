import { Command } from 'cmdk';
import { Download, Moon, Plus, Sparkles, Keyboard, Timer, BookOpenCheck, Share2, Palmtree, CheckCircle2, Circle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import * as D from '@radix-ui/react-dialog';
import { TEMPLATES } from '@/data/templates';
import { useHabitActions } from '@/hooks/useHabitActions';
import { toggleTheme } from '@/hooks/useTheme';
import { useToday } from '@/hooks/useToday';
import { exportJSON } from '@/features/data/io';
import { isSuccess, getCheckIn } from '@/lib/habits/schedule';
import { useData, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { DESIGN_NAV, NAV } from './nav';
import { toast } from '@/lib/toast';

const item = 'flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm text-fg aria-selected:bg-surface-2 [&_svg]:size-4 [&_svg]:text-fg-muted';
const group = 'px-1 py-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-fg-subtle';

export function CommandPalette() {
  const open = useUI((s) => s.palette);
  const set = useUI((s) => s.set);
  const openEditor = useUI((s) => s.openEditor);
  const nav = useNavigate();
  const data = useData();
  const today = useToday();
  const { toggle } = useHabitActions();
  const run = (fn: () => void) => {
    set({ palette: false });
    setTimeout(fn, 0);
  };
  return (
    <D.Root open={open} onOpenChange={(o) => set({ palette: o })}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-modal bg-[rgb(10_10_20/0.45)] backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <D.Content className="fixed left-1/2 top-[12vh] z-modal w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-surface shadow-pop data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <D.Title className="sr-only">Command palette</D.Title>
          <D.Description className="sr-only">Search habits, pages and actions</D.Description>
          <Command label="Command palette" loop>
            <Command.Input autoFocus placeholder="Search habits, pages, actions…" className="h-14 w-full border-b border-border bg-transparent px-5 text-base outline-none placeholder:text-fg-subtle" />
            <Command.List className="max-h-[60vh] overflow-y-auto p-2">
              <Command.Empty className="py-10 text-center text-sm text-fg-muted">Nothing found. Try “water” or “settings”.</Command.Empty>
              <Command.Group heading="Quick actions" className={group}>
                <Command.Item className={item} onSelect={() => run(() => openEditor())}><Plus /> Create a new habit</Command.Item>
                <Command.Item className={item} onSelect={() => run(() => set({ coach: true }))}><Sparkles /> Ask your coach</Command.Item>
                <Command.Item className={item} onSelect={() => run(() => set({ review: true }))}><BookOpenCheck /> Start weekly review</Command.Item>
                <Command.Item className={item} onSelect={() => run(() => set({ share: true }))}><Share2 /> Share progress card</Command.Item>
                <Command.Item className={item} value="take a break holiday vacation sick rest" onSelect={() => run(() => set({ breakDialog: true }))}><Palmtree /> Take a break (pause streaks)</Command.Item>
                <Command.Item className={item} onSelect={() => run(() => nav('/habits?focus=1'))}><Timer /> Start a focus timer</Command.Item>
                <Command.Item className={item} onSelect={() => run(toggleTheme)}><Moon /> Toggle dark mode</Command.Item>
                <Command.Item className={item} onSelect={() => run(() => { exportJSON(useStore.getState()); toast({ title: 'Export downloaded', emoji: '📦' }); })}><Download /> Export all data (JSON)</Command.Item>
                <Command.Item className={item} onSelect={() => run(() => set({ shortcuts: true }))}><Keyboard /> Keyboard shortcuts</Command.Item>
              </Command.Group>
              {data.habits.some((h) => h.status === 'active') && (
                <Command.Group heading="Check in today" className={group}>
                  {data.habits.filter((h) => h.status === 'active').map((h) => {
                    const done = isSuccess(h, getCheckIn(data.checkIns, h.id, today));
                    return (
                      <Command.Item key={h.id} value={`check ${h.name}`} className={item} onSelect={() => run(() => toggle(h, today))}>
                        {done ? <CheckCircle2 className="!text-success" /> : <Circle />}
                        <span className="flex-1">{done ? 'Uncheck' : 'Check off'} {h.emoji} {h.name}</span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              )}
              <Command.Group heading="Go to" className={group}>
                {[...NAV, DESIGN_NAV].map((n) => (
                  <Command.Item key={n.to} value={`go ${n.label}`} className={item} onSelect={() => run(() => nav(n.to))}>
                    <n.icon /> {n.label}
                  </Command.Item>
                ))}
                {data.habits.map((h) => (
                  <Command.Item key={h.id} value={`open ${h.name}`} className={item} onSelect={() => run(() => nav(`/habits/${h.id}`))}>
                    <span aria-hidden>{h.emoji}</span> {h.name} <span className="ml-auto text-xs text-fg-subtle">habit</span>
                  </Command.Item>
                ))}
              </Command.Group>
              <Command.Group heading="Add from templates" className={group}>
                {TEMPLATES.map((tp) => (
                  <Command.Item key={tp.id} value={`template ${tp.name} ${tp.category}`} className={item} onSelect={() => run(() => openEditor({ templateId: tp.id }))}>
                    <span aria-hidden>{tp.emoji}</span> {tp.name} <span className="ml-auto text-xs capitalize text-fg-subtle">{tp.category}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
