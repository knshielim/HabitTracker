import { Check, ChevronsUpDown, Keyboard, Moon, Plus, Settings, Sun, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/ui/misc';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '@/components/ui/menu';
import { toggleTheme, useIsDark } from '@/hooks/useTheme';
import { useProfile, useStore } from '@/store/store';
import { useUI } from '@/store/ui';
import { toast } from '@/lib/toast';

export function UserMenu({ compact }: { compact?: boolean }) {
  const profile = useProfile();
  const profiles = useStore((s) => s.profiles);
  const activeId = useStore((s) => s.activeProfileId);
  const nav = useNavigate();
  const dark = useIsDark();
  const setUI = useUI((s) => s.set);
  return (
    <Menu>
      <MenuTrigger className="group flex w-full items-center gap-3 rounded-lg border border-border bg-surface p-2.5 text-left transition-colors hover:bg-surface-2" aria-label="Open profile menu">
        <Avatar name={profile.name || 'You'} avatar={profile.avatar} size={36} />
        {!compact && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{profile.name || 'Friend'}</span>
            <span className="block truncate text-xs text-fg-muted">{profile.email || `${Object.keys(profiles).length > 1 ? 'Local profile' : 'Saved on this device'}`}</span>
          </span>
        )}
        <ChevronsUpDown className="size-4 text-fg-subtle" />
      </MenuTrigger>
      <MenuContent side="top" align="start" className="w-64">
        <MenuLabel>Profiles</MenuLabel>
        {Object.values(profiles).map((p) => (
          <MenuItem
            key={p.profile.id}
            onSelect={() => {
              useStore.getState().switchProfile(p.profile.id);
              if (p.profile.id !== activeId) toast({ title: `Switched to ${p.profile.name || 'profile'}`, emoji: '👋' });
            }}
            icon={<Avatar name={p.profile.name || 'You'} avatar={p.profile.avatar} size={22} />}
          >
            <span className="flex-1 truncate">{p.profile.name || 'Unnamed'}</span>
            {p.profile.id === activeId && <Check className="!text-primary" />}
          </MenuItem>
        ))}
        <MenuItem
          icon={<Plus />}
          onSelect={() => {
            const name = window.prompt('Name for the new profile?', '');
            if (name?.trim()) {
              useStore.getState().addProfile(name.trim());
              nav('/');
              toast({ title: `Welcome, ${name.trim()}!`, description: 'A fresh profile on this device.', emoji: '🌱' });
            }
          }}
        >
          Add profile
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={<UserRound />} onSelect={() => nav('/settings#profile')}>
          Edit profile
        </MenuItem>
        <MenuItem icon={dark ? <Sun /> : <Moon />} onSelect={toggleTheme}>
          {dark ? 'Light mode' : 'Dark mode'}
        </MenuItem>
        <MenuItem icon={<Keyboard />} onSelect={() => setUI({ shortcuts: true })}>
          Keyboard shortcuts
        </MenuItem>
        <MenuItem icon={<Settings />} onSelect={() => nav('/settings')}>
          Settings
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}
