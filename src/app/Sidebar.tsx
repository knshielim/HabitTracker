import { NavLink } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Hills, SproutDoodle } from '@/components/Doodles';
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
              'group relative flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm font-medium text-fg-muted transition-all duration-fast hover:bg-surface-2 hover:text-fg',
              isActive && 'rounded-leaf bg-primary text-primary-fg shadow-[0_2px_0_rgb(var(--primary-strong))] hover:bg-primary hover:text-primary-fg',
              item === DESIGN_NAV && 'mt-1',
            )
          }
        >
          <item.icon className="size-[18px] shrink-0 transition-transform duration-base ease-spring group-hover:-rotate-6 group-hover:scale-110" strokeWidth={1.8} aria-hidden />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

export function MottoCard() {
  return (
    <div className="relative overflow-hidden rounded-leaf border border-border bg-sun-soft/70 p-4 pb-12">
      <SproutDoodle className="absolute -top-1 right-1 size-12 rotate-6" />
      <p className="relative pr-10 font-display text-base font-semibold leading-snug">{t.sidebar.motto}</p>
      <p className="relative mt-1 text-xs leading-relaxed text-fg-muted">{t.sidebar.mottoSub}</p>
      <Hills className="absolute inset-x-0 bottom-0 h-10 w-full" />
    </div>
  );
}

export function Sidebar() {
  const setUI = useUI((s) => s.set);
  return (
    <aside className="no-print fixed inset-y-0 left-0 z-nav hidden w-[260px] flex-col overflow-y-auto border-r border-dashed border-border bg-surface/80 px-4 pb-4 pt-6 backdrop-blur-sm lg:flex">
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
