import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, MoreHorizontal, AlertTriangle } from 'lucide-react';
import { NAV, MORE_NAV, MOBILE_TABS } from './nav';
import { Frog, FrogMark } from '../Frog';
import { CampusScene } from '../Illustrations';
import { cn } from '../ui';
import { useFocus, fmt } from '../../lib/focus';
import { useStore } from '../../lib/store';
import { useGentleNudge } from '../../lib/useNudge';
import { useAutoSync } from '../../lib/calendar';
import { HeaderActions } from './HeaderActions';
import { MusicDock } from '../MusicDock';

function MobileBrand() {
  return (
    <Link to="/app" className="flex items-center gap-2 rounded-xl focus-ring" aria-label="Calm Frogs dashboard">
      <FrogMark size={34} />
      <span className="font-display text-lg font-bold tracking-tight text-frog-800 dark:text-white">Calm Frogs</span>
    </Link>
  );
}

export function TimerPill({ className = '' }: { className?: string }) {
  const f = useFocus();
  if (f.status !== 'running' && f.status !== 'paused') return null;
  return (
    <Link
      to="/app/focus"
      className={cn('flex items-center gap-2 rounded-full bg-frog-600 px-3.5 py-2 text-sm font-semibold text-white shadow-soft focus-ring', className)}
      aria-label={`${f.phase === 'focus' ? 'Focus' : 'Break'} timer ${fmt(f.remainingSec)} remaining${f.status === 'paused' ? ', paused' : ''}`}
    >
      <span className={cn('h-2 w-2 rounded-full', f.status === 'running' ? 'bg-lily-300 animate-pulse' : 'bg-amber-300')} />
      <span className="tabular-nums">{fmt(f.remainingSec)}</span>
      <span className="font-medium opacity-80">{f.phase === 'focus' ? 'focus' : 'break'}</span>
    </Link>
  );
}

const sideLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'group flex items-center gap-3.5 rounded-xl px-4 py-2.5 text-[15px] font-medium transition focus-ring',
    isActive ? 'bg-gradient-to-r from-frog-500 to-frog-600 text-white shadow-[0_6px_18px_-6px_rgba(0,0,0,0.5)]' : 'text-white/75 hover:bg-white/10 hover:text-white',
  );

function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-hidden bg-gradient-to-b from-plum-700 via-plum-800 to-plum-900 text-white lg:flex">
      <div className="flex flex-1 flex-col overflow-y-auto scrollbar-none px-4 pt-7">
        <Link to="/app" className="mx-auto flex flex-col items-center rounded-2xl px-2 text-center focus-ring" aria-label="Calm Frogs dashboard">
          <Frog size={92} framed />
          <span className="mt-2 font-display text-[28px] font-semibold leading-none tracking-tight">Calm Frogs</span>
          <span className="mt-1.5 text-[13px] font-medium text-white/70">Breathe. Plan. Thrive.</span>
        </Link>

        <nav aria-label="Main" className="mt-7 space-y-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={sideLink}>
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 border-t border-white/10 pt-3">
          {MORE_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => cn(sideLink({ isActive }), 'py-2 text-[13px]')}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {label}
            </NavLink>
          ))}
        </div>
        <TimerPill className="mt-4 justify-center" />
        <div className="min-h-6 flex-1" />
      </div>
      {/* campus skyline */}
      <div className="pointer-events-none relative h-40 shrink-0" aria-hidden>
        <CampusScene tone="dark" className="absolute inset-x-0 bottom-0 h-full w-full" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-plum-900 to-transparent" />
      </div>
      <div className="relative -mt-10 px-5 pb-5 text-center">
        <p className="font-display text-2xl font-bold tracking-[0.25em] text-white/90">TCU</p>
        <p className="mt-1 text-[10px] leading-snug text-white/50">
          Not medical care. In crisis? Call or text <a className="underline hover:text-white" href="tel:988">988</a>
        </p>
      </div>
    </aside>
  );
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { saveError } = useStore();
  useGentleNudge();
  useAutoSync();
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  const isDashboard = pathname === '/app' || pathname === '/app/';

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow-lift">
        Skip to content
      </a>

      <Sidebar />

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-frog-100 bg-white/85 px-3 py-2 backdrop-blur-xl sm:px-4 lg:hidden dark:border-frog-800/60 dark:bg-[#1a0f29]/85">
        <MobileBrand />
        <div className="flex items-center gap-1.5">
          <HeaderActions compact className="gap-1.5" />
          <button onClick={() => setOpen(true)} className="flex h-10 w-10 items-center justify-center rounded-full text-frog-700 hover:bg-frog-100 focus-ring dark:text-frog-200" aria-label="Open menu" aria-expanded={open}>
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="absolute inset-0 bg-plum-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-0 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto bg-gradient-to-b from-plum-700 to-plum-900 p-4 text-white shadow-lift animate-fade-up">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Frog size={44} framed />
                <div>
                  <p className="font-display text-xl font-semibold leading-none">Calm Frogs</p>
                  <p className="mt-1 text-xs text-white/70">Breathe. Plan. Thrive.</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 focus-ring" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <TimerPill className="mb-3 justify-center" />
            <nav aria-label="Main" className="space-y-1">
              {[...NAV, ...MORE_NAV].map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={sideLink}>
                  <Icon className="h-5 w-5 shrink-0" aria-hidden />
                  {label}
                </NavLink>
              ))}
            </nav>
            <p className="mt-auto pt-6 text-[11px] text-white/60">
              Not medical care. In crisis? Call or text <a className="underline" href="tel:988">988</a>.
            </p>
          </div>
        </div>
      )}

      <main id="main" className="pb-28 lg:pb-10 lg:pl-64">
        {!isDashboard && (
          <div className="mx-auto hidden max-w-7xl items-center justify-end gap-3 px-8 pt-6 lg:flex">
            <HeaderActions />
          </div>
        )}
        {saveError && (
          <div className="mx-4 mt-4 flex max-w-6xl items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 lg:mx-auto">
            <AlertTriangle className="h-4 w-4" /> Your browser couldn’t save the latest change (storage may be full or disabled).
          </div>
        )}
        <div className={cn('mx-auto px-4 py-5 sm:px-6 lg:px-8', isDashboard ? 'max-w-7xl lg:py-7' : 'max-w-6xl lg:py-4')}>
          <Outlet />
        </div>
      </main>

      <MusicDock />

      {/* Mobile bottom tabs */}
      <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-frog-100 bg-white/90 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden dark:border-frog-800/60 dark:bg-[#1a0f29]/90">
        {NAV.filter((n) => MOBILE_TABS.includes(n.to)).map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => cn('flex flex-col items-center gap-0.5 rounded-lg py-2 text-[11px] font-semibold focus-ring', isActive ? 'text-frog-600 dark:text-white' : 'text-slate-500 dark:text-frog-300')}
          >
            <Icon className="h-5 w-5" aria-hidden />
            {label.replace(' Timer', '')}
          </NavLink>
        ))}
        <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 rounded-lg py-2 text-[11px] font-semibold text-slate-500 focus-ring dark:text-frog-300">
          <MoreHorizontal className="h-5 w-5" aria-hidden />
          More
        </button>
      </nav>
    </div>
  );
}
