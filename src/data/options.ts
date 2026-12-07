import type { MoodKey, TimeKey } from '../lib/types';

export const CLASS_STANDINGS = ['First-year', 'Sophomore', 'Junior', 'Senior', 'Graduate/Professional student'];

export const COLLEGES = [
  'AddRan College of Liberal Arts',
  'Bob Schieffer College of Communication',
  'Burnett School of Medicine',
  'College of Education',
  'College of Fine Arts',
  'College of Science & Engineering',
  'Harris College of Nursing & Health Sciences',
  'John V. Roach Honors College',
  'Neeley School of Business',
  'Undecided / Exploratory',
];

export const STRESS_LEVELS = ['None', 'Low', 'Medium', 'High', 'Extreme'];
export const FREQUENCY = ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'];

export const STRESSORS = [
  { id: 'exams', label: 'Exams' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'finances', label: 'Finances' },
  { id: 'work', label: 'Work' },
  { id: 'internships', label: 'Internships' },
  { id: 'jobsearch', label: 'Searching for jobs or internships' },
  { id: 'social', label: 'Social life' },
  { id: 'family', label: 'Family expectations' },
  { id: 'postgrad', label: 'Plans after graduation' },
  { id: 'other', label: 'Other' },
];

export const COPING = [
  { id: 'exercise', label: 'Exercise' },
  { id: 'friends', label: 'Talk to friends' },
  { id: 'social-media', label: 'Use social media' },
  { id: 'journal', label: 'Journal' },
  { id: 'nothing', label: 'Nothing' },
  { id: 'go-out', label: 'Go out' },
  { id: 'other', label: 'Other' },
];

export const TIME_OPTIONS: { id: TimeKey; label: string; minutes: number }[] = [
  { id: 'lt2', label: 'Under 2 minutes', minutes: 2 },
  { id: '2to10', label: '2–10 minutes', minutes: 10 },
  { id: '10to30', label: '10–30 minutes', minutes: 30 },
  { id: '30to60', label: '30–60 minutes', minutes: 60 },
  { id: 'gt60', label: 'Over 1 hour', minutes: 90 },
];

export const FEATURES = [
  { id: 'tasks', label: 'Task deadlines and breakdowns', to: '/app/tasks' },
  { id: 'mood', label: 'Mood tracking', to: '/app/mood' },
  { id: 'breathing', label: 'Breathing guides', to: '/app/relief?tool=breathe' },
  { id: 'focus', label: 'Focus timers', to: '/app/focus' },
  { id: 'panic', label: 'Panic/quick-relief button', to: '/app/relief' },
  { id: 'ambient', label: 'Ambient noises', to: '/app/focus' },
  { id: 'heatmap', label: 'Semester stress heatmaps', to: '/app/mood' },
  { id: 'journal', label: 'Guided journaling', to: '/app/journal' },
  { id: 'sleep', label: 'Sleep tracking', to: '/app/mood' },
  { id: 'encouragement', label: 'Encouragement walls', to: '/app/resources' },
  { id: 'notifications', label: 'Low-pressure notifications', to: '/app/settings' },
];

export const MOODS: { id: MoodKey; label: string; emoji: string; color: string; score: number; stress: number }[] = [
  { id: 'great', label: 'Great', emoji: '😄', color: '#6FA765', score: 5, stress: 1 },
  { id: 'good', label: 'Good', emoji: '🙂', color: '#D9B23A', score: 4, stress: 2 },
  { id: 'okay', label: 'Okay', emoji: '😐', color: '#D8BF5A', score: 3, stress: 3 },
  { id: 'low', label: 'Stressed', emoji: '😟', color: '#D98552', score: 2, stress: 4 },
  { id: 'rough', label: 'Overwhelmed', emoji: '😣', color: '#D45A45', score: 1, stress: 5 },
];

export const STRESS_SCALE = [
  { value: 1, label: 'Calm', hint: 'Feeling settled' },
  { value: 2, label: 'Light', hint: 'A little on my mind' },
  { value: 3, label: 'Moderate', hint: 'Busy but manageable' },
  { value: 4, label: 'High', hint: 'A lot is going on' },
  { value: 5, label: 'Very high', hint: 'Feeling overloaded' },
];

export const CHECKIN_TAGS = [
  'Exam', 'Assignment due', 'Exercised', 'Slept well', 'Poor sleep', 'Saw friends',
  'Work shift', 'Went outside', 'Lots of scrolling', 'Family', 'Money', 'Caffeine',
];

export const ENCOURAGEMENTS = [
  'One step at a time.',
  "You've got this.",
  "You don't have to finish everything today.",
  'Small progress is still progress.',
  'Stress means this matters to you. Use that energy.',
  'Rest is part of the work.',
  'Done is better than perfect.',
  'You have handled hard weeks before.',
];

export const JOURNAL_PROMPTS = [
  'What is stressing you out right now?',
  'What is one thing you can control today?',
  'What went well today?',
  'What are three things you’re grateful for?',
  'What is one small goal you want to accomplish?',
  'What would you tell a friend experiencing the same stress?',
  'What do you value most, and how did it show up today?',
  'What is a goal bigger than yourself that this hard work serves?',
];
