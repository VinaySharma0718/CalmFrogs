export type Priority = 'low' | 'medium' | 'high';
export type MoodKey = 'great' | 'good' | 'okay' | 'low' | 'rough';
export type ThemePref = 'light' | 'dark' | 'system';

export interface Profile {
  name: string;
  classStanding: string;
  college: string;
  onboarded: boolean;
  createdAt: string;
}

export interface Assessment {
  classStanding: string;
  college: string;
  stressLevel: number; // 0 none .. 4 extreme
  stressors: string[];
  stressorOther: string;
  sleepDisruption: number; // 0 never .. 4 always
  coping: string[];
  copingOther: string;
  timeAvailable: TimeKey;
  interests: string[]; // up to 3
  completedAt: string;
}

export type TimeKey = 'lt2' | '2to10' | '10to30' | '30to60' | 'gt60';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
  plannedDate?: string; // YYYY-MM-DD
}

export interface Task {
  id: string;
  title: string;
  course: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  priority: Priority;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  subtasks: Subtask[];
  /** id of the synced calendar event this task came from (D2L, Google…) */
  externalId?: string;
  link?: string;
}

export interface FocusSession {
  id: string;
  startedAt: string;
  plannedMin: number;
  completedMin: number;
  label: string;
  completed: boolean;
  kind: 'focus' | 'break';
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  body: string;
  mood?: MoodKey;
  prompt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  color: 'lavender' | 'green' | 'white' | 'yellow';
  pinned: boolean;
  updatedAt: string;
}

export interface MoodCheckin {
  id: string;
  date: string;
  time: string;
  stress: number; // 1..5
  mood: MoodKey;
  tags: string[];
  note: string;
}

export interface BreathingPattern {
  inhale: number;
  hold: number;
  exhale: number;
  holdAfter: number;
}

export interface Settings {
  theme: ThemePref;
  personalization: boolean;
  reducedMotion: boolean;
  notifications: {
    enabled: boolean;
    focusComplete: boolean;
    gentleReminders: boolean;
  };
  breathing: BreathingPattern;
}

export interface AppState {
  version: 1;
  profile: Profile | null;
  assessment: Assessment | null;
  tasks: Task[];
  sessions: FocusSession[];
  journal: JournalEntry[];
  notes: Note[];
  checkins: MoodCheckin[];
  lessonsDone: string[];
  reframes: { id: string; stressor: string; thought: string; reframe: string; createdAt: string }[];
  partners: Partner[];
  wall: WallNote[];
  music: { current: MusicSource | null; saved: MusicSource[] };
  calendars: CalendarSource[];
  events: ExternalEvent[];
  seenAlerts: string[];
  /** synced events the student removed from tasks — never auto-re-add */
  ignoredEvents: string[];
  settings: Settings;
}

export interface Partner {
  id: string;
  name: string;
  focus: string;
  cadence: string;
}

export interface WallNote {
  id: string;
  text: string;
  kind: 'value' | 'encouragement' | 'win';
  createdAt: string;
}

export type MusicKind = 'spotify' | 'apple' | 'youtube' | 'soundcloud';
export interface MusicSource {
  id: string;
  kind: MusicKind;
  url: string;
  embedUrl: string;
  title: string;
}

export type CalendarKind = 'd2l' | 'google' | 'outlook' | 'apple' | 'other';
export interface CalendarSource {
  id: string;
  name: string;
  kind: CalendarKind;
  /** subscription URL (kept on this device only); absent for one-time file imports */
  url?: string;
  color: string;
  autoTasks: boolean;
  lastSynced?: string;
  error?: string;
  eventCount: number;
  sample?: boolean;
}

export type EventType = 'assignment' | 'exam' | 'event';
export interface ExternalEvent {
  id: string; // sourceId:uid
  uid: string;
  sourceId: string;
  title: string;
  date: string; // YYYY-MM-DD local
  time?: string; // HH:mm local
  endDate?: string;
  allDay: boolean;
  type: EventType;
  course: string;
  description: string;
  url?: string;
}
