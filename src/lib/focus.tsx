import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from './store';
import { chime } from './audio';
import { useToast } from '../components/Toast';

export type Phase = 'focus' | 'break';
export type Status = 'idle' | 'running' | 'paused' | 'done';

interface TimerState {
  phase: Phase;
  status: Status;
  totalSec: number;
  remainingSec: number;
  endAt: number | null;
  label: string;
  startedAt: string | null;
  autoBreak: boolean;
  breakMin: number;
}

interface FocusCtx extends TimerState {
  start: (minutes: number, label?: string, phase?: Phase) => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  setDuration: (minutes: number) => void;
  setLabel: (l: string) => void;
  setAutoBreak: (v: boolean) => void;
  setBreakMin: (n: number) => void;
}

const KEY = 'calmfrogs:timer';
const initial: TimerState = { phase: 'focus', status: 'idle', totalSec: 25 * 60, remainingSec: 25 * 60, endAt: null, label: '', startedAt: null, autoBreak: true, breakMin: 5 };

function load(): TimerState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    const s = { ...initial, ...JSON.parse(raw) } as TimerState;
    if (s.status === 'running' && s.endAt) s.remainingSec = Math.max(0, Math.round((s.endAt - Date.now()) / 1000));
    return s;
  } catch {
    return initial;
  }
}

const Ctx = createContext<FocusCtx | null>(null);

export function FocusProvider({ children }: { children: ReactNode }) {
  const [t, setT] = useState<TimerState>(load);
  const { addSession, state } = useStore();
  const toast = useToast();
  const finishing = useRef(false);
  const notifyRef = useRef(state.settings.notifications);
  notifyRef.current = state.settings.notifications;

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* ignore */ }
  }, [t]);

  const complete = useCallback((s: TimerState) => {
    if (finishing.current) return;
    finishing.current = true;
    const mins = Math.round(s.totalSec / 60);
    addSession({ startedAt: s.startedAt ?? new Date().toISOString(), plannedMin: mins, completedMin: mins, label: s.label || (s.phase === 'focus' ? 'Focus session' : 'Break'), completed: true, kind: s.phase });
    chime();
    const msg = s.phase === 'focus' ? `Nice work! ${mins} focused minute${mins === 1 ? "" : "s"} done. 🐸` : 'Break’s over — ready when you are.';
    toast(msg, 'success');
    const n = notifyRef.current;
    if (n.enabled && n.focusComplete && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification('Calm Frogs', { body: msg, icon: '/favicon.svg' }); } catch { /* ignore */ }
    }
    if (s.phase === 'focus' && s.autoBreak) {
      const sec = s.breakMin * 60;
      setT({ ...s, phase: 'break', status: 'running', totalSec: sec, remainingSec: sec, endAt: Date.now() + sec * 1000, startedAt: new Date().toISOString() });
    } else {
      setT({ ...s, status: 'done', remainingSec: 0, endAt: null });
    }
    setTimeout(() => { finishing.current = false; }, 500);
  }, [addSession, toast]);

  useEffect(() => {
    if (t.status !== 'running' || !t.endAt) return;
    const id = setInterval(() => {
      const rem = Math.max(0, Math.round((t.endAt! - Date.now()) / 1000));
      if (rem <= 0) complete(t);
      else setT((cur) => (cur.remainingSec === rem ? cur : { ...cur, remainingSec: rem }));
    }, 250);
    return () => clearInterval(id);
  }, [t, complete]);

  const value: FocusCtx = {
    ...t,
    start: (minutes, label, phase = 'focus') => {
      const sec = Math.round(minutes * 60);
      setT((c) => ({ ...c, phase, status: 'running', totalSec: sec, remainingSec: sec, endAt: Date.now() + sec * 1000, label: label ?? c.label, startedAt: new Date().toISOString() }));
    },
    pause: () => setT((c) => (c.status === 'running' ? { ...c, status: 'paused', endAt: null, remainingSec: Math.max(0, Math.round(((c.endAt ?? Date.now()) - Date.now()) / 1000)) } : c)),
    resume: () => setT((c) => (c.status === 'paused' ? { ...c, status: 'running', endAt: Date.now() + c.remainingSec * 1000 } : c)),
    reset: () =>
      setT((c) => {
        // record partial focus sessions of at least one minute
        const done = c.totalSec - c.remainingSec;
        if (c.phase === 'focus' && (c.status === 'running' || c.status === 'paused') && done >= 60) {
          addSession({ startedAt: c.startedAt ?? new Date().toISOString(), plannedMin: Math.round(c.totalSec / 60), completedMin: Math.floor(done / 60), label: c.label || 'Focus session', completed: false, kind: 'focus' });
        }
        return { ...c, phase: 'focus', status: 'idle', remainingSec: c.phase === 'focus' ? c.totalSec : 25 * 60, totalSec: c.phase === 'focus' ? c.totalSec : 25 * 60, endAt: null, startedAt: null };
      }),
    setDuration: (minutes) => setT((c) => (c.status === 'running' || c.status === 'paused' ? c : { ...c, phase: 'focus', status: 'idle', totalSec: minutes * 60, remainingSec: minutes * 60 })),
    setLabel: (label) => setT((c) => ({ ...c, label })),
    setAutoBreak: (autoBreak) => setT((c) => ({ ...c, autoBreak })),
    setBreakMin: (breakMin) => setT((c) => ({ ...c, breakMin })),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFocus() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useFocus outside provider');
  return c;
}

export const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
