import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Music2, Settings, CalendarCheck, Moon, Sun, Monitor, AlertTriangle, Clock, GraduationCap, RefreshCw, Check } from 'lucide-react';
import { cn } from '../ui';
import { useStore } from '../../lib/store';
import { computeAlerts, type Alert } from '../../lib/calendar';
import { musicUi, useDockMode } from '../../lib/musicUi';

const ALERT_ICON: Record<Alert['kind'], { icon: typeof Bell; cls: string }> = {
  overdue: { icon: AlertTriangle, cls: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200' },
  due: { icon: Clock, cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200' },
  exam: { icon: GraduationCap, cls: 'bg-frog-100 text-frog-700 dark:bg-frog-600/30 dark:text-frog-100' },
  sync: { icon: RefreshCw, cls: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200' },
};

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

const btn =
  'relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white text-frog-700 shadow-soft ring-1 ring-frog-100 transition hover:bg-frog-50 hover:text-frog-900 focus-ring dark:bg-[#24163a] dark:text-frog-100 dark:ring-frog-800/60 dark:hover:bg-[#2c1b47]';

export function HeaderActions({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const { state, markAlertsSeen, updateSettings } = useStore();
  const navigate = useNavigate();
  const alerts = useMemo(() => computeAlerts(state), [state]);
  const unread = alerts.filter((a) => !state.seenAlerts.includes(a.id));
  const bell = usePopover();
  const me = usePopover();
  const dock = useDockMode();
  const playing = !!state.music.current;

  const name = state.profile?.name?.trim() || 'Friend';
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  const openBell = () => {
    bell.setOpen(!bell.open);
    me.setOpen(false);
  };
  useEffect(() => {
    if (bell.open && unread.length) markAlertsSeen(unread.map((a) => a.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bell.open]);

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      {/* Music */}
      <button
        type="button"
        className={btn}
        aria-label={playing ? (dock === 'open' ? 'Minimize music player' : 'Show music player') : 'Play background music'}
        onClick={() => (playing ? musicUi.toggle() : musicUi.openPicker())}
      >
        <Music2 className="h-5 w-5" aria-hidden />
        {playing && (
          <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-lily-500 ring-2 ring-white dark:ring-[#24163a]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
          </span>
        )}
      </button>

      {/* Bell */}
      <div className="relative" ref={bell.ref}>
        <button type="button" className={btn} aria-label={`Notifications${unread.length ? `, ${unread.length} new` : ''}`} aria-expanded={bell.open} aria-haspopup="true" onClick={openBell}>
          <Bell className="h-5 w-5" aria-hidden />
          {unread.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white ring-2 ring-white dark:ring-[#24163a]">
              {unread.length > 9 ? '9+' : unread.length}
            </span>
          )}
        </button>
        {bell.open && (
          <div className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-frog-100 animate-fade-up dark:bg-[#1f1332] dark:ring-frog-800/60" role="region" aria-label="Notifications">
            <div className="flex items-center justify-between border-b border-frog-100 px-4 py-3 dark:border-frog-800/60">
              <p className="font-display text-base font-bold text-frog-900 dark:text-white">Heads up</p>
              <Link to="/app/connect" onClick={() => bell.setOpen(false)} className="text-xs font-semibold text-frog-600 hover:underline dark:text-frog-200">
                Calendar sync
              </Link>
            </div>
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-lily-200 text-lily-700"><Check className="h-5 w-5" /></span>
                <p className="text-sm font-semibold text-frog-900 dark:text-white">You’re all caught up</p>
                <p className="text-xs text-slate-500 dark:text-frog-300">Nothing due in the next 48 hours and no exams this week.</p>
              </div>
            ) : (
              <ul className="max-h-[22rem] overflow-y-auto py-1">
                {alerts.map((a) => {
                  const I = ALERT_ICON[a.kind];
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => {
                          bell.setOpen(false);
                          navigate(a.to);
                        }}
                        className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-frog-50 focus-ring dark:hover:bg-white/5"
                      >
                        <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full', I.cls)}>
                          <I.icon className="h-4 w-4" aria-hidden />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-frog-900 dark:text-white">{a.title}</span>
                          <span className="block truncate text-xs text-slate-500 dark:text-frog-300">{a.detail}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Avatar */}
      <div className={cn('relative', compact && 'hidden sm:block')} ref={me.ref}>
        <button
          type="button"
          onClick={() => {
            me.setOpen(!me.open);
            bell.setOpen(false);
          }}
          aria-label="Account menu"
          aria-expanded={me.open}
          aria-haspopup="menu"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-frog-500 to-frog-700 font-display text-sm font-bold text-white shadow-soft ring-2 ring-white focus-ring dark:ring-[#24163a]"
        >
          {initials}
        </button>
        {me.open && (
          <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl bg-white p-2 shadow-lift ring-1 ring-frog-100 animate-fade-up dark:bg-[#1f1332] dark:ring-frog-800/60" role="menu">
            <div className="px-3 pb-2 pt-1.5">
              <p className="truncate font-semibold text-frog-900 dark:text-white">{name}</p>
              <p className="truncate text-xs text-slate-500 dark:text-frog-300">{state.profile?.classStanding || 'TCU student'}</p>
            </div>
            <MenuLink to="/app/connect" icon={CalendarCheck} onClick={() => me.setOpen(false)}>D2L & calendar sync</MenuLink>
            <MenuLink to="/app/settings" icon={Settings} onClick={() => me.setOpen(false)}>Settings</MenuLink>
            <div className="mt-1 border-t border-frog-100 px-3 pb-1 pt-2.5 dark:border-frog-800/60">
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">Theme</p>
              <div className="grid grid-cols-3 gap-1">
                {([['light', Sun], ['dark', Moon], ['system', Monitor]] as const).map(([v, Icon]) => (
                  <button
                    key={v}
                    role="menuitemradio"
                    aria-checked={state.settings.theme === v}
                    onClick={() => updateSettings({ theme: v })}
                    className={cn(
                      'flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold capitalize focus-ring',
                      state.settings.theme === v ? 'bg-frog-600 text-white' : 'text-slate-600 hover:bg-frog-50 dark:text-frog-200 dark:hover:bg-white/5',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MenuLink({ to, icon: Icon, children, onClick }: { to: string; icon: typeof Bell; children: React.ReactNode; onClick: () => void }) {
  return (
    <Link to={to} role="menuitem" onClick={onClick} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-frog-900 hover:bg-frog-50 focus-ring dark:text-frog-100 dark:hover:bg-white/5">
      <Icon className="h-4 w-4 text-frog-500" aria-hidden />
      {children}
    </Link>
  );
}
