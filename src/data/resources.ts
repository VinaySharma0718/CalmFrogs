/**
 * Official TCU resources. URLs and phone numbers were checked against the official
 * tcu.edu pages on 2026-12-03. Update this file if anything changes.
 */
export interface Resource {
  name: string;
  description: string;
  url: string;
  phones?: { label: string; number: string }[];
  tag: string;
}

export const LAST_VERIFIED = 'December 2026';

export const SUPPORT: Resource[] = [
  {
    name: 'Counseling & Mental Health Center',
    description: 'Counseling, peer support and recovery services for enrolled TCU students. Includes a 24/7 counseling helpline.',
    url: 'https://counseling.tcu.edu/',
    phones: [{ label: 'Main', number: '817-257-7863' }, { label: '24/7 helpline', number: '817-257-7233' }],
    tag: 'Mental health',
  },
  {
    name: 'Brown-Lupton Health Center',
    description: 'On-campus medical care for illness, injuries and other health concerns — including sleep or stress-related physical symptoms.',
    url: 'https://healthcenter.tcu.edu/',
    phones: [{ label: 'Health Center', number: '817-257-7940' }],
    tag: 'Health',
  },
  {
    name: 'Dean of Students',
    description: 'Help navigating personal, academic or financial challenges and connecting with the right campus office.',
    url: 'https://deanofstudents.tcu.edu/',
    phones: [{ label: 'Office (M–F, 8–5)', number: '817-257-7926' }],
    tag: 'Support',
  },
  {
    name: 'Academic Advising',
    description: 'Talk through course load, schedules and academic planning with an advisor.',
    url: 'https://www.tcu.edu/academics/advising/index.php',
    phones: [{ label: 'Academic Advising', number: '817-257-7486' }],
    tag: 'Academics',
  },
  {
    name: 'Center for Career & Professional Development',
    description: 'Career advising, internships, job search (Handshake) and résumé help — useful if post-grad plans or job searching stress you out.',
    url: 'https://careers.tcu.edu/',
    phones: [{ label: 'Career Center', number: '817-257-2222' }],
    tag: 'Career',
  },
  {
    name: 'TCU Police',
    description: 'Campus safety, the Froggie 5-0 night escort service, and anonymous reporting.',
    url: 'https://police.tcu.edu/',
    phones: [{ label: 'Emergency', number: '817-257-7777' }, { label: 'Non-emergency', number: '817-257-8400' }],
    tag: 'Safety',
  },
];

export const CONNECT: Resource[] = [
  { name: 'Campus Recreation & Wellness Promotion', description: 'Intramurals, sport clubs, fitness classes, outdoor trips and wellness programs — great for moving your body and meeting people.', url: 'https://campusrec.tcu.edu/', phones: [{ label: 'Campus Rec', number: '817-257-7529' }], tag: 'Move' },
  { name: 'Student Activities', description: 'Campus events, programming and traditions. Check here for what’s happening this week.', url: 'https://studentactivities.tcu.edu/', tag: 'Events' },
  { name: 'Clubs & Organizations', description: 'Browse student organizations by interest — academic, cultural, service, faith, hobbies and more.', url: 'https://engage.tcu.edu/organizations', tag: 'Clubs' },
  { name: 'Campus Life', description: 'TCU’s hub for housing, involvement, wellbeing and student support.', url: 'https://www.tcu.edu/campus-life/', tag: 'Hub' },
];

export const SOCIAL_IDEAS = [
  { title: 'Study buddy hour', body: 'Invite a classmate to work side-by-side for one 50-minute focus block at the library.', minutes: 50 },
  { title: 'Walk-and-talk', body: 'Instead of texting a friend, ask them to walk to class or grab coffee with you.', minutes: 15 },
  { title: 'Try one new thing', body: 'Drop in on an intramural, a club meeting, or a free campus event this week.', minutes: 60 },
  { title: 'Help someone', body: 'Share notes, explain a concept, or volunteer. Helping others is a proven stress buffer.', minutes: 20 },
  { title: 'Shared meal', body: 'Eat one meal this week with people, phones away.', minutes: 30 },
  { title: 'Text a check-in', body: 'Send one friend a “how’s your week going?” — connection goes both ways.', minutes: 2 },
];
