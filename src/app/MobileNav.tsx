import { Menu as MenuIcon, Search, Sparkles } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { Dialog, SheetContent } from '@/components/ui/dialog';
import { Logo } from '@/components/Logo';
import { cn } from '@/lib/utils';
import { useUI } from '@/store/ui';
import { NAV } from './nav';
import { MottoCard, NavList } from './Sidebar';
import { UserMenu } from './UserMenu';

export function MobileTopBar() {
  const set = useUI((s) => s.set);
  return (
    <header className="no-print sticky top-0 z-nav flex h-14 items-center justify-between border-b border-border bg-surface/85 px-4 backdrop-blur-md lg:hidden">
      <button onClick={() => set({ drawer: true })} className="-ml-2 rounded-md p-2 text-fg-muted hover:bg-surface-2" aria-label="Open navigation menu">
        <MenuIcon className="size-5" />
      </button>
      <Logo size={28} />
      <div className="-mr-2 flex">
        <button onClick={() => set({ palette: true })} className="rounded-md p-2 text-fg-muted hover:bg-surface-2" aria-label="Search">
          <Search className="size-5" />
        </button>
        <button onClick={() => set({ coach: true })} className="rounded-md p-2 text-fg-muted hover:bg-surface-2" aria-label="Ask your coach">
          <Sparkles className="size-5" />
        </button>
      </div>
    </header>
  );
}

export function MobileDrawer() {
  const open = useUI((s) => s.drawer);
  const set = useUI((s) => s.set);
  return (
    <Dialog open={open} onOpenChange={(o) => set({ drawer: o })}>
      <SheetContent side="left" title={<Logo size={28} />}>
        <div className="flex h-full flex-col gap-6 p-4">
          <NavList onNavigate={() => set({ drawer: false })} />
          <div className="mt-auto space-y-3">
            <MottoCard />
            <UserMenu />
          </div>
        </div>
      </SheetContent>
    </Dialog>
  );
}

export function BottomTabs() {
  const set = useUI((s) => s.set);
  return (
    <nav aria-label="Primary" className="no-print safe-bottom fixed inset-x-0 bottom-0 z-nav border-t border-border bg-surface/90 backdrop-blur-md lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5">
        {NAV.filter((n) => n.mobile).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => cn('group flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium text-fg-muted', isActive && 'font-bold text-primary')}
          >
            {({ isActive }) => (
              <>
                <span className={cn('grid h-7 w-12 place-items-center rounded-full transition-all duration-base ease-spring', isActive && 'rounded-leaf bg-primary text-primary-fg')}>
                  <item.icon className="size-5" strokeWidth={1.8} aria-hidden />
                </span>
                {item.label}
              </>
            )}
          </NavLink>
        ))}
        <button onClick={() => set({ drawer: true })} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-fg-muted">
          <MenuIcon className="size-5" strokeWidth={1.8} aria-hidden />
          More
        </button>
      </div>
    </nav>
  );
}
