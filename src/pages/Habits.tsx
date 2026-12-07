import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Info, Smartphone, ArrowRight, Clock } from 'lucide-react';
import { PageHeader, Card, CardHeader, Chip, Badge } from '../components/ui';
import { ActivityIcon } from '../components/ActivityIcon';
import { useStore } from '../lib/store';
import { recommend, ACTIVITIES, TIME_LIMIT } from '../lib/recommend';
import { TIME_OPTIONS, STRESSORS } from '../data/options';
import type { TimeKey } from '../lib/types';

const BANDS: { id: TimeKey; label: string; min: number; max: number }[] = [
  { id: 'lt2', label: 'Under 2 min', min: 0, max: 2 },
  { id: '2to10', label: '2–10 min', min: 3, max: 10 },
  { id: '10to30', label: '10–30 min', min: 11, max: 30 },
  { id: '30to60', label: '30+ min', min: 31, max: 999 },
];

const SWAPS = [
  { from: '“Just 5 minutes” of scrolling', to: '5 minutes of ocean sounds with eyes closed', link: '/app/focus?sound=ocean' },
  { from: 'Doom-scrolling in bed', to: 'A 2-minute 4-7-8 breathing cycle', link: '/app/relief?tool=breathe' },
  { from: 'Checking feeds between classes', to: 'Texting a friend to walk with you', link: '/app/resources' },
  { from: 'Scrolling to avoid a big task', to: 'Writing just the first step of it', link: '/app/tasks?new=1' },
];

export default function Habits() {
  const { state } = useStore();
  const a = state.assessment;
  const personalized = !!a && state.settings.personalization;
  const [band, setBand] = useState<TimeKey>(() => {
    const t = a?.timeAvailable;
    return t === 'gt60' ? '30to60' : t ?? '2to10';
  });
  const top = useMemo(() => recommend(state, 4), [state]);
  const b = BANDS.find((x) => x.id === band)!;
  const inBand = ACTIVITIES.filter((x) => x.minutes >= b.min && x.minutes <= b.max);

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Habits" title="Recommendations & healthy habits" subtitle="Suggestions, not assignments. Pick what fits the time you actually have." />

      <Card className="p-5 sm:p-6">
        <CardHeader title="Picked for you" icon={<Sparkles className="h-4 w-4" />}
          subtitle={personalized ? `Based on your check-in: ${TIME_OPTIONS.find((t) => t.id === a!.timeAvailable)?.label.toLowerCase()} a day${a!.stressors.length ? `, stress from ${a!.stressors.slice(0, 2).map((s) => STRESSORS.find((x) => x.id === s)?.label.toLowerCase()).join(' & ')}` : ''}.` : 'General picks. Take the optional assessment to personalize.'} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {top.map((r) => (
            <Link key={r.id} to={r.to} className="group flex flex-col rounded-2xl border border-frog-100 p-4 transition hover:-translate-y-0.5 hover:border-frog-300 hover:shadow-soft focus-ring dark:border-frog-800">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lily-100 text-lily-700 dark:bg-lily-700/20 dark:text-lily-200"><ActivityIcon name={r.icon} /></span>
                <Badge tone="purple"><Clock className="h-3 w-3" />{r.minutes}m</Badge>
              </div>
              <p className="mt-3 font-semibold text-frog-900 dark:text-white">{r.title}</p>
              <p className="mt-1 flex-1 text-xs text-slate-500 dark:text-frog-300">{r.description}</p>
              <p className="mt-3 flex items-start gap-1 text-[11px] font-medium text-frog-500"><Info className="mt-px h-3 w-3 shrink-0" />Why: {r.reason}</p>
            </Link>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-500 dark:text-frog-300">
          Recommendations use simple, transparent rules based on your answers and activity — never a diagnosis.{' '}
          {personalized ? <>You can turn personalization off in <Link className="font-semibold text-frog-600 underline dark:text-frog-300" to="/app/settings">Settings</Link>.</> : <Link className="font-semibold text-frog-600 underline dark:text-frog-300" to="/onboarding">Take the 2-minute check-in</Link>}
          {personalized && ` Your daily time limit: ~${TIME_LIMIT[a!.timeAvailable]} min.`}
        </p>
      </Card>

      <section>
        <h2 className="font-display text-xl font-bold text-frog-900 dark:text-white">How much time do you have right now?</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Time available">
          {BANDS.map((x) => <Chip key={x.id} selected={band === x.id} onClick={() => setBand(x.id)}>{x.label}</Chip>)}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {inBand.map((r) => (
            <Link key={r.id} to={r.to} className="group flex items-center gap-4 rounded-2xl border border-frog-100 bg-white p-4 shadow-soft transition hover:border-frog-300 focus-ring dark:border-frog-800 dark:bg-[#231436]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-frog-100 text-frog-600 dark:bg-frog-800 dark:text-frog-200"><ActivityIcon name={r.icon} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-frog-900 dark:text-white">{r.title}</span>
                <span className="block text-xs text-slate-500 dark:text-frog-300">{r.description}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-frog-300 transition group-hover:translate-x-0.5 group-hover:text-frog-600" />
            </Link>
          ))}
        </div>
      </section>

      <Card className="p-5 sm:p-6">
        <CardHeader title="Scroll swaps" icon={<Smartphone className="h-4 w-4" />} subtitle="More than half of students we surveyed scroll to cope. No judgment — here are swaps that take the same time." />
        <ul className="grid gap-3 sm:grid-cols-2">
          {SWAPS.map((s) => (
            <li key={s.from}>
              <Link to={s.link} className="block rounded-2xl border border-frog-100 p-4 transition hover:border-frog-300 focus-ring dark:border-frog-800">
                <p className="text-sm text-slate-400 line-through">{s.from}</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-frog-900 dark:text-white"><ArrowRight className="h-4 w-4 text-lily-500" />{s.to}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
