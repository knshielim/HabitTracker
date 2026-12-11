import { Archive, ArchiveRestore, MoreHorizontal, Pause, Pencil, Play, Trash2, Timer, Flag, Palmtree } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '@/components/ui/confirm';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu';
import { useHabitActions } from '@/hooks/useHabitActions';
import { useToday } from '@/hooks/useToday';
import type { Habit } from '@/lib/types';
import { useUI } from '@/store/ui';
import { useFocus } from '@/features/focus/focusStore';
import { cn } from '@/lib/utils';

export function HabitMenu({ habit, onDeleted, className }: { habit: Habit; onDeleted?: () => void; className?: string }) {
  const { setStatus, deleteHabit } = useHabitActions();
  const openEditor = useUI((s) => s.openEditor);
  const start = useFocus((s) => s.start);
  const today = useToday();
  const nav = useNavigate();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Menu>
        <MenuTrigger className={cn('grid size-8 place-items-center rounded-md text-fg-muted hover:bg-surface-2 hover:text-fg', className)} aria-label={`Actions for ${habit.name}`}>
          <MoreHorizontal className="size-4" />
        </MenuTrigger>
        <MenuContent>
          <MenuItem icon={<Pencil />} onSelect={() => openEditor({ habitId: habit.id })}>Edit</MenuItem>
          {habit.type === 'duration' && habit.status === 'active' && <MenuItem icon={<Timer />} onSelect={() => start(habit.id, habit.target ?? 25, today)}>Start focus timer</MenuItem>}
          <MenuItem icon={<Flag />} onSelect={() => nav(`/challenges?habit=${habit.id}`)}>Start a challenge</MenuItem>
          {habit.status === 'active' && <MenuItem icon={<Palmtree />} onSelect={() => useUI.getState().set({ breakDialog: true, breakHabitId: habit.id })}>Rest for a while…</MenuItem>}
          {habit.status === 'active' ? (
            <MenuItem icon={<Pause />} onSelect={() => setStatus(habit, 'paused')}>Pause</MenuItem>
          ) : (
            <MenuItem icon={<Play />} onSelect={() => setStatus(habit, 'active')}>Resume</MenuItem>
          )}
          {habit.status !== 'archived' ? (
            <MenuItem icon={<Archive />} onSelect={() => setStatus(habit, 'archived')}>Archive</MenuItem>
          ) : (
            <MenuItem icon={<ArchiveRestore />} onSelect={() => setStatus(habit, 'active')}>Restore from archive</MenuItem>
          )}
          <MenuSeparator />
          <MenuItem icon={<Trash2 />} danger onSelect={() => setConfirm(true)}>Delete…</MenuItem>
        </MenuContent>
      </Menu>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete “${habit.name}”?`}
        description="This removes the habit and its check-in history. You can undo right after — or archive it instead to keep the history."
        confirmLabel="Delete habit"
        onConfirm={() => {
          deleteHabit(habit);
          onDeleted?.();
        }}
      />
    </>
  );
}
