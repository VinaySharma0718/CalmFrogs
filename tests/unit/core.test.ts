import { describe, expect, it } from 'vitest';
import { addDays, diffDays, dueLabel, startOfWeek, todayISO, toISODate } from '../../src/lib/date';
import { spreadSubtasks } from '../../src/lib/plan';
import { recommend } from '../../src/lib/recommend';
import { defaultState, loadState, saveState, STORAGE_KEY } from '../../src/lib/storage';
import { buildDemoState } from '../../src/data/demo';
import { fmt } from '../../src/lib/focus';
import type { Assessment, Subtask } from '../../src/lib/types';
import { freshStudent } from '../helpers';

describe('dates', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09'); // US DST change weekend
  });

  it('counts whole days between dates', () => {
    expect(diffDays('2026-12-03', '2026-12-10')).toBe(7);
    expect(diffDays('2026-12-10', '2026-12-03')).toBe(-7);
    expect(diffDays('2026-11-01', '2026-11-02')).toBe(1); // DST end
  });

  it('starts weeks on Monday', () => {
    expect(startOfWeek('2026-12-03')).toBe('2026-11-30'); // Thursday → Monday
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30'); // Sunday → previous Monday
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30');
  });

  it('labels due dates kindly', () => {
    const t = todayISO();
    expect(dueLabel(addDays(t, -2))).toEqual({ text: '2 days overdue', tone: 'overdue' });
    expect(dueLabel(addDays(t, -1)).text).toBe('1 day overdue');
    expect(dueLabel(t).tone).toBe('today');
    expect(dueLabel(addDays(t, 1)).text).toBe('Due tomorrow');
    expect(dueLabel(addDays(t, 3)).text).toBe('Due in 3 days');
    expect(dueLabel(addDays(t, 10)).tone).toBe('later');
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('formats timer seconds', () => {
    expect(fmt(1500)).toBe('25:00');
    expect(fmt(65)).toBe('01:05');
    expect(fmt(0)).toBe('00:00');
  });
});

describe('auto-plan (spreadSubtasks)', () => {
  const steps = (n: number, done = 0): Subtask[] => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, title: `Step ${i}`, done: i < done }));

  it('spreads steps from today to the day before the deadline', () => {
    const t = todayISO();
    const out = spreadSubtasks(steps(4), addDays(t, 7));
    const dates = out.map((s) => s.plannedDate!);
    expect(dates[0]).toBe(t);
    expect(dates[3]).toBe(addDays(t, 6));
    expect([...dates].sort()).toEqual(dates);
  });

  it('only plans unfinished steps', () => {
    const out = spreadSubtasks(steps(3, 1), addDays(todayISO(), 5));
    expect(out[0].plannedDate).toBeUndefined();
    expect(out[1].plannedDate).toBeDefined();
  });

  it('puts everything on today when the deadline is today or past', () => {
    const t = todayISO();
    expect(spreadSubtasks(steps(3), t).every((s) => s.plannedDate === t)).toBe(true);
    expect(spreadSubtasks(steps(2), addDays(t, -3)).every((s) => s.plannedDate === t)).toBe(true);
  });
});

describe('recommendations', () => {
  const assessment: Assessment = {
    classStanding: 'Sophomore', college: '', stressLevel: 4, stressors: ['exams'], stressorOther: '', sleepDisruption: 4,
    coping: ['social-media'], copingOther: '', timeAvailable: 'lt2', interests: [], completedAt: '',
  };

  it('always explains why something is recommended', () => {
    for (const r of recommend(freshStudent(), 5)) expect(r.reason.length).toBeGreaterThan(5);
  });

  it('respects the time the student said they have', () => {
    const s = { ...freshStudent(), assessment };
    const recs = recommend(s, 5);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.every((r) => r.minutes <= 2)).toBe(true);
  });

  it('reacts to a high-stress check-in today', () => {
    const s = { ...freshStudent(), checkins: [{ id: 'c', date: todayISO(), time: '', stress: 5, mood: 'rough' as const, tags: [], note: '' }] };
    const [top] = recommend(s, 1);
    expect(top.id).toBe('breathe');
    expect(top.reason).toMatch(/high stress today/);
  });

  it('turns off personalization when the student asks', () => {
    const s = { ...freshStudent(), assessment, settings: { ...freshStudent().settings, personalization: false } };
    expect(recommend(s, 3).some((r) => r.reason.includes('You said'))).toBe(false);
  });
});

describe('storage', () => {
  it('round-trips state', () => {
    const s = buildDemoState(defaultState(), 'Alex');
    expect(saveState(s)).toBe(true);
    expect(loadState()).toEqual(s);
  });

  it('upgrades old saves that predate music and calendar sync', () => {
    const old = { ...defaultState(), tasks: [] } as Record<string, unknown>;
    delete old.music;
    delete old.calendars;
    delete old.events;
    delete old.ignoredEvents;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(old));
    const s = loadState();
    expect(s.music).toEqual({ current: null, saved: [] });
    expect(s.calendars).toEqual([]);
    expect(s.ignoredEvents).toEqual([]);
  });

  it('survives corrupted storage', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadState()).toEqual(defaultState());
  });

  it('sample data includes a clearly labelled sample D2L feed', () => {
    const s = buildDemoState(defaultState(), 'Alex');
    expect(s.calendars[0]).toMatchObject({ name: 'D2L (sample)', sample: true, autoTasks: false });
    expect(s.events.length).toBeGreaterThan(3);
    expect(s.events.every((e) => e.sourceId === s.calendars[0].id)).toBe(true);
  });
});
