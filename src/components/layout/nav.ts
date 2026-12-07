import { LayoutDashboard, ListChecks, Timer, NotebookPen, GraduationCap, LineChart, LifeBuoy, Users, Settings, Sprout, CalendarCheck } from 'lucide-react';

/** Main navigation — order matches the Calm Frogs design. */
export const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/app/focus', label: 'Focus Timer', icon: Timer },
  { to: '/app/journal', label: 'Journal', icon: NotebookPen },
  { to: '/app/learn', label: 'Stress Education', icon: GraduationCap },
  { to: '/app/mood', label: 'Mood Tracker', icon: LineChart },
  { to: '/app/relief', label: 'Quick Relief', icon: LifeBuoy },
  { to: '/app/resources', label: 'Campus Resources', icon: Users },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

/** Secondary links (mobile drawer + header menu). */
export const MORE_NAV = [
  { to: '/app/connect', label: 'D2L & Calendars', icon: CalendarCheck, end: false },
  { to: '/app/habits', label: 'Healthy Habits', icon: Sprout, end: false },
];

export const MOBILE_TABS = ['/app', '/app/tasks', '/app/focus', '/app/journal'];
