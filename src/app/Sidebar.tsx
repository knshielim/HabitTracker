import { Zap } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { t } from '@/lib/i18n/en';
import { cn } from '@/lib/utils';
import { DESIGN_NAV, NAV } from './nav';
import { UserMenu } from './UserMenu';
import { useUI } from '@/store/ui';

export function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {[...NAV, DESIGN_NAV].map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-fg-muted transition-all duration-fast hover:bg-surface-2 hover:text-fg',
              isActive && 'bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary',
              item === DESIGN_NAV && 'mt-1',
            )
          }
        >
          <item.icon className="size-[18px] shrink-0" strokeWidth={1.8} aria-hidden />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function MottoCard() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-gradient-to-br from-primary-soft to-surface p-4">
      <div className="mb-2 inline-grid size-8 place-items-center rounded-md bg-primary text-primary-fg">
        <Zap className="size-4" aria-hidden />
      </div>
      <p className="font-display text-sm font-semibold">{t.sidebar.motto}</p>
      <p className="mt-1 text-xs leading-relaxed text-fg-muted">{t.sidebar.mottoSub}</p>
      <svg viewBox="0 0 80 80" className="absolute -right-4 -top-4 size-20 text-primary opacity-10" aria-hidden>
        <circle cx="40" cy="40" r="40" fill="currentColor" />
      </svg>
    </div>
  );
}

export function Sidebar() {
  const setUI = useUI((s) => s.set);
  return (
    <aside className="no-print fixed inset-y-0 left-0 z-nav hidden w-[260px] flex-col border-r border-border bg-surface px-4 pb-4 pt-6 lg:flex">
      <div className="mb-8 px-2">
        <Logo />
      </div>
      <NavList />
      <div className="mt-auto space-y-3 pt-6">
        <MottoCard />
        <button onClick={() => setUI({ palette: true })} className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-xs text-fg-muted hover:bg-surface-2">
          <span>Quick search</span>
          <span className="flex gap-1"><kbd className="rounded border border-border bg-surface-2 px-1 font-sans">Ctrl</kbd><kbd className="rounded border border-border bg-surface-2 px-1 font-sans">K</kbd></span>
        </button>
        <UserMenu />
      </div>
    </aside>
  );
}
