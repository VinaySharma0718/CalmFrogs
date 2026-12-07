import { useEffect, useRef } from 'react';
import { parseIcs } from './ics';
import { useStore } from './store';
import type { CalendarKind, CalendarSource, ExternalEvent } from './types';
import { addDays, diffDays, todayISO } from './date';

export const CALENDAR_KINDS: Record<CalendarKind, { label: string; color: string }> = {
  d2l: { label: 'D2L / TCU Online', color: '#7136A8' },
  google: { label: 'Google Calendar', color: '#1A73E8' },
  outlook: { label: 'Outlook', color: '#0F6CBD' },
  apple: { label: 'Apple Calendar', color: '#E0484F' },
  other: { label: 'Other calendar', color: '#5E8C57' },
};

export const EVENT_TYPE_LABEL: Record<ExternalEvent['type'], string> = {
  assignment: 'Assignment',
  exam: 'Exam',
  event: 'Event',
};

/** Fetch a calendar feed through our own /api/ics proxy (calendar servers block direct browser requests). */
export async function fetchFeed(url: string): Promise<string> {
  let res: Response;
  try {
    res = await fetch('/api/ics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  } catch {
    throw new Error('Couldn’t reach the sync service. Check your internet connection.');
  }
  const text = await res.text();
  if (!res.ok) {
    let msg = `Sync failed (${res.status}).`;
    try {
      msg = JSON.parse(text).error ?? msg;
    } catch {
      if (res.status === 404) msg = 'The sync service isn’t available on this host. Upload an .ics file instead, or deploy to Vercel/Netlify.';
    }
    throw new Error(msg);
  }
  return text;
}

export function isValidFeedUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim().replace(/^webcals?:\/\//i, 'https://'));
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Hook: returns a sync function bound to the store, plus auto-sync for stale sources. */
export function useCalendarSync() {
  const { state, applyEvents, updateCalendar } = useStore();

  const sync = async (src: CalendarSource): Promise<{ added: number; updated: number; count: number }> => {
    if (!src.url) throw new Error('This calendar was imported from a file. Upload a newer file to refresh it.');
    try {
      const text = await fetchFeed(src.url);
      const { events } = parseIcs(text, src.id, src.name);
      const r = applyEvents(src.id, events);
      return { ...r, count: events.length };
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Sync failed.';
      updateCalendar(src.id, { error: msg });
      throw new Error(msg);
    }
  };

  const importText = (src: CalendarSource, text: string) => {
    const { events } = parseIcs(text, src.id, src.name);
    const r = applyEvents(src.id, events);
    return { ...r, count: events.length };
  };

  return { sync, importText, calendars: state.calendars };
}

/** Mounted once in the app shell: refresh linked feeds that are over an hour old, then every 30 min. */
export function useAutoSync() {
  const { state } = useStore();
  const { sync } = useCalendarSync();
  const syncRef = useRef(sync);
  syncRef.current = sync;
  const calsRef = useRef(state.calendars);
  calsRef.current = state.calendars;

  useEffect(() => {
    const run = () => {
      if (!navigator.onLine) return;
      const stale = calsRef.current.filter(
        (c) => c.url && !c.sample && (!c.lastSynced || Date.now() - new Date(c.lastSynced).getTime() > 60 * 60 * 1000),
      );
      stale.forEach((c) => syncRef.current(c).catch(() => undefined));
    };
    const first = window.setTimeout(run, 2500);
    const id = window.setInterval(run, 30 * 60 * 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
}

/* ---------- alerts for the bell ---------- */
export interface Alert {
  id: string;
  kind: 'overdue' | 'due' | 'exam' | 'sync';
  title: string;
  detail: string;
  to: string;
}

export function computeAlerts(state: ReturnType<typeof useStore>['state']): Alert[] {
  const t0 = todayISO();
  const out: Alert[] = [];
  const now = Date.now();
  for (const t of state.tasks) {
    if (t.completed) continue;
    const d = diffDays(t0, t.dueDate);
    if (d < 0) out.push({ id: `overdue:${t.id}:${t.dueDate}`, kind: 'overdue', title: t.title, detail: `Overdue · ${t.course || 'Task'}`, to: '/app/tasks' });
    else {
      const due = new Date(`${t.dueDate}T${t.dueTime ?? '23:59'}:00`).getTime();
      if (due - now <= 48 * 3600 * 1000) out.push({ id: `due:${t.id}:${t.dueDate}`, kind: 'due', title: t.title, detail: `${d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : `Due ${new Date(`${t.dueDate}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' })}`}${t.dueTime ? ` at ${fmt12(t.dueTime)}` : ''} · ${t.course || 'Task'}`, to: '/app/tasks' });
    }
  }
  const taskExt = new Set(state.tasks.map((t) => t.externalId).filter(Boolean));
  const horizon = addDays(t0, 7);
  for (const e of state.events) {
    if (e.type !== 'exam' || e.date < t0 || e.date > horizon || taskExt.has(e.id)) continue;
    const d = diffDays(t0, e.date);
    out.push({ id: `exam:${e.id}:${e.date}`, kind: 'exam', title: e.title, detail: `${d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`} · ${e.course}`, to: '/app/tasks' });
  }
  for (const c of state.calendars) {
    if (c.error) out.push({ id: `sync:${c.id}:${c.error}`, kind: 'sync', title: `${c.name} didn’t sync`, detail: c.error, to: '/app/connect' });
  }
  const rank = { overdue: 0, sync: 1, exam: 2, due: 3 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind]).slice(0, 20);
}

export function fmt12(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
}

export function downloadText(filename: string, text: string, type = 'text/calendar') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
