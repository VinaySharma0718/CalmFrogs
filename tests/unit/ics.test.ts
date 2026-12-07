import { describe, expect, it } from 'vitest';
import { buildIcs, classify, googleCalendarLink, parseIcs } from '../../src/lib/ics';
import { addDays, todayISO } from '../../src/lib/date';
import { SAMPLE_ICS } from '../helpers';

const d = (n: number) => addDays(todayISO(), n).replace(/-/g, '');

describe('classify', () => {
  it.each([
    ['Midterm Exam 2', 'exam'],
    ['Quiz 6: Cell Respiration', 'exam'],
    ['Final Exam', 'exam'],
    ['Research Paper - Due', 'assignment'],
    ['Homework 4', 'assignment'],
    ['Discussion Post: Memory & Sleep', 'assignment'],
    ['Lab report submission', 'assignment'],
    ['Quiz 3 - Availability Starts', 'event'],
    ['Office hours', 'event'],
    ['Assignment 2 opens', 'event'],
  ])('%s → %s', (title, type) => {
    expect(classify(title)).toBe(type);
  });

  it('uses the description to spot due dates', () => {
    expect(classify('Chapter 5 reading', 'Submission deadline for chapter 5')).toBe('assignment');
  });
});

describe('parseIcs', () => {
  const ics = SAMPLE_ICS([
    'BEGIN:VEVENT',
    'UID:d2l-1',
    `DTSTART:${d(2)}T175900Z`,
    'SUMMARY:Reading Reflection 9 - Due',
    'LOCATION:ENGL 20803',
    'DESCRIPTION:Submit in the dropbox\\, please.\\nLink: https://d2l.tcu.edu/d2l/le/123',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:d2l-2',
    `DTSTART;VALUE=DATE:${d(5)}`,
    'SUMMARY:Midterm Exam 2',
    'DESCRIPTION:Covers chapters 1-6 for CHEM 20123',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:d2l-3',
    `DTSTART;TZID=America/Chicago:${d(3)}T093000`,
    'SUMMARY:Quiz 6: Cell Respir',
    ' ation',
    'CATEGORIES:BIOL 10503',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:cancelled',
    `DTSTART:${d(4)}T120000Z`,
    'SUMMARY:Cancelled lecture',
    'STATUS:CANCELLED',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:old',
    `DTSTART:${d(-90)}T120000Z`,
    'SUMMARY:Old assignment due',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:no-summary',
    `DTSTART:${d(1)}T120000Z`,
    'END:VEVENT',
  ]);

  const { events, calendarName } = parseIcs(ics, 'src1', 'My D2L');

  it('reads the calendar name', () => {
    expect(calendarName).toBe('TCU Online');
  });

  it('skips cancelled, far-past and summary-less events', () => {
    expect(events.map((e) => e.uid)).toEqual(['d2l-1', 'd2l-3', 'd2l-2']);
  });

  it('builds stable ids from the source and UID', () => {
    expect(events[0].id).toBe('src1:d2l-1');
    expect(events[0].sourceId).toBe('src1');
  });

  it('cleans "- Due" from titles, unescapes text and finds links', () => {
    const e = events[0];
    expect(e.title).toBe('Reading Reflection 9');
    expect(e.type).toBe('assignment');
    expect(e.course).toBe('ENGL 20803');
    expect(e.description).toContain('dropbox, please.\nLink:');
    expect(e.url).toBe('https://d2l.tcu.edu/d2l/le/123');
  });

  it('handles all-day events and course codes in descriptions', () => {
    const e = events.find((x) => x.uid === 'd2l-2')!;
    expect(e.allDay).toBe(true);
    expect(e.time).toBeUndefined();
    expect(e.date).toBe(addDays(todayISO(), 5));
    expect(e.type).toBe('exam');
    expect(e.course).toBe('CHEM 20123');
  });

  it('unfolds long lines and converts TZID times', () => {
    const e = events.find((x) => x.uid === 'd2l-3')!;
    expect(e.title).toBe('Quiz 6: Cell Respiration');
    expect(e.course).toBe('BIOL 10503');
    expect(e.allDay).toBe(false);
    expect(e.time).toMatch(/^\d{2}:\d{2}$/);
  });

  it('sorts events by date', () => {
    const dates = events.map((e) => e.date);
    expect([...dates].sort()).toEqual(dates);
  });

  it('falls back to the source name when no course is found', () => {
    const { events: ev } = parseIcs(SAMPLE_ICS(['BEGIN:VEVENT', 'UID:x', `DTSTART:${d(1)}T120000Z`, 'SUMMARY:Study group', 'END:VEVENT']), 's', 'Google Calendar');
    expect(ev[0].course).toBe('Google Calendar');
    expect(ev[0].type).toBe('event');
  });

  it('rejects files that are not calendars', () => {
    expect(() => parseIcs('<html>login page</html>', 's', 'x')).toThrow(/calendar/i);
  });
});

describe('buildIcs', () => {
  it('produces a calendar that parses back to the same items', () => {
    const date = addDays(todayISO(), 3);
    const text = buildIcs([
      { uid: 't1', title: 'Lab report, part 1; draft', date, description: 'Line one\nLine two' },
      { uid: 't2', title: 'Exam prep', date, time: '14:30' },
    ]);
    expect(text.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(text).toContain('TRIGGER:-P1D');
    expect(text.split('\r\n').every((l) => l.length <= 75)).toBe(true);
    const { events } = parseIcs(text, 'me', 'Calm Frogs');
    const t1 = events.find((e) => e.uid === 't1@calmfrogs')!;
    expect(t1.title).toBe('Lab report, part 1; draft');
    expect(t1.allDay).toBe(true);
    expect(t1.date).toBe(date);
    expect(t1.description).toBe('Line one\nLine two');
    const t2 = events.find((e) => e.uid === 't2@calmfrogs')!;
    expect(t2.time).toBe('14:30');
  });
});

describe('googleCalendarLink', () => {
  it('builds an all-day template link', () => {
    const u = new URL(googleCalendarLink('Paper (ENGL 20803)', '2026-12-10'));
    expect(u.hostname).toBe('calendar.google.com');
    expect(u.searchParams.get('action')).toBe('TEMPLATE');
    expect(u.searchParams.get('text')).toBe('Paper (ENGL 20803)');
    expect(u.searchParams.get('dates')).toBe('20261210/20261211');
  });

  it('builds a timed 30-minute link in UTC', () => {
    const u = new URL(googleCalendarLink('Quiz', '2026-12-10', '09:30', 'Bring calculator'));
    expect(u.searchParams.get('dates')).toMatch(/^\d{8}T\d{6}Z\/\d{8}T\d{6}Z$/);
    expect(u.searchParams.get('details')).toBe('Bring calculator');
  });
});
