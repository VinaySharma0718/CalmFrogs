import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, Assessment, Partner, WallNote, MusicSource, CalendarSource, ExternalEvent, FocusSession, JournalEntry, MoodCheckin, Note, Profile, Settings, Subtask, Task } from './types';
import { clearState, defaultState, loadState, saveState } from './storage';
import { todayISO, uid } from './date';
import { buildDemoState } from '../data/demo';

type Updater = (s: AppState) => AppState;

interface Store {
  state: AppState;
  saveError: boolean;
  setProfile: (p: Partial<Profile>) => void;
  setAssessment: (a: Assessment | null) => void;
  updateSettings: (s: Partial<Settings>) => void;
  // tasks
  addTask: (t: Omit<Task, 'id' | 'createdAt' | 'completed'>) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  addSubtask: (taskId: string, title: string, plannedDate?: string) => void;
  updateSubtask: (taskId: string, subId: string, patch: Partial<Subtask>) => void;
  deleteSubtask: (taskId: string, subId: string) => void;
  // focus
  addSession: (s: Omit<FocusSession, 'id'>) => void;
  // journal & notes
  saveJournal: (e: Partial<JournalEntry> & { body: string }) => JournalEntry;
  deleteJournal: (id: string) => void;
  saveNote: (n: Partial<Note>) => Note;
  deleteNote: (id: string) => void;
  // mood
  addCheckin: (c: Omit<MoodCheckin, 'id' | 'time' | 'date'> & { date?: string }) => void;
  deleteCheckin: (id: string) => void;
  // education
  completeLesson: (id: string) => void;
  addReframe: (r: { stressor: string; thought: string; reframe: string }) => void;
  // social
  addPartner: (p: Omit<Partner, 'id'>) => void;
  removePartner: (id: string) => void;
  addWall: (w: Omit<WallNote, 'id' | 'createdAt'>) => void;
  removeWall: (id: string) => void;
  // music
  playMusic: (m: MusicSource | null) => void;
  saveMusic: (m: MusicSource) => void;
  removeMusic: (id: string) => void;
  // calendars
  addCalendar: (c: Omit<CalendarSource, 'id' | 'eventCount'>) => CalendarSource;
  updateCalendar: (id: string, patch: Partial<CalendarSource>) => void;
  removeCalendar: (id: string, removeTasks: boolean) => void;
  applyEvents: (sourceId: string, events: ExternalEvent[]) => { added: number; updated: number };
  eventToTask: (eventId: string) => void;
  markAlertsSeen: (ids: string[]) => void;
  // data
  loadDemo: (name?: string) => void;
  resetAll: () => void;
  importData: (json: string) => boolean;
}

const Ctx = createContext<Store | null>(null);

/** Replace a source's events and (optionally) create/update tasks for its deadlines. Pure. */
export function mergeEvents(s: AppState, sourceId: string, events: ExternalEvent[]) {
  let added = 0;
  let updated = 0;
  const src = s.calendars.find((c) => c.id === sourceId);
  let tasks = s.tasks;
  if (src?.autoTasks) {
    const t0 = todayISO();
    const byExt = new Map(tasks.filter((t) => t.externalId).map((t) => [t.externalId!, t]));
    const fresh: Task[] = [];
    for (const e of events) {
      if (e.type === 'event' || e.date < t0) continue;
      const existing = byExt.get(e.id);
      if (existing) {
        if (!existing.completed && (existing.dueDate !== e.date || existing.dueTime !== e.time)) {
          tasks = tasks.map((t) => (t.id === existing.id ? { ...t, dueDate: e.date, dueTime: e.time } : t));
          updated++;
        }
        continue;
      }
      if (s.ignoredEvents.includes(e.id)) continue;
      fresh.push(eventTask(e));
      added++;
    }
    tasks = [...fresh, ...tasks];
  }
  const next: AppState = {
    ...s,
    tasks,
    events: [...s.events.filter((e) => e.sourceId !== sourceId), ...events],
    calendars: s.calendars.map((c) => (c.id === sourceId ? { ...c, eventCount: events.length, lastSynced: new Date().toISOString(), error: undefined } : c)),
  };
  return { next, added, updated };
}

function eventTask(e: ExternalEvent): Task {
  return {
    id: uid(),
    title: e.title,
    course: e.course,
    description: e.description.slice(0, 600),
    dueDate: e.date,
    dueTime: e.time,
    priority: e.type === 'exam' ? 'high' : 'medium',
    completed: false,
    createdAt: new Date().toISOString(),
    subtasks: [],
    externalId: e.id,
    link: e.url,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [saveError, setSaveError] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaveError(!saveState(state));
  }, [state]);

  // sync across tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'calmfrogs:v1') setState(loadState());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const up = useCallback((fn: Updater) => setState((s) => fn(s)), []);
  const stateRef = useRef(state);
  stateRef.current = state;
  const now = () => new Date().toISOString();

  const store = useMemo<Store>(() => {
    const mapTask = (id: string, fn: (t: Task) => Task): Updater => (s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? fn(t) : t)),
    });
    return {
      state,
      saveError,
      setProfile: (p) =>
        up((s) => ({
          ...s,
          profile: { name: '', classStanding: '', college: '', onboarded: false, createdAt: now(), ...(s.profile ?? {}), ...p },
        })),
      setAssessment: (a) => up((s) => ({ ...s, assessment: a })),
      updateSettings: (patch) => up((s) => ({ ...s, settings: { ...s.settings, ...patch } })),

      addTask: (t) => {
        const task: Task = { ...t, id: uid(), createdAt: now(), completed: false };
        up((s) => ({ ...s, tasks: [task, ...s.tasks] }));
        return task;
      },
      updateTask: (id, patch) => up(mapTask(id, (t) => ({ ...t, ...patch }))),
      deleteTask: (id) =>
        up((s) => {
          const t = s.tasks.find((x) => x.id === id);
          return {
            ...s,
            tasks: s.tasks.filter((x) => x.id !== id),
            ignoredEvents: t?.externalId ? [...s.ignoredEvents, t.externalId] : s.ignoredEvents,
          };
        }),
      toggleTask: (id) =>
        up(mapTask(id, (t) => ({ ...t, completed: !t.completed, completedAt: !t.completed ? now() : undefined }))),
      addSubtask: (taskId, title, plannedDate) =>
        up(mapTask(taskId, (t) => ({ ...t, subtasks: [...t.subtasks, { id: uid(), title, done: false, plannedDate }] }))),
      updateSubtask: (taskId, subId, patch) =>
        up(mapTask(taskId, (t) => ({ ...t, subtasks: t.subtasks.map((st) => (st.id === subId ? { ...st, ...patch } : st)) }))),
      deleteSubtask: (taskId, subId) =>
        up(mapTask(taskId, (t) => ({ ...t, subtasks: t.subtasks.filter((st) => st.id !== subId) }))),

      addSession: (sess) => up((s) => ({ ...s, sessions: [{ ...sess, id: uid() }, ...s.sessions].slice(0, 500) })),

      saveJournal: (e) => {
        const existing = e.id ? state.journal.find((j) => j.id === e.id) : undefined;
        const entry: JournalEntry = {
          id: existing?.id ?? uid(),
          date: e.date ?? existing?.date ?? todayISO(),
          title: e.title ?? existing?.title ?? '',
          body: e.body,
          mood: e.mood !== undefined ? e.mood : existing?.mood,
          prompt: e.prompt ?? existing?.prompt,
          createdAt: existing?.createdAt ?? now(),
          updatedAt: now(),
        };
        up((s) => ({
          ...s,
          journal: existing ? s.journal.map((j) => (j.id === entry.id ? entry : j)) : [entry, ...s.journal],
        }));
        return entry;
      },
      deleteJournal: (id) => up((s) => ({ ...s, journal: s.journal.filter((j) => j.id !== id) })),
      saveNote: (n) => {
        const existing = n.id ? state.notes.find((x) => x.id === n.id) : undefined;
        const note: Note = {
          id: existing?.id ?? uid(),
          title: n.title ?? existing?.title ?? '',
          body: n.body ?? existing?.body ?? '',
          color: n.color ?? existing?.color ?? 'lavender',
          pinned: n.pinned ?? existing?.pinned ?? false,
          updatedAt: now(),
        };
        up((s) => ({ ...s, notes: existing ? s.notes.map((x) => (x.id === note.id ? note : x)) : [note, ...s.notes] }));
        return note;
      },
      deleteNote: (id) => up((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) })),

      addCheckin: (c) =>
        up((s) => ({
          ...s,
          checkins: [{ ...c, id: uid(), date: c.date ?? todayISO(), time: now() }, ...s.checkins],
        })),
      deleteCheckin: (id) => up((s) => ({ ...s, checkins: s.checkins.filter((c) => c.id !== id) })),

      completeLesson: (id) =>
        up((s) => (s.lessonsDone.includes(id) ? s : { ...s, lessonsDone: [...s.lessonsDone, id] })),
      addReframe: (r) => up((s) => ({ ...s, reframes: [{ ...r, id: uid(), createdAt: now() }, ...s.reframes] })),

      addPartner: (p) => up((s) => ({ ...s, partners: [...s.partners, { ...p, id: uid() }] })),
      removePartner: (id) => up((s) => ({ ...s, partners: s.partners.filter((p) => p.id !== id) })),
      addWall: (w) => up((s) => ({ ...s, wall: [{ ...w, id: uid(), createdAt: now() }, ...s.wall] })),
      removeWall: (id) => up((s) => ({ ...s, wall: s.wall.filter((w) => w.id !== id) })),

      playMusic: (m) => up((s) => ({ ...s, music: { ...s.music, current: m } })),
      saveMusic: (m) =>
        up((s) => ({ ...s, music: { ...s.music, saved: [m, ...s.music.saved.filter((x) => x.embedUrl !== m.embedUrl)].slice(0, 12) } })),
      removeMusic: (id) => up((s) => ({ ...s, music: { ...s.music, saved: s.music.saved.filter((x) => x.id !== id) } })),

      addCalendar: (c) => {
        const cal: CalendarSource = { ...c, id: uid(), eventCount: 0 };
        stateRef.current = { ...stateRef.current, calendars: [...stateRef.current.calendars, cal] };
        up((s) => ({ ...s, calendars: [...s.calendars, cal] }));
        return cal;
      },
      updateCalendar: (id, patch) => up((s) => ({ ...s, calendars: s.calendars.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      removeCalendar: (id, removeTasks) =>
        up((s) => ({
          ...s,
          calendars: s.calendars.filter((c) => c.id !== id),
          events: s.events.filter((e) => e.sourceId !== id),
          tasks: removeTasks ? s.tasks.filter((t) => !t.externalId?.startsWith(`${id}:`)) : s.tasks.map((t) => (t.externalId?.startsWith(`${id}:`) ? { ...t, externalId: undefined } : t)),
        })),
      applyEvents: (sourceId, events) => {
        const { added, updated } = mergeEvents(stateRef.current, sourceId, events);
        up((s) => mergeEvents(s, sourceId, events).next);
        return { added, updated };
      },
      eventToTask: (eventId) =>
        up((s) => {
          const e = s.events.find((x) => x.id === eventId);
          if (!e || s.tasks.some((t) => t.externalId === eventId)) return s;
          return { ...s, tasks: [eventTask(e), ...s.tasks], ignoredEvents: s.ignoredEvents.filter((x) => x !== eventId) };
        }),
      markAlertsSeen: (ids) => up((s) => ({ ...s, seenAlerts: Array.from(new Set([...s.seenAlerts, ...ids])).slice(-400) })),

      loadDemo: (name) => setState((s) => buildDemoState({ ...defaultState(), settings: s.settings }, name)),
      resetAll: () => {
        clearState();
        setState(defaultState());
      },
      importData: (json) => {
        try {
          const parsed = JSON.parse(json);
          if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.tasks)) return false;
          setState({ ...defaultState(), ...parsed });
          return true;
        } catch {
          return false;
        }
      },
    };
  }, [state, saveError, up]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
