export interface LessonCard {
  heading: string;
  body: string;
}
export interface LessonCheck {
  question: string;
  options: string[];
  answer: number;
  explain: string;
}
export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  cards: LessonCard[];
  check?: LessonCheck;
  reflect?: string;
}

export const LESSONS: Lesson[] = [
  {
    id: 'what-is-stress',
    title: 'What stress actually is',
    minutes: 2,
    summary: 'Stress is your body getting ready for something that matters.',
    cards: [
      { heading: 'A normal human response', body: 'When you face a challenge — an exam, a presentation, a hard conversation — your body releases hormones like adrenaline and cortisol. Your heart beats faster and your breathing quickens. That is your body mobilizing energy.' },
      { heading: 'It evolved to help you', body: 'That faster heartbeat sends more oxygen to your brain and muscles. In the short term, this response can sharpen attention and help you rise to a challenge.' },
      { heading: 'The problem is “always on”', body: 'Stress becomes harmful mainly when it’s intense and never lets up — no recovery, poor sleep, no sense of control. The goal is not zero stress. It’s stress with recovery.' },
    ],
    check: {
      question: 'Which is the healthiest goal for stress?',
      options: ['Eliminate all stress', 'Use stress when it helps, and build in recovery', 'Ignore stress until it goes away'],
      answer: 1,
      explain: 'Some stress is useful. What matters is recovery — rest, sleep, connection — between the pushes.',
    },
  },
  {
    id: 'good-vs-bad',
    title: 'Helpful stress vs. harmful stress',
    minutes: 2,
    summary: 'Not all stress is the same. Learn the difference.',
    cards: [
      { heading: 'Helpful (challenge) stress', body: 'Feels energizing. Short-lived. Tied to something you care about and can act on — studying for an exam you’re prepared to work toward, a tryout, a first day.' },
      { heading: 'Harmful (overload) stress', body: 'Feels like it never stops. Comes with a sense that you have no control or resources. Shows up as constant worry, poor sleep, or feeling numb.' },
      { heading: 'The same event can be either', body: 'Whether a deadline feels like a challenge or a threat often depends on whether you feel you have the resources to meet it. Breaking the work down and asking for help add resources.' },
    ],
    check: {
      question: 'A big deadline feels more like a “challenge” than a “threat” when…',
      options: ['You feel you have the resources and a plan to meet it', 'You avoid thinking about it', 'It’s further away'],
      answer: 0,
      explain: 'A plan, support, and small steps shift a stressor from “threat” toward “challenge.” That’s why Calm Frogs leans so hard on task breakdowns.',
    },
    reflect: 'Think of a recent time stress actually helped you perform. What was different about that situation?',
  },
  {
    id: 'mindset',
    title: 'Why your mindset matters',
    minutes: 3,
    summary: 'How you interpret stress can shape how it affects you.',
    cards: [
      { heading: 'What researchers found', body: 'Studies on “stress mindsets” (e.g., Crum, Salovey & Achor, 2013) found that people who viewed stress as enhancing — rather than only harmful — reported better health and performance under pressure.' },
      { heading: 'Perception matters', body: 'In one large study (Keller et al., 2012), high stress was linked to worse health mainly for people who also believed stress was harmful. People with high stress who didn’t see it as harmful fared much better.' },
      { heading: 'An important caveat', body: 'Mindset is one helpful tool — not a cure-all. Positive thinking alone can’t fix an impossible workload, financial strain, or a mental health condition. Those deserve real support and real changes.' },
    ],
    check: {
      question: 'Which statement is most accurate?',
      options: ['Thinking positively solves all stress', 'How you view stress can influence how it affects you — alongside real-world support', 'Mindset has no effect on stress'],
      answer: 1,
      explain: 'Mindset is a meaningful lever, but it works best alongside practical steps — planning, rest, connection, and professional help when needed.',
    },
  },
  {
    id: 'redirect',
    title: 'Redirecting stress into energy',
    minutes: 3,
    summary: 'Three steps: notice it, own it, use it.',
    cards: [
      { heading: '1. Notice it', body: 'Name what you feel: “My heart is racing, my shoulders are tight. I’m stressed about the chem exam.” Naming a feeling helps you step back from it.' },
      { heading: '2. Own it', body: 'Ask: “Why do I care about this?” Stress usually points at something that matters — your goals, your values, people you love. That’s not a weakness.' },
      { heading: '3. Use it', body: 'Choose one small action that the energy can fuel right now: start a 25-minute focus block, email your professor, or write the first sentence. Momentum reduces the sense of threat.' },
    ],
    reflect: 'What is one thing you’re stressed about right now — and what does that stress tell you that you care about?',
  },
  {
    id: 'recovery',
    title: 'Recovery is part of the work',
    minutes: 2,
    summary: 'Sleep, movement and people — the stress “reset buttons.”',
    cards: [
      { heading: 'Sleep', body: '95.8% of students in our survey said stress had disrupted their sleep. Sleep is when your brain consolidates what you studied — protecting it is a study strategy, not a luxury.' },
      { heading: 'Move your body', body: 'Even a 10-minute walk helps your body use up stress hormones. Campus Rec, a lap around the commons, or stretching between classes all count.' },
      { heading: 'Connect with people', body: 'Talking with friends, helping someone else, or joining a group are powerful buffers. Scrolling feels like rest, but rarely leaves you recharged. Try swapping one scroll session for a real conversation.' },
    ],
    check: {
      question: 'You have 10 minutes between classes and feel wired. Which is most likely to help you reset?',
      options: ['Scroll social media', 'A short walk outside or a 2-minute breathing exercise', 'Start another energy drink'],
      answer: 1,
      explain: 'Movement and slow breathing both help your nervous system downshift. Scrolling tends to keep your brain stimulated.',
    },
  },
  {
    id: 'bigger-than-self',
    title: 'Values & bigger-than-self goals',
    minutes: 2,
    summary: 'Connecting stress to purpose makes it easier to carry.',
    cards: [
      { heading: 'Know your why', body: 'Writing about your core values — even briefly — has been linked in studies to lower stress responses and better academic outcomes. Values give stress a direction.' },
      { heading: 'Think bigger than yourself', body: 'Goals that include helping others (“I want to be a nurse who makes patients feel safe”) can make hard work feel more meaningful and less isolating.' },
      { heading: 'Keep it visible', body: 'Some students put a value or goal on their phone lock screen. Every time they reach for their phone, they see their “why.”' },
    ],
    reflect: 'Write one value that matters to you, and one way your current hard work connects to helping others.',
  },
];

export const REFRAME_EXAMPLES = [
  { stress: 'I’m stressed because I’m going to fail this exam.', reframe: 'I’m stressed because this exam matters to me. I can use this energy to prepare, one chapter at a time.' },
  { stress: 'My heart is pounding before my presentation — I’m panicking.', reframe: 'My body is getting me ready. A faster heartbeat sends oxygen to my brain. I’m energized, not broken.' },
  { stress: 'Everyone else has it together and I’m behind.', reframe: 'I only see others’ highlight reels. I’m allowed to go at my pace, and I can take one step today.' },
  { stress: 'I have too much to do; there’s no point starting.', reframe: 'It feels like a lot because I care about doing it well. I’ll break it into small steps and start with the first one.' },
];
