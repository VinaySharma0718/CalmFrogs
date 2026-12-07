import type { Subtask } from './types';
import { addDays, diffDays, todayISO } from './date';

/** Spread unfinished steps evenly from today until the day before the deadline (keeps the due day as a buffer). */
export function spreadSubtasks(subtasks: Subtask[], due: string): Subtask[] {
  const t = todayISO();
  const pending = subtasks.filter((s) => !s.done);
  if (!pending.length) return subtasks;
  const span = Math.max(0, diffDays(t, due));
  const lastWorkDay = span >= 2 ? span - 1 : span; // keep the due day as a buffer when possible
  const map = new Map<string, string>();
  pending.forEach((s, i) => {
    const offset = pending.length === 1 ? 0 : Math.round((i * lastWorkDay) / (pending.length - 1));
    map.set(s.id, addDays(t, Math.min(offset, span)));
  });
  return subtasks.map((s) => (map.has(s.id) ? { ...s, plannedDate: map.get(s.id) } : s));
}
