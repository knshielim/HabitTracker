import { lazy, Suspense } from 'react';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import { LazyMotion, MotionConfig } from 'framer-motion';

const motionFeatures = () => import('@/lib/motion/features').then((mod) => mod.default);
import { TooltipProvider } from '@/components/ui/tooltip';
import { Vine } from '@/components/Vine';
import { Logomark } from '@/components/Logo';
import { useApplyTheme } from '@/hooks/useTheme';
import { selectActive, useStore } from '@/store/store';
import { Layout, PageSkeleton } from './Layout';
import { Toaster } from '@/components/Toaster';

const Overview = lazy(() => import('@/features/overview/OverviewPage'));
const Habits = lazy(() => import('@/features/habits/HabitsPage'));
const HabitDetail = lazy(() => import('@/features/habits/HabitDetailPage'));
const Calendar = lazy(() => import('@/features/calendar/CalendarPage'));
const Insights = lazy(() => import('@/features/insights/InsightsPage'));
const Achievements = lazy(() => import('@/features/achievements/AchievementsPage'));
const Challenges = lazy(() => import('@/features/challenges/ChallengesPage'));
const Journal = lazy(() => import('@/features/journal/JournalPage'));
const Settings = lazy(() => import('@/features/settings/SettingsPage'));
const Design = lazy(() => import('@/features/design/DesignPage'));
const NotFound = lazy(() => import('@/features/misc/NotFoundPage'));
const Onboarding = lazy(() => import('@/features/onboarding/Onboarding'));
const PrintPage = lazy(() => import('@/features/calendar/PrintPage'));

const router = createHashRouter(
  [
    {
      path: '/',
      element: <Layout />,
      children: [
        { index: true, element: <Overview /> },
        { path: 'habits', element: <Habits /> },
        { path: 'habits/:id', element: <HabitDetail /> },
        { path: 'calendar', element: <Calendar /> },
        { path: 'insights', element: <Insights /> },
        { path: 'achievements', element: <Achievements /> },
        { path: 'challenges', element: <Challenges /> },
        { path: 'journal', element: <Journal /> },
        { path: 'settings', element: <Settings /> },
        { path: 'design', element: <Design /> },
        { path: '*', element: <NotFound /> },
      ],
    },
    {
      path: '/print',
      element: (
        <Suspense fallback={null}>
          <PrintPage />
        </Suspense>
      ),
    },
  ],
  {
    // Opt in to React Router v7 behaviour now: keeps the console free of upgrade warnings
    // and makes the eventual v7 bump a no-op.
    future: {
      v7_relativeSplatPath: true,
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_skipActionErrorRevalidation: true,
    },
  },
);

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center" aria-busy="true" aria-label="Loading Sprig">
      <div className="flex flex-col items-center gap-4">
        <Logomark size={56} className="animate-sway" />
        <Vine className="h-[16px] w-[120px]" />
        <p className="font-display text-base text-fg-muted">Watering your habits…</p>
      </div>
    </div>
  );
}

export function App() {
  useApplyTheme();
  const hydrated = useStore((s) => s.hydrated);
  const onboarded = useStore((s) => selectActive(s).profile.onboarded);
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={motionFeatures} strict>
        <TooltipProvider>
          {!hydrated ? (
            <Splash />
          ) : !onboarded ? (
            <Suspense fallback={<Splash />}>
              <Onboarding />
              <Toaster />
            </Suspense>
          ) : (
            <RouterProvider
              router={router}
              fallbackElement={<PageSkeleton />}
              future={{ v7_startTransition: true }}
            />
          )}
        </TooltipProvider>
      </LazyMotion>
    </MotionConfig>
  );
}
