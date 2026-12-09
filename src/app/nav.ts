import { BarChart3, BookOpen, CalendarDays, Flag, LayoutDashboard, ListChecks, Palette, Settings, Trophy, type LucideIcon } from 'lucide-react';
import { t } from '@/lib/i18n/en';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  key: string;
  mobile?: boolean;
}

export const NAV: NavItem[] = [
  { to: '/', label: t.nav.overview, icon: LayoutDashboard, key: 'o', mobile: true },
  { to: '/habits', label: t.nav.habits, icon: ListChecks, key: 'h', mobile: true },
  { to: '/calendar', label: t.nav.calendar, icon: CalendarDays, key: 'c', mobile: true },
  { to: '/insights', label: t.nav.insights, icon: BarChart3, key: 'i', mobile: true },
  { to: '/achievements', label: t.nav.achievements, icon: Trophy, key: 'a' },
  { to: '/challenges', label: t.nav.challenges, icon: Flag, key: 'l' },
  { to: '/journal', label: t.nav.journal, icon: BookOpen, key: 'j' },
  { to: '/settings', label: t.nav.settings, icon: Settings, key: 's' },
];

export const DESIGN_NAV: NavItem = { to: '/design', label: t.nav.design, icon: Palette, key: 'd' };
