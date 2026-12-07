import { describe, expect, it } from 'vitest';
import { mergeEvents } from '../../src/lib/store';
import { computeAlerts, fmt12, isValidFeedUrl } from '../../src/lib/calendar';
import { addDays, todayISO } from '../../src/lib/date';
import type { AppState, ExternalEvent, Task } from '../../src/lib/types';
import { freshStudent } from '../helpers';

const t0 = todayISO();
const ev = (id: string, days: number, type: ExternalEvent['type'], extra: Partial<ExternalEvent> = {}): ExternalEvent => ({
  id: `src:${id}`, uid: id, sourceId: 'src', title: id, date: addDays(t0, days), allDay: true, type, course: 'BIOL 10503', description: '', ...extra,
});
const withSource = (autoTasks: boolean, patch: Partial<AppState> = {}): AppState => ({
  ...freshStudent(),
  calendars: [{ id: 'src', name: 'TCU Online', kind: 'd2l', url: 'https://d2l.example/feed.ics', color: '#7136A8', autoTasks, eventCount: 0 }],
  ...patch,
});

describe('mergeEvents (calendar sync)', () => {
  const events = [ev('paper', 3, 'assignment'), ev('quiz', 1, 'exam', { time: '09:30' }), ev('office', 2, 'event'), ev('old', -2, 'assignment')];

  it('stores events and updates the source summary', () => {
    const { next } = mergeEvents(withSource(false), 'src', events);
    expect(next.events).toHaveLength(4);
    expect(next.calendars[0].eventCount).toBe(4);
    expect(next.calendars[0].lastSynced).toBeTruthy();
    expect(next.tasks).toHaveLength(0);
  });

  it('turns upcoming assignments and exams (not events or past items) into tasks', () => {
    const { next, added } = mergeEvents(withSource(true), 'src', events);
    expect(added).toBe(2);
    const titles = next.tasks.map((t) => t.title).sort();
    expect(titles).toEqual(['paper', 'quiz']);
    const quiz = next.tasks.find((t) => t.title === 'quiz')!;
    expect(quiz.priority).toBe('high');
    expect(quiz.dueTime).toBe('09:30');
    expect(quiz.externalId).toBe('src:quiz');
  });

  it('does not duplicate tasks on re-sync and follows due-date changes', () => {
    const first = mergeEvents(withSource(true), 'src', events).next;
    const moved = events.map((e) => (e.uid === 'paper' ? { ...e, date: addDays(t0, 6) } : e));
    const { next, added, updated } = mergeEvents(first, 'src', moved);
    expect(added).toBe(0);
    expect(updated).toBe(1);
    expect(next.tasks).toHaveLength(2);
    expect(next.tasks.find((t) => t.title === 'paper')!.dueDate).toBe(addDays(t0, 6));
  });

  it('leaves completed tasks alone', () => {
    const first = mergeEvents(withSource(true), 'src', events).next;
    const done: AppState = { ...first, tasks: first.tasks.map((t) => ({ ...t, completed: true })) };
    const moved = events.map((e) => ({ ...e, date: addDays(e.date, 1) }));
    expect(mergeEvents(done, 'src', moved).updated).toBe(0);
  });

  it('never re-creates a task the student deleted', () => {
    const s = withSource(true, { ignoredEvents: ['src:paper'] });
    const { next, added } = mergeEvents(s, 'src', events);
    expect(added).toBe(1);
    expect(next.tasks.map((t) => t.title)).toEqual(['quiz']);
  });

  it('replaces only this source’s events and clears old errors', () => {
    const other = { ...ev('x', 1, 'event'), id: 'other:x', sourceId: 'other' };
    const s = withSource(false, { events: [other, ev('stale', 1, 'event')] });
    s.calendars[0].error = 'Sync failed';
    const { next } = mergeEvents(s, 'src', [ev('fresh', 1, 'event')]);
    expect(next.events.map((e) => e.id).sort()).toEqual(['other:x', 'src:fresh']);
    expect(next.calendars[0].error).toBeUndefined();
  });
});

describe('computeAlerts (bell)', () => {
  const task = (id: string, days: number, extra: Partial<Task> = {}): Task => ({
    id, title: id, course: 'MATH', description: '', dueDate: addDays(t0, days), priority: 'medium', completed: false, createdAt: '', subtasks: [], ...extra,
  });

  it('flags overdue work first, then exams this week', () => {
    const s: AppState = { ...freshStudent(), tasks: [task('late', -1)], events: [ev('mid', 3, 'exam'), ev('far', 20, 'exam'), ev('hw', 2, 'assignment')] };
    const a = computeAlerts(s);
    expect(a.map((x) => x.kind)).toEqual(['overdue', 'exam']);
    expect(a[1].title).toBe('mid');
    expect(a[1].detail).toContain('In 3 days');
  });

  it('labels due dates correctly within the 48-hour window', () => {
    const s: AppState = { ...freshStudent(), tasks: [task('today', 0, { dueTime: '23:59' }), task('tomorrow', 1)] };
    const a = computeAlerts(s);
    expect(a.find((x) => x.title === 'today')!.detail).toMatch(/^Due today at 11:59 PM/);
    expect(a.find((x) => x.title === 'tomorrow')!.detail).toMatch(/^Due tomorrow/);
  });

  it('never says "tomorrow" for something due in two days', () => {
    const s: AppState = { ...freshStudent(), tasks: [task('soon', 2, { dueTime: '00:01' })] };
    for (const a of computeAlerts(s)) expect(a.detail).not.toMatch(/tomorrow/i);
  });

  it('ignores completed tasks and exams already turned into tasks', () => {
    const s: AppState = {
      ...freshStudent(),
      tasks: [task('done', -3, { completed: true }), task('linked', 9, { externalId: 'src:mid' })],
      events: [ev('mid', 2, 'exam')],
    };
    expect(computeAlerts(s)).toHaveLength(0);
  });

  it('reports sync errors with a link to the Connect page', () => {
    const s = withSource(false);
    s.calendars[0].error = 'The calendar service responded with 404.';
    const [a] = computeAlerts(s);
    expect(a.kind).toBe('sync');
    expect(a.to).toBe('/app/connect');
  });
});

describe('small helpers', () => {
  it.each([
    ['00:05', '12:05 AM'],
    ['09:30', '9:30 AM'],
    ['12:00', '12:00 PM'],
    ['23:59', '11:59 PM'],
  ])('fmt12(%s) = %s', (a, b) => expect(fmt12(a)).toBe(b));

  it('accepts https and webcal feed links only', () => {
    expect(isValidFeedUrl('webcal://d2l.tcu.edu/feed.ics')).toBe(true);
    expect(isValidFeedUrl('https://calendar.google.com/x/basic.ics')).toBe(true);
    expect(isValidFeedUrl('http://insecure.example/x.ics')).toBe(false);
    expect(isValidFeedUrl('not a url')).toBe(false);
  });
});
