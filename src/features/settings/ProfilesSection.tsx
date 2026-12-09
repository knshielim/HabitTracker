import { Check, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/misc';
import { toast } from '@/lib/toast';
import { plural } from '@/lib/utils';
import { useStore } from '@/store/store';
import { Section } from './Section';

const renameProfile = (id: string, name: string) => useStore.getState().renameProfile(id, name);

export function ProfilesSection() {
  const profiles = useStore((s) => s.profiles);
  const activeId = useStore((s) => s.activeProfileId);
  const { switchProfile, deleteProfile, addProfile } = useStore.getState();
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);

  const list = Object.values(profiles).sort((a, b) => a.profile.createdAt - b.profile.createdAt);
  const onlyOne = list.length <= 1;

  const saveRename = () => {
    if (!editing) return;
    const name = editing.name.trim();
    if (name) {
      renameProfile(editing.id, name);
      toast({ title: 'Profile renamed', emoji: '✏️' });
    }
    setEditing(null);
  };

  const saveAdd = () => {
    const name = (adding ?? '').trim();
    if (!name) return;
    addProfile(name);
    setAdding(null);
    toast({ title: `Welcome, ${name}!`, emoji: '🌱', description: 'You’ve switched to the new profile.', tone: 'success' });
  };

  return (
    <Section id="profiles" title="Profiles" subtitle="Share a device? Each profile has its own habits, history and settings." icon={Users}>
      <ul className="space-y-2" aria-label="Local profiles">
        {list.map(({ profile: p, habits }) => {
          const isActive = p.id === activeId;
          const isEditing = editing?.id === p.id;
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
              <Avatar name={p.name || 'Friend'} avatar={p.avatar} size={40} />
              {isEditing ? (
                <form
                  className="flex min-w-0 flex-1 items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveRename();
                  }}
                >
                  <Input
                    autoFocus
                    aria-label={`New name for ${p.name || 'profile'}`}
                    value={editing.name}
                    maxLength={40}
                    onChange={(e) => setEditing({ id: p.id, name: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key !== 'Escape') return;
                      e.stopPropagation();
                      setEditing(null);
                    }}
                    className="h-9"
                  />
                  <Button type="submit" size="icon-sm" aria-label="Save name">
                    <Check aria-hidden />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Cancel rename" onClick={() => setEditing(null)}>
                    <X aria-hidden />
                  </Button>
                </form>
              ) : (
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-sm font-semibold">
                    {p.name || 'Unnamed'} {isActive && <Badge tone="primary">Active</Badge>}
                  </p>
                  <p className="text-xs text-fg-muted">{plural(habits.length, 'habit')}</p>
                </div>
              )}
              {!isEditing && (
                <div className="flex items-center gap-1">
                  {!isActive && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        switchProfile(p.id);
                        toast({ title: `Switched to ${p.name || 'profile'}`, emoji: '👋' });
                      }}
                    >
                      Switch
                    </Button>
                  )}
                  <Button variant="ghost" size="icon-sm" aria-label={`Rename ${p.name || 'profile'}`} onClick={() => setEditing({ id: p.id, name: p.name })}>
                    <Pencil aria-hidden />
                  </Button>
                  {!isActive && !onlyOne && (
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${p.name || 'profile'}`} className="hover:text-danger-strong" onClick={() => setToDelete({ id: p.id, name: p.name || 'this profile' })}>
                      <Trash2 aria-hidden />
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {adding === null ? (
        <Button variant="soft" onClick={() => setAdding('')}>
          <Plus aria-hidden /> Add profile
        </Button>
      ) : (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            saveAdd();
          }}
        >
          <Input autoFocus aria-label="New profile name" placeholder="Name, e.g. Alex" value={adding} maxLength={40} onChange={(e) => setAdding(e.target.value)} className="max-w-xs flex-1" />
          <Button type="submit" disabled={!adding.trim()}>
            Create
          </Button>
          <Button variant="ghost" onClick={() => setAdding(null)}>
            Cancel
          </Button>
        </form>
      )}
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete ${toDelete?.name ?? 'profile'}?`}
        description="All of this profile’s habits, check-ins and journal entries will be permanently removed from this device."
        confirmLabel="Delete profile"
        onConfirm={() => {
          if (!toDelete) return;
          deleteProfile(toDelete.id);
          toast({ title: 'Profile deleted' });
          setToDelete(null);
        }}
      />
    </Section>
  );
}
