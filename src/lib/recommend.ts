import type { AppState, TimeKey } from './types';
import { todayISO, diffDays } from './date';

export interface Activity {
  id: string;
  title: string;
  minutes: number;
  description: string;
  to: string;
  icon: 'wind' | 'footprints' | 'pen' | 'timer' | 'dumbbell' | 'users' | 'music' | 'coffee' | 'sparkles' | 'list';
  tags: string[];
}

export const ACTIVITIES: Activity[] = [
  { id: 'breathe', title: 'Box breathing', minutes: 2, description: 'A 2-minute guided breath to settle your nervous system.', to: '/app/relief?tool=breathe', icon: 'wind', tags: ['quick', 'sleep', 'exams'] },
  { id: 'ground', title: '5-4-3-2-1 grounding', minutes: 3, description: 'Notice what is around you to step out of a stress spiral.', to: '/app/relief?tool=ground', icon: 'sparkles', tags: ['quick'] },
  { id: 'walk', title: 'Short walk outside', minutes: 10, description: 'A lap around campus. Movement burns off stress energy.', to: '/app/habits', icon: 'footprints', tags: ['exercise', 'outside'] },
  { id: 'journal', title: 'Guided journal prompt', minutes: 5, description: 'Write down what is on your mind — get it out of your head.', to: '/app/journal?new=1', icon: 'pen', tags: ['journal', 'family', 'postgrad', 'sleep'] },
  { id: 'breakdown', title: 'Break down one assignment', minutes: 5, description: 'Turn your biggest assignment into small, doable steps.', to: '/app/tasks', icon: 'list', tags: ['assignments', 'exams', 'academic'] },
  { id: 'focus', title: '25-minute focus session', minutes: 25, description: 'Redirect stress energy into one focused Pomodoro.', to: '/app/focus', icon: 'timer', tags: ['assignments', 'exams', 'academic'] },
  { id: 'exercise', title: 'Workout or rec class', minutes: 30, description: 'Exercise is one of the most reliable ways to process stress.', to: '/app/resources', icon: 'dumbbell', tags: ['exercise'] },
  { id: 'friends', title: 'Meet up with a friend', minutes: 30, description: 'Grab a meal or study together — connection is protective.', to: '/app/resources', icon: 'users', tags: ['social', 'friends'] },
  { id: 'ambient', title: 'Ambient sound break', minutes: 5, description: 'Close your eyes with rain or ocean sounds instead of scrolling.', to: '/app/focus?sound=rain', icon: 'music', tags: ['quick', 'social-media', 'sleep'] },
  { id: 'event', title: 'Go to a campus event', minutes: 60, description: 'Find something low-key happening on campus this week.', to: '/app/resources', icon: 'users', tags: ['social', 'long'] },
  { id: 'break', title: 'Screen-free micro break', minutes: 2, description: 'Stand up, stretch, refill water. No phone for two minutes.', to: '/app/relief?tool=break', icon: 'coffee', tags: ['quick', 'social-media'] },
];

export const TIME_LIMIT: Record<TimeKey, number> = { lt2: 2, '2to10': 10, '10to30': 30, '30to60': 60, gt60: 120 };

export interface Recommendation extends Activity {
  reason: string;
}

/** Transparent, rule-based recommendations. Never a diagnosis. */
export function recommend(state: AppState, limit = 3): Recommendation[] {
  const a = state.assessment;
  const personalized = state.settings.personalization && !!a;
  const maxMin = personalized ? TIME_LIMIT[a!.timeAvailable] : 30;
  const scores = new Map<string, { score: number; reason: string }>();
  const bump = (id: string, n: number, reason: string) => {
    const cur = scores.get(id) ?? { score: 0, reason: '' };
    scores.set(id, { score: cur.score + n, reason: cur.reason || reason });
  };

  ACTIVITIES.forEach((act) => bump(act.id, act.minutes <= maxMin ? 1 : -5, ''));

  if (personalized) {
    const s = a!.stressors;
    if (s.includes('exams') || s.includes('assignments')) {
      bump('breakdown', 4, 'You said assignments/exams cause you stress');
      bump('focus', 3, 'You said assignments/exams cause you stress');
    }
    if (s.includes('social')) { bump('friends', 3, 'You mentioned social life'); bump('event', 2, 'You mentioned social life'); }
    if (s.includes('family') || s.includes('postgrad') || s.includes('finances')) bump('journal', 3, 'Writing helps sort out bigger worries');
    if (a!.coping.includes('social-media')) { bump('ambient', 2, 'A screen-light alternative to scrolling'); bump('break', 2, 'A screen-light alternative to scrolling'); }
    if (a!.coping.includes('exercise')) bump('walk', 2, 'You already use exercise — it works');
    if (a!.coping.includes('journal')) bump('journal', 2, 'You already journal');
    if (a!.coping.includes('friends')) bump('friends', 2, 'You recharge with friends');
    if (a!.sleepDisruption >= 3) bump('breathe', 3, 'Stress affects your sleep — slow breathing can help wind down');
    a!.interests.forEach((i) => {
      if (i === 'tasks') bump('breakdown', 2, 'You picked task breakdowns');
      if (i === 'focus') bump('focus', 2, 'You picked focus timers');
      if (i === 'breathing' || i === 'panic') bump('breathe', 2, 'You picked breathing guides');
      if (i === 'journal') bump('journal', 2, 'You picked guided journaling');
      if (i === 'ambient') bump('ambient', 2, 'You picked ambient noise');
    });
  }

  // activity-based
  const t = todayISO();
  const soon = state.tasks.filter((x) => !x.completed && diffDays(t, x.dueDate) <= 3).length;
  if (soon >= 2) { bump('breakdown', 2, `${soon} things are due in the next 3 days`); bump('focus', 2, `${soon} things are due in the next 3 days`); }
  const last = state.checkins[0];
  if (last && last.date === t && last.stress >= 4) { bump('breathe', 3, 'You checked in with high stress today'); bump('ground', 2, 'You checked in with high stress today'); }

  return ACTIVITIES.map((act) => ({ ...act, ...scores.get(act.id)! }))
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map((x) => ({ ...x, reason: x.reason || (personalized ? `Fits your ~${maxMin}-minute window` : 'A quick, reliable reset') }));
}

/** Which dashboard feature to highlight first, based on assessment. */
export function focusAreas(state: AppState): { tasks: boolean; social: boolean; journal: boolean; resources: boolean; quick: boolean } {
  const a = state.assessment;
  if (!a || !state.settings.personalization) return { tasks: true, social: false, journal: false, resources: false, quick: false };
  return {
    tasks: a.stressors.some((s) => ['exams', 'assignments'].includes(s)) || a.interests.includes('tasks'),
    social: a.stressors.includes('social') || a.coping.includes('friends'),
    journal: a.coping.includes('journal') || a.interests.includes('journal'),
    resources: a.stressLevel >= 4 || a.sleepDisruption >= 4,
    quick: a.timeAvailable === 'lt2' || a.timeAvailable === '2to10',
  };
}
