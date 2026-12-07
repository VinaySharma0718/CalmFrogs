import type { AppState } from './types';

export const STORAGE_KEY = 'calmfrogs:v1';

export const defaultState = (): AppState => ({
  version: 1,
  profile: null,
  assessment: null,
  tasks: [],
  sessions: [],
  journal: [],
  notes: [],
  checkins: [],
  lessonsDone: [],
  reframes: [],
  partners: [],
  wall: [],
  music: { current: null, saved: [] },
  calendars: [],
  events: [],
  seenAlerts: [],
  ignoredEvents: [],
  settings: {
    theme: 'system',
    personalization: true,
    reducedMotion: false,
    notifications: { enabled: false, focusComplete: true, gentleReminders: false },
    breathing: { inhale: 4, hold: 4, exhale: 6, holdAfter: 0 },
  },
});

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        notifications: { ...base.settings.notifications, ...(parsed.settings?.notifications ?? {}) },
        breathing: { ...base.settings.breathing, ...(parsed.settings?.breathing ?? {}) },
      },
    } as AppState;
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('calmfrogs:timer');
  } catch {
    /* ignore */
  }
}
