import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Sparkles, ShieldCheck } from 'lucide-react';
import { Frog, FrogMark } from '../components/Frog';
import { Button, Chip, Input, ProgressBar, Card, cn } from '../components/ui';
import { CLASS_STANDINGS, COLLEGES, STRESS_LEVELS, STRESSORS, FREQUENCY, COPING, TIME_OPTIONS, FEATURES } from '../data/options';
import type { Assessment, TimeKey } from '../lib/types';
import { useStore } from '../lib/store';
import { recommend } from '../lib/recommend';
import { defaultState } from '../lib/storage';

type Draft = Omit<Assessment, 'completedAt'>;
const empty: Draft = { classStanding: '', college: '', stressLevel: -1, stressors: [], stressorOther: '', sleepDisruption: -1, coping: [], copingOther: '', timeAvailable: '' as TimeKey, interests: [] };

function Option({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        'flex w-full items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition focus-ring',
        selected ? 'border-frog-600 bg-frog-50 text-frog-900 dark:bg-frog-800/60 dark:text-white' : 'border-frog-100 bg-white text-slate-700 hover:border-frog-300 dark:bg-frog-900/30 dark:border-frog-800 dark:text-frog-100',
      )}
    >
      {children}
      <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2', selected ? 'border-frog-600 bg-frog-600 text-white' : 'border-frog-200')}>
        {selected && <Check className="h-3 w-3" />}
      </span>
    </button>
  );
}

export default function Onboarding() {
  const { state, setProfile, setAssessment } = useStore();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(state.profile?.name ?? '');
  const [d, setD] = useState<Draft>(() => (state.assessment ? { ...state.assessment } : empty));
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const toggle = (k: 'stressors' | 'coping' | 'interests', v: string, max?: number) =>
    setD((x) => {
      const has = x[k].includes(v);
      if (!has && max && x[k].length >= max) return x;
      return { ...x, [k]: has ? x[k].filter((i) => i !== v) : [...x[k], v] };
    });

  const finishProfile = (withAssessment: boolean) => {
    setProfile({ name: name.trim() || 'Friend', classStanding: withAssessment ? d.classStanding : state.profile?.classStanding ?? '', college: withAssessment ? d.college : state.profile?.college ?? '', onboarded: true });
    if (withAssessment) setAssessment({ ...d, completedAt: new Date().toISOString() });
  };

  const skip = () => {
    finishProfile(false);
    nav('/app');
  };

  const questions: { title: string; hint?: string; valid: boolean; body: ReactNode }[] = [
    {
      title: 'What is your current class standing?',
      valid: !!d.classStanding,
      body: <div role="radiogroup" className="grid gap-2">{CLASS_STANDINGS.map((c) => <Option key={c} selected={d.classStanding === c} onClick={() => set('classStanding', c)}>{c}</Option>)}</div>,
    },
    {
      title: 'Which college or school are you primarily part of?',
      valid: !!d.college,
      body: <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">{COLLEGES.map((c) => <Option key={c} selected={d.college === c} onClick={() => set('college', c)}>{c}</Option>)}</div>,
    },
    {
      title: 'How would you rate your overall stress during a typical week?',
      valid: d.stressLevel >= 0,
      body: (
        <div role="radiogroup" className="grid grid-cols-5 gap-2">
          {STRESS_LEVELS.map((l, i) => (
            <button key={l} type="button" role="radio" aria-checked={d.stressLevel === i} onClick={() => set('stressLevel', i)}
              className={cn('flex flex-col items-center gap-2 rounded-xl border-2 px-1 py-4 text-xs sm:text-sm font-semibold transition focus-ring', d.stressLevel === i ? 'border-frog-600 bg-frog-50 dark:bg-frog-800/60' : 'border-frog-100 bg-white hover:border-frog-300 dark:bg-frog-900/30 dark:border-frog-800')}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full text-white" style={{ background: ['#B8D8B0', '#9BC48F', '#B48DDD', '#7136A8', '#45206D'][i] }}>{i + 1}</span>
              <span className="text-frog-900 dark:text-frog-100">{l}</span>
            </button>
          ))}
        </div>
      ),
    },
    {
      title: 'What causes you the most stress?',
      hint: 'Select all that apply.',
      valid: d.stressors.length > 0,
      body: (
        <div>
          <div className="flex flex-wrap gap-2">{STRESSORS.map((s) => <Chip key={s.id} selected={d.stressors.includes(s.id)} onClick={() => toggle('stressors', s.id)}>{s.label}</Chip>)}</div>
          {d.stressors.includes('other') && <Input className="mt-3" placeholder="Tell us more (optional)" value={d.stressorOther} onChange={(e) => set('stressorOther', e.target.value)} maxLength={80} aria-label="Other stressor" />}
        </div>
      ),
    },
    {
      title: 'How often does stress disrupt your sleep or daily routine?',
      valid: d.sleepDisruption >= 0,
      body: <div role="radiogroup" className="grid gap-2">{FREQUENCY.map((f, i) => <Option key={f} selected={d.sleepDisruption === i} onClick={() => set('sleepDisruption', i)}>{f}</Option>)}</div>,
    },
    {
      title: 'What do you currently do to manage stress?',
      hint: 'Select all that apply — there are no wrong answers.',
      valid: d.coping.length > 0,
      body: (
        <div>
          <div className="flex flex-wrap gap-2">{COPING.map((s) => <Chip key={s.id} selected={d.coping.includes(s.id)} onClick={() => toggle('coping', s.id)}>{s.label}</Chip>)}</div>
          {d.coping.includes('other') && <Input className="mt-3" placeholder="What else helps? (optional)" value={d.copingOther} onChange={(e) => set('copingOther', e.target.value)} maxLength={80} aria-label="Other coping method" />}
        </div>
      ),
    },
    {
      title: 'How much time do you realistically have for stress relief each day?',
      valid: !!d.timeAvailable,
      body: <div role="radiogroup" className="grid gap-2">{TIME_OPTIONS.map((t) => <Option key={t.id} selected={d.timeAvailable === t.id} onClick={() => set('timeAvailable', t.id)}>{t.label}</Option>)}</div>,
    },
    {
      title: 'Which features interest you most?',
      hint: `Pick up to three. (${d.interests.length}/3 selected)`,
      valid: d.interests.length > 0,
      body: (
        <div className="flex flex-wrap gap-2">
          {FEATURES.map((f) => (
            <Chip key={f.id} selected={d.interests.includes(f.id)} disabled={!d.interests.includes(f.id) && d.interests.length >= 3} onClick={() => toggle('interests', f.id, 3)}>{f.label}</Chip>
          ))}
        </div>
      ),
    },
  ];

  const total = questions.length;
  const isIntro = step === 0;
  const isSummary = step === total + 1;
  const q = !isIntro && !isSummary ? questions[step - 1] : null;

  const preview = useMemo(() => {
    if (!isSummary) return [];
    const s = defaultState();
    return recommend({ ...s, assessment: { ...d, completedAt: '' } }, 3);
  }, [isSummary, d]);

  return (
    <div className="min-h-screen bg-pond">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5">
        <Link to="/" className="flex items-center gap-2 rounded-xl focus-ring"><FrogMark size={34} /><span className="font-display font-extrabold text-frog-800 dark:text-white">Calm Frogs</span></Link>
        {!isSummary && <button onClick={skip} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-frog-600 hover:bg-frog-100 focus-ring dark:text-frog-300">Skip for now</button>}
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16">
        {!isIntro && (
          <div className="mb-6">
            <div className="mb-2 flex justify-between text-xs font-semibold text-frog-600 dark:text-frog-300">
              <span>{isSummary ? 'All done' : `Question ${step} of ${total}`}</span>
              <span>{Math.round((Math.min(step, total) / total) * 100)}%</span>
            </div>
            <ProgressBar value={(Math.min(step, total) / total) * 100} label="Assessment progress" />
          </div>
        )}

        {isIntro && (
          <Card className="p-6 sm:p-10 text-center animate-fade-up">
            <Frog size={130} className="mx-auto animate-float" />
            <h1 className="mt-4 font-display text-3xl font-extrabold text-frog-900 dark:text-white">Welcome to the pond.</h1>
            <p className="mx-auto mt-3 max-w-md text-slate-600 dark:text-frog-200">
              First, what should we call you? Then you can take a quick 2-minute check-in so we can personalize your dashboard — or skip it.
            </p>
            <div className="mx-auto mt-6 max-w-sm text-left">
              <label htmlFor="name" className="text-sm font-semibold text-frog-900 dark:text-frog-100">Your first name or nickname</label>
              <Input id="name" className="mt-1.5" placeholder="e.g. Jordan" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="given-name"
                onKeyDown={(e) => e.key === 'Enter' && setStep(1)} />
            </div>
            <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Button size="lg" onClick={() => setStep(1)} icon={<Sparkles className="h-4 w-4" />}>Take the 2-minute check-in</Button>
              <Button size="lg" variant="secondary" onClick={skip}>Skip, go to dashboard</Button>
            </div>
            <p className="mx-auto mt-6 flex max-w-md items-start gap-2 rounded-xl bg-frog-50 p-3 text-left text-xs text-slate-500 dark:bg-frog-900/40 dark:text-frog-300">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-frog-500" />
              This is not a clinical evaluation or diagnosis. Your answers stay in this browser and are only used to suggest features. You can change or delete them any time in Settings.
            </p>
          </Card>
        )}

        {q && (
          <Card key={step} className="p-6 sm:p-8 animate-fade-up">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-frog-900 dark:text-white">{q.title}</h1>
            {q.hint && <p className="mt-1 text-sm text-slate-500 dark:text-frog-300">{q.hint}</p>}
            <div className="mt-6">{q.body}</div>
            <div className="mt-8 flex items-center justify-between gap-3">
              <Button variant="ghost" onClick={() => setStep(step - 1)} icon={<ArrowLeft className="h-4 w-4" />}>Back</Button>
              <div className="flex gap-2">
                {!q.valid && <Button variant="ghost" onClick={() => setStep(step + 1)}>Skip question</Button>}
                <Button disabled={!q.valid} onClick={() => setStep(step + 1)}>
                  {step === total ? 'See my summary' : 'Next'} <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        )}

        {isSummary && (
          <div className="space-y-4 animate-fade-up">
            <Card className="p-6 sm:p-8">
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                <Frog size={96} />
                <div>
                  <h1 className="font-display text-2xl font-extrabold text-frog-900 dark:text-white">Thanks{name.trim() ? `, ${name.trim()}` : ''}! Here’s your snapshot.</h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-frog-200">A reflection of what you shared — not a diagnosis.</p>
                </div>
              </div>
              <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  ['Typical weekly stress', d.stressLevel >= 0 ? STRESS_LEVELS[d.stressLevel] : 'Skipped'],
                  ['Biggest stressors', d.stressors.map((s) => STRESSORS.find((x) => x.id === s)?.label).join(', ') || 'Skipped'],
                  ['Stress & sleep', d.sleepDisruption >= 0 ? `${FREQUENCY[d.sleepDisruption]} disrupted` : 'Skipped'],
                  ['Daily time for relief', TIME_OPTIONS.find((t) => t.id === d.timeAvailable)?.label ?? 'Skipped'],
                  ['Current coping', d.coping.map((s) => COPING.find((x) => x.id === s)?.label).join(', ') || 'Skipped'],
                  ['Interested in', d.interests.map((s) => FEATURES.find((x) => x.id === s)?.label).join(', ') || 'Skipped'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-frog-50 p-3 dark:bg-frog-900/40">
                    <dt className="text-xs font-bold uppercase tracking-wide text-frog-500">{k}</dt>
                    <dd className="mt-1 text-sm font-semibold text-frog-900 dark:text-white">{v}</dd>
                  </div>
                ))}
              </dl>
              {d.stressLevel >= 3 && (
                <p className="mt-4 rounded-xl bg-lily-100 p-3 text-sm text-lily-700 dark:bg-lily-700/20 dark:text-lily-200">
                  You’re carrying a lot right now — that’s really common, and it often means you care. If stress ever feels like too much, TCU’s Counseling & Mental Health Center is there for you (24/7 helpline: <a className="font-bold underline" href="tel:8172577233">817-257-7233</a>).
                </p>
              )}
              {d.coping.includes('social-media') && (
                <p className="mt-3 rounded-xl bg-frog-50 p-3 text-sm text-frog-800 dark:bg-frog-900/40 dark:text-frog-100">
                  You mentioned scrolling — you’re in good company (over half of students we surveyed do too). We’ll suggest quick screen-light swaps that take the same few minutes.
                </p>
              )}
            </Card>
            <Card className="p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-frog-900 dark:text-white">We’ll start you with</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                {preview.map((r) => (
                  <li key={r.id} className="rounded-xl border border-frog-100 p-4 dark:border-frog-800">
                    <p className="font-semibold text-frog-900 dark:text-white">{r.title}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-frog-300">~{r.minutes} min · {r.reason}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <Button variant="ghost" onClick={() => setStep(total)} icon={<ArrowLeft className="h-4 w-4" />}>Change answers</Button>
                <Button size="lg" onClick={() => { finishProfile(true); nav('/app'); }}>Go to my dashboard <ArrowRight className="h-4 w-4" /></Button>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
