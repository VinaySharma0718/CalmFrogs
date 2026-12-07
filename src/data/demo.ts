import type { AppState, MoodKey } from '../lib/types';
import { addDays, todayISO, uid } from '../lib/date';

/** Realistic sample data so a new visitor can explore every feature. */
export function buildDemoState(base: AppState, name = 'Alex'): AppState {
  const t = todayISO();
  const iso = (d: string, h = 12) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).toISOString();
  const sub = (title: string, done: boolean, plannedDate?: string) => ({ id: uid(), title, done, plannedDate });

  const tasks: AppState['tasks'] = [
    {
      id: uid(), title: 'Research Paper: Urban Heat Islands', course: 'ENGL 20803', priority: 'high',
      description: '8–10 pages, APA format. Needs at least five peer-reviewed sources.',
      dueDate: addDays(t, 9), dueTime: '23:59', completed: false, createdAt: iso(addDays(t, -6)),
      subtasks: [
        sub('Choose research topic', true, addDays(t, -4)),
        sub('Find five sources', true, addDays(t, -2)),
        sub('Create outline', false, t),
        sub('Write introduction', false, addDays(t, 2)),
        sub('Write body paragraphs', false, addDays(t, 4)),
        sub('Edit and proofread', false, addDays(t, 7)),
        sub('Submit paper', false, addDays(t, 9)),
      ],
    },
    {
      id: uid(), title: 'Organic Chemistry Exam 3', course: 'CHEM 30123', priority: 'high',
      description: 'Chapters 9–12. Practice problems on the course site.',
      dueDate: addDays(t, 4), dueTime: '09:30', completed: false, createdAt: iso(addDays(t, -5)),
      subtasks: [
        sub('Review ch. 9 notes', true, addDays(t, -1)),
        sub('Practice set ch. 10–11', false, t),
        sub('Office hours with TA', false, addDays(t, 2)),
        sub('Full practice exam', false, addDays(t, 3)),
      ],
    },
    {
      id: uid(), title: 'Marketing case write-up', course: 'MARK 30653', priority: 'medium',
      description: 'Group case analysis — I own the competitor section.',
      dueDate: addDays(t, 2), dueTime: '17:00', completed: false, createdAt: iso(addDays(t, -3)),
      subtasks: [sub('Draft competitor section', false, t), sub('Send to group for review', false, addDays(t, 1))],
    },
    {
      id: uid(), title: 'Statistics problem set 6', course: 'MATH 10043', priority: 'medium', description: '',
      dueDate: addDays(t, -1), completed: false, createdAt: iso(addDays(t, -7)), subtasks: [],
    },
    {
      id: uid(), title: 'Update résumé for career fair', course: 'Career', priority: 'low',
      description: 'Bring draft to the Career Center for review.',
      dueDate: addDays(t, 12), completed: false, createdAt: iso(addDays(t, -1)), subtasks: [],
    },
    {
      id: uid(), title: 'Reading response #5', course: 'RELI 10013', priority: 'low', description: '',
      dueDate: addDays(t, -2), completed: true, completedAt: iso(addDays(t, -3)), createdAt: iso(addDays(t, -9)), subtasks: [],
    },
  ];

  const moodFor = (s: number): MoodKey => (['great', 'good', 'okay', 'low', 'rough'] as MoodKey[])[s - 1];
  const checkins: AppState['checkins'] = [];
  const pattern = [2, 3, 3, 4, 3, 2, 2, 3, 4, 4, 5, 3, 2, 2, 3, 3, 4, 3, 2, 3, 4, 4, 3, 2, 2, 3, 3, 4];
  pattern.forEach((stress, i) => {
    const d = addDays(t, -(pattern.length - i));
    const tags: string[] = [];
    if (stress >= 4) tags.push(i % 2 ? 'Exam' : 'Assignment due');
    if (stress <= 2) tags.push(i % 3 ? 'Exercised' : 'Saw friends');
    if (stress >= 4 && i % 3 === 0) tags.push('Poor sleep');
    if (stress === 3 && i % 4 === 0) tags.push('Lots of scrolling');
    checkins.push({ id: uid(), date: d, time: iso(d, 20), stress, mood: moodFor(stress), tags, note: '' });
  });
  checkins.reverse();

  const sessions: AppState['sessions'] = [];
  for (let i = 1; i <= 10; i++) {
    const d = addDays(t, -i);
    sessions.push({ id: uid(), startedAt: iso(d, 15), plannedMin: 25, completedMin: 25, label: i % 2 ? 'Chem practice' : 'Paper research', completed: true, kind: 'focus' });
    if (i % 3 === 0) sessions.push({ id: uid(), startedAt: iso(d, 19), plannedMin: 50, completedMin: 50, label: 'Deep work', completed: true, kind: 'focus' });
  }

  const journal: AppState['journal'] = [
    {
      id: uid(), date: addDays(t, -1), title: 'Before the exam crunch', mood: 'okay',
      prompt: 'What is one thing you can control today?',
      body: 'I can control how I spend the next two hours. Going to do the ch. 10 practice set and then go for a walk instead of scrolling.',
      createdAt: iso(addDays(t, -1), 21), updatedAt: iso(addDays(t, -1), 21),
    },
    {
      id: uid(), date: addDays(t, -4), title: 'Good day', mood: 'good', prompt: 'What went well today?',
      body: 'Finished finding all five sources for my paper. Lunch with Sam at the BLUU helped a lot.',
      createdAt: iso(addDays(t, -4), 22), updatedAt: iso(addDays(t, -4), 22),
    },
  ];

  const notes: AppState['notes'] = [
    { id: uid(), title: 'Brain dump', body: '- email advisor about spring schedule\n- pick up package\n- call mom Sunday\n- ask TA about mechanism #4', color: 'lavender', pinned: true, updatedAt: iso(t, 9) },
    { id: uid(), title: 'Paper thesis ideas', body: 'Tree canopy vs. surface temperature in Fort Worth neighborhoods? Compare 3 zip codes.', color: 'green', pinned: false, updatedAt: iso(addDays(t, -2), 16) },
  ];

  // A clearly-labelled sample D2L feed so the calendar sync can be explored without a real link.
  const calId = 'sample-d2l';
  const ev = (key: string, title: string, d: number, type: 'assignment' | 'exam' | 'event', course: string, time?: string) => ({
    id: `${calId}:${key}`, uid: key, sourceId: calId, title, date: addDays(t, d), time, allDay: !time, type, course,
    description: 'Sample item: connect your real D2L calendar feed under Connect calendars.',
  });
  const events: AppState['events'] = [
    ev('bio-quiz', 'Quiz 6: Cell Respiration', 1, 'exam', 'BIOL 10503', '09:30'),
    ev('eng-reflect', 'Reading Reflection 9', 2, 'assignment', 'ENGL 20803', '23:59'),
    ev('psy-disc', 'Discussion Post: Memory & Sleep', 3, 'assignment', 'PSYC 10213', '23:59'),
    ev('math-hw', 'WebAssign 11.4', 4, 'assignment', 'MATH 10524', '23:59'),
    ev('chem-mid', 'Midterm Exam 2', 6, 'exam', 'CHEM 20123', '11:00'),
    ev('office', 'Office hours moved to Scharbauer 2007', 5, 'event', 'CHEM 20123', '15:00'),
    ev('psy-paper', 'Research Paper Draft', 11, 'assignment', 'PSYC 10213', '23:59'),
    ev('bio-final', 'Final Exam', 19, 'exam', 'BIOL 10503', '08:00'),
  ];
  const calendars: AppState['calendars'] = [
    { id: calId, name: 'D2L (sample)', kind: 'd2l', color: '#7136A8', autoTasks: false, lastSynced: iso(t, 8), eventCount: events.length, sample: true },
  ];

  return {
    ...base,
    calendars,
    events,
    profile: { name, classStanding: 'Sophomore', college: 'College of Science & Engineering', onboarded: true, createdAt: iso(addDays(t, -30)) },
    assessment: {
      classStanding: 'Sophomore', college: 'College of Science & Engineering', stressLevel: 3,
      stressors: ['exams', 'assignments', 'postgrad'], stressorOther: '', sleepDisruption: 2,
      coping: ['friends', 'social-media'], copingOther: '', timeAvailable: '10to30',
      interests: ['tasks', 'focus', 'journal'], completedAt: iso(addDays(t, -30)),
    },
    tasks, checkins, sessions, journal, notes,
    lessonsDone: ['what-is-stress'],
    partners: [{ id: uid(), name: 'Sam', focus: 'Study for Orgo together', cadence: 'Tue & Thu evenings' }],
    wall: [
      { id: uid(), text: 'I want to become a nurse who makes patients feel safe.', kind: 'value', createdAt: iso(addDays(t, -10)) },
      { id: uid(), text: 'Finished all five sources for my paper!', kind: 'win', createdAt: iso(addDays(t, -4)) },
      { id: uid(), text: 'You have handled hard weeks before.', kind: 'encouragement', createdAt: iso(addDays(t, -2)) },
    ],
  };
}
