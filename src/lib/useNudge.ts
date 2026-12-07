import { useEffect } from 'react';
import { useStore } from './store';
import { useToast } from '../components/Toast';
import { todayISO } from './date';

/** At most one gentle evening check-in nudge per day, only if the user opted in. */
export function useGentleNudge() {
  const { state } = useStore();
  const toast = useToast();
  const { gentleReminders, enabled } = state.settings.notifications;
  const checkedToday = state.checkins.some((c) => c.date === todayISO());

  useEffect(() => {
    if (!gentleReminders || checkedToday) return;
    const check = () => {
      const t = todayISO();
      let last: string | null = null;
      try { last = localStorage.getItem('calmfrogs:nudge'); } catch { /* ignore */ }
      if (new Date().getHours() < 18 || last === t) return;
      try { localStorage.setItem('calmfrogs:nudge', t); } catch { /* ignore */ }
      const msg = 'No pressure — want to do a 5-second stress check-in for today?';
      toast(msg, 'info');
      if (enabled && typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
        try { new Notification('Calm Frogs', { body: msg, icon: '/favicon.svg' }); } catch { /* ignore */ }
      }
    };
    check();
    const id = setInterval(check, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [gentleReminders, enabled, checkedToday, toast]);
}
