import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ArrowRight, Sun, Moon, Sunset, Zap, Play, Pause, RotateCcw, NotebookPen, LineChart as LineIcon, LifeBuoy, Users, GraduationCap, StickyNote, Check, Plus, CalendarCheck, Info, Music2 } from 'lucide-react';
import { cn } from '../components/ui';
import { FrogSitting, CampusScene, Leaves, LotusScene, MoodFace } from '../components/Illustrations';
import { HeaderActions } from '../components/layout/HeaderActions';
import { ActivityIcon } from '../components/ActivityIcon';
import { useToast } from '../components/Toast';
import { useStore } from '../lib/store';
import { useFocus, fmt } from '../lib/focus';
import { recommend } from '../lib/recommend';
import { fmt12 } from '../lib/calendar';
import { musicUi } from '../lib/musicUi';
import { useIsDark } from '../lib/useIsDark';
import { greeting, todayISO, startOfWeek, addDays, diffDays, formatDate, weekdayShort } from '../lib/date';
import { ENCOURAGEMENTS, MOODS } from '../data/options';
import type { MoodKey, Priority } from '../lib/types';

const card = 'rounded-3xl bg-white p-5 shadow-soft ring-1 ring-frog-100/70 dark:bg-[#1f1332] dark:ring-frog-800/50 sm:p-6';
const title = 'font-display text-xl font-semibold text-frog-900 dark:text-white';
const moreLink = 'inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-frog-600 hover:text-frog-800 hover:underline focus-ring dark:text-frog-200';

const QUICK = [
  { to: '/app/journal', label: 'Journal', icon: NotebookPen, tint: 'bg-frog-100 text-frog-700 dark:bg-frog-600/25 dark:text-frog-100' },
  { to: '/app/mood', label: 'Mood Tracker', icon: LineIcon, tint: 'bg-lily-100 text-lily-700 dark:bg-lily-500/20 dark:text-lily-200' },
  { to: '/app/relief', label: 'Quick Relief', icon: LifeBuoy, tint: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-200' },
  { to: '/app/resources', label: 'Campus Resources', icon: Users, tint: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200' },
  { to: '/app/learn', label: 'Stress Education', icon: GraduationCap, tint: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200' },
  { to: '/app/journal?tab=notes', label: 'Notes', icon: StickyNote, tint: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200' },
];

const PRI: Record<Priority, string> = {
  high: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  low: 'bg-lily-100 text-lily-700 dark:bg-lily-500/20 dark:text-lily-200',
};

function GreetIcon() {
  const h = new Date().getHours();
  if (h < 12) return <Sun className="h-7 w-7 text-sun drop-shadow-sm" fill="currentColor" aria-hidden />;
  if (h < 18) return <Sunset className="h-7 w-7 text-amber-400" aria-hidden />;
  return <Moon className="h-7 w-7 text-frog-300" fill="currentColor" aria-hidden />;
}

export default function Dashboard() {
  const { state, addCheckin, deleteCheckin, toggleTask, eventToTask } = useStore();
  const toast = useToast();
  const dark = useIsDark();
  const t = todayISO();
  const name = (state.profile?.name || 'Friend').split(' ')[0];
  const [encourage] = useState(() => ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)]);
  const rec = useMemo(() => recommend(state, 1)[0], [state]);
  const todayCheckin = state.checkins.find((c) => c.date === t);

  /* ----- stress today ----- */
  const logMood = (mood: MoodKey) => {
    const m = MOODS.find((x) => x.id === mood)!;
    addCheckin({ stress: m.stress, mood, tags: [], note: '' });
    toast(`Logged: ${m.label}. Thanks for checking in.`);
  };

  /* ----- weekly progress ----- */
  const week = useMemo(() => {
    const start = startOfWeek(t);
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i);
      const cs = state.checkins.filter((c) => c.date === d);
      const avg = (f: (c: (typeof cs)[number]) => number) => (cs.length ? Math.round((cs.reduce((n, c) => n + f(c), 0) / cs.length) * 10) / 10 : null);
      return {
        day: weekdayShort(d).slice(0, 3),
        date: d,
        stress: d > t ? null : avg((c) => c.stress),
        mood: d > t ? null : avg((c) => MOODS.find((m) => m.id === c.mood)?.score ?? 3),
      };
    });
  }, [state.checkins, t]);
  const weekHasData = week.some((w) => w.stress != null);
  const colors = dark ? { stress: '#A47AD6', mood: '#5EA756', grid: 'rgba(255,255,255,0.08)', axis: '#B9A6D3' } : { stress: '#7136A8', mood: '#4E9A47', grid: '#EEE6F8', axis: '#7C6A93' };

  /* ----- upcoming: tasks + synced D2L items ----- */
  const upcoming = useMemo(() => {
    const taskRows = state.tasks
      .filter((x) => !x.completed)
      .map((x) => ({ kind: 'task' as const, id: x.id, title: x.title, date: x.dueDate, time: x.dueTime, course: x.course, priority: x.priority, synced: !!x.externalId, examLike: false }));
    const linked = new Set(state.tasks.map((x) => x.externalId).filter(Boolean));
    const evRows = state.events
      .filter((e) => e.type !== 'event' && e.date >= t && !linked.has(e.id) && !state.ignoredEvents.includes(e.id))
      .map((e) => ({ kind: 'event' as const, id: e.id, title: e.title, date: e.date, time: e.time, course: e.course, priority: (e.type === 'exam' ? 'high' : 'medium') as Priority, synced: true, examLike: e.type === 'exam' }));
    return [...taskRows, ...evRows].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99')).slice(0, 5);
  }, [state.tasks, state.events, state.ignoredEvents, t]);
  const connected = state.calendars.length > 0;

  return (
    <div className="space-y-6">
      {/* ===== Hero ===== */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#F3EAFD] via-[#E7D6FA] to-[#D7BEF4] px-6 pb-6 pt-6 shadow-soft ring-1 ring-frog-100 sm:px-9 sm:pt-8 dark:from-[#2a1846] dark:via-[#2f1a52] dark:to-[#3b1f66] dark:ring-frog-800/50 animate-fade-up">
        <CampusScene tone={dark ? 'dark' : 'light'} className="pointer-events-none absolute bottom-0 right-0 hidden h-[78%] w-[62%] opacity-70 md:block" />
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-2/3 bg-gradient-to-r from-[#F3EAFD] via-[#F3EAFD]/80 to-transparent md:block dark:from-[#2a1846] dark:via-[#2a1846]/80" aria-hidden />
        <HeaderActions className="absolute right-5 top-5 z-10 hidden lg:flex" />
        <div className="relative flex flex-col items-start gap-4 md:min-h-[220px] md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl md:pb-6">
            <p className="text-sm font-semibold text-frog-600 dark:text-frog-200">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1 className="mt-1 flex items-center gap-3 font-display text-4xl font-semibold tracking-tight text-plum-800 sm:text-5xl dark:text-white">
              {greeting()}! <GreetIcon />
            </h1>
            <p className="mt-3 text-lg text-frog-800 sm:text-xl dark:text-frog-100">
              You’ve got this, <span className="font-semibold">{name}</span>. {encourage === "You've got this." ? 'One step at a time.' : encourage}
            </p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-frog-700 shadow-soft ring-1 ring-frog-200/70 backdrop-blur dark:bg-white/10 dark:text-frog-100 dark:ring-white/10">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sun/90 text-plum-800"><Zap className="h-3.5 w-3.5" fill="currentColor" aria-hidden /></span>
              Remember: Stress is energy you can use.
            </p>
          </div>
          <FrogSitting size={210} className="relative -mb-2 hidden self-end drop-shadow-xl sm:block md:mr-[18%]" />
        </div>
      </section>

      {/* ===== 3-column grid ===== */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* Column 1 */}
        <div className="space-y-6">
          {/* Stress today */}
          <section className={card} aria-labelledby="stress-today">
            <div className="flex items-start justify-between gap-2">
              <h2 id="stress-today" className={title}>Your Stress Today</h2>
              <Link to="/app/mood" className={moreLink}>Details</Link>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-frog-300">{todayCheckin ? 'Checked in — you can update it any time.' : 'How are you feeling right now? One tap logs it.'}</p>
            <div className="-mx-1 mt-4 grid grid-cols-5 gap-0.5" role="group" aria-label="Log how you feel">
              {MOODS.map((m) => {
                const active = todayCheckin?.mood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => logMood(m.id)}
                    aria-pressed={active}
                    aria-label={`${m.label} (stress ${m.stress} of 5)`}
                    className={cn(
                      'group flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-0 py-2.5 transition focus-ring',
                      active ? 'bg-frog-100 ring-2 ring-frog-500 dark:bg-frog-600/30' : 'hover:bg-frog-50 dark:hover:bg-white/5',
                    )}
                  >
                    <MoodFace mood={m.id} size={46} className="transition group-hover:scale-110" />
                    <span className={cn('w-full truncate text-center text-[10px] font-semibold leading-tight tracking-tight sm:text-[11px] xl:text-[10px] 2xl:text-[11px]', active ? 'text-frog-800 dark:text-white' : 'text-slate-600 dark:text-frog-200')}>{m.label}</span>
                  </button>
                );
              })}
            </div>
            {todayCheckin && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-frog-50 px-3.5 py-2.5 text-sm dark:bg-white/5">
                <span className="text-frog-800 dark:text-frog-100">
                  {todayCheckin.stress >= 4 ? 'Heavy day. A 2-minute breather can help.' : todayCheckin.stress === 3 ? 'Busy but manageable.' : 'Nice — use that steady energy.'}
                </span>
                <span className="flex gap-3">
                  {todayCheckin.stress >= 4 && <Link to="/app/relief?tool=breathe" className={moreLink}>Breathe</Link>}
                  <button type="button" onClick={() => { deleteCheckin(todayCheckin.id); toast('Check-in removed', 'info'); }} className="text-sm font-semibold text-slate-500 hover:underline focus-ring dark:text-frog-300">Undo</button>
                </span>
              </div>
            )}
          </section>

          {/* Recommendation */}
          {rec && (
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-frog-100 to-[#EADBFB] p-5 shadow-soft ring-1 ring-frog-200/60 sm:p-6 dark:from-[#2b1a44] dark:to-[#341f55] dark:ring-frog-800/50" aria-labelledby="rec-title">
              <Leaves className="pointer-events-none absolute -bottom-2 -right-1 h-28 w-28 opacity-90" />
              <h2 id="rec-title" className={title}>Today’s Recommendation</h2>
              <div className="relative mt-3 flex items-start gap-3 pr-16">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-frog-600 shadow-soft dark:bg-white/10 dark:text-frog-100"><ActivityIcon name={rec.icon} className="h-5 w-5" /></span>
                <div>
                  <p className="font-semibold text-frog-900 dark:text-white">{rec.title} <span className="font-normal text-slate-500 dark:text-frog-300">· {rec.minutes} min</span></p>
                  <p className="mt-0.5 text-sm text-frog-800/80 dark:text-frog-200">{rec.description}</p>
                  <p className="mt-2 flex items-start gap-1 text-xs text-frog-600 dark:text-frog-300"><Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> {rec.reason}</p>
                </div>
              </div>
              <Link to={rec.to} className="relative mt-4 inline-flex items-center gap-1.5 rounded-full bg-frog-600 px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-frog-700 focus-ring">
                Try It Now <ArrowRight className="h-4 w-4" />
              </Link>
            </section>
          )}

          {/* Weekly progress */}
          <section className={card} aria-labelledby="week-title">
            <div className="flex items-start justify-between gap-2">
              <h2 id="week-title" className={title}>Weekly Progress</h2>
              <Link to="/app/mood" className={moreLink}>View Details <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="mt-2 flex gap-4 text-xs font-semibold text-slate-600 dark:text-frog-200" aria-hidden>
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: colors.stress }} /> Stress</span>
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: colors.mood }} /> Mood</span>
              <span className="ml-auto font-medium text-slate-400">1 = low · 5 = high</span>
            </div>
            {weekHasData ? (
              <div className="mt-2 h-44" role="img" aria-label={`This week: ${week.filter((w) => w.stress != null).map((w) => `${w.day} stress ${w.stress}, mood ${w.mood}`).join('; ')}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={week} margin={{ top: 8, right: 8, bottom: 0, left: -28 }}>
                    <CartesianGrid stroke={colors.grid} vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: colors.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[1, 5]} ticks={[1, 3, 5]} tick={{ fill: colors.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ stroke: colors.axis, strokeDasharray: '3 3' }}
                      contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 24px -8px rgba(69,32,109,.35)', background: dark ? '#2a1a40' : '#fff', color: dark ? '#fff' : '#45206D', fontSize: 12 }}
                      labelStyle={{ fontWeight: 700 }}
                    />
                    <Line type="monotone" dataKey="stress" name="Stress" stroke={colors.stress} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: dark ? '#1f1332' : '#fff' }} activeDot={{ r: 5 }} connectNulls />
                    <Line type="monotone" dataKey="mood" name="Mood" stroke={colors.mood} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: dark ? '#1f1332' : '#fff' }} activeDot={{ r: 5 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="mt-4 rounded-2xl bg-frog-50 p-4 text-sm text-slate-600 dark:bg-white/5 dark:text-frog-200">Check in with a face above and your week will start to draw itself here.</p>
            )}
          </section>
        </div>

        {/* Column 2 */}
        <div className="space-y-6">
          <FocusCard defaultLabel={upcoming[0]?.title} />

          <section className={card} aria-labelledby="quick-title">
            <h2 id="quick-title" className={title}>Quick Access</h2>
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {QUICK.map((q) => (
                <Link key={q.to} to={q.to} className="group flex flex-col items-center gap-2 rounded-2xl bg-[#FAF8FD] px-1.5 py-3.5 text-center text-xs font-semibold text-frog-900 ring-1 ring-frog-100 transition hover:-translate-y-0.5 hover:shadow-soft focus-ring dark:bg-white/5 dark:text-frog-100 dark:ring-white/5">
                  <span className={cn('flex h-11 w-11 items-center justify-center rounded-2xl transition group-hover:scale-105', q.tint)}><q.icon className="h-5 w-5" aria-hidden /></span>
                  {q.label}
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Column 3 */}
        <div className="space-y-6 lg:col-span-2 xl:col-span-1">
          <section className={card} aria-labelledby="up-title">
            <div className="flex items-start justify-between gap-2">
              <h2 id="up-title" className={title}>Upcoming Assignments</h2>
              <Link to="/app/tasks" className={moreLink}>View All <ArrowRight className="h-4 w-4" /></Link>
            </div>
            {upcoming.length === 0 ? (
              <div className="mt-4 rounded-2xl bg-frog-50 p-4 text-sm text-slate-600 dark:bg-white/5 dark:text-frog-200">
                Nothing due — enjoy it! <Link to="/app/tasks?new=1" className={moreLink}>Add an assignment</Link>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-frog-100 dark:divide-white/5">
                {upcoming.map((u) => {
                  const d = diffDays(t, u.date);
                  const when = d < 0 ? 'Overdue' : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : formatDate(u.date, { month: 'short', day: 'numeric' });
                  return (
                    <li key={u.id} className="flex items-center gap-3 py-3">
                      {u.kind === 'task' ? (
                        <button
                          type="button"
                          onClick={() => { toggleTask(u.id); toast(`Nice work — “${u.title}” done`); }}
                          className="group flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-frog-300 transition hover:border-lily-500 hover:bg-lily-100 focus-ring dark:border-frog-500"
                          aria-label={`Mark ${u.title} complete`}
                        >
                          <Check className="h-3.5 w-3.5 text-lily-700 opacity-0 group-hover:opacity-100" aria-hidden />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { eventToTask(u.id); toast('Added to your tasks — break it into steps any time'); }}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-frog-300 text-frog-500 hover:border-frog-500 hover:bg-frog-50 focus-ring dark:border-frog-500 dark:text-frog-200"
                          aria-label={`Add ${u.title} to my tasks`}
                          title="Add to my tasks"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      )}
                      <Link to={u.kind === 'task' ? `/app/tasks?open=${u.id}` : '/app/tasks'} className="min-w-0 flex-1 rounded-lg focus-ring">
                        <p className="truncate font-semibold text-frog-900 dark:text-white">{u.title}</p>
                        <p className={cn('truncate text-xs', d < 0 ? 'font-semibold text-rose-600 dark:text-rose-300' : 'text-slate-500 dark:text-frog-300')}>
                          {when}{u.time ? `, ${fmt12(u.time)}` : ''}{u.course ? ` • ${u.course}` : ''}
                        </p>
                      </Link>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold', u.examLike ? 'bg-frog-600 text-white' : PRI[u.priority])}>
                          {u.examLike ? 'Exam' : u.priority === 'high' ? 'High' : u.priority === 'medium' ? 'Medium' : 'Low'}
                        </span>
                        {u.synced && <span className="text-[10px] font-bold uppercase tracking-wide text-frog-400">D2L</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link to="/app/connect" className="mt-3 flex items-center gap-2 rounded-2xl bg-frog-50 px-3.5 py-2.5 text-xs font-semibold text-frog-700 transition hover:bg-frog-100 focus-ring dark:bg-white/5 dark:text-frog-200 dark:hover:bg-white/10">
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden />
              {connected ? `Synced with ${state.calendars.map((c) => c.name).join(', ')}` : 'Connect D2L or Google Calendar to see deadlines & exams here'}
              <ArrowRight className="ml-auto h-3.5 w-3.5" aria-hidden />
            </Link>
          </section>

          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FBF7FF] to-frog-100 p-6 shadow-soft ring-1 ring-frog-100 dark:from-[#241638] dark:to-[#2d1b48] dark:ring-frog-800/50" aria-label="Encouragement">
            <p className="relative z-10 max-w-[75%] font-hand text-3xl leading-tight text-frog-700 dark:text-frog-100">
              Small steps every day lead to big changes.
            </p>
            <p className="relative z-10 mt-2 font-hand text-xl text-frog-500 dark:text-frog-300">— keep going 💜</p>
            <LotusScene className="pointer-events-none absolute -bottom-1 right-0 h-28 w-40 opacity-95" />
          </section>
        </div>
      </div>
    </div>
  );
}

/* ---------- focus ring card ---------- */
function FocusCard({ defaultLabel }: { defaultLabel?: string }) {
  const f = useFocus();
  const active = f.status === 'running' || f.status === 'paused';
  const [mins, setMins] = useState(25);
  const total = active ? f.totalSec : mins * 60;
  const remaining = active ? f.remainingSec : mins * 60;
  const pct = total ? 1 - remaining / total : 0;
  const R = 78;
  const C = 2 * Math.PI * R;

  return (
    <section className={card} aria-labelledby="focus-title">
      <div className="flex items-start justify-between gap-2">
        <h2 id="focus-title" className={title}>Focus Timer</h2>
        <button type="button" onClick={() => musicUi.openPicker()} className={moreLink}><Music2 className="h-4 w-4" /> Music</button>
      </div>
      <div className="mt-4 flex flex-col items-center">
        <div className="relative h-48 w-48">
          <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90" aria-hidden>
            <circle cx="90" cy="90" r={R} fill="none" strokeWidth="12" className="stroke-frog-100 dark:stroke-white/10" />
            <circle cx="90" cy="90" r={R} fill="none" strokeWidth="12" strokeLinecap="round" stroke="url(#focusGrad)" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} className="transition-[stroke-dashoffset] duration-1000 ease-linear" />
            <defs>
              <linearGradient id="focusGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#9A63D6" />
                <stop offset="100%" stopColor="#45206D" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center" aria-live="off">
            <span className="font-display text-[44px] font-semibold tabular-nums leading-none text-plum-800 dark:text-white">{fmt(remaining)}</span>
            <span className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-frog-300">
              {active ? (f.status === 'paused' ? 'Paused' : f.phase === 'focus' ? 'Focusing' : 'Break') : 'Ready'}
            </span>
          </div>
        </div>
        {active && f.label && <p className="mt-2 max-w-full truncate text-sm text-slate-600 dark:text-frog-200">{f.label}</p>}
        {!active && (
          <div className="mt-3 flex gap-1.5" role="group" aria-label="Session length">
            {[15, 25, 50].map((m) => (
              <button key={m} type="button" onClick={() => setMins(m)} aria-pressed={mins === m} className={cn('rounded-full px-3 py-1 text-xs font-semibold focus-ring', mins === m ? 'bg-frog-600 text-white' : 'bg-frog-50 text-frog-700 hover:bg-frog-100 dark:bg-white/5 dark:text-frog-200')}>
                {m} min
              </button>
            ))}
          </div>
        )}
        <div className="mt-4 flex w-full gap-2">
          {!active ? (
            <button type="button" onClick={() => f.start(mins, defaultLabel ?? 'Focus session')} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-frog-600 to-plum-700 font-semibold text-white shadow-soft transition hover:brightness-110 focus-ring">
              <Play className="h-4 w-4" fill="currentColor" aria-hidden /> Start Focus
            </button>
          ) : (
            <>
              {f.status === 'running' ? (
                <button type="button" onClick={f.pause} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-frog-600 font-semibold text-white shadow-soft hover:bg-frog-700 focus-ring"><Pause className="h-4 w-4" aria-hidden /> Pause</button>
              ) : (
                <button type="button" onClick={f.resume} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-frog-600 font-semibold text-white shadow-soft hover:bg-frog-700 focus-ring"><Play className="h-4 w-4" aria-hidden /> Resume</button>
              )}
              <button type="button" onClick={f.reset} className="flex h-12 w-12 items-center justify-center rounded-full bg-frog-50 text-frog-700 hover:bg-frog-100 focus-ring dark:bg-white/5 dark:text-frog-200" aria-label="Reset timer"><RotateCcw className="h-4 w-4" /></button>
            </>
          )}
        </div>
        <Link to="/app/focus" className={cn(moreLink, 'mt-3')}>Timer settings & history</Link>
      </div>
    </section>
  );
}
