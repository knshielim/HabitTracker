import { Suspense, lazy } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Skeleton } from '@/components/ui/misc';
import { Toaster } from '@/components/Toaster';
import { AppEffects } from './AppEffects';
import { BottomTabs, MobileDrawer, MobileTopBar } from './MobileNav';
import { ShortcutsDialog, useGlobalHotkeys } from './Shortcuts';
import { Sidebar } from './Sidebar';
import { useUI } from '@/store/ui';

const CommandPalette = lazy(() => import('./CommandPalette').then((m) => ({ default: m.CommandPalette })));
const HabitEditor = lazy(() => import('@/features/habits/HabitEditor'));
const CoachPanel = lazy(() => import('@/features/coach/CoachPanel'));
const WeeklyReview = lazy(() => import('@/features/journal/WeeklyReview'));
const ShareCard = lazy(() => import('@/features/share/ShareCard'));
const BreakDialog = lazy(() => import('@/features/breaks/BreakDialog'));
const FocusWidget = lazy(() => import('@/features/focus/FocusWidget'));

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-lg" />)}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Skeleton className="h-80 rounded-lg xl:col-span-2" />
        <Skeleton className="h-80 rounded-lg" />
      </div>
    </div>
  );
}

function LazyGlobals() {
  const ui = useUI();
  return (
    <Suspense fallback={null}>
      {(ui.editor.open || ui.editor.habitId !== undefined) && <HabitEditor />}
      {ui.palette && <CommandPalette />}
      {ui.coach && <CoachPanel />}
      {ui.review && <WeeklyReview />}
      {ui.share && <ShareCard />}
      {ui.breakDialog && <BreakDialog />}
      <FocusWidget />
    </Suspense>
  );
}

export function Layout() {
  useGlobalHotkeys();
  const loc = useLocation();
  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only z-toast rounded-md bg-primary px-3 py-2 text-primary-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Sidebar />
      <MobileTopBar />
      <MobileDrawer />
      <main id="main" tabIndex={-1} className="pb-24 outline-none lg:pb-10 lg:pl-[260px]">
        <div className="mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
          <ErrorBoundary resetKey={loc.pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
      <BottomTabs />
      <ShortcutsDialog />
      <LazyGlobals />
      <AppEffects />
      <Toaster />
    </div>
  );
}
