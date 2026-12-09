import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { friendlyDay } from '@/lib/date';
import { getCheckIn } from '@/lib/habits/schedule';
import type { DateKey, Habit, Mood } from '@/lib/types';
import { toast } from '@/lib/toast';
import { useCheckIns, useStore } from '@/store/store';
import { useToday } from '@/hooks/useToday';
import { MoodPicker } from './MoodPicker';

export function NoteDialog({ habit, date, open, onOpenChange }: { habit: Habit; date: DateKey; open: boolean; onOpenChange: (o: boolean) => void }) {
  const map = useCheckIns();
  const today = useToday();
  const ci = getCheckIn(map, habit.id, date);
  const [note, setNote] = useState(ci?.note ?? '');
  const [mood, setMood] = useState<Mood | undefined>(ci?.mood);
  useEffect(() => {
    if (open) {
      setNote(ci?.note ?? '');
      setMood(ci?.mood);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when opening
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={`${habit.emoji} ${habit.name}`} description={`Note & mood for ${friendlyDay(date, today).toLowerCase()}`} size="sm">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            useStore.getState().setCheckIn(habit.id, date, { note: note.trim() || undefined, mood });
            toast({ title: 'Note saved', emoji: '📝' });
            onOpenChange(false);
          }}
        >
          <div>
            <p className="mb-2 text-sm font-medium">How did it feel?</p>
            <MoodPicker value={mood} onChange={setMood} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ci-note" className="text-sm font-medium">Note</label>
            <Textarea id="ci-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder="What helped? What got in the way?" autoFocus />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Save note</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
