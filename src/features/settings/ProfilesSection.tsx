import { Check, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/misc';
import { t } from '@/lib/i18n/en';
import { toast } from '@/lib/toast';
import { useStore } from '@/store/store';
import { Section } from './Section';

const c = t.settings.profiles;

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
      toast({ title: c.renamed, emoji: '✏️' });
    }
    setEditing(null);
  };

  const saveAdd = () => {
    const name = (adding ?? '').trim();
    if (!name) return;
    addProfile(name);
    setAdding(null);
    toast({ title: c.welcome(name), emoji: '🌱', description: c.welcomeHint, tone: 'success' });
  };

  return (
    <Section id="profiles" title={c.title} subtitle={c.subtitle} icon={Users}>
      <ul className="space-y-2" aria-label={c.listLabel}>
        {list.map(({ profile: p, habits }) => {
          const isActive = p.id === activeId;
          const isEditing = editing?.id === p.id;
          return (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3"
            >
              <Avatar name={p.name || c.fallbackName} avatar={p.avatar} size={40} />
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
                    aria-label={c.newNameFor(p.name || c.profile)}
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
                  <Button type="submit" size="icon-sm" aria-label={c.saveName}>
                    <Check aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={c.cancelRename}
                    onClick={() => setEditing(null)}
                  >
                    <X aria-hidden />
                  </Button>
                </form>
              ) : (
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-sm font-semibold">
                    {p.name || c.unnamed} {isActive && <Badge tone="primary">{c.active}</Badge>}
                  </p>
                  <p className="text-xs text-fg-muted">{c.habits(habits.length)}</p>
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
                        toast({ title: c.switchedTo(p.name || c.profile), emoji: '👋' });
                      }}
                    >
                      {c.switch}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={c.rename(p.name || c.profile)}
                    onClick={() => setEditing({ id: p.id, name: p.name })}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  {!isActive && !onlyOne && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={c.delete(p.name || c.profile)}
                      className="hover:text-danger-strong"
                      onClick={() => setToDelete({ id: p.id, name: p.name || c.thisProfile })}
                    >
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
          <Plus aria-hidden /> {c.add}
        </Button>
      ) : (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            saveAdd();
          }}
        >
          <Input
            autoFocus
            aria-label={c.newProfileLabel}
            placeholder={c.newProfilePlaceholder}
            value={adding}
            maxLength={40}
            onChange={(e) => setAdding(e.target.value)}
            className="max-w-xs flex-1"
          />
          <Button type="submit" disabled={!adding.trim()}>
            {c.create}
          </Button>
          <Button variant="ghost" onClick={() => setAdding(null)}>
            {c.cancel}
          </Button>
        </form>
      )}
      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={c.deleteTitle(toDelete?.name ?? c.profile)}
        description={c.deleteDescription}
        confirmLabel={c.deleteConfirm}
        onConfirm={() => {
          if (!toDelete) return;
          deleteProfile(toDelete.id);
          toast({ title: c.deleted });
          setToDelete(null);
        }}
      />
    </Section>
  );
}
